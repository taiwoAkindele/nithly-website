import {
  createContext,
  useContext,
  useEffect,
  useState,
  type AnchorHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from 'react';

/**
 * A small router for a handful of pages: the address bar is the state, read from the History
 * API. Paths always end in a slash, as Vercel serves them (`trailingSlash` in vercel.json).
 */
export type Location = {
  path: string;
  hash: string;
  /** Changes on every navigation, so effects run again even for the same address. */
  key: number;
};

const withSlash = (path: string) => (path.endsWith('/') ? path : `${path}/`);

let navigations = 0;

const readLocation = (redirects: Readonly<Record<string, string>>): Location => {
  const path = withSlash(window.location.pathname);
  const target = redirects[path];
  if (target) {
    window.history.replaceState(null, '', `${target}${window.location.hash}`);
    return { path: target, hash: window.location.hash, key: navigations };
  }
  return { path, hash: window.location.hash, key: navigations };
};

const LocationContext = createContext<Location>({ path: '/', hash: '', key: 0 });

export const useLocation = () => useContext(LocationContext);

/** Goes to another page of this site without reloading it. */
export const navigate = (to: string) => {
  window.history.pushState(null, '', to);
  window.dispatchEvent(new PopStateEvent('popstate'));
};

type RouterProps = {
  /** Short addresses that lead to another, such as /terms/ to the current Terms. */
  redirects: Readonly<Record<string, string>>;
  children: ReactNode;
};

export const Router = ({ redirects, children }: RouterProps) => {
  const [location, setLocation] = useState(() => readLocation(redirects));

  useEffect(() => {
    const update = () => {
      navigations += 1;
      setLocation(readLocation(redirects));
    };
    window.addEventListener('popstate', update);
    return () => window.removeEventListener('popstate', update);
  }, [redirects]);

  return <LocationContext value={location}>{children}</LocationContext>;
};

type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
  to: string;
  /** Marks the link as the current page for screen readers. */
  current?: boolean;
};

/** A link to a page of this site. New tabs, modified clicks and other sites work as usual. */
export const Link = ({ to, current = false, onClick, children, ...rest }: LinkProps) => {
  const follow = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    const modified = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
    if (event.defaultPrevented || event.button !== 0 || modified) {
      return;
    }
    event.preventDefault();
    navigate(to);
  };
  return (
    <a href={to} aria-current={current ? 'page' : undefined} onClick={follow} {...rest}>
      {children}
    </a>
  );
};
