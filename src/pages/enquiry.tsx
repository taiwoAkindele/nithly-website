import { fields, topics, type Field, type Kind } from '../forms/fields';
import { Link } from '../router';
import { draft } from '../site';

const FormField = ({ field }: { field: Field }) => {
  const { name, label, type, required, autocomplete } = field;
  const control = { name, id: name, required, 'aria-describedby': name + '-error' };
  return (
    <div className={type === 'textarea' ? 'field wide' : 'field'}>
      <label htmlFor={name}>
        {label} {!required && <span>(optional)</span>}
      </label>
      {type === 'textarea' ? (
        <textarea {...control} rows={4} />
      ) : type === 'select' ? (
        <select {...control}>
          <option value="">Choose a topic</option>
          {topics.map((topic) => (
            <option key={topic}>{topic}</option>
          ))}
        </select>
      ) : (
        <input
          {...control}
          type={type}
          autoComplete={autocomplete}
          placeholder={type === 'url' ? 'https://example.com' : undefined}
        />
      )}
      <span className="field-error" id={name + '-error'} />
    </div>
  );
};

export const Enquiry = ({ kind }: { kind: Kind }) => {
  const demo = kind === 'book-a-demo';
  return (
    <section className="enquiry section">
      <div className="container split">
        <div className="hero-text">
          <h1>
            {demo ? 'See what Nithly can do for your business.' : 'Let’s talk about your business.'}
          </h1>
          <p className="lede">
            {demo
              ? 'Tell us a little about your business. We’ll arrange a demo focused on what matters to you.'
              : 'Have a product, business or support question? Send us a message.'}
          </p>
          {demo && (
            <p className="demo-note">
              See how Nithly helps you capture customer interest, keep enquiries organised and give
              your team the context to follow up.
            </p>
          )}
        </div>
        <div className="form-panel">
          <form
            aria-label={demo ? 'Book a demo' : 'Contact us'}
            method="post"
            action={'/api/forms/' + kind}
            data-kind={kind}
            noValidate
          >
            <div id="errors" role="alert" tabIndex={-1} hidden />
            <fieldset disabled>
              <legend>All fields are required unless marked optional.</legend>
              <div className="form-grid">
                {fields[kind].map((field) => (
                  <FormField key={field.name} field={field} />
                ))}
                <div className="trap" aria-hidden="true">
                  <label htmlFor="fax">Leave blank</label>
                  <input id="fax" name="fax" autoComplete="off" tabIndex={-1} />
                </div>
              </div>
              <p className="notice">
                {demo
                  ? 'We’ll use these details to arrange your demo.'
                  : 'We’ll use these details to respond to your enquiry.'}{' '}
                <Link to="/privacy">Privacy {draft ? 'policy draft' : 'notice'}</Link>
              </p>
              <button type="submit" className="button" disabled>
                <span>{demo ? 'Request a demo' : 'Send message'}</span>
                <span className="arrow" aria-hidden="true">
                  →
                </span>
              </button>
            </fieldset>
            <p role="status" id="status" tabIndex={-1}>
              {draft
                ? 'Submissions are unavailable in this preview.'
                : 'Checking availability…'}
            </p>
            <noscript>Enable JavaScript to send this form.</noscript>
          </form>
          <div id="receipt" role="status" hidden tabIndex={-1}>
            <h2>
              {demo ? 'Your demo request has been received.' : 'Your message has been received.'}
            </h2>
            <p>{demo ? 'We’ll be in touch to arrange your demo.' : 'We’ll be in touch.'}</p>
            <Link to="/">Return home</Link>
          </div>
        </div>
      </div>
    </section>
  );
};
