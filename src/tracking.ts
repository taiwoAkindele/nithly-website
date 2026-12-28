/**
 * The documented Nithly tracker interface, used the way any business's site would use it:
 * `nithly('consent', …)` from our own consent banner, and `nithly('session')` when a form is sent.
 */
type Command = ((...args: unknown[]) => unknown) & { q?: unknown[][] };

declare global {
  interface Window {
    nithly?: Command;
  }
}

/** Calls the tracker, through its documented queue line when it hasn't loaded yet. */
export const nithly = (...args: unknown[]) => {
  if (!window.nithly) {
    const q: unknown[][] = [];
    window.nithly = Object.assign(
      (...queued: unknown[]) => {
        q.push(queued);
      },
      { q },
    );
  }
  return window.nithly(...args);
};

/**
 * The visit reference, when the visitor accepted analytics and the tracker has loaded. Read when
 * a form is sent and never waited for: the form works the same without it.
 */
export const visitReference = () => {
  if (typeof window.nithly !== 'function') return null;
  const reference = window.nithly('session');
  return typeof reference === 'string' && /^[A-Za-z0-9_-]{22}$/u.test(reference) ? reference : null;
};
