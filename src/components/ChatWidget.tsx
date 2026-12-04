'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Send, Loader2, X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { CHAT_UNAVAILABLE_RECRUITER_FALLBACK } from '@/data/profile';
import { readSse, renderChatContent } from '@/lib/chat/format';
import { VISITOR_LIMITS } from '@/lib/chat/policy';
import { blockedUntil, countdown, limitFrom, parseStatus, quotaFromHeader } from '@/lib/chat/quota';
import { ROLE } from '@/lib/site';
import type { ChatLimitNotice, ChatQuota } from '@/types/chat';

const OPEN_EVENT = 'portfolio:open-chat';

/** Opens the site's one assistant from anywhere on a page, such as the About section. */
export function openChat() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  displayOnly?: boolean;
}

const INITIAL_MESSAGE: Message = {
  role: 'assistant',
  content: 'I can answer questions about how I test AI workflows, the projects I built, my availability, or me personally.',
};

const SUGGESTED = [
  'How do you test an AI workflow?',
  'What did you build?',
  'What roles are you open to?',
];

function conversationHistory(messages: Message[]): Message[] {
  const history: Message[] = [];

  for (let index = 0; index < messages.length - 1; index += 1) {
    const user = messages[index];
    const assistant = messages[index + 1];
    if (
      user?.role === 'user'
      && assistant?.role === 'assistant'
      && !user.displayOnly
      && !assistant.displayOnly
    ) {
      history.push(user, assistant);
      index += 1;
    }
  }

  return history;
}

/** The selected CM speech badge inherits the site's light/dark ink, paper and cobalt. */
function ChatMark({ size }: { size: 28 | 44 }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} fill="none" aria-hidden="true" focusable="false" data-chat-mark className="shrink-0 rounded-full">
      <circle cx="32" cy="32" r="31" fill="rgb(var(--ink))"/>
      <path d="M32 13C20.8 13 12.5 20.6 12.5 30.6C12.5 40.6 20.8 48.2 32 48.2C35.2 48.2 38.2 47.6 40.8 46.5L49.5 49.8L46.9 42C49.8 38.9 51.5 34.9 51.5 30.6C51.5 20.6 43.2 13 32 13Z" fill="rgb(var(--page))"/>
      <g transform="translate(32 30.5) scale(0.55) translate(-31.6 -32)">
        <path fill="rgb(var(--ink))" d="M27.8 17.5L28.6 24.8H27.2C26.1 19.8 23.1 17 19.1 17C13.5 17 10.4 22.2 10.4 32C10.4 41.8 13.5 47 19.4 47C24.1 47 27.3 43.4 28.3 37L29.5 16.2H25.5V14.7H35.5L43.5 39.2L51.1 14.7H57.5V16.2H54.3V47.8H57.5V49.3H46.1V47.8H49.5V20.6L41.1 49.3H39.7L31.1 21.6L29.7 37.2C28.5 45 24.5 49.3 18.5 49.3C10.9 49.3 5.7 42.6 5.7 32C5.7 21.4 10.9 14.7 18.8 14.7C22.5 14.7 25.5 15.9 27.8 17.5Z"/>
      </g>
      <circle cx="48.5" cy="15.5" r="4" fill="rgb(var(--accent))" stroke="rgb(var(--ink))" strokeWidth="2"/>
    </svg>
  );
}

