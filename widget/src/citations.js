import { h } from './dom.js';

const INLINE_TOKEN_PATTERN = /(\[\d{1,3}\]|\*\*[^*\n]+\*\*)/g;
const CITATION_PATTERN = /^\[(\d{1,3})\]$/;
const BOLD_PATTERN = /^\*\*([^*\n]+)\*\*$/;
const BULLET_PATTERN = /^\s*[*•-]\s+/;

function sourceLabel(source) {
  return `${source.documentName}, page ${source.page}`;
}

function citationBadge(number, source) {
  return h('span', { className: 'sb-cite sb-cite--inline', title: source ? sourceLabel(source) : undefined }, [
    h('span', { className: 'sb-sr-only', text: 'source ' }),
    String(number),
  ]);
}

function renderInline(text, sourcesByNumber) {
  return text
    .split(INLINE_TOKEN_PATTERN)
    .filter(Boolean)
    .map((part) => {
      const citation = CITATION_PATTERN.exec(part);
      if (citation) {
        const number = Number(citation[1]);
        return citationBadge(number, sourcesByNumber.get(number));
      }
      const bold = BOLD_PATTERN.exec(part);
      if (bold) return h('strong', { text: bold[1] });
      return part;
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

export function renderAnswer(text, sources = []) {
  const sourcesByNumber = new Map(sources.map((source) => [source.n, source]));
  return h(
    'div',
    { className: 'sb-answer' },
    toBlocks(text).map((block) =>
      block.type === 'list'
        ? h(
            'ul',
            { className: 'sb-answer-list' },
            block.items.map((item) =>
              h('li', {}, [
                h('span', { className: 'sb-bullet', 'aria-hidden': 'true' }),
                h('span', {}, renderInline(item, sourcesByNumber)),
              ]),
            ),
          )
        : h('p', {}, renderInline(block.text, sourcesByNumber)),
    ),
  );
}

export function renderSourceList(sources) {
  if (sources.length === 0) return null;
  return h('div', { className: 'sb-sources' }, [
    h('p', { className: 'sb-sources-label', text: 'Sources' }),
    h(
      'ol',
      {},
      sources.map((source) =>
        h('li', {}, [
          h('span', { className: 'sb-cite', text: String(source.n) }),
          h('span', {}, [source.documentName, h('span', { className: 'sb-muted', text: ` · page ${source.page}` })]),
        ]),
      ),
    ),
  ]);
}
