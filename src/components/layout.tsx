import type { ReactNode } from 'react';
import { Link } from '../router';
import { analytics, dashboardOrigin, primary, products } from '../site';

export type Banner = 'site' | 'document' | 'list' | 'none';

const notices = {
  site: 'Draft documents for testing. They are not in force and are not legal advice.',
  document:
    'Draft for testing. This document is not in force and is not legal advice. Points marked “to decide” require legal review.',
  list: 'Draft for testing. This list is not in force and is not legal advice. Points marked “to decide” remain open.',
};

const Logo = ({ dark = false }) => (
  <Link className="logo" to="/">
    <img
      src={dark ? '/brand/nithly-logo-dark.svg' : '/brand/nithly-logo-primary.svg'}
      alt="Nithly home"
      width="152"
      height="44"
    />
  </Link>
);

export const PrimaryAction = () => (
  <Link className="button" to={primary.href}>
    {primary.label}
    <span aria-hidden="true" className="arrow">
      ↗
    </span>
  </Link>
);

const SiteHeader = ({ path }: { path: string }) => (
  <header className="site-header">
    <div className="container bar">
      <Logo />
      <button className="menu-btn" aria-expanded="false" aria-controls="navigation" type="button">
        <span className="menu-icon" aria-hidden="true" />
        <span className="sr-only">Menu</span>
      </button>
      <nav className="site-nav" aria-label="Main" id="navigation">
        <details className="products-menu">
          <summary className={path.startsWith('/products') ? 'active' : undefined}>
            Products
            <span className="chevron" aria-hidden="true" />
          </summary>
          <div className="dropdown">
            <Link to="/products" current={path === '/products'}>
              Products overview
            </Link>
            {products.map(({ href, label }) => (
              <Link key={href} to={href} current={path === href}>
                {label}
              </Link>
            ))}
          </div>
        </details>
        <Link to="/docs" current={path === '/docs'}>
          Documentation
        </Link>
        <Link to="/about" current={path === '/about'}>
          About
        </Link>
        <Link to="/contact" current={path === '/contact'}>
          Contact
        </Link>
        <a className="mobile-sign-in" href={dashboardOrigin + '/sign-in'}>
          Sign in
        </a>
      </nav>
      <div className="header-actions">
        <a className="desktop-sign-in" href={dashboardOrigin + '/sign-in'}>
          Sign in
        </a>
        <PrimaryAction />
      </div>
    </div>
  </header>
);

/**
 * Our own analytics consent banner, a fixed panel at the foot of the screen, shown by
 * `consent.ts` until the visitor chooses. It comes first in the reading order, after the skip
 * link. Only on a deployment with a tracking code; without scripts it stays hidden and nothing
 * is collected.
 */
const ConsentBanner = () => (
  <section className="consent" aria-labelledby="consent-title" data-consent hidden>
    <div className="container consent-inner">
      <div className="consent-text">
        <h2 id="consent-title">Analytics on this website</h2>
        <p>
          With your permission, we count the pages you visit and how you found us, using Nithly
          Analytics. Nothing is collected unless you accept, and you can change your mind at any
          time with Privacy choices at the foot of each page. <Link to="/privacy">Privacy</Link>
        </p>
        <p data-consent-control hidden>
          Your browser sends Global Privacy Control, so analytics stays off.
        </p>
        <p data-consent-current hidden />
      </div>
      <div className="consent-actions">
        <button type="button" className="button" data-consent-choice="granted">
          Accept analytics
        </button>
        <button type="button" className="button secondary" data-consent-choice="denied">
          Decline
        </button>
      </div>
    </div>
  </section>
);

const Footer = () => (
  <footer className="site-footer">
    <div className="container footer-grid">
      <div>
        <Logo dark />
        <p>Built for African ambition.</p>
      </div>
      <nav aria-label="Products">
        <h2>Products</h2>
        {products.map(({ href, label }) => (
          <Link key={href} to={href}>
            {label}
          </Link>
        ))}
      </nav>
      <nav aria-label="Company">
        <h2>Company</h2>
        <Link to="/about">About</Link>
        <Link to="/contact">Contact</Link>
        <Link to="/book-a-demo">Book a demo</Link>
      </nav>
      <nav aria-label="Help and legal">
        <h2>Help and legal</h2>
        <Link to="/docs">Documentation</Link>
        <Link to="/privacy">Privacy</Link>
        <Link to="/terms">Terms</Link>
        <Link to="/legal/">Legal documents</Link>
        {analytics && (
          <button type="button" className="footer-button" data-consent-open hidden>
            Privacy choices
          </button>
        )}
      </nav>
    </div>
  </footer>
);

export const Layout = ({
  path,
  banner,
  children,
}: {
  path: string;
  banner: Banner;
  children: ReactNode;
}) => (
  <>
    <a className="skip-link" href="#main">
      Skip to content
    </a>
    {analytics && <ConsentBanner />}
    <SiteHeader path={path} />
    {banner !== 'none' && (
      <p className="draft-banner" role="note">
        {notices[banner]}
      </p>
    )}
    <main id="main" tabIndex={-1}>
      {children}
    </main>
    <Footer />
  </>
);
