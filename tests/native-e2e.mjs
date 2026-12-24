import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { request as httpRequest } from 'node:http';
import { writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { fields, topics } from '../src/forms/fields.ts';
import { handleForm, readConfig } from '../server/handler.ts';

const require = createRequire(new URL('../../nithly-web/package.json', import.meta.url));
const { chromium } = require('@playwright/test');
const site = 'http://127.0.0.1:4193';
const formsHost = 'http://forms.localhost:3100';
const api = 'http://localhost:3100/api/v1';
const project = 'nithly-website-check-24';
const dashboard = 'http://localhost:5180';
const env = { VITE_SITE_ORIGIN: site, NITHLY_INTAKE: 'test', NITHLY_FORMS_API_ORIGIN: formsHost };
const redact = (id) => '…' + id.slice(-6);
const check = (condition, message) => {
  if (!condition) throw new Error(message);
};

const docker = (...args) =>
  execFileSync('docker', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const seedWorkspace = () => {
  const name = project + '-api-e2e-1';
  const mongo = project + '-mongo-e2e-1';
  const ports = docker('port', name, '3000/tcp');
  check(ports === '127.0.0.1:3100', 'Wrong E2E API binding');
  check(
    docker('inspect', '--format', '{{.HostConfig.Tmpfs}}', mongo).includes('/data/db'),
    'Expected a disposable database',
  );
  const count = docker(
    'exec',
    mongo,
    'mongosh',
    '--quiet',
    '--eval',
    "db.getSiblingDB('nithly_marketing_test').organizations.countDocuments({})",
  );
  if (count === '1') {
    const data = JSON.parse(
      docker(
        'exec',
        mongo,
        'mongosh',
        '--quiet',
        '--eval',
        "const dbt=db.getSiblingDB('nithly_marketing_test'); const org=dbt.organizations.findOne({name:'Riverbend Studio'});const website=dbt.websites.findOne({orgId:org._id,name:'Lagos Shop'});print(JSON.stringify({orgId:org._id,websiteId:website._id,owner:{email:'owner@e2e.example.test'}}))",
      ),
    );
    const seed = docker('exec', name, 'cat', 'scripts/e2e-seed.mjs');
    const match = seed.match(/const password = '([^']+)'/);
    check(match && match[1].startsWith('synthetic '), 'Expected synthetic test account');
    return { ...data, password: match[1] };
  }
  check(count === '0', 'Use a fresh disposable E2E database. Existing workspace left intact.');
  return JSON.parse(docker('exec', name, 'node', 'scripts/e2e-seed.mjs').split('\n').at(-1));
};

let cookie;
const call = async (path, method = 'GET', body) => {
  const result = await fetch(api + path, {
    method,
    redirect: 'error',
    headers: {
      Origin: dashboard,
      'Content-Type': 'application/json',
      ...(cookie && { Cookie: cookie }),
    },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
  if (!result.ok)
    throw new Error(
      'Local dashboard API request failed (' +
        method +
        ' ' +
        path.split('/').at(-1) +
        ' ' +
        result.status +
        ')',
    );
  if (path === '/auth/password/sign-in') cookie = result.headers.get('set-cookie')?.split(';')[0];
  return result.json();
};

// Windows does not always resolve *.localhost. Connect to loopback with the actual
// public host of the isolated stack, exactly as the dashboard's API journey does.
const send = async (address, init) => {
  const url = new URL(address);
  check(
    url.origin === formsHost && url.pathname.startsWith('/api/v1/public/integrations/forms/'),
    'Wrong upstream',
  );
  check(!('Origin' in init.headers) && !('Cookie' in init.headers), 'Unexpected browser header');
  return new Promise((resolve, reject) => {
    const req = httpRequest(
      {
        hostname: '127.0.0.1',
        port: 3100,
        path: url.pathname,
        method: init.method,
        headers: { ...init.headers, Host: url.host },
        signal: init.signal,
      },
      (response) => {
        const chunks = [];
        response.on('data', (chunk) => chunks.push(chunk));
        response.on('end', () =>
          resolve(
            new Response(Buffer.concat(chunks), {
              status: response.statusCode,
              headers: response.headers,
            }),
          ),
        );
        response.on('error', reject);
      },
    );
    req.on('error', reject);
    req.end(init.body);
  });
};

const types = {
  text: 'short_text',
  url: 'short_text',
  textarea: 'long_text',
  email: 'email',
  tel: 'phone',
  select: 'single_choice',
};
const createForm = async (kind, org, websiteId) => {
  const name = (kind === 'contact' ? 'Contact us' : 'Book a demo') + ' ' + randomUUID().slice(0, 8);
  const draft = await call(org + '/forms', 'POST', { name, websiteId, operationId: randomUUID() });
  const path = org + '/forms/' + draft.id;
  const questions = fields[kind].map(({ name, label, type, required, limit }) => ({
    id: name === 'email' ? draft.draft.emailFieldId : 'new_' + name,
    type: types[type],
    label,
    required,
    ...(['text', 'textarea', 'url'].includes(type) && { maxLength: limit }),
    ...(type === 'select' && {
      options: topics.map((label, index) => ({ id: 'new_option' + index, label })),
    }),
  }));
  const saved = await call(path + '/draft', 'PUT', {
    draftRevision: draft.draftRevision,
    draft: {
      ...draft.draft,
      fields: questions,
      successMessage: 'Thank you.',
    },
  });
  const published = await call(path + '/publish', 'POST', { draftRevision: saved.draftRevision });
  check(
    published.website.id === websiteId && published.collection.ready && published.status === 'live',
    'Wrong website or form not ready',
  );
  const guide = published.apiGuide;
  check(
    guide.endpoint ===
      formsHost + '/api/v1/public/integrations/forms/' + published.publicId + '/submissions',
    'Wrong published endpoint',
  );
  const mapped = {};
  for (const field of fields[kind]) {
    const info = guide.fields.find((item) => item.label === field.label);
    const settings = published.draft.fields.find((item) => item.id === info.id);
    mapped[field.name] = {
      ...info,
      maxLength: settings.maxLength,
      minLength: settings.minLength,
      ...(info.options && {
        options: Object.fromEntries(info.options.map(({ id, label }) => [label, id])),
      }),
    };
  }
  const mapping = JSON.stringify({
    publicId: published.publicId,
    version: guide.version,
    consentWording: guide.consentWording,
    fields: mapped,
  });
  return {
    mapping,
    path,
    name,
    formId: published.id,
    publicId: published.publicId,
    version: guide.version,
  };
};

const exercise = async (browser, kind, form, workspace) => {
  const context = await browser.newContext({
    viewport: { width: kind === 'contact' ? 390 : 1440, height: 900 },
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  const statuses = [];
  const keys = [];
  const receipts = [];
  await page.route('**/*', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin !== site) return route.abort();
    if (url.pathname !== '/api/forms/' + kind) return route.continue();
    const request = new Request(req.url(), {
      method: req.method(),
      headers: req.headers(),
      body: req.postDataBuffer() ?? undefined,
    });
    if (req.method() === 'POST') keys.push(request.headers.get('idempotency-key'));
    const response = await handleForm(request, env, async (url, init) => {
      const result = await send(url, init);
      statuses.push(result.status);
      if (result.ok) receipts.push((await result.clone().json()).id);
      return result;
    });
    // Drop the first successful response after the real commit, then retry from the page.
    if (req.method() === 'POST' && keys.length === 1) return route.abort('failed');
    return route.fulfill({
      status: response.status,
      headers: Object.fromEntries(response.headers),
      body: await response.text(),
    });
  });
  await page.goto(site + '/' + kind);
  const button = page.locator('form button');
  await page.getByText('Test mode.', { exact: false }).waitFor({ timeout: 5000 });
  const values = {
    name: 'Adé Test',
    email: kind + '@example.test',
    company: 'Sample Studio',
    ...(kind === 'contact'
      ? { topic: 'Support', message: 'Synthetic support enquiry.' }
      : {
          website: 'https://example.test',
          phone: '+44 (20) 1234 5678',
          goal: 'Test the demo form.',
        }),
  };
  for (const [field, value] of Object.entries(values)) {
    const input = page.locator('#' + field);
    if (field === 'topic') await input.selectOption(value);
    else await input.fill(value);
  }
  await button.click();
  await page.locator('#status').filter({ hasText: 'couldn’t confirm' }).waitFor({ timeout: 15000 });
  check(
    (await page.locator('#name').inputValue()) === values.name,
    'Inputs lost after uncertain result',
  );
  await button.click();
  await page.locator('#receipt').waitFor({ timeout: 15000 });
  assert.deepEqual(statuses, [201, 200]);
  check(keys.length === 2 && keys[0] === keys[1] && receipts[0] === receipts[1], 'Replay mismatch');
  check((await context.cookies()).length === 0, 'Unexpected cookies');
  const list = await call(form.path + '/submissions?environment=development&status=accepted');
  check(
    list.total === 1 && list.items[0].id === receipts[0],
    'Expected just one matching response',
  );
  const detail = await call(form.path + '/submissions/' + receipts[0]);
  check(
    detail.formId === form.formId &&
      detail.version === form.version &&
      detail.source === 'api' &&
      detail.environment === 'development' &&
      detail.status === 'accepted',
    'Wrong form or response status',
  );
  check(
    detail.conversion === null && detail.consent === null && detail.notifications.length === 0,
    'Unexpected test side effects',
  );
  for (const field of fields[kind]) {
    const answer = detail.answers.find((item) => item.label === field.label);
    check(answer.values[0] === values[field.name], 'Incorrect field mapping: ' + field.name);
  }
  const live = await call(form.path + '/submissions?environment=production&status=accepted');
  check(live.total === 0, 'Test response reached production');
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: 'evidence/screenshots/' + kind + '-test-receipt.png',
    fullPage: true,
  });
  await context.close();
  return {
    kind,
    workspace: redact(workspace.orgId),
    website: redact(workspace.websiteId),
    form: redact(form.formId),
    publicForm: redact(form.publicId),
    version: detail.version,
    receipt: redact(detail.id),
    upstreamStatuses: statuses,
    source: detail.source,
    environment: detail.environment,
    accepted: list.total,
    production: live.total,
    verifiedFields: detail.answers.length,
    notifications: detail.notifications.length,
    conversion: detail.conversion,
    consent: detail.consent,
    sameKeyReplay: true,
  };
};

// Exercise the notification worker on the isolated replica set only. The browser
// intake remains in Test mode and no external mail provider is used.
const verifyNotification = async (form, key, owner) => {
  const mapping = JSON.parse(form.mapping);
  const values = {
    name: 'Synthetic Test',
    email: 'sample@example.test',
    company: 'Local sample',
    message: 'Private test message',
    goal: 'Private test goal',
  };
  const answers = Object.fromEntries(
    Object.entries(mapping.fields)
      .filter(([name]) => Object.hasOwn(values, name))
      .map(([name, field]) => [field.id, values[name]]),
  );
  const init = {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + key,
      'Idempotency-Key': randomUUID(),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ answers }),
    signal: AbortSignal.timeout(10000),
  };
  const url = formsHost + '/api/v1/public/integrations/forms/' + form.publicId + '/submissions';
  const result = await send(url, init);
  check(result.status === 201, 'Local notification intake failed');
  const { id } = await result.json();
  const replay = await send(url, init);
  check(
    replay.status === 200 && (await replay.json()).id === id,
    'Local notification replay failed',
  );
  const detailPath = form.path + '/submissions/' + id;
  let detail;
  for (let i = 0; i < 30; i++) {
    detail = await call(detailPath);
    if (detail.notifications[0]?.status === 'sent') break;
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  check(
    detail.conversion?.status === 'counted' &&
      detail.notifications.length === 1 &&
      detail.notifications[0].status === 'sent' &&
      detail.notifications[0].recipient.id === owner.id,
    'Wrong local notification result',
  );
  const mailpit = 'http://127.0.0.1:8026/api/v1';
  const query = encodeURIComponent('to:' + owner.email + ' subject:"' + form.name + '"');
  const inbox = await (await fetch(mailpit + '/search?query=' + query)).json();
  check(inbox.messages.length === 1, 'Expected one Mailpit notification');
  const mail = await (await fetch(mailpit + '/message/' + inbox.messages[0].ID)).json();
  for (const value of Object.values(values))
    check(
      !mail.Text.includes(value) && !mail.HTML.includes(value),
      'An answer appeared in the email',
    );
  return {
    form: redact(form.formId),
    receipt: redact(id),
    scope: 'local E2E only',
    conversion: 'counted',
    notifications: 1,
    mailpit: 1,
    answersInEmail: false,
  };
};

