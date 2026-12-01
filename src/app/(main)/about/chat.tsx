'use client';

import { openChat } from '@/components/ChatWidget';

/** The About page's way into the site's one assistant. It holds no conversation of its own. */
export default function Chat() {
  return (
    <div className="p-6">
      <p className="body-muted">Ask about my projects, how I build and test them, or my availability.</p>
      <button type="button" className="btn-primary mt-4" onClick={openChat}>
        Open the assistant
      </button>
    </div>
  );
}
