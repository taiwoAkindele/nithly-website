import type { ReactNode } from 'react';
import { PrimaryAction } from './layout';
import { Link } from '../router';
import { products } from '../site';

const shots = {
  detail: [
    1152,
    758,
    'An enquiry from Amara asking for a quote for a new shop, with contact details and the original message.',
  ],
  forms: [1344, 956, 'A project enquiry form with a name, an email address and a message.'],
  websites: [1672, 1022, 'A connected website with a verified domain and production eligibility.'],
  responses: [1704, 1168, 'The Responses tab with search, filters and CSV export.'],
  list: [1592, 446, 'Three project enquiries grouped by date, email and answers.'],
} as const;

const Shot = ({ name, eager = false }: { name: keyof typeof shots; eager?: boolean }) => {
  const [width, height, alt] = shots[name];
  return (
    <img
      className={'shot shot-' + name}
      width={width}
      height={height}
      src={'/product/' + name + '.webp'}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager && name !== 'list' ? 'high' : 'auto'}
    />
  );
};

export const ProductVisual = ({
  visual,
  eager = false,
}: {
  visual: keyof typeof shots;
  eager?: boolean;
}) => (
  <figure className={'visual visual-' + visual}>
    <div className="artwork">
      <div className="ribbons" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      {visual === 'detail' && <Shot name="list" eager={eager} />}
      <Shot name={visual} eager={eager} />
    </div>
    <figcaption>
      Example data{' '}
      <a href={'/product/' + visual + '.webp'} aria-label={'View larger: ' + shots[visual][2]}>
        View larger
      </a>
    </figcaption>
  </figure>
);

export const Explore = () => (
  <Link className="button secondary" to="/products">
    Explore Nithly
    <span className="arrow" aria-hidden="true">
      →
    </span>
  </Link>
);

export const Hero = ({
  title,
  intro,
  children,
  visual,
}: {
  title: ReactNode;
  intro: string;
  children?: ReactNode;
  visual?: keyof typeof shots;
}) => (
  <section className="hero">
    <div className={'container hero-inner' + (visual ? ' split' : '')}>
      <div className="hero-text">
        {children}
        <h1 tabIndex={-1}>{title}</h1>
        <p className="lede">{intro}</p>
        <div className="actions">
          <PrimaryAction />
          {children && <Explore />}
        </div>
      </div>
      {visual && <ProductVisual visual={visual} eager />}
    </div>
  </section>
);

export const Benefits = ({
  title,
  items,
}: {
  title: string;
  items: readonly (readonly [string, string])[];
}) => (
  <section className="container section benefits">
    <h2>{title}</h2>
    <div className="triptych">
      {items.map(([heading, body]) => (
        <div key={heading} className="benefit">
          <h3>{heading}</h3>
          <p>{body}</p>
        </div>
      ))}
    </div>
  </section>
);

export const Capabilities = () => (
  <section className="capabilities section">
    <div className="container">
      <h2>Tools that help you win more business.</h2>
      {products.map(({ href, label, description, visual }) => (
        <article className="capability split" key={href}>
          <div>
            <h3>{label}</h3>
            <p>{description}</p>
            <Link className="text-link" to={href}>
              Explore {label.toLowerCase()}
              <span aria-hidden="true" className="arrow">
                →
              </span>
            </Link>
          </div>
          <ProductVisual visual={visual} />
        </article>
      ))}
    </div>
  </section>
);

export const FinalAction = () => (
  <section className="final-action section">
    <div className="container">
      <h2>Make the most of your next opportunity.</h2>
      <p>Put your customer enquiries to work.</p>
      <PrimaryAction />
    </div>
  </section>
);
