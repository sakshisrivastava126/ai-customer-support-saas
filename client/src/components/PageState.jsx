import Button from './Button.jsx';
import SlowServerNotice from './SlowServerNotice.jsx';
import Spinner from './Spinner.jsx';
import { AlertIcon } from './Icons.jsx';

export function LoadingState({ label = 'Loading' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-stone-200 bg-white px-6 py-16 text-center text-sm text-stone-500">
      <div className="flex items-center gap-3">
        <Spinner className="h-5 w-5 text-accent-700" />
        <span role="status">{label}…</span>
      </div>
      <SlowServerNotice active className="max-w-sm text-sm text-stone-500" />
    </div>
  );
}

export function EmptyState({ icon: IconComponent, title, children, action }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-stone-300 bg-white px-6 py-14 text-center">
      {IconComponent && (
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-50 text-accent-700">
          <IconComponent className="h-6 w-6" />
        </span>
      )}
      <h2 className="mt-4 text-base font-semibold text-stone-900">{title}</h2>
      {children && <div className="mt-1.5 max-w-md text-sm text-stone-600">{children}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ title = 'Something went wrong', error, onRetry }) {
  return (
    <div role="alert" className="flex flex-col items-center rounded-xl border border-red-200 bg-red-50 px-6 py-12 text-center">
      <AlertIcon className="h-7 w-7 text-red-600" />
      <h2 className="mt-3 text-base font-semibold text-red-900">{title}</h2>
      {error?.message && <p className="mt-1 max-w-md text-sm text-red-800">{error.message}</p>}
      {onRetry && (
        <Button variant="secondary" className="mt-5" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function Alert({ tone = 'error', children }) {
  const toneClasses =
    tone === 'error'
      ? 'border-red-200 bg-red-50 text-red-800'
      : tone === 'success'
        ? 'border-accent-200 bg-accent-50 text-accent-900'
        : 'border-amber-200 bg-amber-50 text-amber-900';
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`rounded-lg border px-3.5 py-2.5 text-sm ${toneClasses}`}>
      {children}
    </div>
  );
}
