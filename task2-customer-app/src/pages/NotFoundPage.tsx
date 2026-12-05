import { Link } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';

export function NotFoundPage() {
  return (
    <EmptyState
      title="Page not found"
      text="The page you are looking for does not exist."
      action={<Link to="/" className="btn btn-light rounded-pill px-4">Go home</Link>}
    />
  );
}
