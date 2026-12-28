import { checkFields, fields, isRecord, topics, type Kind } from '../src/forms/fields.ts';
import { draft } from '../src/forms/approval.ts';

type Environment = Record<string, string | undefined>;
type Binding = {
  publicId: string;
  version: number;
  key: string;
  fieldIds: Record<string, string>;
  options: Record<string, string>;
};

const identifier = /^[a-zA-Z0-9_-]{22}$/u;
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/iu;
const httpsOrigin = (value: string | undefined) =>
  value && URL.canParse(value) && new URL(value).origin === value && value.startsWith('https://');

const binding = (
  kind: Kind,
  raw: string | undefined,
  key: string | undefined,
  live: boolean,
): Binding | null => {
  if (
    !raw ||
    !key ||
    !new RegExp('^nk_' + (live ? 'live' : 'test') + '_[A-Za-z0-9_-]{43}$').test(key)
  )
    return null;
  const config: unknown = JSON.parse(raw);
  if (
    !isRecord(config) ||
    typeof config.publicId !== 'string' ||
    !identifier.test(config.publicId) ||
    typeof config.version !== 'number' ||
    !Number.isSafeInteger(config.version) ||
    config.version < 1 ||
    config.consentWording !== null ||
    !isRecord(config.fields) ||
    Object.keys(config.fields).length !== fields[kind].length
  )
    return null;

  const fieldIds: Record<string, string> = {};
  const options: Record<string, string> = {};
  for (const field of fields[kind]) {
    const mapped = config.fields[field.name];
    const types = {
      text: 'short_text',
      url: 'short_text',
      textarea: 'long_text',
      email: 'email',
      tel: 'phone',
      select: 'single_choice',
    };
    if (
      !isRecord(mapped) ||
      typeof mapped.id !== 'string' ||
      !/^fld_[a-zA-Z0-9_-]{16}$/u.test(mapped.id) ||
      mapped.label !== field.label ||
      mapped.required !== field.required ||
      mapped.type !== types[field.type] ||
      mapped.minLength !== undefined ||
      (['text', 'url', 'textarea'].includes(field.type) && mapped.maxLength !== field.limit)
    )
      return null;
    fieldIds[field.name] = mapped.id;
    if (field.type !== 'select') continue;
    if (!isRecord(mapped.options) || Object.keys(mapped.options).length !== topics.length)
      return null;
    for (const topic of topics) {
      const option = mapped.options[topic];
      if (typeof option !== 'string' || !/^opt_[a-zA-Z0-9_-]{16}$/u.test(option)) return null;
      options[topic] = option;
    }
  }
  if (
    new Set(Object.values(fieldIds)).size !== fields[kind].length ||
    new Set(Object.values(options)).size !== Object.keys(options).length
  )
    return null;
  return { publicId: config.publicId, version: config.version, key, fieldIds, options };
};

export const readConfig = (env: Environment) => {
  const site = env.VITE_SITE_ORIGIN;
  const origin = env.NITHLY_FORMS_API_ORIGIN;
  // Both bindings must validate against the same key type.
  const live = env.NITHLY_CONTACT_FORM_API_KEY?.startsWith('nk_live_') === true;
  const local =
    !env.VERCEL_ENV &&
    !live &&
    Boolean(site && /^http:\/\/127\.0\.0\.1:\d+$/u.test(site)) &&
    Boolean(origin && /^http:\/\/forms\.localhost:\d+$/u.test(origin));
  if (
    !site ||
    !origin ||
    (!local && (!httpsOrigin(site) || !httpsOrigin(origin))) ||
    origin === site ||
    origin === env.VITE_DASHBOARD_ORIGIN ||
    (!local && env.NITHLY_RATE_LIMIT_READY !== 'true') ||
    (!local && env.VERCEL_ENV !== 'preview' && env.VERCEL_ENV !== 'production') ||
    (live && draft) ||
    (live && (env.VERCEL_ENV !== 'production' || site !== env.NITHLY_LIVE_SITE_ORIGIN)) ||
    (!live && (site === env.NITHLY_LIVE_SITE_ORIGIN || origin === env.NITHLY_LIVE_FORMS_ORIGIN)) ||
    (live && origin !== env.NITHLY_LIVE_FORMS_ORIGIN)
  )
    return null;
  try {
    const contact = binding(
      'contact',
      env.NITHLY_CONTACT_FORM,
      env.NITHLY_CONTACT_FORM_API_KEY,
      live,
    );
    const demo = binding('book-a-demo', env.NITHLY_DEMO_FORM, env.NITHLY_DEMO_FORM_API_KEY, live);
    if (!contact || !demo || contact.publicId === demo.publicId) return null;
    return { site, origin, test: !live, forms: { contact, 'book-a-demo': demo } };
  } catch {
    return null;
  }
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
  const form = config.forms[kind];
  const answers = Object.fromEntries(
    Object.entries(checked.values).map(([name, value]) => [
      form.fieldIds[name],
      name === 'topic' ? form.options[value] : value,
    ]),
  );
  const session = visitSession(input.attribution);
  const started = Date.now();
  let status = 502;
  try {
    const result = await send(
      config.origin + '/api/v1/public/integrations/forms/' + form.publicId + '/submissions',
      {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + form.key,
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
      const mapped = Object.entries(form.fieldIds).filter(([, id]) => Object.hasOwn(errors, id));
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
  const config = readConfig(env);
  if (request.method === 'GET')
    return respond(200, {
      ready: Boolean(config && url.origin === config.site),
      test: config?.test === true,
    });
  if (!config || url.origin !== config.site) return respond(503, { ready: false });
  return submit(request, config, kind, send);
};
