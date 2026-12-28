import { renderToStaticMarkup } from 'react-dom/server';
import { App, pageFor, paths, redirects } from './app';
import { analytics, indexable, products, siteOrigin } from './site';

export { paths, redirects, indexable, siteOrigin, analytics };

const metadata = (path: string) => {
  const { title, description } = pageFor(path);
  const url = siteOrigin + path;
  const image = siteOrigin + '/share.png';
  const product = products.find((item) => item.href === path);
  const schema = [
    {
      '@type': 'Organization',
      name: 'Nithly',
      url: siteOrigin,
      logo: siteOrigin + '/brand/nithly-logo-primary.svg',
    },
    { '@type': 'WebSite', name: 'Nithly', url: siteOrigin },
    ...(product
      ? [
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              {
                '@type': 'ListItem',
                position: 1,
                name: 'Products',
                item: siteOrigin + '/products',
              },
              { '@type': 'ListItem', position: 2, name: product.label, item: url },
            ],
          },
        ]
      : []),
  ];
  const known = paths.includes(path);
  return renderToStaticMarkup(
    <>
      <title>{title}</title>
      <meta name="description" content={description} />
      <meta
        name="robots"
        content={
          indexable && known && !path.startsWith('/legal/') ? 'index, follow' : 'noindex, nofollow'
        }
      />
      {known && (
        <>
          <link rel="canonical" href={url} />
          <meta property="og:type" content="website" />
          <meta property="og:site_name" content="Nithly" />
          <meta property="og:title" content={title} />
          <meta property="og:description" content={description} />
          <meta property="og:url" content={url} />
          <meta property="og:image" content={image} />
          <meta property="og:image:width" content="1200" />
          <meta property="og:image:height" content="630" />
          <meta property="og:image:alt" content="Nithly. Built for African ambition." />
          <meta name="twitter:card" content="summary_large_image" />
          <meta name="twitter:title" content={title} />
          <meta name="twitter:description" content={description} />
          <meta name="twitter:image" content={image} />
          <script type="application/ld+json">
            {JSON.stringify({ '@context': 'https://schema.org', '@graph': schema }).replaceAll(
              '<',
              '\\u003c',
            )}
          </script>
        </>
      )}
    </>,
  );
};

export const render = (template: string, path: string) => {
  const content = renderToStaticMarkup(<App path={path} />);
  return template
    .replace('<!--metadata-->', () => metadata(path) + (analytics?.snippet ?? ''))
    .replace('<!--content-->', () => content);
};
