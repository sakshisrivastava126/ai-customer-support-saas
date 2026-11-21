import { ChatIcon } from './Icons.jsx';

export default function BrandMark({ inverted = false }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={`flex h-8 w-8 items-center justify-center rounded-lg ${
          inverted ? 'bg-white text-accent-800' : 'bg-accent-700 text-white'
        }`}
      >
        <ChatIcon className="h-4.5 w-4.5" />
      </span>
      <span className={`text-base font-semibold tracking-tight ${inverted ? 'text-white' : 'text-stone-900'}`}>
        SupportBot
      </span>
    </span>
  );
}
