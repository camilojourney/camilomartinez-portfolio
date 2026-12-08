# ADR 0002 - An exact question sheet for the public chat

**Date:** 2026-12-08
**Status:** Accepted
**Deciders:** Camilo Martinez (approved on his review deck, rounds 1 and 2, 2026-12-08)

## Context

The chat answered an approved FAQ question word for word only when the visitor typed that exact question. Every other message, including the three suggestion chips, went to the model, which costs money and takes about half a second. The training question (Q-24) always went to the model, and with the weekly figures off it said the data was not published, which the owner marked wrong. Two review follow-ups were open: follow-up questions whose meaning depends on the conversation, and chips that never reached a direct answer.

## Decision

One question sheet, `src/lib/chat/question-sheet.ts`:

- Each FAQ entry has its approved question plus the other phrasings the owner approved (`FAQ_ALSO_ASKED` in `src/data/profile.ts`). The three widget chips are phrasings of Q-13, Q-15 and Q-02 (`CHAT_SUGGESTIONS`, one source for the widget and the sheet).
- Lookup is exact on the normalized text (`normalizeQuestion`). No fuzzy matching, no embeddings, no new index. A phrasing claimed by two entries stops the server loading and fails a test.
- A hit answers with no ledger entry and no model call. Text entries give the approved text word for word. Q-24 (training) and Q-29 (habits, new) fill a fixed template from the last full week of the approved weekly view `chat_public_weekly`, as the owner worded it on the deck: indicators for show-up rate, typical week and range, last week against his recent average, and the within-week spread in ± minutes (closer to zero is steadier). No clock times. No verdict about whether he is steady.
- A direct answer is given only as the first message, unless the entry is context-free. Only Q-27 ("Can I see the code?") is context-dependent.
- With the weekly figures off, an unreadable view or no full week, a weekly entry gives its approved no-numbers text and links the dashboards. A rendered weekly answer is kept in memory for 15 minutes so direct answers, which spend no allowance, cannot hammer the database.
- The view gains three columns (wake, workout and bedtime spread in whole minutes), the figures the public Accountability Partner page already shows. Migration 0020 is not applied to the live database, so it was amended in place.
- Q-25 and every other message go to the model, as before.

## Consequences

### Positive
- A sheet hit costs $0 and takes under a millisecond (a weekly answer adds one query of about 15 ms, usually cached).
- A wrong direct answer can only come from a phrasing the owner approved himself, and is caught by an offline routing fixture, not a paid run.
- The training question finally has numbers, from approved data only.

### Negative
- Unlisted phrasings still reach the model. The owner adds a phrasing as one line in `profile.ts`.
- Spreads need three extra view columns, a schema change to an unapplied migration.
- The view holds 13 weeks, so "against his recent average" uses at most 11 earlier weeks, not the page's 6-month baseline.

### Neutral
- Spanish phrasings, and answering in the visitor's language, are not part of this change. The owner mentioned them at the end of review; they need his explicit list.

## Alternatives Considered

| Option | Reason rejected |
|--------|----------------|
| Keyword or BM25 scoring with a threshold | A false match is served word for word with nothing checking it |
| Embedding index (as the 2025 agent used) | Second vendor and key, probabilistic, breaks spec 008's "no retrieval index" rule |
| The model picks a sheet entry | Extra round trip on every question and run-to-run variation |
| New database indexes or views for speed | The weekly query takes 2 to 5 ms on tables under 900 rows; nothing to gain |
| Show the clock times of his routine | The owner wanted deviation, not his wake-up hour |
