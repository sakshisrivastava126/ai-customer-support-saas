import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { homePathFor } from '../utils/roles.js';
import Button from './Button.jsx';
import SlowServerNotice from './SlowServerNotice.jsx';
import Spinner from './Spinner.jsx';
import { AlertIcon } from './Icons.jsx';

function FullPageMessage({ children }) {
  return <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-4 text-center">{children}</div>;
}

export default function ProtectedRoute({ roles, children }) {
  const { status, user, error, retryRestore, logout } = useAuth();
  const location = useLocation();

  if (status === 'restoring') {
    return (
      <FullPageMessage>
        <Spinner className="h-7 w-7 text-accent-700" label="Restoring your session" />
        <SlowServerNotice active className="max-w-sm text-sm text-stone-500" />
      </FullPageMessage>
    );
  }

  if (status === 'error') {
    return (
      <FullPageMessage>
        <AlertIcon className="h-8 w-8 text-red-600" />
        <div role="alert">
          <h1 className="text-lg font-semibold text-stone-900">We couldn't load your account</h1>
          <p className="mt-1 max-w-sm text-sm text-stone-600">{error?.message}</p>
        </div>
        <div className="flex gap-3">
          <Button onClick={retryRestore}>Try again</Button>
          <Button variant="secondary" onClick={logout}>
            Log out
          </Button>
        </div>
      </FullPageMessage>
    );
  }

  if (status !== 'authenticated') {
    return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }

  if (roles && !roles.includes(user.role)) return <Navigate to={homePathFor(user.role)} replace />;

  return children ?? <Outlet />;
}
