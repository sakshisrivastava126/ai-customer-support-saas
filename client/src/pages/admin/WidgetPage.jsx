import { useId, useRef, useState } from 'react';
import Button from '../../components/Button.jsx';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import FormField from '../../components/FormField.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import { CheckIcon, CopyIcon, KeyIcon, PlusIcon, TrashIcon } from '../../components/Icons.jsx';
import { Alert, ErrorState, LoadingState } from '../../components/PageState.jsx';
import { http } from '../../api/http.js';
import { useApiGet } from '../../hooks/useApiGet.js';
import { useCopyToClipboard } from '../../hooks/useCopyToClipboard.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { getListFieldErrors } from '../../utils/apiErrors.js';
import { pluralize } from '../../utils/format.js';

const MAX_ALLOWED_ORIGINS = 10;
const ORIGINS_FIELD = 'allowedOrigins';
const TRAILING_SLASHES = /\/+$/;
const CARD_CLASSES = 'rounded-xl border border-stone-200 bg-white p-5 shadow-xs sm:p-6';

function comparableOrigin(value) {
  return value.trim().replace(TRAILING_SLASHES, '').toLowerCase();
}

function sameList(a, b) {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

function SectionHeading({ id, icon: IconComponent, title, children }) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-50 text-accent-700">
        <IconComponent className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <h2 id={id} className="text-base font-semibold text-stone-900">
          {title}
        </h2>
        {children && <div className="mt-1 text-sm text-stone-600">{children}</div>}
      </div>
    </div>
  );
}

function EmbedCodeSection({ embedSnippet }) {
  const { copyState, copy } = useCopyToClipboard();
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className={CARD_CLASSES}>
      <SectionHeading id={headingId} icon={CopyIcon} title="Embed code">
        Paste this just before the closing <code className="rounded bg-stone-100 px-1 py-0.5 font-mono text-xs">&lt;/body&gt;</code>{' '}
        tag on every page of your website where the chat button should appear.
      </SectionHeading>
      <pre className="mt-4 overflow-x-auto whitespace-pre-wrap break-all rounded-lg bg-stone-900 px-4 py-3 font-mono text-xs leading-relaxed text-stone-100">
        <code className="select-all">{embedSnippet}</code>
      </pre>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button onClick={() => copy(embedSnippet)}>
          {copyState === 'copied' ? <CheckIcon className="h-4 w-4" /> : <CopyIcon className="h-4 w-4" />}
          {copyState === 'copied' ? 'Copied' : 'Copy code'}
        </Button>
        <p className="text-xs text-stone-500">The chat button only loads on the websites listed below.</p>
      </div>
      <p aria-live="polite" className="sr-only">
        {copyState === 'copied' ? 'Embed code copied to clipboard' : ''}
      </p>
      {copyState === 'failed' && (
        <p className="mt-2 text-xs text-stone-600">Couldn't copy automatically. Select the code above and copy it.</p>
      )}
    </section>
  );
}