const run = async () => {
  const workspace = seedWorkspace();
  const { orgId, websiteId } = workspace;
  await call('/auth/password/sign-in', 'POST', {
    email: workspace.owner.email,
    password: workspace.password,
  });
  check(cookie, 'No local session');
  const org = '/organizations/' + orgId;
  const account = await call('/account/profile');
  const contact = await createForm('contact', org, websiteId);
  const demo = await createForm('book-a-demo', org, websiteId);
  const key = await call(org + '/websites/' + websiteId + '/api-keys', 'POST', {
    name: 'Website test',
    environment: 'development',
  });
  Object.assign(env, {
    NITHLY_CONTACT_FORM: contact.mapping,
    NITHLY_DEMO_FORM: demo.mapping,
    NITHLY_CONTACT_FORM_API_KEY: key.secret,
    NITHLY_DEMO_FORM_API_KEY: key.secret,
  });
  check(readConfig(env), 'Invalid published mapping');
  const browser = await chromium.launch({
    executablePath: process.env.NITHLY_BROWSER_PATH,
    args: ['--disable-background-networking'],
  });
  try {
    const evidence = [];
    for (const [kind, form] of [
      ['contact', contact],
      ['book-a-demo', demo],
    ]) {
      const result = await exercise(browser, kind, form, workspace);
      evidence.push(result);
      console.log(JSON.stringify(result));
    }
    const notificationKey = await call(org + '/websites/' + websiteId + '/api-keys', 'POST', {
      name: 'Local Mailpit test',
      environment: 'production',
    });
    const notifications = [];
    for (const form of [contact, demo]) {
      const result = await verifyNotification(form, notificationKey.secret, account);
      notifications.push(result);
      console.log(JSON.stringify(result));
    }
    writeFileSync(
      'evidence/native.json',
      JSON.stringify(
        { target: 'Disposable local Nithly E2E stack', forms: evidence, notifications },
        null,
        2,
      ),
    );
  } finally {
    await browser.close();
  }
};
run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
