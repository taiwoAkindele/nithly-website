import type { ComponentType } from 'react';
import { Layout, type Banner } from './components/layout';
import { documentKinds, documentPath, documents } from './legal/documents';
import { Home } from './pages/home';
import { Products, Product } from './pages/products';
import { Enquiry } from './pages/enquiry';
import { Docs } from './pages/docs';
import { About } from './pages/about';
import { LegalIndex } from './pages/legal-index';
import { NotFound } from './pages/not-found';
import { Subprocessors } from './pages/subprocessors';

type Page = { component: ComponentType; title: string; description: string; banner?: Banner };

const pages: Record<string, Page> = {
  '/': {
    component: Home,
    title: 'Lead Capture Software for African Businesses | Nithly',
    description:
      'Turn website interest into business opportunities. Capture leads, keep customer enquiries organised and give your team the information it needs to follow up.',
  },
  '/products': {
    component: Products,
    title: 'Website Lead Capture Tools | Nithly',
    description:
      "Turn website interest into customer enquiries and keep incoming responses accessible with Nithly's lead capture tools.",
  },
  '/products/forms': {
    component: () => <Product kind="forms" />,
    title: 'Online Form Builder for Businesses | Nithly',
    description:
      "Give potential customers an easy way to reach your business. Capture relevant enquiries with Nithly's online form builder.",
  },
  '/products/websites': {
    component: () => <Product kind="websites" />,
    title: 'Website Form Integration | Nithly',
    description:
      "Make your website a source of customer opportunities with Nithly's website form integration.",
  },
  '/products/responses': {
    component: () => <Product kind="responses" />,
    title: 'Form Submission Management | Nithly',
    description:
      'Keep customer enquiries visible and give your team the information it needs to follow up. Manage form submissions with Nithly.',
  },
  '/about': {
    component: About,
    title: 'About Nithly: Built for African Ambition',
    description:
      'Nithly is building a connected customer platform for African businesses, starting with website lead capture and form management.',
  },
  '/contact': {
    component: () => <Enquiry kind="contact" />,
    title: 'Contact Nithly',
    description:
      'Speak to the Nithly team about getting started, business enquiries or product support.',
  },
  '/book-a-demo': {
    component: () => <Enquiry kind="book-a-demo" />,
    title: 'Book a Nithly Demo',
    description:
      'See how Nithly can help your business capture customer interest and keep enquiries organised. Request a demo.',
  },
  '/docs': {
    component: Docs,
    title: 'Nithly Documentation',
    description:
      "Learn how to use Nithly's website integrations, publish forms and manage submissions.",
  },
  '/legal/': {
    component: LegalIndex,
    banner: 'site',
    title: 'Legal documents | Nithly',
    description: 'Read the current versions of Nithly’s terms and policies.',
  },
  '/legal/subprocessors/': {
    component: Subprocessors,
    banner: 'list',
    title: 'Subprocessors | Nithly',
    description: 'Draft list of service providers used by Nithly.',
  },
};

for (const kind of documentKinds) {
  for (const [version, component] of Object.entries(documents[kind].versions)) {
    const title = documents[kind].title;
    pages[documentPath(kind, version)] = {
      component,
      banner: 'document',
      title: title + ' · ' + version + ' | Nithly',
      description: 'Read the ' + version + ' version of Nithly’s ' + title + '.',
    };
  }
}

export const redirects: Record<string, string> = Object.fromEntries(
  documentKinds.map((kind) => ['/' + kind, documentPath(kind)]),
);

export const paths = Object.keys(pages);
const missing: Page = {
  component: NotFound,
  title: 'Page not found | Nithly',
  description: 'Return to the Nithly homepage.',
};
const error: Page = {
  component: () => (
    <div className="container section prose">
      <h1>We couldn’t load this page.</h1>
      <p>
        Please try again or <a href="/">return home</a>.
      </p>
    </div>
  ),
  title: 'Page unavailable | Nithly',
  description: 'Return to the Nithly homepage.',
};

export const pageFor = (path: string): Page => {
  if (path === '/500') return error;
  return Object.hasOwn(pages, path) ? (pages[path] ?? missing) : missing;
};

export const App = ({ path }: { path: string }) => {
  const { component: Content, banner = 'none' } = pageFor(path);
  return (
    <Layout path={path} banner={banner}>
      <Content />
    </Layout>
  );
};
