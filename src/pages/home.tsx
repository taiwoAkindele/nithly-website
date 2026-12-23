import { PageTitle } from '../components/page-title';
import { Link } from '../router';
import { dashboardOrigin } from '../site';

const features: readonly [string, string][] = [
  [
    'Connect your website',
    'Prove you own your domain with a DNS record, so only you collect on it.',
  ],
  [
    'Publish accessible forms',
    'Build a form, preview it, and publish it as a hosted page or embed it on your site.',
  ],
  [
    'Review and export responses',
    'Spam is set aside. Real responses can be searched and exported as a spreadsheet.',
  ],
  [
    'Tell your team',
    'Team members get an email when a response arrives, with no personal details in it.',
  ],
];

export const Home = () => (
  <>
    <section className="hero" aria-labelledby="hero-title">
      <PageTitle title="Turn website visitors into leads" id="hero-title">
        Turn website visitors into leads
      </PageTitle>
      <p className="lede">
        Nithly helps businesses in Nigeria and across Africa capture enquiries from their own
        websites, see every response in one place, and let the team know the moment a new lead
        arrives.
      </p>
      <div className="actions">
        <a className="button" href={`${dashboardOrigin}/sign-up`}>
          Create an account
        </a>
        <Link to="/legal/">Read our terms and policies</Link>
      </div>
    </section>

    <h2>What you can do today</h2>
    <ul className="cards">
      {features.map(([title, text]) => (
        <li className="card" key={title}>
          <h3>{title}</h3>
          <p>{text}</p>
        </li>
      ))}
    </ul>

    <h2>Privacy built in</h2>
    <div className="prose">
      <p>
        Forms work without tracking scripts or cookies. Each form shows the business's own privacy
        notice, responses are deleted on schedule, and a person's records can be found, copied,
        corrected or deleted on request.
      </p>
    </div>
  </>
);