function AllowedOriginsSection({ savedOrigins, onSaved }) {
  const headingId = useId();
  const inputRef = useRef(null);
  const [draft, setDraft] = useState(savedOrigins);
  const [newOrigin, setNewOrigin] = useState('');
  const [addError, setAddError] = useState(null);
  const [originErrors, setOriginErrors] = useState(new Map());
  const [listError, setListError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState(null);

  const isDirty = !sameList(draft, savedOrigins);
  const isFull = draft.length >= MAX_ALLOWED_ORIGINS;

  function changeDraft(next) {
    setDraft(next);
    setSavedMessage(null);
    setListError(null);
  }

  function handleAdd(event) {
    event.preventDefault();
    const value = newOrigin.trim();
    if (!value) {
      setAddError('Enter a website address');
      return;
    }
    if (draft.some((origin) => comparableOrigin(origin) === comparableOrigin(value))) {
      setAddError('That website is already in the list');
      return;
    }
    if (isFull) {
      setAddError(`You can list up to ${MAX_ALLOWED_ORIGINS} websites`);
      return;
    }
    changeDraft([...draft, value]);
    setNewOrigin('');
    setAddError(null);
    inputRef.current?.focus();
  }

  function handleRemove(origin) {
    changeDraft(draft.filter((value) => value !== origin));
    inputRef.current?.focus();
  }

  function handleDiscard() {
    changeDraft(savedOrigins);
    setOriginErrors(new Map());
  }

  async function handleSave() {
    if (saving) return;
    setSaving(true);
    setOriginErrors(new Map());
    setListError(null);
    setSavedMessage(null);
    try {
      const settings = await http.post('/widget-settings/origins', { [ORIGINS_FIELD]: draft });
      onSaved(settings);
      setDraft(settings.allowedOrigins);
      setSavedMessage(
        settings.allowedOrigins.length === 0
          ? 'Saved. The widget is now turned off on every website.'
          : `Saved. The widget can now load on ${pluralize(settings.allowedOrigins.length, 'website')}.`,
      );
    } catch (err) {
      const { itemErrors, listError: errorForList } = getListFieldErrors(err, ORIGINS_FIELD);
      setOriginErrors(new Map([...itemErrors].map(([index, message]) => [draft[index], message])));
      setListError(itemErrors.size > 0 ? 'Fix the highlighted websites, then save again.' : errorForList);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby={headingId} className={CARD_CLASSES}>
      <SectionHeading id={headingId} icon={CheckIcon} title="Allowed websites">
        The widget only works on these websites. Use the address from the browser bar without any path, such as
        https://shop.example.com. List the www and non-www versions separately if your site uses both.
      </SectionHeading>

      <form onSubmit={handleAdd} noValidate className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-start">
        <FormField
          ref={inputRef}
          label="Website address"
          name="origin"
          type="url"
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          placeholder="https://www.example.com"
          className="flex-1"
          value={newOrigin}
          onChange={(event) => {
            setNewOrigin(event.target.value);
            setAddError(null);
          }}
          error={addError}
          hint={isFull ? `You can list up to ${MAX_ALLOWED_ORIGINS} websites. Remove one to add another.` : undefined}
        />
        <Button type="submit" variant="secondary" className="sm:mt-7" disabled={isFull}>
          <PlusIcon className="h-4 w-4" />
          Add
        </Button>
      </form>

      <div className="mt-5">
        {draft.length === 0 ? (
          <p className="rounded-lg border border-dashed border-stone-300 px-4 py-5 text-center text-sm text-stone-600">
            No websites yet. The chat button won't appear anywhere until you add one and save.
          </p>
        ) : (
          <ul aria-label="Allowed websites" className="divide-y divide-stone-100 rounded-lg border border-stone-200">
            {draft.map((origin) => {
              const error = originErrors.get(origin);
              return (
                <li key={origin} className="flex items-start justify-between gap-3 px-4 py-2.5">
                  <div className="min-w-0">
                    <p className={`break-all font-mono text-sm ${error ? 'text-red-800' : 'text-stone-900'}`}>{origin}</p>
                    {error && <p className="mt-1 text-xs font-medium text-red-700">{error}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemove(origin)}
                    aria-label={`Remove ${origin}`}
                    title="Remove"
                    className="shrink-0 rounded-md p-1.5 text-stone-500 hover:bg-red-50 hover:text-red-700"
                  >
                    <TrashIcon className="h-4 w-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="mt-4 space-y-3">
        {listError && <Alert>{listError}</Alert>}
        {savedMessage && <Alert tone="success">{savedMessage}</Alert>}
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={handleSave} disabled={!isDirty || saving}>
            {saving ? 'Saving…' : 'Save websites'}
          </Button>
          {isDirty && !saving && (
            <>
              <Button variant="ghost" onClick={handleDiscard}>
                Discard changes
              </Button>
              <p className="text-xs text-stone-500">You have unsaved changes.</p>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

function WidgetKeySection({ widgetKey, onRotated }) {
  const headingId = useId();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [rotateError, setRotateError] = useState(null);
  const [rotated, setRotated] = useState(false);

  function openConfirm() {
    setRotateError(null);
    setConfirmOpen(true);
  }

  async function rotateKey() {
    setRotating(true);
    setRotateError(null);
    try {
      const settings = await http.post('/widget-settings/rotate-key');
      onRotated(settings);
      setRotated(true);
      setConfirmOpen(false);
    } catch (err) {
      setRotateError(err);
    } finally {
      setRotating(false);
    }
  }

  return (
    <section aria-labelledby={headingId} className={CARD_CLASSES}>
      <SectionHeading id={headingId} icon={KeyIcon} title="Widget key">
        This key is public: it's part of the embed code on your website, and only the websites listed above can use
        it in a browser. Generate a new key if you want to replace every copy of the embed code.
      </SectionHeading>
      <p className="mt-4 break-all rounded-lg bg-stone-100 px-3 py-2 font-mono text-sm text-stone-800">{widgetKey}</p>
      {rotated && (
        <div className="mt-4">
          <Alert tone="success">
            New key generated. Copy the new embed code above and replace the old snippet on your website.
          </Alert>
        </div>
      )}
      <Button variant="secondary" className="mt-4" onClick={openConfirm}>
        <KeyIcon className="h-4 w-4" />
        Generate new key
      </Button>

      <ConfirmDialog
        open={confirmOpen}
        title="Generate a new widget key?"
        confirmLabel="Generate new key"
        pendingLabel="Generating…"
        pending={rotating}
        error={rotateError}
        onConfirm={rotateKey}
        onCancel={() => setConfirmOpen(false)}
      >
        <p>
          The current embed code stops working immediately on every website that uses it, and the chat button
          disappears until you paste the new code.
        </p>
        <p className="mt-2">Conversations that already happened stay in your dashboard.</p>
      </ConfirmDialog>
    </section>
  );
}

function WidgetSettings({ initialSettings }) {
  const [settings, setSettings] = useState(initialSettings);

  return (
    <div className="space-y-6">
      <EmbedCodeSection embedSnippet={settings.embedSnippet} />
      <AllowedOriginsSection savedOrigins={settings.allowedOrigins} onSaved={setSettings} />
      <WidgetKeySection widgetKey={settings.widgetKey} onRotated={setSettings} />
    </div>
  );
}

export default function WidgetPage() {
  useDocumentTitle('Widget');
  const { status, data, error, reload } = useApiGet('/widget-settings');

  return (
    <>
      <PageHeader
        title="Widget"
        description="Add a chat button to your own website, so visitors can ask questions without leaving your pages."
      />
      {status === 'loading' && <LoadingState label="Loading widget settings" />}
      {status === 'error' && <ErrorState title="Couldn't load widget settings" error={error} onRetry={reload} />}
      {status === 'ready' && <WidgetSettings initialSettings={data} />}
    </>
  );
}
