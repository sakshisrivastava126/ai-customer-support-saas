import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import AuthLayout from '../components/AuthLayout.jsx';
import Button from '../components/Button.jsx';
import FormField from '../components/FormField.jsx';
import { Alert } from '../components/PageState.jsx';
import SlowServerNotice from '../components/SlowServerNotice.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApiForm } from '../hooks/useApiForm.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { homePathFor } from '../utils/roles.js';

const INITIAL_VALUES = { email: '', password: '' };

export default function LoginPage() {
  useDocumentTitle('Log in');
  const { status, user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from;
  const sessionExpired = location.state?.reason === 'expired';

  const form = useApiForm(INITIAL_VALUES, async (values) => {
    const session = await login(values);
    navigate(redirectTo ?? homePathFor(session.user.role), { replace: true });
  });

  if (status === 'authenticated' && !form.submitting) {
    return <Navigate to={redirectTo ?? homePathFor(user.role)} replace />;
  }

  return (
    <AuthLayout
      title="Log in"
      subtitle="Welcome back. Log in to manage your support assistant."
      footer={
        <>
          New to SupportBot?{' '}
          <Link to="/signup" className="font-medium text-accent-700 hover:text-accent-800 hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form ref={form.formRef} onSubmit={form.handleSubmit} noValidate className="space-y-5">
        {sessionExpired && !form.formError && <Alert tone="warning">Your session has ended. Please log in again.</Alert>}
        {form.formError && <Alert>{form.formError}</Alert>}
        <FormField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={form.values.email}
          onChange={form.handleChange}
          error={form.fieldErrors.email}
          autoFocus
        />
        <FormField
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          value={form.values.password}
          onChange={form.handleChange}
          error={form.fieldErrors.password}
        />
        <Button type="submit" className="w-full" disabled={form.submitting}>
          {form.submitting ? 'Logging in…' : 'Log in'}
        </Button>
        <SlowServerNotice active={form.submitting} className="text-center text-sm text-stone-500" />
      </form>
    </AuthLayout>
  );
}
