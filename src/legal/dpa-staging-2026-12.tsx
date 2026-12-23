import { LegalDocument, type Section } from '../components/legal-document';
import { Todo } from '../components/todo';
import { Link } from '../router';

/*
 * Data Processing Agreement, version staging-2026-12. A draft for staging tests: not in force,
 * not legal advice. Once anyone may have accepted a version, never edit it: publish a new one.
 * The security measures (Annex B) describe what the product does today.
 */
const terms = '/legal/terms/staging-2026-12/';
const privacy = '/legal/privacy/staging-2026-12/';

const sections: readonly Section[] = [
  {
    id: 'roles',
    title: 'Parties and roles',
    body: (
      <>
        <p>
          This agreement is between the business using Nithly (“you”) and{' '}
          <Todo>Nithly's legal entity: to decide</Todo> (“Nithly”). It applies to the personal data
          in the responses your forms collect.
        </p>
        <p>
          For that data you are the <strong>controller</strong>, and Nithly is your{' '}
          <strong>processor</strong>.{' '}
          <Todo>
            Roles and the laws this agreement is written for, such as the Nigeria Data Protection
            Act 2023: to confirm with legal advice
          </Todo>{' '}
          Nithly's own handling of account data is described in its{' '}
          <Link to={privacy}>Privacy Policy</Link>.
        </p>
      </>
    ),
  },
  {
    id: 'instructions',
    title: 'Processing on your instructions',
    body: (
      <p>
        Nithly processes the data only to provide the service, as you configure it in your
        workspace: your forms, retention periods, notifications, exports and deletions are your
        instructions. Nithly doesn't use the data for its own purposes, sell it, or use it for
        advertising. If Nithly believes an instruction breaks the law, it will tell you.
      </p>
    ),
  },
  {
    id: 'confidentiality',
    title: 'Confidentiality',
    body: (
      <p>
        Anyone at Nithly who can reach the data is bound to keep it confidential. Support acts on
        production data only through audited tools, or by hand under a recorded request with
        approval.{' '}
        <Todo>Who may hold production access, and how it is granted and reviewed: to decide</Todo>
      </p>
    ),
  },
  {
    id: 'security',
    title: 'Security',
    body: (
      <p>
        Nithly keeps the measures in <a href="#annex-b">Annex B</a> in place, and may improve them,
        but won't weaken them overall.
      </p>
    ),
  },
  {
    id: 'subprocessors',
    title: 'Subprocessors',
    body: (
      <p>
        You allow Nithly to use the subprocessors on the{' '}
        <Link to="/legal/subprocessors/">subprocessor list</Link>. Nithly holds each to data
        protection terms at least as protective as these, and remains responsible for them. Before
        adding or replacing one, Nithly will tell you{' '}
        <Todo>how and how far in advance: to decide</Todo>, and you may object.
      </p>
    ),
  },
  {
    id: 'requests',
    title: "Helping with people's requests",
    body: (
      <p>
        The dashboard lets owners find a person's records by email address, give them a copy,
        correct them, restrict them or delete them. For larger requests, over 500 records, Nithly
        support helps. If someone contacts Nithly directly about your data, Nithly will pass the
        request to you. <Todo>How and how quickly, and the identity checks: to decide</Todo>
      </p>
    ),
  },
  {
    id: 'incidents',
    title: 'Personal data breaches',
    body: (
      <p>
        If Nithly becomes aware of a breach affecting your data, it will tell you without undue
        delay, and within <Todo>time limit: to decide</Todo>, with what it knows and what it is
        doing. It will help you meet your own duties to notify the regulator and the people
        affected. <Todo>Incident response procedure: to decide</Todo>
      </p>
    ),
  },
  {
    id: 'deletion',
    title: 'Deletion and return',
    body: (
      <ul>
        <li>
          Responses are deleted automatically when your retention period runs out, or straight away
          when you delete them. Deletion removes the answers, consent records, history and pending
          team emails.
        </li>
        <li>Counts of conversions are kept, with nothing personal in them.</li>
        <li>
          When your use of Nithly ends, you can export your data for <Todo>period: to decide</Todo>,
          after which Nithly deletes it.
        </li>
        <li>
          Database backups expire within <Todo>backup retention: to decide</Todo>. Files you
          exported and emails already delivered are outside Nithly's control.
        </li>
      </ul>
    ),
  },
  {
    id: 'transfers',
    title: 'International transfers',
    body: (
      <p>
        <Todo>
          Where the data is stored (hosting, database and email regions), and the legal basis for
          any transfer out of Nigeria or your country: to decide
        </Todo>
      </p>
    ),
  },
  {
    id: 'audits',
    title: 'Information and audits',
    body: (
      <p>
        Nithly will give you the information you reasonably need to show you meet your obligations
        about this processing. <Todo>Audit rights, frequency and costs: to decide</Todo>
      </p>
    ),
  },
  {
    id: 'general',
    title: 'General',
    body: (
      <p>
        This agreement lasts as long as Nithly processes your data. Liability is as set out in the{' '}
        <Link to={terms}>Terms of Service</Link>. If this agreement and the terms conflict about
        personal data, this agreement wins.
      </p>
    ),
  },
  {
    id: 'annex-a',
    title: 'Annex A: details of the processing',
    numbered: false,
    body: (
      <div className="table-wrap" role="region" aria-label="Details of the processing" tabIndex={0}>
        <table>
          <tbody>
            <tr>
              <th scope="row">Subject matter</th>
              <td>Hosting your forms and storing and handling the responses they collect.</td>
            </tr>
            <tr>
              <th scope="row">Nature and purpose</th>
              <td>
                Collecting, storing, displaying, exporting and deleting responses; spam checks;
                emailing your team that a response arrived.
              </td>
            </tr>
            <tr>
              <th scope="row">Duration</th>
              <td>
                Your retention settings, by default 365 days for accepted responses and 30 days for
                spam and test responses, and in any case until your use of Nithly ends.
              </td>
            </tr>
            <tr>
              <th scope="row">People</th>
              <td>People who fill in your forms.</td>
            </tr>
            <tr>
              <th scope="row">Personal data</th>
              <td>
                What your forms ask for, typically names, email addresses, phone numbers and
                messages, and the evidence of any marketing consent given.
              </td>
            </tr>
            <tr>
              <th scope="row">Special category data</th>
              <td>Not intended. You must not collect it with Nithly.</td>
            </tr>
          </tbody>
        </table>
      </div>
    ),
  },
  {
    id: 'annex-b',
    title: 'Annex B: security measures',
    numbered: false,
    body: (
      <ul>
        <li>
          <strong>Encryption in transit:</strong> HTTPS everywhere, with strict transport security;
          the database connection uses TLS with certificate checks.
        </li>
        <li>
          <strong>Encryption at rest:</strong> provided by the hosting and database providers.{' '}
          <Todo>to confirm for each provider</Todo>
        </li>
        <li>
          <strong>Separation between businesses:</strong> every request is checked against the
          person's membership and permissions in the workspace, and workspace data is reached only
          through queries limited to that workspace.
        </li>
        <li>
          <strong>Least privilege:</strong> only owners can see responses and personal data; members
          work on forms only.
        </li>
        <li>
          <strong>Accounts:</strong> passwords are stored only as salted, slow hashes; sessions last
          12 hours, use a secure, host-only cookie, and end on password change.
        </li>
        <li>
          <strong>Forms kept apart:</strong> forms are served from their own address, which never
          receives or sets cookies; forms can be framed only by your verified domains.
        </li>
        <li>
          <strong>Abuse controls:</strong> request size limits, rate limits, spam signals, and
          protection against duplicate or replayed submissions.
        </li>
        <li>
          <strong>Data kept out of logs:</strong> logs, error messages, job records and team emails
          hold identifiers and codes, never answers or respondents' email addresses.
        </li>
        <li>
          <strong>Exports:</strong> single-use download codes valid for 60 seconds, never in a web
          address, and spreadsheet cells protected against formula injection.
        </li>
        <li>
          <strong>Change control:</strong> automated tests cover access between businesses,
          deletion, and leaks of personal data; dependencies are pinned and reviewed.
        </li>
        <li>
          <strong>Organisational measures:</strong>{' '}
          <Todo>staff access, training, incident response, business continuity: to decide</Todo>
        </li>
      </ul>
    ),
  },
];

export const DpaStaging202612 = () => (
  <LegalDocument
    title="Data Processing Agreement"
    meta={
      <>
        Version staging-2026-12 · Draft, not in force · Part of the{' '}
        <Link to={terms}>Terms of Service</Link>
      </>
    }
    sections={sections}
  />
);
