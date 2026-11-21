import BrandMark from './BrandMark.jsx';

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <aside className="hidden flex-col justify-between bg-accent-950 p-10 lg:flex">
        <BrandMark inverted />
        <div className="max-w-md">
          <p className="text-3xl font-semibold leading-tight tracking-tight text-white">
            Answers from your own documents, around the clock.
          </p>
          <p className="mt-4 text-base text-accent-200">
            Upload your FAQs and guides. SupportBot answers customers with citations and says so when it doesn't know.
          </p>
        </div>
        <ul className="space-y-2 text-sm text-accent-100">
          <li>Answers only from what you upload</li>
          <li>Every reply cites its source</li>
          <li>See the questions it couldn't answer</li>
        </ul>
      </aside>

      <main className="flex min-h-dvh items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-sm">
          <div className="mb-10 lg:hidden">
            <BrandMark />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-stone-900">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm text-stone-600">{subtitle}</p>}
          <div className="mt-8">{children}</div>
          {footer && <p className="mt-8 text-sm text-stone-600">{footer}</p>}
        </div>
      </main>
    </div>
  );
}
