import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { parseSseChunk, readSse, renderChatContent, type ParsedSseEvent } from '../format';

/** A reply whose body arrives in the given pieces. */
function streamed(pieces: string[]): Response {
  const encoder = new TextEncoder();
  return new Response(new ReadableStream({
    start(controller) {
      for (const piece of pieces) controller.enqueue(encoder.encode(piece));
      controller.close();
    },
  }));
}

async function eventsOf(pieces: string[]): Promise<ParsedSseEvent[]> {
  const events: ParsedSseEvent[] = [];
  await readSse(streamed(pieces), event => events.push(event));
  return events;
}

describe('reading a streamed reply', () => {
  it('hands over each event in order, across frames split between pieces', async () => {
    expect(await eventsOf(['data: {"content":"Hel', 'lo"}\n\ndata: {"content":" there"}\n\n', 'data: [DONE]\n\n']))
      .toEqual([{ content: 'Hello' }, { content: ' there' }]);
  });

  it('passes on an error event with the words to show', async () => {
    expect(await eventsOf(['data: {"error":"assistant_unavailable","content":"Email me."}\n\ndata: [DONE]\n\n']))
      .toEqual([{ error: 'assistant_unavailable', content: 'Email me.' }]);
  });

  it('refuses a reply that stops before its done frame', async () => {
    await expect(eventsOf(['data: {"content":"Partial answer"}\n\n'])).rejects.toThrow('incomplete_stream');
    await expect(eventsOf([])).rejects.toThrow('incomplete_stream');
  });

  it('refuses a reply with anything left over after its done frame', async () => {
    await expect(eventsOf(['data: {"content":"Looks complete"}\n\ndata: [DONE]\n\ndata: {"content":"unterminated'])).rejects.toThrow('incomplete_stream');
  });

  it('ignores events that follow the done frame in the same piece', async () => {
    expect(await eventsOf(['data: {"content":"One"}\n\ndata: [DONE]\n\ndata: {"content":"Two"}\n\n'])).toEqual([{ content: 'One' }]);
  });

  it('refuses a reply with no body', async () => {
    await expect(readSse(new Response(null), () => undefined)).rejects.toThrow('no_body');
  });
});

describe('chat formatting helpers', () => {
  it('buffers split SSE frames until a complete frame arrives', () => {
    const first = parseSseChunk('', 'data: {"content":"Hel');

    expect(first.events).toEqual([]);
    expect(first.buffer).toBe('data: {"content":"Hel');

    const second = parseSseChunk(first.buffer, 'lo"}\n\ndata: [DONE]\n\n');

    expect(second.events).toEqual([{ content: 'Hello' }, { done: true }]);
    expect(second.buffer).toBe('');
  });

  it('renders markdown links without allowing injected HTML to execute', () => {
    const html = renderToStaticMarkup(
      <>{renderChatContent('Hi <img src=x onerror=alert(1)> [email](mailto:test@example.com)')}</>,
    );

    expect(html).toContain('&lt;img');
    expect(html).toContain('href="mailto:test@example.com"');
    expect(html).not.toContain('<img src=');
  });
});
