import { PageTitle } from '../components/page-title';
import { documentKinds, documentPath, documents } from '../legal/documents';
import { Link } from '../router';

export const LegalIndex = () => (
  <div className="prose container section">
    <PageTitle title="Legal">Terms and policies</PageTitle>
    <p className="lede">
      The documents that govern using Nithly. Every version stays at its own address, so you can
      always read the one you accepted.
    </p>

    <div className="table-wrap" role="region" aria-label="Documents and versions" tabIndex={0}>
      <table>
        <caption className="note">
          Versions marked “draft” are for testing and are not in force.
        </caption>
        <thead>
          <tr>
            <th scope="col">Document</th>
            <th scope="col">Current version</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {documentKinds.map((kind) => (
            <tr key={kind}>
              <th scope="row">
                <Link to={documentPath(kind)}>{documents[kind].title}</Link>
              </th>
              <td>{documents[kind].current}</td>
              <td>{documents[kind].status}</td>
            </tr>
          ))}
          <tr>
            <th scope="row">
              <Link to="/legal/subprocessors/">Subprocessors</Link>
            </th>
            <td>Kept up to date</td>
            <td>Draft</td>
          </tr>
        </tbody>
      </table>
    </div>

    <h2>Who these are for</h2>
    <ul>
      <li>
        <strong>Businesses using Nithly</strong> accept the Terms of Service and the Data Processing
        Agreement before their forms take real responses.
      </li>
      <li>
        <strong>Anyone with a Nithly account</strong> can read how Nithly handles their account in
        the Privacy Policy.
      </li>
      <li>
        <strong>People who fill in a form</strong> should read the privacy notice of the business
        that runs it, shown on every form. That business decides what is collected and why.
      </li>
    </ul>
  </div>
);
