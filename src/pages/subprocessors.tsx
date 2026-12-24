import { PageTitle } from '../components/page-title';
import { Todo } from '../components/todo';
import { documentPath } from '../legal/documents';
import { Link } from '../router';

const subprocessors: readonly { name: string; role: string; data: string }[] = [
  {
    name: 'Render',
    role: "Runs Nithly's application: the dashboard's API and the hosted forms.",
    data: 'Everything the application processes, while it processes it.',
  },
  {
    name: 'MongoDB Atlas',
    role: "Stores Nithly's database and its backups.",
    data: 'Accounts, workspaces, forms and responses.',
  },
  {
    name: 'Resend',
    role: "Delivers Nithly's emails.",
    data: "Recipients' email addresses and the email content: sign-in codes, invitations, and notifications that hold no form answers.",
  },
  {
    name: 'Vercel',
    role: "Serves the dashboard's files and this website.",
    data: "Visitors' IP addresses in its request logs. No form responses.",
  },
];

export const Subprocessors = () => (
  <div className="container section">
    <div className="prose">
      <PageTitle title="Subprocessors">Subprocessors</PageTitle>
      <p className="meta">Draft · Last updated 23 December 2026</p>
      <p>
        The service providers that process personal data to run Nithly, under the{' '}
        <Link to={documentPath('dpa')}>Data Processing Agreement</Link>. Before adding or replacing
        one, we tell workspace owners <Todo>how and how far in advance: to decide</Todo>.
      </p>
    </div>

    <div className="table-wrap" role="region" aria-label="Subprocessors" tabIndex={0}>
      <table>
        <thead>
          <tr>
            <th scope="col">Provider</th>
            <th scope="col">What it does for Nithly</th>
            <th scope="col">Personal data it handles</th>
            <th scope="col">Location</th>
          </tr>
        </thead>
        <tbody>
          {subprocessors.map(({ name, role, data }) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td>{role}</td>
              <td>{data}</td>
              <td>
                <Todo>region: to confirm</Todo>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>

    <div className="prose">
      <p>
        Cloudflare provides Nithly's DNS only. It answers name lookups and receives no personal data
        from the service.
      </p>
    </div>
  </div>
);
