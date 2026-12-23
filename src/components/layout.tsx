import type { ReactNode } from 'react';
import { documentPath, type DocumentKind } from '../legal/documents';
import { Link, useLocation } from '../router';
import { dashboardOrigin, draft } from '../site';
import { Todo } from './todo';

export type Banner = 'site' | 'document' | 'list' | 'none';

const bannerText: Record<Exclude<Banner, 'none'>, ReactNode> = {
  site: (
    <>
      <strong>Draft site for testing.</strong> The legal documents here are not yet in force and are
      not legal advice.
    </>
  ),
  document: (
    <>
      <strong>Draft for testing.</strong> This document is not in force and is not legal advice.
      Points marked “to decide” must be settled with legal advice before it can take effect.
    </>
  ),
  list: (
    <>
      <strong>Draft for testing.</strong> This list is not in force and is not legal advice. Points
      marked “to decide” must be settled before it can take effect.
    </>
  ),
};

const footerLinks: readonly { kind: DocumentKind; label: string }[] = [
  { kind: 'terms', label: 'Terms' },
  { kind: 'dpa', label: 'Data processing' },
  { kind: 'privacy', label: 'Privacy' },
];

type LayoutProps = { banner: Banner; children: ReactNode };

export const Layout = ({ banner, children }: LayoutProps) => {
  const { path } = useLocation();
  const inLegal = path.startsWith('/legal/');
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        {draft && banner !== 'none' && (
          <p className="draft-banner" role="note">
            {bannerText[banner]}
          </p>
        )}
        <div className="bar">
          <Link className="logo" to="/">
            <picture>
              <source srcSet="/brand/nithly-logo-dark.svg" media="(prefers-color-scheme: dark)" />
              <img src="/brand/nithly-logo-light.svg" width="113" height="32" alt="Nithly home" />
            </picture>
          </Link>
          <nav className="site-nav" aria-label="Main">
            <ul>
              <li>
                <Link to="/" current={path === '/'}>
                  Home
                </Link>
              </li>
              <li>
                <Link to="/legal/" current={inLegal}>
                  Legal
                </Link>
              </li>
              <li>
                <a className="button" href={`${dashboardOrigin}/sign-in`}>
                  Sign in
                </a>
              </li>
            </ul>
          </nav>
        </div>
      </header>

      <main id="main" tabIndex={-1}>
        {children}
      </main>

      <footer className="site-footer">
        <div className="bar">
          <p>
            © 2026 Nithly. <Todo>Legal entity name: to decide</Todo>
          </p>
          <nav aria-label="Legal">
            <ul className="site-nav">
              {footerLinks.map(({ kind, label }) => (
                <li key={kind}>
                  <Link to={documentPath(kind)} current={path.startsWith(`/legal/${kind}/`)}>
                    {label}
                  </Link>
                </li>
              ))}
              <li>
                <Link to="/legal/subprocessors/" current={path === '/legal/subprocessors/'}>
                  Subprocessors
                </Link>
              </li>
            </ul>
          </nav>
        </div>
      </footer>
    </>
  );
};
