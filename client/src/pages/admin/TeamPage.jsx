import { useState } from 'react';
import Button from '../../components/Button.jsx';
import FormField from '../../components/FormField.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import { Alert } from '../../components/PageState.jsx';
import { http } from '../../api/http.js';
import { useApiForm } from '../../hooks/useApiForm.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { formatTime } from '../../utils/format.js';

const INITIAL_VALUES = { name: '', email: '', password: '' };

export default function TeamPage() {
  useDocumentTitle('Team');
  const [addedUsers, setAddedUsers] = useState([]);

  const form = useApiForm(INITIAL_VALUES, async (values) => {
    const { user } = await http.post('/users', values);
    setAddedUsers((current) => [user, ...current]);
    form.reset();
  });

  const latest = addedUsers[0];

  return (
    <>
      <PageHeader
        title="Team"
        description="Add staff members who can read conversations and unanswered questions. Staff can't manage documents or add other people."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section aria-labelledby="add-staff-heading" className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs sm:p-6">
          <h2 id="add-staff-heading" className="text-base font-semibold text-stone-900">
            Add a staff member
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            Share the email and password with them yourself. They log in on the normal login page.
          </p>
          <form ref={form.formRef} onSubmit={form.handleSubmit} noValidate className="mt-5 space-y-5">
            {form.formError && <Alert>{form.formError}</Alert>}
            {latest && !form.formError && (
              <Alert tone="success">
                {latest.name} can now log in as {latest.email}.
              </Alert>
            )}
            <FormField
              label="Name"
              name="name"
              autoComplete="off"
              value={form.values.name}
              onChange={form.handleChange}
              error={form.fieldErrors.name}
            />
            <FormField
              label="Email"
              name="email"
              type="email"
              autoComplete="off"
              value={form.values.email}
              onChange={form.handleChange}
              error={form.fieldErrors.email}
            />
            <FormField
              label="Temporary password"
              name="password"
              type="password"
              autoComplete="new-password"
              hint="8 to 72 characters. There's no password reset yet, so keep it somewhere safe."
              value={form.values.password}
              onChange={form.handleChange}
              error={form.fieldErrors.password}
            />
            <Button type="submit" disabled={form.submitting}>
              {form.submitting ? 'Adding…' : 'Add staff member'}
            </Button>
          </form>
        </section>

        <section aria-labelledby="added-heading" className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs sm:p-6">
          <h2 id="added-heading" className="text-base font-semibold text-stone-900">
            Added just now
          </h2>
          {addedUsers.length === 0 ? (
            <p className="mt-2 text-sm text-stone-600">
              People you add during this visit appear here. A full team list isn't available yet.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-stone-100">
              {addedUsers.map((user) => (
                <li key={user.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-stone-900">{user.name}</p>
                    <p className="truncate text-xs text-stone-500">{user.email}</p>
                  </div>
                  <time dateTime={user.createdAt} className="shrink-0 text-xs text-stone-500">
                    {formatTime(user.createdAt)}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
