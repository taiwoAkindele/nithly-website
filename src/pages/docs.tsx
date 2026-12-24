import { Link } from '../router';

const topics = [
  ['websites', 'Verify your website'],
  ['forms', 'Create and publish a form'],
  ['share', 'Share a link or embed a form'],
  ['responses', 'Manage responses'],
  ['api', 'Send responses from your server'],
] as const;

export const Docs = () => (
  <div className="container section docs">
    <h1>Nithly documentation</h1>
    <nav className="contents" aria-label="Guides">
      {topics.map(([id, label]) => (
        <a key={id} href={'#' + id}>
          {label}
        </a>
      ))}
    </nav>
    <article className="prose">
      <h2 id="websites">Verify your website</h2>
      <p>
        In Websites, add your website name and domain. Copy the TXT record from the Domain section
        into your DNS provider’s settings. Once the record is visible, choose Check now. If the code
        expires after seven days, request a new one. Keep the record in place after verification.
      </p>
      <p>
        Before collecting real responses, a workspace owner must confirm retention settings, verify
        their email and accept the current agreements. Check Settings → Privacy for anything still
        outstanding.
      </p>
      <h2 id="forms">Create and publish a form</h2>
      <p>
        Choose New form in Forms, select a website and give the form a name. In Build, add
        questions, mark required answers and choose the email question that identifies the
        respondent. Save the draft.
      </p>
      <p>
        In Settings, review the privacy link, retention and notification recipients. Use Preview to
        send a test response. When the draft is ready, choose Publish. Later edits stay in the draft
        until you publish a new version.
      </p>
      <h2 id="share">Share a link or embed a form</h2>
      <p>
        Open the published form’s Share tab. Copy the hosted link to share it directly. To put the
        form on your verified website, copy the embed code into the page’s HTML where the form
        should appear. Check the published page on a phone and a desktop.
      </p>
      <h2 id="responses">Manage responses</h2>
      <p>
        Open a form’s Responses tab. Select Production or Test, choose a period and filter by
        status. Search by exact email to find a particular enquiry. Open a response to see its
        answers and history.
      </p>
      <p>
        Owners can review spam and use Export CSV to download the filtered, accepted responses.
        Restricted responses stay out of the export.
      </p>
      <h2 id="api">Send responses from your server</h2>
      <p>
        In Share → Use your own server, copy the endpoint and published field keys. A workspace
        owner can create a key in Website → API keys. Store it in your server’s secret
        configuration. Use a Test key for development. Live keys require a verified domain.
      </p>
      <p>
        Send a JSON POST to the displayed endpoint with a Bearer key and a unique Idempotency-Key.
        Omit the Origin header. Put answers in the <code>answers</code> object using field IDs and,
        for choices, option IDs. If someone opts into marketing, send <code>marketingConsent</code>{' '}
        as true with the displayed <code>consentVersion</code>. Your form must provide the privacy
        notice and filter spam.
      </p>
      <p>
        Retry an uncertain request with the same key and JSON. A stored response returns HTTP 201. A
        replay returns HTTP 200 and <code>Idempotent-Replayed: true</code>. Test responses appear
        under Test without conversions or team emails.
      </p>
      <Link to="/products" className="text-link">
        Explore Nithly →
      </Link>
    </article>
  </div>
);
