import { draft } from './forms/approval';
import { readTrackingCode } from './tracking-code';
export { draft };

const origin = (name: string, value: string | undefined, fallback: string) => {
  const input = value || fallback;
  const url = URL.canParse(input) ? new URL(input) : null;
  if (
    !url ||
    url.origin !== input ||
    (url.protocol !== 'https:' &&
      !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname)))
  ) {
    throw new Error(`${name} must be an HTTPS origin or a local development address.`);
  }
  return url.origin;
};

export const siteOrigin = origin(
  'VITE_SITE_ORIGIN',
  import.meta.env.VITE_SITE_ORIGIN,
  'http://localhost:5173',
);
export const dashboardOrigin = origin(
  'VITE_DASHBOARD_ORIGIN',
  import.meta.env.VITE_DASHBOARD_ORIGIN,
  'https://app.staging.nithly.com',
);
export const signup = import.meta.env.VITE_SIGNUP_ENABLED === 'true';
export const analytics = readTrackingCode(import.meta.env.VITE_NITHLY_TRACKING_CODE);
export const indexable =
  !draft &&
  import.meta.env.VITE_INDEX_PUBLIC === 'true' &&
  import.meta.env.VERCEL_ENV === 'production';
export const primary = signup
  ? { href: dashboardOrigin + '/sign-up', label: 'Get started' }
  : { href: '/book-a-demo', label: 'Book a demo' };

export const products = [
  {
    href: '/products/forms',
    label: 'Online forms',
    description: 'Make it easier for potential customers to contact your business.',
    visual: 'forms',
  },
  {
    href: '/products/websites',
    label: 'Website integration',
    description: 'Give interested website visitors a clear route to becoming leads.',
    visual: 'websites',
  },
  {
    href: '/products/responses',
    label: 'Form responses',
    description: 'Keep customer enquiries visible, organised and accessible to the right people.',
    visual: 'responses',
  },
] as const;
