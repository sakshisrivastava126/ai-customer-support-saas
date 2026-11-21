const STATUS_STYLES = {
  processing: { label: 'Processing', classes: 'bg-amber-50 text-amber-800 ring-amber-200', dot: 'bg-amber-500 animate-pulse' },
  ready: { label: 'Ready', classes: 'bg-accent-50 text-accent-800 ring-accent-200', dot: 'bg-accent-600' },
  failed: { label: 'Failed', classes: 'bg-red-50 text-red-800 ring-red-200', dot: 'bg-red-500' },
};

export default function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] ?? { label: status, classes: 'bg-stone-100 text-stone-700 ring-stone-200', dot: 'bg-stone-400' };
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${style.classes}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      {style.label}
    </span>
  );
}
