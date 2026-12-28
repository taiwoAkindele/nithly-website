import assert from 'node:assert/strict';
import { test } from 'node:test';
import { randomUUID } from 'node:crypto';
import { fields, topics, checkFields } from '../src/forms/fields.ts';
import { handleForm, readConfig, submit } from '../server/handler.ts';

// This harness uses reserved origins, random in-memory identifiers and an injected transport.
const site = 'https://preview.example.test';
const forms = 'https://forms.example.test';
const key = randomUUID();
const input = { name: 'Adé O’Neil', email: 'ada@example.test', company: 'Design Co' };
const contact = { ...input, topic: 'Support', message: 'Please help.' };
const demo = {
  ...input,
  website: 'https://example.test',
  phone: '+44 (20) 1234 5678',
  goal: 'Collect more enquiries.',
};

const mapping = (kind, prefix) => {
  const types = {
    text: 'short_text',
    url: 'short_text',
    textarea: 'long_text',
    email: 'email',
    tel: 'phone',
    select: 'single_choice',
  };
  return JSON.stringify({
    version: 1,
    publicId: prefix.repeat(22),
    consentWording: null,
    fields: Object.fromEntries(
      fields[kind].map(({ name, label, required, type, limit }, i) => [
        name,
        {
          id: 'fld_' + prefix.repeat(15) + i,
          label,
          required,
          type: types[type],
          maxLength: limit,
          ...(type === 'select' && {
            options: Object.fromEntries(
              topics.map((topic, j) => [topic, 'opt_' + prefix.repeat(15) + j]),
            ),
          }),
        },
      ]),
    ),
  });
};
const env = {
  VITE_SITE_ORIGIN: site,
  NITHLY_FORMS_API_ORIGIN: forms,
  VERCEL_ENV: 'preview',
  NITHLY_RATE_LIMIT_READY: 'true',
  NITHLY_CONTACT_FORM: mapping('contact', 'a'),
  NITHLY_DEMO_FORM: mapping('book-a-demo', 'b'),
  NITHLY_CONTACT_FORM_API_KEY: 'nk_test_' + 'c'.repeat(43),
  NITHLY_DEMO_FORM_API_KEY: 'nk_test_' + 'd'.repeat(43),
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

test('Test keys enable both forms on staging under either Vercel deployment label', async () => {
  for (const VERCEL_ENV of ['preview', 'production']) {
    for (const kind of ['contact', 'book-a-demo']) {
      const response = await handleForm(new Request(site + '/api/forms/' + kind), {
        ...env,
        VERCEL_ENV,
      });
      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), { ready: true, test: true });
    }
  }
});

test('the draft site rejects Live keys even with the approved production origins', async () => {
  const production = {
    ...env,
    VERCEL_ENV: 'production',
    NITHLY_LIVE_SITE_ORIGIN: site,
    NITHLY_LIVE_FORMS_ORIGIN: forms,
    NITHLY_CONTACT_FORM_API_KEY: 'nk_live_' + 'c'.repeat(43),
    NITHLY_DEMO_FORM_API_KEY: 'nk_live_' + 'd'.repeat(43),
  };
  const response = await handleForm(new Request(site + '/api/forms/book-a-demo'), production);
  assert.deepEqual(await response.json(), { ready: false, test: false });
  assert.equal((await handleForm(request('book-a-demo', demo), production)).status, 503);
});

test('only a single route parameter matching the form path is accepted', async () => {
  for (const kind of ['contact', 'book-a-demo']) {
    const path = site + '/api/forms/' + kind;
    const query = '?kind=' + kind;
    const response = await handleForm(new Request(path + query), env);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ready: true, test: true });

    const post = new Request(path + query, { method: 'POST' });
    assert.equal((await handleForm(post, { ...env, NITHLY_CONTACT_FORM_API_KEY: '' })).status, 503);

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
    { NITHLY_CONTACT_FORM: '' },
    { NITHLY_DEMO_FORM: env.NITHLY_CONTACT_FORM },
    { NITHLY_CONTACT_FORM_API_KEY: undefined },
    { NITHLY_DEMO_FORM_API_KEY: undefined },
    { NITHLY_CONTACT_FORM_API_KEY: 'nk_test_invalid' },
    { NITHLY_CONTACT_FORM_API_KEY: 'nk_live_' + 'e'.repeat(43) },
    { NITHLY_RATE_LIMIT_READY: 'false' },
    { NITHLY_FORMS_API_ORIGIN: 'http://forms.example.test' },
    { NITHLY_FORMS_API_ORIGIN: site },
    { NITHLY_LIVE_SITE_ORIGIN: site },
    { NITHLY_LIVE_FORMS_ORIGIN: forms },
    { NITHLY_DEMO_FORM_API_KEY: 'nk_live_' + 'e'.repeat(43) },
    { NITHLY_CONTACT_FORM: env.NITHLY_CONTACT_FORM.replace('Support', 'Sales') },
    { NITHLY_DEMO_FORM: env.NITHLY_DEMO_FORM.replace('short_text', 'long_text') },
    {
      NITHLY_CONTACT_FORM: env.NITHLY_CONTACT_FORM.replace(
        '"consentWording":null',
        '"consentWording":"Subscribe"',
      ),
    },
  ])
    assert.equal(readConfig({ ...env, ...override }), null);
});

