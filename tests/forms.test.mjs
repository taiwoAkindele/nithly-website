import assert from 'node:assert/strict';
import { test } from 'node:test';
import { randomUUID } from 'node:crypto';
import { checkFields } from '../src/forms/fields.ts';
import { handleForm, readConfig, submit } from '../server/handler.ts';

// This harness uses reserved origins, random in-memory identifiers and an injected transport.
const site = 'https://staging.example.test';
const forms = 'https://forms.staging.example.test';
const key = randomUUID();
const input = { name: 'Adé O’Neil', email: 'ada@example.test', company: 'Design Co' };
const contact = { ...input, topic: 'Support', message: 'Please help.' };
const demo = {
  ...input,
  website: 'https://example.test',
  phone: '+44 (20) 1234 5678',
  goal: 'Collect more enquiries.',
};

const env = {
  VITE_SITE_ORIGIN: site,
  NITHLY_FORMS_API_ORIGIN: forms,
  VERCEL_ENV: 'preview',
  NITHLY_RATE_LIMIT_READY: 'true',
  NITHLY_CONTACT_FORM_ID: 'a'.repeat(22),
  NITHLY_DEMO_FORM_ID: 'b'.repeat(22),
  NITHLY_WEBSITE_API_KEY: 'nk_' + 'c'.repeat(43),
};
const config = readConfig(env);
const request = (kind, answers, headers = {}, body = JSON.stringify({ answers, fax: '' })) =>
  new Request(site + '/api/forms/' + kind, {
    method: 'POST',
    headers: {
      Origin: site,
      'Content-Type': 'application/json',
      'Idempotency-Key': key,
      ...headers,
    },
    body,
  });

test('one website key enables both forms on the approved staging pair', async () => {
  for (const VERCEL_ENV of ['preview', 'production']) {
    for (const kind of ['contact', 'book-a-demo']) {
      const response = await handleForm(new Request(site + '/api/forms/' + kind), {
        ...env,
        VERCEL_ENV,
      });
      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), { ready: true, test: false, staging: true });
    }
  }
});

test('legacy Test keys keep their test-only behavior', async () => {
  const response = await handleForm(new Request(site + '/api/forms/contact'), {
    ...env,
    NITHLY_WEBSITE_API_KEY: 'nk_test_' + 'c'.repeat(43),
  });
  assert.deepEqual(await response.json(), { ready: true, test: true });
});

test('the draft site rejects full submissions on production origins', async () => {
  const production = {
    ...env,
    VERCEL_ENV: 'production',
    VITE_SITE_ORIGIN: 'https://example.test',
    NITHLY_FORMS_API_ORIGIN: 'https://forms.example.test',
    NITHLY_LIVE_SITE_ORIGIN: 'https://example.test',
    NITHLY_LIVE_FORMS_ORIGIN: 'https://forms.example.test',
  };
  const url = production.VITE_SITE_ORIGIN + '/api/forms/book-a-demo';
  const response = await handleForm(new Request(url), production);
  assert.deepEqual(await response.json(), { ready: false, test: false });
  assert.equal((await handleForm(new Request(url, { method: 'POST' }), production)).status, 503);
});

test('a missing or crossed staging origin blocks both routes before forwarding', async () => {
  const production = {
    ...env,
    VERCEL_ENV: 'production',
    NITHLY_LIVE_SITE_ORIGIN: 'https://www.example.test',
    NITHLY_LIVE_FORMS_ORIGIN: 'https://forms.production.example.test',
  };
  for (const override of [
    { VITE_SITE_ORIGIN: undefined },
    { NITHLY_FORMS_API_ORIGIN: undefined },
    { NITHLY_FORMS_API_ORIGIN: 'https://forms.example.test' },
    { NITHLY_FORMS_API_ORIGIN: 'https://forms.staging.example.test:8443' },
    { NITHLY_FORMS_API_ORIGIN: 'https://forms.staging.other.test' },
    { VITE_SITE_ORIGIN: production.NITHLY_LIVE_SITE_ORIGIN },
    { NITHLY_FORMS_API_ORIGIN: production.NITHLY_LIVE_FORMS_ORIGIN },
  ]) {
    for (const kind of ['contact', 'book-a-demo']) {
      const response = await handleForm(
        request(kind, kind === 'contact' ? contact : demo),
        { ...production, ...override },
        () => assert.fail('Unexpected forwarding'),
      );
      assert.equal(response.status, 503);
    }
  }
});

