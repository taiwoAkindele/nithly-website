import { Benefits, Capabilities, FinalAction, Hero } from '../components/marketing';
import { Link } from '../router';

export const Home = () => (
  <>
    <Hero
      title={
        <>
          Turn customer interest into <span>business opportunities.</span>
        </>
      }
      intro="Capture leads, keep customer enquiries organised and give your team the information it needs to win more customers."
      visual="detail"
    >
      <p className="tagline">Built for African ambition.</p>
    </Hero>
    <Benefits
      title="Make more of every customer enquiry."
      items={[
        [
          'Turn interest into leads.',
          'Give potential customers a clear way to express interest through online forms.',
        ],
        [
          'Keep opportunities in sight.',
          'See incoming enquiries together instead of losing track of responses across tools.',
        ],
        [
          'Make follow-up easier.',
          'Give your team the customer information it needs to take the next step.',
        ],
      ]}
    />
    <Capabilities />
    <Benefits
      title="Built for the people growing businesses."
      items={[
        [
          'Growing businesses',
          'Make it easier for customers to reach you and keep their enquiries organised.',
        ],
        [
          'Marketing teams',
          'Make the most of campaign interest with a clearer view of incoming enquiries.',
        ],
        [
          'Digital agencies',
          'Give clients a dependable way to capture enquiries and keep their responses accessible.',
        ],
      ]}
    />
    <section className="trust section">
      <div className="container split">
        <h2>Stay in control of customer data.</h2>
        <div>
          <p>Manage who can access customer information and how it is collected and retained.</p>
          <Link to="/privacy" className="text-link">
            Read the privacy policy{' '}
            <span aria-hidden="true" className="arrow">
              →
            </span>
          </Link>
        </div>
      </div>
    </section>
    <section className="vision section">
      <div className="container split">
        <div>
          <h2>From customer interest to stronger relationships.</h2>
          <p>
            We’re building a connected customer platform to help African businesses acquire, manage,
            convert and retain customers through CRM, marketing, sales and automation.
          </p>
        </div>
        <div className="convergence" aria-hidden="true">
          <div>
            {['CRM', 'Marketing', 'Sales', 'Automation'].map((label) => (
              <span key={label}>{label}</span>
            ))}
          </div>
          <div className="paths">
            <i />
            <i />
            <i />
            <i />
          </div>
          <img src="/brand/nithly-mark-dark.svg" alt="" width="84" height="84" />
        </div>
      </div>
    </section>
    <FinalAction />
  </>
);
