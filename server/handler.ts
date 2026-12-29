import { checkFields, fields, isRecord, type Kind } from '../src/forms/fields.ts';
import { draft } from '../src/forms/approval.ts';

type Environment = Record<string, string | undefined>;

const identifier = /^[a-zA-Z0-9_-]{22}$/u;
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/iu;
const httpsOrigin = (value: string | undefined) => {
  if (!value || !URL.canParse(value)) return null;
  const url = new URL(value);
  return url.protocol === 'https:' && url.origin === value ? url : null;
};

const submissionKey = (label: string) => label.trim().toLowerCase().replace(/\s+/gu, '_');

export const readConfig = (env: Environment, issues: string[] = []) => {
  const site = env.VITE_SITE_ORIGIN;
  const origin = env.NITHLY_FORMS_API_ORIGIN;
  const siteUrl = httpsOrigin(site);
  const formsUrl = httpsOrigin(origin);
  const key = env.NITHLY_WEBSITE_API_KEY;
  const legacyTest = !!key && /^nk_test_[A-Za-z0-9_-]{43}$/u.test(key);
  const legacyLive = !!key && /^nk_live_[A-Za-z0-9_-]{43}$/u.test(key);
  const websiteKey = !!key && /^nk_[A-Za-z0-9_-]{43}$/u.test(key);
  const local =
    !env.VERCEL_ENV &&
    !legacyLive &&
    Boolean(site && /^http:\/\/127\.0\.0\.1:\d+$/u.test(site)) &&
    Boolean(origin && /^http:\/\/forms\.localhost:\d+$/u.test(origin));
  if (!site) issues.push('missing_site_origin');
  else if (!local && !siteUrl) issues.push('invalid_site_origin');
  if (!origin) issues.push('missing_forms_origin');
  else if (!local && !formsUrl) issues.push('invalid_forms_origin');
  if (origin && (origin === site || origin === env.VITE_DASHBOARD_ORIGIN))
    issues.push('forms_origin_conflict');
  if (!local && env.NITHLY_RATE_LIMIT_READY !== 'true') issues.push('rate_limit_not_ready');
  if (!local && env.VERCEL_ENV !== 'preview' && env.VERCEL_ENV !== 'production')
    issues.push('unsupported_deployment');
  const productionSite = site && site === env.NITHLY_LIVE_SITE_ORIGIN;
  const productionForms = origin && origin === env.NITHLY_LIVE_FORMS_ORIGIN;
  // Validate the configured pair. Requests always use the configured Forms origin.
  const stagingPair =
    siteUrl?.hostname.startsWith('staging.') && formsUrl?.host === 'forms.' + siteUrl.host;
  const staging = websiteKey && (local || stagingPair === true);
  if (staging || legacyTest) {
    if (productionSite) issues.push('site_origin_mode_mismatch');
    if (productionForms) issues.push('forms_origin_mode_mismatch');
  } else if ((websiteKey || legacyLive) && siteUrl && formsUrl) {
    if (draft) issues.push('live_blocked_in_draft');
    if (env.VERCEL_ENV !== 'production') issues.push('live_requires_production');
    if (site && !productionSite) issues.push('site_origin_mode_mismatch');
    if (origin && !productionForms) issues.push('forms_origin_mode_mismatch');
  }

  const contact = env.NITHLY_CONTACT_FORM_ID;
  const demo = env.NITHLY_DEMO_FORM_ID;
  if (!key) issues.push('missing_website_key');
  else if (!websiteKey && !legacyTest && !legacyLive) issues.push('invalid_website_key');
  if (!contact) issues.push('contact:missing_form_id');
  else if (!identifier.test(contact)) issues.push('contact:invalid_form_id');
  if (!demo) issues.push('book-a-demo:missing_form_id');
  else if (!identifier.test(demo)) issues.push('book-a-demo:invalid_form_id');
  if (contact && contact === demo) issues.push('duplicate_form_id');
  if (issues.length || !site || !origin || !key || !contact || !demo) return null;
  return { site, origin, test: legacyTest, staging, key, forms: { contact, 'book-a-demo': demo } };
};

/**
 * The optional analytics visit reference from the page, forwarded as `attribution.session`. Anything
 * else is dropped: attribution never stops a submission.
 */
const visitSession = (attribution: unknown) =>
  isRecord(attribution) &&
  Object.keys(attribution).length === 1 &&
  typeof attribution.session === 'string' &&
  /^[A-Za-z0-9_-]{22}$/u.test(attribution.session)
    ? attribution.session
    : null;

const respond = (status: number, body: object = {}) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

