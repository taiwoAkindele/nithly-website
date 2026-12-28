import { visitReference } from '../tracking';
import { checkFields, fields, isRecord } from './fields';

export const connectForm = async (form: HTMLFormElement) => {
  const kind = form.dataset.kind;
  if (kind !== 'contact' && kind !== 'book-a-demo') return;
  const fieldset = form.querySelector('fieldset');
  const button = form.querySelector('button');
  const status = form.querySelector<HTMLElement>('#status');
  const summary = form.querySelector<HTMLElement>('#errors');
  const receipt = document.getElementById('receipt');
  if (!fieldset || !button || !status || !summary || !receipt) return;

  const request = (init: RequestInit) =>
    fetch(form.action, {
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
      ...init,
    });
  const unavailable = 'This form is temporarily unavailable. Please try again later.';
  const uncertain = 'We couldn’t confirm your request. Please try again.';
  const displayErrors = (errors: Record<string, string>) => {
    summary.replaceChildren();
    for (const field of fields[kind]) {
      const input = document.getElementById(field.name);
      const message = document.getElementById(field.name + '-error');
      if (!input || !message) continue;
      const error = errors[field.name];
      message.textContent = error ?? '';
      input.setAttribute('aria-invalid', error ? 'true' : 'false');
      if (error) {
        const link = document.createElement('a');
        link.href = '#' + field.name;
        link.textContent = field.label + ' — ' + error;
        summary.append(link);
      }
    }
    summary.hidden = !summary.childElementCount;
    if (!summary.hidden) summary.focus();
  };

  let operation: { key: string; fingerprint: string; body: string; started: number } | undefined;
  let pending = false;
  let testing = false;
  const label = button.querySelector('span');
  if (!label) return;
  const initial = label.textContent;
  const retryWindow = 7 * 86400000;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (pending || fieldset.disabled) return;
    const data = Object.fromEntries(new FormData(form));
    const { fax, ...answers } = data;
    const checked = checkFields(kind, answers);
    if (!checked) return;
    displayErrors(checked.errors);
    if (!summary.hidden) return;
    const fingerprint = JSON.stringify({ answers: checked.values, fax });
    if (operation && Date.now() - operation.started >= retryWindow) {
      status.textContent =
        'The retry period has ended. Please check with our team before sending another request.';
      status.focus();
      return;
    }
    if (operation && operation.fingerprint !== fingerprint) {
      status.textContent =
        'An earlier request may have been received. Restore the original answers to retry within seven days.';
      status.focus();
      return;
    }
    // The visit reference is read once, so a retry sends exactly the same request.
    const session = operation ? null : visitReference();
    const current = operation ?? {
      key: crypto.randomUUID(),
      fingerprint,
      body: JSON.stringify({
        answers: checked.values,
        fax,
        ...(session && { attribution: { session } }),
      }),
      started: Date.now(),
    };
    operation = current;
    pending = true;
    fieldset.disabled = true;
    status.textContent = kind === 'contact' ? 'Sending…' : 'Requesting demo…';
    label.textContent = status.textContent;
    try {
      const result = await request({
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': current.key,
        },
        body: current.body,
      });
      const payload: unknown = await result.json();
      if (!isRecord(payload)) throw new Error();
      if (result.status === 200 && Object.keys(payload).length === 1 && payload.received === true) {
        operation = undefined;
        form.reset();
        form.hidden = true;
        if (testing) {
          const note = receipt.querySelector('p');
          if (note) note.textContent = 'This response was saved in Test. No team email was sent.';
        }
        receipt.hidden = false;
        receipt.focus({ preventScroll: true });
        receipt.scrollIntoView({ block: 'nearest' });
        return;
      }
      if (result.status === 422 && isRecord(payload.fields)) {
        operation = undefined;
        const messages: Record<string, string> = {};
        for (const { name } of fields[kind]) {
          if (typeof payload.fields[name] === 'string') messages[name] = 'Check this answer.';
        }
        displayErrors(messages);
        status.textContent = summary.hidden ? unavailable : '';
      } else if (result.status === 429) {
        status.textContent = 'Too many requests. Please wait before trying again.';
      } else {
        status.textContent =
          result.status === 502 || result.status === 504 ? uncertain : unavailable;
      }
    } catch {
      status.textContent = uncertain;
    } finally {
      pending = false;
      fieldset.disabled = false;
      label.textContent = initial;
      if (!form.hidden && summary.hidden) status.focus();
    }
  });
  try {
    const response = await request({ method: 'GET' });
    const info: unknown = await response.json();
    if (response.ok && isRecord(info) && info.ready === true) {
      testing = info.test === true;
      if (testing) {
        const notice = document.createElement('p');
        notice.className = 'draft-banner';
        notice.textContent = 'Test mode. Use synthetic details only. No team email will be sent.';
        form.prepend(notice);
      }
      fieldset.disabled = false;
      button.disabled = false;
      status.textContent = '';
    } else if (
      !isRecord(info) ||
      info.ready !== false ||
      status.textContent === 'Checking availability…'
    ) {
      status.textContent = unavailable;
    }
  } catch {
    status.textContent = unavailable;
  }
};
