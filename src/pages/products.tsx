import { Benefits, Capabilities, FinalAction, Hero } from '../components/marketing';
import { Link } from '../router';

export const Products = () => (
  <>
    <Hero
      title="Make more of every customer enquiry."
      intro="Nithly’s website lead capture tools make it easier for prospects to reach you and for your team to keep their responses organised."
    />
    <Capabilities />
    <div className="container related">
      <Link to="/docs">Read the documentation</Link>
    </div>
    <FinalAction />
  </>
);

const details = {
  forms: {
    title: 'Turn interested visitors into leads.',
    intro:
      'Nithly’s online form builder gives potential customers an easy way to express interest in your business.',
    heading: 'Make it easier for customers to reach you.',
    benefits: [
      [
        'Capture the right information.',
        'Ask the questions your team needs to respond with confidence.',
      ],
      [
        'Reach customers where they enquire.',
        'Collect responses through your website or a shared hosted form.',
      ],
      [
        'Keep opportunities visible.',
        'Make incoming enquiries available to the people responsible for responding.',
      ],
    ],
    guide: ['Form documentation', '/docs#forms'],
    related: ['Form responses', '/products/responses'],
  },
  websites: {
    title: 'Make your website a source of new business.',
    intro:
      'Give interested visitors a clear route to becoming leads with Nithly’s website form integration.',
    heading: 'Give customer interest somewhere to go.',
    benefits: [
      ['Make enquiries easier.', 'Give visitors a clear way to contact you.'],
      [
        'Connect your website to your team’s work.',
        'Keep enquiries from connected websites accessible to the right workspace.',
      ],
      [
        'Keep visibility over your connections.',
        'See which domains you’ve verified and which websites are eligible to collect responses.',
      ],
    ],
    guide: ['Website integration guide', '/docs#websites'],
    related: ['Online forms', '/products/forms'],
  },
  responses: {
    title: 'Keep customer enquiries organised.',
    intro:
      'Nithly’s form submission management gives your team a clearer view of incoming customer interest.',
    heading: 'Give your enquiries the attention they deserve.',
    benefits: [
      ['Know who needs a response.', 'Review submitted contact details and information.'],
      [
        'Make more informed follow-up decisions.',
        'Give your team useful context before reaching out.',
      ],
      [
        'Make customer information useful beyond the inbox.',
        'Export permitted submissions when your business needs them.',
      ],
    ],
    guide: ['Response management guide', '/docs#responses'],
    related: ['Online forms', '/products/forms'],
  },
} as const;

export const Product = ({ kind }: { kind: keyof typeof details }) => {
  const { title, intro, heading, benefits, guide, related } = details[kind];
  return (
    <>
      <Hero title={title} intro={intro} visual={kind === 'responses' ? 'detail' : kind} />
      <Benefits title={heading} items={benefits} />
      {kind === 'forms' && (
        <section className="examples section">
          <div className="container split">
            <h2>Built around real business enquiries.</h2>
            <dl>
              <dt>Contact requests</dt>
              <dd>Name, email and a message</dd>
              <dt>Demo enquiries</dt>
              <dd>Company and the product you’re interested in</dd>
              <dt>Event registrations</dt>
              <dd>Name, email and preferred session</dd>
              <dt>Customer feedback</dt>
              <dd>A rating and a comment</dd>
            </dl>
          </div>
        </section>
      )}
      {kind === 'responses' && (
        <section className="examples section">
          <div className="container split">
            <h2>Find the enquiry you need.</h2>
            <p>
              Look up a customer by email or narrow the list by date and response status. Open a
              response to read the full message.
            </p>
            <figure className="response-list">
              <img
                src="/product/list.webp"
                alt="Example response list with dates, email addresses and answers"
                width="1592"
                height="446"
                loading="lazy"
              />
              <figcaption>Example data</figcaption>
            </figure>
          </div>
        </section>
      )}
      <nav className="container related" aria-label="Related links">
        <Link to={guide[1]}>{guide[0]}</Link>
        <Link to={related[1]}>{related[0]}</Link>
        <Link to="/products">Products overview</Link>
      </nav>
      <FinalAction />
    </>
  );
};
