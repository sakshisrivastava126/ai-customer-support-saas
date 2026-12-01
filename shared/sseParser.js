const LINE_BREAK_PATTERN = /\r\n|\r|\n/;
const CARRIAGE_RETURN = '\r';
const COMMENT_PREFIX = ':';
const DEFAULT_EVENT_NAME = 'message';

export function createSSEParser(onEvent) {
  let buffer = '';
  let eventName = '';
  let dataLines = [];

  function dispatch() {
    if (dataLines.length > 0) onEvent({ event: eventName || DEFAULT_EVENT_NAME, data: dataLines.join('\n') });
    eventName = '';
    dataLines = [];
  }

  function processLine(line) {
    if (line === '') {
      dispatch();
      return;
    }
    if (line.startsWith(COMMENT_PREFIX)) return;
    const colonIndex = line.indexOf(':');
    const field = colonIndex === -1 ? line : line.slice(0, colonIndex);
    let value = colonIndex === -1 ? '' : line.slice(colonIndex + 1);
    if (value.startsWith(' ')) value = value.slice(1);
    if (field === 'event') eventName = value;
    else if (field === 'data') dataLines.push(value);
  }

  return {
    push(text) {
      buffer += text;
      let match = LINE_BREAK_PATTERN.exec(buffer);
      while (match !== null) {
        const endsWithLoneCarriageReturn = match[0] === CARRIAGE_RETURN && match.index === buffer.length - 1;
        if (endsWithLoneCarriageReturn) break;
        processLine(buffer.slice(0, match.index));
        buffer = buffer.slice(match.index + match[0].length);
        match = LINE_BREAK_PATTERN.exec(buffer);
      }
    },
  };
}
