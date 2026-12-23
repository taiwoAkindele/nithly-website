import { LegalDocument, type Section } from '../components/legal-document';
import { Todo } from '../components/todo';
import { Link } from '../router';

/*
 * Terms of Service, version staging-2026-12. A draft for staging tests: not in force, not legal
 * advice. Once anyone may have accepted a version, never edit it: publish a new one.
 * It refers to the same version of the other documents.
 */
const dpa = '/legal/dpa/staging-2026-12/';

const sections: readonly Section[] = [
  {
    id: 'about',
    title: 'About these terms',
    body: (
      <>
        <p>
          These terms are an agreement between{' '}
          <Todo>
            Nithly's legal entity name, registration number and registered address: to decide
          </Todo>{' '}
          (“Nithly”, “we”) and the business that uses Nithly (“you”). They apply to the Nithly
          dashboard, hosted and embedded forms, and everything else we provide as part of the
          service.
        </p>
        <p>
          A person who accepts these terms for a business confirms they are allowed to do so. The{' '}
          <Link to={dpa}>Data Processing Agreement</Link> forms part of these terms.
        </p>
      </>
    ),
  },
  {
    id: 'accounts',
    title: 'Accounts and workspaces',
    body: (
      <ul>
        <li>
          Each person has their own account. You work in a <strong>workspace</strong>, which belongs
          to your business, and invite team members to it.
        </li>
        <li>
          A workspace has <strong>owners</strong>, who manage the workspace, its privacy settings
          and its responses, and <strong>members</strong>, who work on forms but can't see personal
          data.
        </li>
        <li>
          Keep your sign-in details to yourself, and tell us at once if you think someone else has
          used your account. You are responsible for what happens in your workspace.
        </li>
        <li>Give accurate information, and keep your business and privacy details current.</li>
      </ul>
    ),
  },
  {
    id: 'use',
    title: 'Using Nithly',
    body: (
      <>
        <p>Nithly lets you:</p>
        <ul>
          <li>register websites and prove you control their domains;</li>
          <li>build, preview and publish forms, as hosted pages or embedded on your site;</li>
          <li>receive, review, export and delete the responses those forms collect;</li>
          <li>email your team when a response arrives.</li>
        </ul>
        <p>
          Only collect on websites you control, and only for the purposes you tell the people
          filling in your forms.
        </p>
      </>
    ),
  },
  {
    id: 'acceptable-use',
    title: 'Acceptable use',
    body: (
      <>
        <p>You must not use Nithly to:</p>
        <ul>
          <li>
            collect passwords, payment card details, government identity numbers, or health or other
            special category data;
          </li>
          <li>
            deceive people, for example with phishing forms or by pretending to be someone else;
          </li>
          <li>send or enable spam, or collect contact details without a lawful basis;</li>
          <li>break the law, or infringe anyone's rights;</li>
          <li>
            interfere with the service, probe it for weaknesses without our written permission, or
            get around its limits.
          </li>
        </ul>
        <p>
          We may review a workspace if we receive a report or see a risk. While we do, or if we find
          a breach of these terms, we may pause its real responses or suspend it straight away. We
          record why, and tell the workspace's privacy contact what we need.
        </p>
      </>
    ),
  },
  {
    id: 'your-data',
    title: 'Your data and your responsibilities',
    body: (
      <ul>
        <li>
          The responses your forms collect are yours. For them, you are the{' '}
          <strong>controller</strong>, and Nithly processes them on your behalf as described in the{' '}
          <Link to={dpa}>Data Processing Agreement</Link>.{' '}
          <Todo>Controller and processor roles: to confirm with legal advice</Todo>
        </li>
        <li>
          You decide what your forms ask and why. You must have a lawful basis for collecting it,
          give people a clear notice, and link to your own privacy policy. Nithly shows your privacy
          contact and policy on every form.
        </li>
        <li>
          Ask for marketing consent separately, with an unticked box. Nithly records that consent as
          evidence for you.
        </li>
        <li>
          Answer requests from people about their data. Nithly gives you tools to find, copy,
          correct, restrict and delete a person's records.
        </li>
        <li>
          Set retention periods that suit your purposes. Nithly deletes responses automatically when
          they run out.
        </li>
      </ul>
    ),
  },
  {
    id: 'real-responses',
    title: 'Taking real responses',
    body: (
      <>
        <p>A workspace starts taking real responses once all of these are true:</p>
        <ol>
          <li>its privacy details are complete;</li>
          <li>its retention periods are confirmed;</li>
          <li>
            an owner with a verified email has accepted these terms and the Data Processing
            Agreement;
          </li>
          <li>the form is live, on an active website with a verified domain;</li>
          <li>we haven't paused the workspace.</li>
        </ol>
        <p>
          Meeting these confirms that Nithly's own requirements are met. It is not legal approval,
          and it doesn't mean we have checked that your use of the data is lawful.
        </p>
      </>
    ),
  },
  {
    id: 'service',
    title: 'The service',
    body: (
      <p>
        We work to keep Nithly available and secure, but we don't promise it will always be
        available or free of errors. <Todo>Service levels and support hours: to decide</Todo> We may
        change or improve features. If we remove something you rely on, we'll tell you in advance
        where we can.
      </p>
    ),
  },
  {
    id: 'fees',
    title: 'Fees',
    body: (
      <p>
        <Todo>Pricing, billing and taxes: to decide</Todo>
      </p>
    ),
  },
  {
    id: 'ip',
    title: 'Intellectual property',
    body: (
      <p>
        Nithly and its software stay ours. Your forms, content and responses stay yours, and you
        give us the permission we need to host and process them to provide the service.
      </p>
    ),
  },
  {
    id: 'suspension',
    title: 'Suspension and ending your use',
    body: (
      <ul>
        <li>You can stop using Nithly at any time.</li>
        <li>
          We may suspend or end your access if you breach these terms, or if the law requires it.
        </li>
        <li>
          When your use ends, you can export your responses for <Todo>period: to decide</Todo>.
          After that, we delete your workspace's data, except where the law requires us to keep it.
          Backups expire within <Todo>backup retention: to decide</Todo>.
        </li>
      </ul>
    ),
  },
  {
    id: 'liability',
    title: 'Warranties and liability',
    body: (
      <p>
        <Todo>
          Warranty disclaimers, limits of liability, indemnities and any consumer-law exceptions: to
          decide with legal advice
        </Todo>
      </p>
    ),
  },
  {
    id: 'changes',
    title: 'Changes to these terms',
    body: (
      <p>
        When we publish a new version, it gets a new version number and address, and earlier
        versions stay readable. Owners of existing workspaces are asked to accept or reject the new
        version. Their real responses keep working while they decide. New workspaces accept the
        current version.
      </p>
    ),
  },
  {
    id: 'law',
    title: 'Governing law and disputes',
    body: (
      <p>
        <Todo>Governing law, courts or arbitration: to decide</Todo>
      </p>
    ),
  },
  {
    id: 'contact',
    title: 'Contact',
    body: (
      <p>
        Questions about these terms: <Todo>contact email and postal address: to decide</Todo>
      </p>
    ),
  },
];

export const TermsStaging202612 = () => (
  <LegalDocument
    title="Terms of Service"
    meta={
      <>
        Version staging-2026-12 · Draft, not in force · Effective date: <Todo>to decide</Todo>
      </>
    }
    sections={sections}
  />
);