test('only a single route parameter matching the form path is accepted', async () => {
  for (const kind of ['contact', 'book-a-demo']) {
    const path = site + '/api/forms/' + kind;
    const query = '?kind=' + kind;
    const response = await handleForm(new Request(path + query), env);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ready: true, test: false, staging: true });

    const post = new Request(path + query, { method: 'POST' });
    assert.equal((await handleForm(post, { ...env, NITHLY_WEBSITE_API_KEY: '' })).status, 503);

    const other = kind === 'contact' ? 'book-a-demo' : 'contact';
    for (const invalid of [
      '?kind=' + other,
      query + '&kind=' + kind,
      query + '&extra=1',
      '?extra=1',
    ]) {
      assert.equal((await handleForm(new Request(path + invalid), env)).status, 404);
    }
  }
});

test('unknown routes, disabled intake and absent or mismatched configuration fail closed', async () => {
  assert.equal((await handleForm(request('other', contact), env)).status, 404);
  assert.equal(
    (await handleForm(request('contact', contact), { ...env, NITHLY_RATE_LIMIT_READY: 'false' }))
      .status,
    503,
  );
  assert.equal((await handleForm(new Request(site + '/api/forms/contact'), env)).status, 200);
  assert.ok(config);
  for (const override of [
    { NITHLY_CONTACT_FORM_ID: '' },
    { NITHLY_DEMO_FORM_ID: env.NITHLY_CONTACT_FORM_ID },
    { NITHLY_WEBSITE_API_KEY: undefined },
    { NITHLY_WEBSITE_API_KEY: 'nk_test_invalid' },
    { NITHLY_WEBSITE_API_KEY: 'nk_live_' + 'e'.repeat(43) },
    { NITHLY_RATE_LIMIT_READY: 'false' },
    { NITHLY_FORMS_API_ORIGIN: 'http://forms.example.test' },
    { NITHLY_FORMS_API_ORIGIN: site },
    { NITHLY_LIVE_SITE_ORIGIN: site },
    { NITHLY_LIVE_FORMS_ORIGIN: forms },
  ])
    assert.equal(readConfig({ ...env, ...override }), null);
});

test('availability diagnostics identify failed checks without exposing configuration', async (t) => {
  const warnings = t.mock.method(console, 'warn', () => {});
  const url = site + '/api/forms/book-a-demo';
  const cases = [
    [
      { VITE_SITE_ORIGIN: undefined, NITHLY_WEBSITE_API_KEY: '' },
      ['missing_site_origin', 'missing_website_key'],
    ],
    [{ VITE_SITE_ORIGIN: site + '/' }, ['invalid_site_origin']],
    [
      { NITHLY_FORMS_API_ORIGIN: '', NITHLY_WEBSITE_API_KEY: '' },
      ['missing_forms_origin', 'missing_website_key'],
    ],
    [{ NITHLY_FORMS_API_ORIGIN: forms + '/' }, ['invalid_forms_origin']],
    [
      { NITHLY_FORMS_API_ORIGIN: site, NITHLY_WEBSITE_API_KEY: '' },
      ['forms_origin_conflict', 'missing_website_key'],
    ],
    [{ VITE_DASHBOARD_ORIGIN: forms }, ['forms_origin_conflict']],
    [{ NITHLY_RATE_LIMIT_READY: undefined }, ['rate_limit_not_ready']],
    [{ VERCEL_ENV: undefined }, ['unsupported_deployment']],
    [{ NITHLY_LIVE_SITE_ORIGIN: site }, ['site_origin_mode_mismatch']],
    [{ NITHLY_LIVE_FORMS_ORIGIN: forms }, ['forms_origin_mode_mismatch']],
    [{ NITHLY_WEBSITE_API_KEY: 'invalid' }, ['invalid_website_key']],
    [{ NITHLY_CONTACT_FORM_ID: 'invalid' }, ['contact:invalid_form_id']],
    [{ NITHLY_DEMO_FORM_ID: 'invalid' }, ['book-a-demo:invalid_form_id']],
    [{ NITHLY_DEMO_FORM_ID: env.NITHLY_CONTACT_FORM_ID }, ['duplicate_form_id']],
    [
      { NITHLY_WEBSITE_API_KEY: 'nk_live_' + 'c'.repeat(43) },
      [
        'live_blocked_in_draft',
        'live_requires_production',
        'site_origin_mode_mismatch',
        'forms_origin_mode_mismatch',
      ],
    ],
    [
      { NITHLY_WEBSITE_API_KEY: '', NITHLY_CONTACT_FORM_ID: '', NITHLY_DEMO_FORM_ID: '' },
      ['missing_website_key', 'contact:missing_form_id', 'book-a-demo:missing_form_id'],
    ],
  ];
  for (const [override, issues] of cases) {
    warnings.mock.resetCalls();
    const response = await handleForm(new Request(url), { ...env, ...override });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ready: false, test: false });
    assert.equal(warnings.mock.callCount(), 1);
    assert.deepEqual(warnings.mock.calls[0].arguments, [
      JSON.stringify({ event: 'form_unavailable', form: 'book-a-demo', issues }),
    ]);
  }

  warnings.mock.resetCalls();
  const other = await handleForm(new Request(forms + '/api/forms/contact'), env);
  assert.deepEqual(await other.json(), { ready: false, test: false });
  assert.deepEqual(warnings.mock.calls[0].arguments, [
    JSON.stringify({
      event: 'form_unavailable',
      form: 'contact',
      issues: ['request_origin_mismatch'],
    }),
  ]);
  warnings.mock.resetCalls();
  await handleForm(new Request(url), env);
  await handleForm(request('contact', contact), { ...env, NITHLY_CONTACT_FORM_ID: '' });
  assert.equal(warnings.mock.callCount(), 0);
});

