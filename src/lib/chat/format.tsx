import type { ReactNode } from 'react';

export interface ParsedSseEvent {
  content?: string;
  error?: string;
  done?: boolean;
}

export interface SseParseResult {
  events: ParsedSseEvent[];
  buffer: string;
}

export function parseSseChunk(buffer: string, chunk: string): SseParseResult {
  const combined = buffer + chunk;
  const frames = combined.split(/\n\n/);
  const nextBuffer = frames.pop() ?? '';
  const events: ParsedSseEvent[] = [];

  for (const frame of frames) {
    const dataLines = frame
      .split('\n')
      .filter((line) => line.startsWith('data: '))
      .map((line) => line.slice(6));

    if (dataLines.length === 0) {
      continue;
    }

    const data = dataLines.join('\n');
    if (data === '[DONE]') {
      events.push({ done: true });
      continue;
    }

    try {
      const parsed = JSON.parse(data) as { content?: unknown; error?: unknown };
      const event: ParsedSseEvent = {};
      if (typeof parsed.content === 'string') {
        event.content = parsed.content;
      }
      if (typeof parsed.error === 'string') {
        event.error = parsed.error;
      }
      if (event.content || event.error) {
        events.push(event);
      }
    } catch {
      events.push({ error: 'invalid_stream_frame' });
    }
  }

  return { events, buffer: nextBuffer };
}

/**
 * Reads a streamed reply to its end, handing over each event as it arrives. Throws unless the
 * stream closed with its done frame and nothing after it, so a cut-off answer is never taken as
 * a whole one.
 */
export async function readSse(response: Response, onEvent: (event: ParsedSseEvent) => void): Promise<void> {
  const reader = response.body?.getReader();
  if (!reader) throw new Error('no_body');
  const decoder = new TextDecoder();
  let buffer = '';
  let finished = false;
  const take = (chunk: string) => {
    const parsed = parseSseChunk(buffer, chunk);
    buffer = parsed.buffer;
    for (const event of parsed.events) {
      if (finished) return;
      if (event.done) finished = true;
      else onEvent(event);
    }
  };

  while (!finished) {
    const { done, value } = await reader.read();
    if (done) break;
    take(decoder.decode(value, { stream: true }));
  }
  take(decoder.decode());
  if (!finished || buffer.length > 0) throw new Error('incomplete_stream');
}

function pushText(nodes: ReactNode[], text: string, keyPrefix: string) {
  if (!text) return;
  nodes.push(text);
}

function renderInlineMarkdown(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const linkRegex = /\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]*|mailto:[^\s)]+)\)|(https?:\/\/[^\s)]+)/g;
  let lastIndex = 0;
  let index = 0;
  let match: RegExpExecArray | null;

  while ((match = linkRegex.exec(text)) !== null) {
    pushText(nodes, text.slice(lastIndex, match.index), `${keyPrefix}-text-${index}`);
    const markdownLabel = match[1];
    const markdownHref = match[2];
    const bareHref = match[3];
    const href = markdownHref ?? bareHref;
    const label = markdownLabel ?? bareHref;

    if (href && label) {
      const isExternal = href.startsWith('http');
      nodes.push(
        <a
          key={`${keyPrefix}-link-${index}`}
          href={href}
          {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
          className="link"
          style={{ color: 'inherit', textDecorationColor: 'currentColor' }}
        >
          {label}
        </a>,
      );
    }

    lastIndex = linkRegex.lastIndex;
    index += 1;
  }

  pushText(nodes, text.slice(lastIndex), `${keyPrefix}-text-tail`);
  return nodes;
}

function renderBoldSegments(text: string, keyPrefix: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.flatMap((part, index): ReactNode[] => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return [
        <strong key={`${keyPrefix}-bold-${index}`} className="font-semibold text-current">
          {renderInlineMarkdown(part.slice(2, -2), `${keyPrefix}-bold-${index}`)}
        </strong>,
      ];
    }
    return renderInlineMarkdown(part, `${keyPrefix}-inline-${index}`);
  });
}

export function renderChatContent(text: string): ReactNode {
  return text.split('\n').map((line, index) => {
    const trimmed = line.trim();
    const key = `chat-line-${index}`;

    if (!trimmed) {
      return <br key={key} />;
    }

    if (trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
      return (
        <div key={key} className="my-0.5 flex gap-1.5">
          <span aria-hidden className="shrink-0 opacity-60">•</span>
          <span>{renderBoldSegments(trimmed.slice(2), key)}</span>
        </div>
      );
    }

    return <span key={key}>{renderBoldSegments(line, key)}{index < text.split('\n').length - 1 ? <br /> : null}</span>;
  });
}
