import { useEffect, type ComponentType } from 'react';
import { Layout, type Banner } from './components/layout';
import { documentKinds, documentPath, documents } from './legal/documents';
import { Home } from './pages/home';
import { LegalIndex } from './pages/legal-index';
import { NotFound } from './pages/not-found';
import { Subprocessors } from './pages/subprocessors';
import { useLocation } from './router';

type Page = { component: ComponentType; banner: Banner };

const pages: Readonly<Record<string, Page>> = {
  '/': { component: Home, banner: 'site' },
  '/legal/': { component: LegalIndex, banner: 'site' },
  '/legal/subprocessors/': { component: Subprocessors, banner: 'list' },
  ...Object.fromEntries(
    documentKinds.flatMap((kind) =>
      Object.entries(documents[kind].versions).map(([version, component]) => [
        documentPath(kind, version),
        { component, banner: 'document' },
      ]),
    ),
  ),
};

const notFound: Page = { component: NotFound, banner: 'none' };

/** Short addresses for the current version of each document, such as /terms/. */
export const redirects: Readonly<Record<string, string>> = Object.fromEntries(
  documentKinds.map((kind) => [`/${kind}/`, documentPath(kind)]),
);

/** Finds the element a #fragment names, without treating the fragment as a CSS selector. */
const fragmentTarget = (hash: string) => {
  const id = decodeURIComponent(hash.slice(1));
  return id ? document.getElementById(id) : null;
};

export const App = () => {
  const { path, hash, key } = useLocation();
  const { component: Content, banner } = pages[path] ?? notFound;

  useEffect(() => {
    const target = fragmentTarget(hash);
    if (target) {
      target.scrollIntoView();
      return;
    }
    // The first page load is the browser's own; after moving between pages, start at the top and
    // move focus to the new page's heading so screen readers announce it.
    if (key === 0) {
      return;
    }
    window.scrollTo(0, 0);
    document.querySelector<HTMLElement>('main h1')?.focus();
  }, [path, hash, key]);

  return (
    <Layout banner={banner}>
      <Content />
    </Layout>
  );
};