test('schema validation accepts international input and rejects invalid or extra fields', () => {
  assert.deepEqual(checkFields('book-a-demo', demo).errors, {});
  assert.deepEqual(checkFields('contact', { ...contact, company: '', topic: '' }).errors, {});
  assert.deepEqual(checkFields('book-a-demo', input).errors, {});
  assert.deepEqual(Object.keys(checkFields('contact', {}).errors), ['name', 'email', 'message']);
  assert.deepEqual(Object.keys(checkFields('book-a-demo', {}).errors), [
    'name',
    'email',
    'company',
  ]);
  assert.equal(checkFields('contact', { ...contact, formId: 'other' }), null);
  assert.equal(checkFields('contact', { ...contact, email: null }), null);
  assert.ok(checkFields('contact', { ...contact, topic: 'Unlisted' }).errors.topic);
  assert.ok(checkFields('contact', { ...contact, message: 'a'.repeat(5001) }).errors.message);
  assert.ok(checkFields('contact', { ...contact, email: 'bad' }).errors.email);
  assert.ok(checkFields('book-a-demo', { ...demo, phone: '123' }).errors.phone);
  for (const website of [
    'javascript:alert(1)',
    'https://a:b@example.test',
    'https://example.test/?private',
    'https://example.test/#id',
  ]) {
    assert.ok(checkFields('book-a-demo', { ...demo, website }).errors.website);
  }
});

test('refuse malformed, oversized, cross-origin, spam and invalid submissions before forwarding', async () => {
  const fail = () => {
    throw new Error('Unexpected upstream call');
  };
  for (const [req, status] of [
    [request('contact', contact, { Origin: 'https://other.example.test' }), 403],
    [request('contact', contact, { 'Content-Type': 'text/plain' }), 415],
    [request('contact', contact, { 'Idempotency-Key': 'invalid' }), 422],
    [request('contact', contact, {}, '{'), 400],
    [request('contact', contact, {}, ' '.repeat(32769)), 413],
    [request('contact', contact, {}, JSON.stringify({ answers: contact, fax: 'bot' })), 400],
    [request('contact', { ...contact, form: 'other' }), 400],
    [request('contact', {}), 422],
  ])
    assert.equal((await submit(req, config, 'contact', fail)).status, status);
});

