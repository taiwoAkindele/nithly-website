import { nithly } from './tracking';

type Choice = 'granted' | 'denied';

/** The visitor's analytics choice: a preference only, never personal data. */
const key = 'nithly-site:analytics';
const read = (): Choice | null => {
  try {
    const value = localStorage.getItem(key);
    return value === 'granted' || value === 'denied' ? value : null;
  } catch {
    return null;
  }
};
const save = (choice: Choice) => {
  try {
    localStorage.setItem(key, choice);
  } catch {
    // Storage blocked: the choice applies to this page only.
  }
};

/**
 * Our own consent banner, as any business would connect its consent tool: it tells the tracker
 * the visitor's choice on every page, and again whenever they change it.
 */
export const connectConsent = (banner: HTMLElement) => {
  const privacyControl = Reflect.get(navigator, 'globalPrivacyControl') === true;
  const accept = banner.querySelector<HTMLButtonElement>('[data-consent-choice="granted"]');
  const current = banner.querySelector<HTMLElement>('[data-consent-current]');
  const control = banner.querySelector<HTMLElement>('[data-consent-control]');
  const opener = document.querySelector<HTMLButtonElement>('[data-consent-open]');
  if (!accept || !current || !control) return;

  // Global Privacy Control counts as a refusal, whatever is chosen here.
  accept.hidden = privacyControl;
  control.hidden = !privacyControl;
  const describe = (choice: Choice | null) => {
    current.hidden = choice === null;
    current.textContent =
      choice === 'granted' ? 'You accepted analytics.' : 'You declined analytics.';
  };

  // No choice yet means no collection: the tracker waits, and is told nothing.
  const stored = read();
  if (privacyControl) nithly('consent', 'denied');
  else if (stored) nithly('consent', stored);
  describe(stored);
  if (!stored && !privacyControl) banner.hidden = false;

  // The banner is fixed at the foot of the screen: keep its height free at the end of the page
  // while it shows (a hidden banner measures 0).
  const reserve = () => {
    document.documentElement.style.setProperty('--consent-space', `${banner.offsetHeight}px`);
  };
  new ResizeObserver(reserve).observe(banner);

  let reopened = false;
  const close = () => {
    banner.hidden = true;
    if (reopened) opener?.focus();
    else document.getElementById('main')?.focus({ preventScroll: true });
    reopened = false;
  };
  for (const button of banner.querySelectorAll<HTMLButtonElement>('[data-consent-choice]')) {
    button.addEventListener('click', () => {
      const choice: Choice = button.dataset.consentChoice === 'granted' ? 'granted' : 'denied';
      save(choice);
      nithly('consent', choice);
      describe(choice);
      close();
    });
  }
  opener?.addEventListener('click', () => {
    reopened = true;
    banner.hidden = false;
    banner.querySelector<HTMLButtonElement>('button:not([hidden])')?.focus();
  });
  opener?.removeAttribute('hidden');
};