const readBody = async (request: Request) => {
  const limit = 32 * 1024;
  if (Number(request.headers.get('content-length')) > limit) return null;
  const reader = request.body?.getReader();
  if (!reader) return undefined;
  let size = 0;
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let body = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      return null;
    }
    body += decoder.decode(value, { stream: true });
  }
  const input: unknown = JSON.parse(body + decoder.decode());
  return input;
};

export const submit = async (
  request: Request,
  config: NonNullable<ReturnType<typeof readConfig>>,
  kind: Kind,
  send = fetch,
) => {
  if (
    request.headers.get('origin') !== config.site ||
    request.headers.get('sec-fetch-site') === 'cross-site'
  )
    return respond(403);
  if (
    request.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json'
  )
    return respond(415);
  const key = request.headers.get('idempotency-key');
  if (!key || !uuid.test(key)) return respond(422);
  const input = await readBody(request).catch(() => undefined);
  if (input === null) return respond(413);
  if (
    !isRecord(input) ||
    input.fax !== '' ||
    !Object.hasOwn(input, 'answers') ||
    !Object.keys(input).every((name) => ['answers', 'fax', 'attribution'].includes(name))
  )
    return respond(400);
  const checked = checkFields(kind, input.answers);
  if (!checked) return respond(400);
  if (Object.keys(checked.errors).length) return respond(422, { fields: checked.errors });
  const fieldKeys = fields[kind].map(({ name, label }) => [name, submissionKey(label)] as const);
  const answers = Object.fromEntries(
    fieldKeys.flatMap(([name, fieldKey]) => {
      const value = checked.values[name];
      if (value === undefined) return [];
      return [[fieldKey, name === 'topic' ? submissionKey(value) : value]];
    }),
  );
  const session = visitSession(input.attribution);
  const started = Date.now();
  let status = 502;
  try {
    const result = await send(
      config.origin + '/api/v1/public/integrations/forms/' + config.forms[kind] + '/submissions',
      {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + config.key,
          'Idempotency-Key': key,
          'Content-Type': 'application/json',
        },
        redirect: 'error',
        credentials: 'omit',
        signal: AbortSignal.timeout(10000),
        body: JSON.stringify({ answers, ...(session && { attribution: { session } }) }),
      },
    );
    status = result.status;
    if (status === 429) return respond(429);
    if ([401, 403, 404, 409].includes(status)) return respond(503);
    const receipt: unknown = await result.json();
    if (
      status === 422 &&
      isRecord(receipt) &&
      receipt.code === 'validation_failed' &&
      isRecord(receipt.fields)
    ) {
      const errors = receipt.fields;
      const mapped = fieldKeys.filter(([, fieldKey]) => Object.hasOwn(errors, fieldKey));
      if (mapped.length)
        return respond(422, {
          fields: Object.fromEntries(mapped.map(([name]) => [name, 'Check this answer.'])),
        });
    }
    if (
      (status === 201 ||
        (status === 200 && result.headers.get('Idempotent-Replayed') === 'true')) &&
      isRecord(receipt) &&
      Object.keys(receipt).length === 2 &&
      receipt.received === true &&
      typeof receipt.id === 'string' &&
      uuid.test(receipt.id)
    ) {
      return respond(200, { received: true });
    }
    return respond(502);
  } catch {
    return respond(502);
  } finally {
    console.info(JSON.stringify({ form: kind, status, elapsedMs: Date.now() - started }));
  }
};

export const handleForm = async (request: Request, env: Environment, send = fetch) => {
  const url = new URL(request.url);
  const kind = url.pathname.split('/')[3];
  // Vercel can forward the [kind] route parameter in the query string.
  const validQuery = !url.search || url.search === '?kind=' + kind;
  if (
    (kind !== 'contact' && kind !== 'book-a-demo') ||
    url.pathname !== '/api/forms/' + kind ||
    !validQuery
  )
    return respond(404);
  if (request.method !== 'POST' && request.method !== 'GET') return respond(405);
  const issues: string[] = [];
  const config = readConfig(env, issues);
  if (request.method === 'GET') {
    const ready = Boolean(config && url.origin === config.site);
    if (config && !ready) issues.push('request_origin_mismatch');
    if (issues.length)
      console.warn(JSON.stringify({ event: 'form_unavailable', form: kind, issues }));
    return respond(200, {
      ready,
      test: config?.test === true,
      ...(ready && config?.staging && { staging: true }),
    });
  }
  if (!config || url.origin !== config.site) return respond(503, { ready: false });
  return submit(request, config, kind, send);
};
