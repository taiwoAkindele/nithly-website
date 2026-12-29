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
const env = { VITE_SITE_ORIGIN: site, NITHLY_FORMS_API_ORIGIN: formsHost };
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
  return {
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
  await page.waitForFunction(() => !document.querySelector('form button').disabled);
  check((await page.locator('form .draft-banner').count()) === 0, 'Unexpected test banner');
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
  const list = await call(form.path + '/submissions?environment=production&status=accepted');
  check(
    list.total === 1 && list.items[0].id === receipts[0],
    'Expected just one matching response',
  );
  const detailPath = form.path + '/submissions/' + receipts[0];
  let detail;
  for (let i = 0; i < 30; i++) {
    detail = await call(detailPath);
    if (detail.notifications[0]?.status === 'sent') break;
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  check(
    detail.formId === form.formId &&
      detail.version === form.version &&
      detail.source === 'api' &&
      detail.environment === 'production' &&
      detail.status === 'accepted' &&
      detail.conversion?.status === 'counted' &&
      detail.consent === null &&
      detail.notifications.length === 1 &&
      detail.notifications[0].status === 'sent' &&
      detail.notifications[0].recipient.id === workspace.owner.id,
    'Expected one counted conversion and one team notification',
  );
  for (const field of fields[kind]) {
    const answer = detail.answers.find((item) => item.label === field.label);
    check(answer.values[0] === values[field.name], 'Incorrect field mapping: ' + field.name);
  }
  const development = await call(
    form.path + '/submissions?environment=development&status=accepted',
  );
  check(development.total === 0, 'Unexpected development response');
  await verifyNotification(form, workspace.owner, values);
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
    production: list.total,
    verifiedFields: detail.answers.length,
    notifications: detail.notifications.length,
    conversion: detail.conversion,
    consent: detail.consent,
    sameKeyReplay: true,
  };
};

// Check the email from the same browser submission in the isolated local inbox.
const verifyNotification = async (form, owner, values) => {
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
  check(account.email === workspace.owner.email, 'Unexpected synthetic account');
  workspace.owner = account;
  const contact = await createForm('contact', org, websiteId);
  const demo = await createForm('book-a-demo', org, websiteId);
  const key = await call(org + '/websites/' + websiteId + '/api-keys', 'POST', {
    name: 'Website test',
  });
  Object.assign(env, {
    NITHLY_CONTACT_FORM_ID: contact.publicId,
    NITHLY_DEMO_FORM_ID: demo.publicId,
    NITHLY_WEBSITE_API_KEY: key.secret,
  });
  check(readConfig(env), 'Invalid form configuration');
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
    const notifications = evidence.map(({ form, receipt }) => ({
      form,
      receipt,
      scope: 'local E2E only',
      conversion: 'counted',
      notifications: 1,
      mailpit: 1,
      answersInEmail: false,
    }));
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
