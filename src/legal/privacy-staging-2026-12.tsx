import { LegalDocument, type Section } from '../components/legal-document';
import { Todo } from '../components/todo';
import { Link } from '../router';

/*
 * Privacy Policy, version staging-2026-12: Nithly's own handling of account holders' data. A
 * draft for staging tests: not in force, not legal advice. Never edit a published version.
 */
const dpa = '/legal/dpa/staging-2026-12/';

const collected: readonly [string, string][] = [
  [
    'Account',
    'Your name and email address, and whether you verified it. If you use a password, we keep only a salted hash of it, never the password itself.',
  ],
  [
    'Sessions',
    'A record of each signed-in session, so we can end it. Sessions last up to 12 hours.',
  ],
  [
    'Workspaces',
    'The workspaces you belong to, your role in each, and invitations you send or receive.',
  ],
  ['Agreements', 'Which versions of our terms you accepted or rejected for a workspace, and when.'],
  [
    'Activity records',
    "Who changed important settings and when, for security. These hold no form answers or respondents' addresses.",
  ],
  [
    'Emails we send you',
    'Sign-in and password reset codes, invitations, and new-response notifications, with their delivery status.',
  ],
  [
    'Technical data',
    'Your IP address, used briefly to limit repeated sign-in attempts and stored only as a one-way digest. Request logs hold no addresses or personal data.',
  ],
];

const sections: readonly Section[] = [
  {
    id: 'who',
    title: 'Who we are',
    body: (
      <p>
        Nithly is run by{' '}
        <Todo>legal entity name, registration number and registered address: to decide</Todo>. For
        the data described in this policy, we are the controller.
      </p>
    ),
  },
  {
    id: 'scope',
    title: 'Who this policy is for',
    body: (
      <ul>
        <li>
          <strong>People with a Nithly account</strong>, such as business owners and their team
          members. This policy describes how we handle your account.
        </li>
        <li>
          <strong>People who fill in a form made with Nithly.</strong> The business running the form
          decides what it collects and why, and is responsible for your answers. Its privacy contact
          and policy are shown on the form; contact it first. We handle your answers only on its
          behalf, under our <Link to={dpa}>Data Processing Agreement</Link> with it.
        </li>
      </ul>
    ),
  },
  {
    id: 'collect',
    title: 'What we collect about account holders',
    body: (
      <div className="table-wrap" role="region" aria-label="What we collect" tabIndex={0}>
        <table>
          <thead>
            <tr>
              <th scope="col">Data</th>
              <th scope="col">Details</th>
            </tr>
          </thead>
          <tbody>
            {collected.map(([name, details]) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                <td>{details}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ),
  },
  {
    id: 'not-collect',
    title: "What we don't do",
    body: (
      <ul>
        <li>No advertising, and we don't sell personal data.</li>
        <li>
          No advertising or tracking cookies. The dashboard uses one essential cookie to keep you
          signed in. This website and our forms set no cookies.
        </li>
        <li>No personal data in web addresses, browser storage or logs.</li>
      </ul>
    ),
  },
  {
    id: 'website-analytics',
    title: 'Analytics on this website',
    body: (
      <>
        <p>
          If you accept analytics in the banner, this website uses Nithly Analytics, our own
          product, to count the pages you visit and how you found us. Nothing is collected until you
          accept. Browsers that send Global Privacy Control are never counted.
        </p>
        <ul>
          <li>
            What we record: page paths, the referring site’s domain, campaign tags in links, device
            type, and random browser and visit references kept in your browser’s storage. No
            cookies, names, email addresses, form answers, IP addresses or browser details.
          </li>
          <li>
            If you then send one of our forms, it records where that visit came from, without the
            references.
          </li>
          <li>
            How long: page views 90 days, visits 13 months after your last visit. The browser
            reference expires 6 months after your last visit.
          </li>
          <li>
            Changing your mind: choose Privacy choices at the foot of any page. Declining stops
            collection and clears the references from your browser.{' '}
            <Todo>legal basis, and how visitors ask for past visits to be deleted: to decide</Todo>
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'why',
    title: 'Why we use it',
    body: (
      <>
        <ul>
          <li>to provide your account and the service, and to keep it secure;</li>
          <li>to send you the emails the service needs;</li>
          <li>to prevent abuse, and to investigate reports about a workspace;</li>
          <li>to meet our legal obligations.</li>
        </ul>
        <p>
          <Todo>
            The lawful basis for each purpose under the laws that apply, such as the Nigeria Data
            Protection Act 2023: to decide
          </Todo>
        </p>
      </>
    ),
  },
  {
    id: 'sharing',
    title: 'Who we share it with',
    body: (
      <p>
        Only with the service providers that run Nithly for us, listed on our{' '}
        <Link to="/legal/subprocessors/">subprocessor list</Link>, and where the law requires it.
        Other members of a workspace can see your name, email and role in it.
      </p>
    ),
  },
  {
    id: 'where',
    title: 'Where it is stored',
    body: (
      <p>
        <Todo>
          Hosting, database and email regions, and the safeguards for any transfer outside Nigeria:
          to decide
        </Todo>
      </p>
    ),
  },
  {
    id: 'retention',
    title: 'How long we keep it',
    body: (
      <ul>
        <li>
          Your account: while it exists. <Todo>after closure: to decide</Todo>
        </li>
        <li>Sessions: until they end, at most 12 hours.</li>
        <li>Activity records: 365 days.</li>
        <li>Sign-in attempt limits: a few minutes.</li>
        <li>
          Backups: <Todo>to decide</Todo>.
        </li>
      </ul>
    ),
  },
  {
    id: 'rights',
    title: 'Your rights',
    body: (
      <>
        <p>
          You can ask to see, correct, delete or move your data, and to object to or restrict how we
          use it. You can change your name and password yourself in the dashboard. To make a
          request, contact us below; we may need to confirm your identity first.
        </p>
        <p>
          If you're unhappy with how we handle your data, you can complain to a data protection
          authority, such as the Nigeria Data Protection Commission.
        </p>
      </>
    ),
  },
  {
    id: 'security',
    title: 'How we protect it',
    body: (
      <p>
        HTTPS everywhere, encrypted database connections, strict separation between workspaces,
        secure host-only session cookies, rate limits, and logs that hold no personal data. The{' '}
        <Link to={`${dpa}#annex-b`}>Data Processing Agreement's Annex B</Link> lists the measures in
        full.
      </p>
    ),
  },
  {
    id: 'changes',
    title: 'Changes to this policy',
    body: (
      <p>
        A new version gets a new version number and address, and we tell account holders about
        significant changes. Earlier versions stay readable.
      </p>
    ),
  },
  {
    id: 'contact',
    title: 'Contact',
    body: (
      <p>
        Privacy questions and requests:{' '}
        <Todo>privacy contact email and postal address: to decide</Todo>
      </p>
    ),
  },
];

export const PrivacyStaging202612 = () => (
  <LegalDocument
    title="Privacy Policy"
    meta={
      <>
        Version staging-2026-12 · Draft, not in force · Effective date: <Todo>to decide</Todo>
      </>
    }
    sections={sections}
  />
);
