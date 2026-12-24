import { PageTitle } from '../components/page-title';
import { Link } from '../router';

export const NotFound = () => (
  <div className="prose container section">
    <PageTitle title="Page not found">Page not found</PageTitle>
    <p className="lede">This page doesn't exist, or it has moved.</p>
    <p>
      <Link to="/">Go to the home page</Link> or{' '}
      <Link to="/legal/">see our terms and policies</Link>.
    </p>
  </div>
);
