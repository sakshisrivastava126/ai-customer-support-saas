import { ThumbDownIcon, ThumbUpIcon } from './Icons.jsx';

const RATINGS = [
  { value: 'up', label: 'Helpful', icon: ThumbUpIcon, activeClasses: 'bg-accent-50 text-accent-800 ring-accent-300' },
  { value: 'down', label: 'Not helpful', icon: ThumbDownIcon, activeClasses: 'bg-red-50 text-red-700 ring-red-200' },
];

export default function FeedbackButtons({ feedback, status, onRate }) {
  const saving = status === 'saving';
  return (
    <div role="group" aria-label="Was this answer helpful?" className="flex flex-wrap items-center gap-1">
      {RATINGS.map(({ value, label, icon: IconComponent, activeClasses }) => {
        const selected = feedback === value;
        return (
          <button
            key={value}
            type="button"
            onClick={() => onRate(value)}
            disabled={saving}
            aria-pressed={selected}
            aria-label={label}
            title={label}
            className={`rounded-md p-1.5 ring-1 ring-inset transition-colors disabled:cursor-wait ${
              selected ? activeClasses : 'text-stone-400 ring-transparent hover:bg-stone-100 hover:text-stone-700'
            }`}
          >
            <IconComponent className="h-4 w-4" />
          </button>
        );
      })}
      <span aria-live="polite" className="ml-1 text-xs">
        {status === 'saved' && <span className="text-stone-500">Thanks for your feedback</span>}
        {status === 'error' && <span className="text-red-700">Couldn't save your feedback. Try again.</span>}
      </span>
    </div>
  );
}