export default function ChatWidget() {
  const atHome = usePathname() === '/';
  const [open, setOpen] = useState(false);
  const [showTeaser, setShowTeaser] = useState(true);
  const [messages, setMessages] = useState<Message[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  // What the server last said the visitor has left, and the limit that stops them asking, if any.
  const [quota, setQuota] = useState<ChatQuota | null>(null);
  const [limit, setLimit] = useState<ChatLimitNotice | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const launch = () => {
      setOpen(true);
      setShowTeaser(false);
    };
    window.addEventListener(OPEN_EVENT, launch);
    return () => window.removeEventListener(OPEN_EVENT, launch);
  }, []);

  /** Says a limit in the conversation once, however often the server repeats it. */
  const showLimit = useCallback((notice: ChatLimitNotice) => {
    setLimit(notice);
    setMessages((previous) => {
      const withoutPending = previous.at(-1)?.role === 'assistant' && !previous.at(-1)?.content ? previous.slice(0, -1) : previous;
      return withoutPending.at(-1)?.content === notice.message
        ? withoutPending
        : [...withoutPending, { role: 'assistant', content: notice.message, displayOnly: true }];
    });
  }, []);

  // A quota read that started before a newer read or reply must not restore spent questions.
  const quotaRevision = useRef(0);
  const loadStatus = useCallback(async (signal?: AbortSignal) => {
    const revision = ++quotaRevision.current;
    let status: ReturnType<typeof parseStatus> = null;
    try {
      const res = await fetch('/api/chat', { signal });
      status = res.ok ? parseStatus(await res.json()) : null;
    } catch {
      // Unknown is shown as unknown: the footer falls back to the general limits.
    }
    if (signal?.aborted || revision !== quotaRevision.current) return;
    setQuota(status?.quota ?? null);
    if (status?.limit) showLimit(status.limit);
    else setLimit(null);
  }, [showLimit]);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    void loadStatus(controller.signal);
    const timer = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [open, loadStatus]);

  const waitUntil = blockedUntil(quota, limit, now);
  // The one-second tick is too coarse to end a short wait on time, so wake exactly when it ends.
  useEffect(() => {
    if (!waitUntil) return;
    const ends = Date.parse(waitUntil);
    const timer = window.setTimeout(() => setNow(Math.max(Date.now(), ends)), Math.max(0, ends - Date.now()));
    return () => window.clearTimeout(timer);
  }, [waitUntil]);
  // Once any shown countdown has run out, what the server said is out of date: ask it again.
  const resets = [limit?.resetAt, quota?.dayReset, quota?.weekReset].flatMap((reset) => (reset ? [Date.parse(reset)] : []));
  const countsAreStale = open && resets.some((reset) => now >= reset);
  useEffect(() => {
    if (countsAreStale) void loadStatus();
  }, [countsAreStale, loadStatus]);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 100);
  }, [open]);

  useEffect(() => () => {
    abortRef.current?.abort();
  }, []);

  function replaceLastAssistant(content: string, displayOnly = false) {
    setMessages((p) => {
      const updated = [...p];
      const last = updated[updated.length - 1];
      if (last?.role === 'assistant') {
        updated[updated.length - 1] = { role: 'assistant', content, displayOnly };
      }
      return updated;
    });
  }

  function appendAssistantContent(content: string) {
    setMessages((p) => {
      const updated = [...p];
      const last = updated[updated.length - 1];
      if (last?.role === 'assistant') {
        updated[updated.length - 1] = { role: 'assistant', content: last.content + content };
      }
      return updated;
    });
  }

  /** Puts the fallback in place of the pending answer and offers the question again. */
  function showFallback(question: string, content = CHAT_UNAVAILABLE_RECRUITER_FALLBACK) {
    replaceLastAssistant(content, true);
    setLastFailedPrompt(question);
  }

  /** Shows one reply from the chat route: a refusal, or the answer as it streams in. Throws when the reply is neither. */
  async function showReply(res: Response, question: string) {
    const serverQuota = quotaFromHeader(res);
    if (serverQuota || res.status === 429) quotaRevision.current++;
    if (serverQuota) setQuota(serverQuota);
    if (res.status === 429) {
      showLimit(await limitFrom(res, Date.now()));
      return;
    }
    if (!res.ok && !res.headers.get('content-type')?.includes('text/event-stream')) {
      throw new Error(`${res.status}`);
    }
    await readSse(res, (event) => {
      if (event.error) showFallback(question, event.content || undefined);
      else if (event.content) appendAssistantContent(event.content);
    });
  }

  async function send(text?: string) {
    const msg = (text ?? input).trim();
    if (!msg || loading || waitUntil) return;
    setInput('');
    setLoading(true);
    setLastFailedPrompt(null);

    const history = conversationHistory(messages);
    setMessages((p) => [...p, { role: 'user', content: msg }, { role: 'assistant', content: '' }]);
    abortRef.current?.abort();
    const abortController = new AbortController();
    abortRef.current = abortController;

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: msg, conversationHistory: history }),
        signal: abortController.signal,
      });

      await showReply(res, msg);
    } catch {
      if (!abortController.signal.aborted) showFallback(msg);
    } finally {
      if (abortRef.current === abortController) {
        abortRef.current = null;
        setLoading(false);
      }
    }
  }

  const fresh = messages.length === 1;
  // While the whole site's budget is used up, the visitor's own count would only mislead.
  const showOwnCount = quota !== null && !(waitUntil && limit?.error === 'weekly_budget');
  const teaserVisible = atHome && showTeaser && !open;

  useEffect(() => {
    if (!teaserVisible) return;
    const dismiss = () => setShowTeaser(false);
    const timer = window.setTimeout(dismiss, 6000);
    window.addEventListener('scroll', dismiss, { once: true, passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', dismiss);
    };
  }, [teaserVisible]);

  const closeChat = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      setMessages((previous) => {
        const last = previous[previous.length - 1];
        return last?.role === 'assistant' && !last.content ? previous.slice(0, -1) : previous;
      });
    }
    abortRef.current = null;
    setLoading(false);
    setOpen(false);
  }, []);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeChat();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, closeChat]);

  function openFromTeaser() {
    setOpen(true);
    setShowTeaser(false);
  }

  return (
    <div data-chat-widget className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3 md:bottom-6 md:right-6">
      {open && (
        <div
          role="dialog"
          aria-label="Chat with Camilo's assistant"
          className="panel flex w-[min(360px,calc(100vw-40px))] flex-col overflow-hidden shadow-2xl shadow-black/10"
          style={{ height: 'min(480px, calc(100dvh - 120px))' }}
        >
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <div className="flex items-center gap-2.5">
              <ChatMark size={28} />
              <div>
                <p className="text-sm font-semibold leading-none text-ink">Ask Camilo</p>
                <p className="mt-1 text-xs text-muted">{ROLE}</p>
              </div>
            </div>
            <button
              onClick={closeChat}
              className="btn-icon shrink-0 hover:bg-surface-2"
              aria-label="Close chat"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  data-chat-message-role={m.role}
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    m.role === 'user' ? 'rounded-br-sm bg-ink text-page' : 'rounded-bl-sm bg-surface-2 text-ink'
                  }`}
                >
                  {m.content ? (
                    <div>{renderChatContent(m.content)}</div>
                  ) : loading && i === messages.length - 1 ? (
                    <span className="flex h-4 items-center gap-1" aria-label="Thinking">
                      <span className="h-1.5 w-1.5 typing-dot rounded-full bg-muted" style={{ animationDelay: '0ms' }} />
                      <span className="h-1.5 w-1.5 typing-dot rounded-full bg-muted" style={{ animationDelay: '200ms' }} />
                      <span className="h-1.5 w-1.5 typing-dot rounded-full bg-muted" style={{ animationDelay: '400ms' }} />
                    </span>
                  ) : null}
                </div>
              </div>
            ))}

            {fresh && !waitUntil && (
              <div className="flex flex-col gap-1.5 pt-1">
                {SUGGESTED.map((q) => (
                  <button
                    key={q}
                    onClick={() => send(q)}
                    className="rounded-md border border-line px-3 py-3 text-left text-xs text-muted transition-colors hover:border-ink hover:text-ink"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            {lastFailedPrompt && !loading && (
              <button
                type="button"
                onClick={() => send(lastFailedPrompt)}
                className="rounded-md border border-accent px-3 py-3 text-left text-xs text-accent transition-colors hover:bg-accent hover:text-accent-ink"
              >
                Retry last question
              </button>
            )}

            <div ref={bottomRef} />
          </div>

          <div className="border-t border-line px-3 py-3">
            <p className="mb-2 px-1 text-xs leading-relaxed text-muted" data-chat-quota>
              {showOwnCount && (
                <>
                  {quota.remainingDay} of {VISITOR_LIMITS.perDay} questions left today, {quota.remainingWeek} of {VISITOR_LIMITS.perWeek} this week.{' '}
                </>
              )}
              {waitUntil ? (
                <span className="text-ink">
                  You can ask again in <span role="timer" className="tabular-nums">{countdown(waitUntil, now)}</span>.
                </span>
              ) : quota ? (
                <>Today&apos;s count resets in <span role="timer" className="tabular-nums">{countdown(quota.dayReset, now)}</span>.</>
              ) : (
                <>Up to {VISITOR_LIMITS.perDay} questions a day, {VISITOR_LIMITS.perWeek} a week.</>
              )}
            </p>
            <div className="flex items-center gap-2 rounded-md border border-line-strong bg-page px-3 py-1.5 focus-within:border-ink">
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                disabled={loading || waitUntil !== null}
                placeholder="Ask anything..."
                aria-label="Your question"
                className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted disabled:opacity-50"
              />
              <button
                onClick={() => send()}
                disabled={loading || waitUntil !== null || !input.trim()}
                aria-label="Send message"
                className="btn-primary h-11 w-11 flex-shrink-0 p-0 disabled:opacity-30"
              >
                {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>
        </div>
      )}

      {teaserVisible && (
        <div
          role="button"
          tabIndex={0}
          onClick={openFromTeaser}
          onKeyDown={(e) => {
            if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              openFromTeaser();
            }
          }}
          className="animate-fade-in relative max-w-[240px] cursor-pointer select-none rounded-xl bg-ink py-3 pl-3.5 pr-14 text-xs leading-snug text-page shadow-lg"
        >
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowTeaser(false);
            }}
            aria-label="Dismiss"
            className="absolute right-1 top-1 flex h-11 w-11 items-center justify-center rounded text-page transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </button>
          Ask how I test AI workflows.
          {/* 7px half-width, 15px in: centred over the 44px launcher below. */}
          <span
            aria-hidden
            className="absolute -bottom-[7px] right-[15px] h-0 w-0 border-l-[7px] border-r-[7px] border-t-[7px] border-l-transparent border-r-transparent border-t-ink"
          />
        </div>
      )}

      <button
        onClick={() => {
          if (open) {
            closeChat();
          } else {
            setOpen(true);
          }
          setShowTeaser(false);
        }}
        // 44px is the smallest the site allows a control to be on a touch screen.
        className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border border-line bg-surface p-0 text-ink shadow-lg transition-transform hover:scale-105"
        aria-label={open ? 'Close chat' : 'Chat with AI assistant'}
        aria-expanded={open}
      >
        {open ? (
          <X className="h-4 w-4" />
        ) : (
          <ChatMark size={44} />
        )}
      </button>
    </div>
  );
}