test('separate form IDs, published label keys, shared website key and same-key replay', async () => {
  for (const [kind, answers] of [
    ['contact', contact],
    ['book-a-demo', demo],
  ]) {
    const outgoing = [];
    const id = randomUUID();
    const transport = async (url, init) => {
      outgoing.push({ url, init });
      return Response.json(
        { received: true, id },
        outgoing.length === 1
          ? { status: 201 }
          : { status: 200, headers: { 'Idempotent-Replayed': 'true' } },
      );
    };
    for (let i = 0; i < 2; i++) {
      const result = await submit(
        request(kind, answers, { Cookie: 'ignored' }),
        config,
        kind,
        transport,
      );
      assert.equal(result.status, 200);
      assert.deepEqual(await result.json(), { received: true });
    }
    const { url, init } = outgoing[0];
    assert.equal(
      url,
      forms + '/api/v1/public/integrations/forms/' + config.forms[kind] + '/submissions',
    );
    assert.deepEqual(init.headers, {
      Authorization: 'Bearer ' + env.NITHLY_WEBSITE_API_KEY,
      'Content-Type': 'application/json',
      'Idempotency-Key': key,
    });
    assert.equal(init.credentials, 'omit');
    assert.equal(init.redirect, 'error');
    assert.equal(init.body, outgoing[1].init.body);
    const expected =
      kind === 'contact'
        ? {
            full_name: contact.name,
            email_address: contact.email,
            company_name: contact.company,
            topic: 'support',
            message: contact.message,
          }
        : {
            full_name: demo.name,
            work_email: demo.email,
            company_name: demo.company,
            website: demo.website,
            phone_number: demo.phone,
            'what_would_you_like_to_achieve?': demo.goal,
          };
    assert.deepEqual(JSON.parse(init.body).answers, expected);
  }
});

test('an optional visit reference is forwarded as attribution; anything else is dropped, never refused', async () => {
  const session = 'A1b2C3d4E5f6G7h8I9j0_-';
  const forwarded = async (attribution) => {
    let sent;
    const response = await submit(
      request(
        'contact',
        contact,
        {},
        JSON.stringify({
          answers: contact,
          fax: '',
          ...(attribution !== undefined && { attribution }),
        }),
      ),
      config,
      'contact',
      async (_url, init) => {
        sent = JSON.parse(init.body);
        return Response.json({ received: true, id: randomUUID() }, { status: 201 });
      },
    );
    assert.equal(response.status, 200);
    return sent;
  };
  assert.deepEqual((await forwarded({ session })).attribution, { session });
  for (const dropped of [
    undefined,
    null,
    'text',
    { session: 5 },
    { session: 'short' },
    { session: session + 'x' },
    { session, extra: true },
    { context: { utm: { source: 'test' } } },
  ]) {
    const sent = await forwarded(dropped);
    assert.equal(sent.attribution, undefined, JSON.stringify(dropped));
    assert.deepEqual(Object.keys(sent), ['answers']);
  }
  // Other keys are still refused.
  const other = request(
    'contact',
    contact,
    {},
    JSON.stringify({ answers: contact, fax: '', x: 1 }),
  );
  assert.equal((await submit(other, config, 'contact', () => assert.fail())).status, 400);
  const missing = request(
    'contact',
    contact,
    {},
    JSON.stringify({ fax: '', attribution: { session } }),
  );
  assert.equal((await submit(missing, config, 'contact', () => assert.fail())).status, 400);
});

test('only a valid stored or replayed receipt succeeds, and errors are redacted', async () => {
  for (const [status, body, expected] of [
    [201, { received: true }, 502],
    [201, { received: false, id: randomUUID() }, 502],
    [200, { received: true, id: randomUUID() }, 502],
    [401, {}, 503],
    [404, {}, 503],
    [409, {}, 503],
    [429, {}, 429],
    [422, { code: 'unknown_fields' }, 502],
    [500, {}, 502],
    [
      422,
      {
        code: 'validation_failed',
        fields: { email_address: 'invalid_email' },
      },
      422,
    ],
  ]) {
    const response = await submit(request('contact', contact), config, 'contact', async () =>
      Response.json(body, { status }),
    );
    assert.equal(response.status, expected);
    const payload = await response.json();
    assert.deepEqual(payload, expected === 422 ? { fields: { email: 'Check this answer.' } } : {});
  }
  const failed = await submit(request('contact', contact), config, 'contact', async () => {
    throw new DOMException('Timeout', 'TimeoutError');
  });
  assert.equal(failed.status, 502);
});
