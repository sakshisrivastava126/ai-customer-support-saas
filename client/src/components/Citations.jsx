import { Fragment } from 'react';

const INLINE_TOKEN_PATTERN = /(\[\d{1,3}\]|\*\*[^*\n]+\*\*)/g;
const CITATION_PATTERN = /^\[(\d{1,3})\]$/;
const BOLD_PATTERN = /^\*\*([^*\n]+)\*\*$/;
const BULLET_PATTERN = /^\s*[*•-]\s+/;

const BADGE_CLASSES =
  'inline-flex h-[1.15rem] min-w-[1.15rem] items-center justify-center rounded bg-accent-100 px-1 text-[0.6875rem] font-semibold leading-none text-accent-800';

function sourceLabel(source) {
  return `${source.documentName}, page ${source.page}`;
}

function CitationBadge({ number, source }) {
  return (
    <span className={`mx-0.5 align-[0.1em] ${BADGE_CLASSES}`} title={source ? sourceLabel(source) : undefined}>
      <span className="sr-only">source </span>
      {number}
    </span>
  );
}

function renderInline(text, sourcesByNumber) {
  return text
    .split(INLINE_TOKEN_PATTERN)
    .filter(Boolean)
    .map((part, index) => {
      const citation = CITATION_PATTERN.exec(part);
      if (citation) {
        const number = Number(citation[1]);
        return <CitationBadge key={index} number={number} source={sourcesByNumber.get(number)} />;
      }
      const bold = BOLD_PATTERN.exec(part);
      if (bold) {
        return (
          <strong key={index} className="font-semibold">
            {bold[1]}
          </strong>
        );
      }
      return <Fragment key={index}>{part}</Fragment>;
    });
}

function toBlocks(text) {
  const blocks = [];
  for (const line of text.split('\n')) {
    if (BULLET_PATTERN.test(line)) {
      const item = line.replace(BULLET_PATTERN, '');
      const last = blocks.at(-1);
      if (last?.type === 'list') last.items.push(item);
      else blocks.push({ type: 'list', items: [item] });
    } else if (line.trim() !== '') {
      blocks.push({ type: 'paragraph', text: line });
    }
  }
  return blocks;
}

export function CitationText({ text, sources = [] }) {
  const sourcesByNumber = new Map(sources.map((source) => [source.n, source]));
  return (
    <div className="space-y-2 break-words">
      {toBlocks(text).map((block, index) =>
        block.type === 'list' ? (
          <ul key={index} className="space-y-1 pl-1">
            {block.items.map((item, itemIndex) => (
              <li key={itemIndex} className="flex gap-2">
                <span aria-hidden="true" className="mt-[0.6em] h-1.5 w-1.5 shrink-0 rounded-full bg-accent-600" />
                <span className="min-w-0">{renderInline(item, sourcesByNumber)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p key={index}>{renderInline(block.text, sourcesByNumber)}</p>
        ),
      )}
    </div>
  );
}

export function SourceList({ sources }) {
  if (sources.length === 0) return null;
  return (
    <div className="mt-3 border-t border-stone-100 pt-2.5">
      <p className="text-xs font-medium text-stone-500">Sources</p>
      <ol className="mt-1.5 space-y-1">
        {sources.map((source) => (
          <li key={source.n} className="flex items-start gap-2 text-xs text-stone-700">
            <span className={`mt-px shrink-0 ${BADGE_CLASSES}`}>{source.n}</span>
            <span className="min-w-0 break-words">
              {source.documentName}
              <span className="text-stone-500"> · page {source.page}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