test('availability diagnostics identify failed checks without exposing configuration', async (t) => {
  const warnings = t.mock.method(console, 'warn', () => {});
  const url = site + '/api/forms/book-a-demo';
  const cases = [
    [{ VITE_SITE_ORIGIN: undefined }, ['missing_site_origin']],
    [{ VITE_SITE_ORIGIN: site + '/' }, ['invalid_site_origin']],
    [{ NITHLY_FORMS_API_ORIGIN: '' }, ['missing_forms_origin']],
    [{ NITHLY_FORMS_API_ORIGIN: forms + '/' }, ['invalid_forms_origin']],
    [{ NITHLY_FORMS_API_ORIGIN: site }, ['forms_origin_conflict']],
    [{ VITE_DASHBOARD_ORIGIN: forms }, ['forms_origin_conflict']],
    [{ NITHLY_RATE_LIMIT_READY: undefined }, ['rate_limit_not_ready']],
    [{ VERCEL_ENV: undefined }, ['unsupported_deployment']],
    [{ NITHLY_LIVE_SITE_ORIGIN: site }, ['site_origin_mode_mismatch']],
    [{ NITHLY_LIVE_FORMS_ORIGIN: forms }, ['forms_origin_mode_mismatch']],
    [{ NITHLY_CONTACT_FORM_API_KEY: 'invalid' }, ['contact:invalid_key']],
    [{ NITHLY_DEMO_FORM_API_KEY: 'nk_live_' + 'a'.repeat(43) }, ['book-a-demo:key_mode_mismatch']],
    [{ NITHLY_CONTACT_FORM: 'invalid' }, ['contact:invalid_mapping_json']],
    [{ NITHLY_DEMO_FORM: '{}' }, ['book-a-demo:invalid_mapping']],
    [
      { NITHLY_DEMO_FORM: env.NITHLY_DEMO_FORM.replace('Work email', 'Private label') },
      ['book-a-demo:invalid_field:email'],
    ],
    [
      { NITHLY_CONTACT_FORM: env.NITHLY_CONTACT_FORM.replace('Support', 'Private label') },
      ['contact:invalid_topic_options'],
    ],
    [
      { NITHLY_DEMO_FORM: env.NITHLY_DEMO_FORM.replace('b'.repeat(22), 'a'.repeat(22)) },
      ['duplicate_form_id'],
    ],
    [
      { NITHLY_DEMO_FORM: env.NITHLY_DEMO_FORM.replace('b'.repeat(15) + '1', 'b'.repeat(15) + '0') },
      ['book-a-demo:duplicate_mapping_ids'],
    ],
    [
      {
        NITHLY_CONTACT_FORM_API_KEY: 'nk_live_' + 'c'.repeat(43),
        NITHLY_DEMO_FORM_API_KEY: 'nk_live_' + 'd'.repeat(43),
      },
      [
        'live_blocked_in_draft',
        'live_requires_production',
        'site_origin_mode_mismatch',
        'forms_origin_mode_mismatch',
      ],
    ],
    [
      { NITHLY_CONTACT_FORM_API_KEY: '', NITHLY_DEMO_FORM: '' },
      ['contact:missing_key', 'book-a-demo:missing_mapping'],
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
  assert.deepEqual(await other.json(), { ready: false, test: true });
  assert.deepEqual(warnings.mock.calls[0].arguments, [
    JSON.stringify({
      event: 'form_unavailable',
      form: 'contact',
      issues: ['request_origin_mismatch'],
    }),
  ]);
  warnings.mock.resetCalls();
  await handleForm(new Request(url), env);
  await handleForm(request('contact', contact), { ...env, NITHLY_CONTACT_FORM: '' });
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

test('separate routing, published IDs, no dashboard credentials, and same-key replay', async () => {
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
    const binding = config.forms[kind];
    const { url, init } = outgoing[0];
    assert.equal(
      url,
      forms + '/api/v1/public/integrations/forms/' + binding.publicId + '/submissions',
    );
    assert.deepEqual(init.headers, {
      Authorization: 'Bearer ' + binding.key,
      'Content-Type': 'application/json',
      'Idempotency-Key': key,
    });
    assert.equal(init.credentials, 'omit');
    assert.equal(init.redirect, 'error');
    assert.equal(init.body, outgoing[1].init.body);
    assert.deepEqual(
      JSON.parse(init.body).answers,
      Object.fromEntries(
        Object.entries(answers).map(([field, value]) => [
          binding.fieldIds[field],
          field === 'topic' ? binding.options[value] : value,
        ]),
      ),
    );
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
        fields: { [config.forms.contact.fieldIds.email]: 'invalid_email' },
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
