import type { AnchorHTMLAttributes } from 'react';

type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
  to: string;
  current?: boolean;
};

/** Each page has its own HTML and metadata. Let the browser handle history and fragments. */
export const Link = ({ to, current, ...props }: LinkProps) => (
  <a href={to} aria-current={current ? 'page' : undefined} {...props} />
);
