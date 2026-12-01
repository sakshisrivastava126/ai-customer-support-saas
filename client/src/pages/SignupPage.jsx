import { Link, Navigate, useNavigate } from 'react-router';
import AuthLayout from '../components/AuthLayout.jsx';
import Button from '../components/Button.jsx';
import FormField from '../components/FormField.jsx';
import { Alert } from '../components/PageState.jsx';
import SlowServerNotice from '../components/SlowServerNotice.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApiForm } from '../hooks/useApiForm.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { homePathFor } from '../utils/roles.js';

const INITIAL_VALUES = { name: '', email: '', password: '', companyName: '' };

export default function SignupPage() {
  useDocumentTitle('Create your account');
  const { status, user, signup } = useAuth();
  const navigate = useNavigate();

  const form = useApiForm(INITIAL_VALUES, async (values) => {
    const session = await signup(values);
    navigate(homePathFor(session.user.role), { replace: true });
  });

  if (status === 'authenticated' && !form.submitting) return <Navigate to={homePathFor(user.role)} replace />;

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Set up a support assistant for your business in a few minutes."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-accent-700 hover:text-accent-800 hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form ref={form.formRef} onSubmit={form.handleSubmit} noValidate className="space-y-5">
        {form.formError && <Alert>{form.formError}</Alert>}
        <FormField
          label="Company name"
          name="companyName"
          autoComplete="organization"
          value={form.values.companyName}
          onChange={form.handleChange}
          error={form.fieldErrors.companyName}
          autoFocus
        />
        <FormField
          label="Your name"
          name="name"
          autoComplete="name"
          value={form.values.name}
          onChange={form.handleChange}
          error={form.fieldErrors.name}
        />
        <FormField
          label="Work email"
          name="email"
          type="email"
          autoComplete="email"
          value={form.values.email}
          onChange={form.handleChange}
          error={form.fieldErrors.email}
        />
        <FormField
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          hint="8 to 72 characters."
          value={form.values.password}
          onChange={form.handleChange}
          error={form.fieldErrors.password}
        />
        <Button type="submit" className="w-full" disabled={form.submitting}>
          {form.submitting ? 'Creating account…' : 'Create account'}
        </Button>
        <SlowServerNotice active={form.submitting} className="text-center text-sm text-stone-500" />
      </form>
    </AuthLayout>
  );
}
