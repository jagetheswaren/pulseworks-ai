import { Link } from 'react-router-dom';
import Button from '../../components/ui/Button';

function FlatErrorIllustration({ code }) {
  return (
    <svg width="140" height="100" viewBox="0 0 140 100" fill="none" className="mx-auto mb-4" aria-hidden="true">
      <rect x="15" y="16" width="110" height="68" rx="18" fill="#FFFFFF" stroke="#E6E8EE" strokeWidth="2" />
      <rect x="30" y="32" width="48" height="12" rx="6" fill={code === 403 ? '#F2616B' : '#F6A57C'} />
      <rect x="30" y="52" width="80" height="8" rx="4" fill="#E6E8EE" />
      <rect x="30" y="66" width="52" height="8" rx="4" fill="#B9A4F2" />
      <circle cx="105" cy="38" r="10" fill="#111111" />
    </svg>
  );
}

export function NotFoundPage() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-sheet border border-line p-8 text-center">
        <FlatErrorIllustration code={404} />
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">404 Error</p>
        <h1 className="text-2xl font-bold text-ink mt-1">Page not found</h1>
        <p className="text-sm text-muted mt-2 mb-6">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link to="/dashboard">
          <Button variant="ink">Back to Dashboard</Button>
        </Link>
      </div>
    </div>
  );
}

export function UnauthorizedPage() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-sheet border border-line p-8 text-center">
        <FlatErrorIllustration code={403} />
        <p className="text-xs font-semibold uppercase tracking-wider text-coral">403 Forbidden</p>
        <h1 className="text-2xl font-bold text-ink mt-1">Access denied</h1>
        <p className="text-sm text-muted mt-2 mb-6">
          You do not have administrator permissions to view this screen.
        </p>
        <Link to="/dashboard">
          <Button variant="ink">Return to Dashboard</Button>
        </Link>
      </div>
    </div>
  );
}
