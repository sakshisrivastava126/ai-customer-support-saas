import { Link } from 'react-router';
import BrandMark from '../components/BrandMark.jsx';
import { buttonClassName } from '../components/Button.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export default function NotFoundPage() {
  useDocumentTitle('Page not found');
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4 text-center">
      <BrandMark />
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">Page not found</h1>
        <p className="mt-1.5 text-sm text-stone-600">The page you're looking for doesn't exist or has moved.</p>
      </div>
      <Link to="/" className={buttonClassName('primary')}>
        Go to the dashboard
      </Link>
    </main>
  );
}
