const BASE_CLASSES =
  'inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60';

const VARIANT_CLASSES = {
  primary: 'bg-accent-700 text-white shadow-sm hover:bg-accent-800',
  secondary: 'border border-stone-300 bg-white text-stone-800 shadow-sm hover:border-stone-400 hover:bg-stone-50',
  danger: 'bg-red-600 text-white shadow-sm hover:bg-red-700',
  ghost: 'text-stone-600 hover:bg-stone-100 hover:text-stone-900',
};

export function buttonClassName(variant = 'primary', extraClasses = '') {
  return [BASE_CLASSES, VARIANT_CLASSES[variant], extraClasses].filter(Boolean).join(' ');
}

export default function Button({ variant = 'primary', className = '', type = 'button', ...props }) {
  return <button type={type} className={buttonClassName(variant, className)} {...props} />;
}
