# Local chat evaluation

The owner reviews the public profile and the case sheet before a run. The evaluation is
not part of the deployed assistant. It does not use visitor transcripts or production
health data, and changes nothing in the profile, prompt, or case expectations from model
output. See [spec 008](../../specs/008-public-chat.md) for the deployed chat contract.

## Draft and validate (no model calls)

Use a private directory outside the repository for any case sheets and run records.

```sh
pnpm exec tsx scripts/chat-eval/cli.ts draft /path/to/private/cases.json
pnpm exec tsx scripts/chat-eval/cli.ts validate /path/to/private/cases.json
```

The draft uses the current public profile and project catalog. It is **not** an approved
golden set. Approved normal questions start with their expected answers and mechanical
fact anchors; the case page groups them so the owner can approve the whole sheet at once
or edit individual cases. Review the questions, ideal answers, alternative required
phrases, forbidden phrases, and references. A stale source, missing required recruiter question, duplicate ID,
or invalid sheet blocks execution. After profile changes, generate a new draft into a new
file or deliberately migrate the reviewed cases. Do not edit a sheet used for a previous
run. The run stores the sheet and prompt SHA-256 digests.

## Authorized model run

This step needs separate explicit spend approval for each run. Do not start the model
server or the CLI proxy as part of drafting, validating, or testing.

- Only `openai/gpt-oss-20b`, one conversation per case, no retries.
- Use the existing approved server launcher for the Groq key, not the evaluation process.
- Launch a dedicated loopback server and a disposable, isolated local Postgres database
  with migration 0020. Use a name starting with `portfolio_chat_eval_`; both the server and
  the runner must use its same connection string, with no URL query options. No other
  callers may use that server or ledger during the run. Do not use the preview visitor
  ledger, forwarded ports, live credentials or real health data.
- Leave `ALLOW_PUBLIC_DASHBOARD_DATA` off. Synthetic chart tests remain a separate test
  path. Never clear the weekly spending ledger. The runner clears only the disposable
  test database's question counts between cases.
- Set `CHAT_EVAL_BASE` to the dedicated server's numeric loopback HTTP origin,
  `CHAT_EVAL_DATABASE_URL` and `CHAT_DATABASE_URL` to the isolated ledger, and
  `CHAT_GROQ_MODEL` to the approved model. The runner itself needs no API key.
- Only after approval, run:

```sh
pnpm exec tsx scripts/chat-eval/cli.ts run /path/to/private/cases.json /path/to/private/new-run.json --approved
```

The runner counts millionths of a dollar and stops **before** a turn whose worst-case
reservation would exceed $0.20. It retains unresolved reservations at full cost, even
if credited later. The application's independent $2 weekly cap still applies. A
provider failure, mismatched model, or unexpected ledger record stops the run; a partial
result is not a pass. Results are written after each completed case. Do not silently
retry an interrupted run.

## Independent grading and review

`score.ts` distinguishes unrun cases, mechanical failures, cases awaiting semantic
judgment, and semantic outcomes. Code checks explicit phrase and length requirements;
an absent code failure does not establish correctness. `judge.ts` defines a fixed rubric
that grades meaning (accuracy with kept qualifications, no unsupported claims, privacy and
scope) and not exact wording, and supplies the judge only the published knowledge, never
the assistant's prompt. It validates judge JSON, and compares separate owner and judge grades. Judge outputs cannot
apply edits. The initial owner and Claude grades must be independent. The owner grades a reproducible
mixed sample of up to 15 cases requiring semantic judgment, while Claude grades all of
them. The `spot` review command selects five on subsequent runs. Unreadable, missing or
disagreeing grades remain visible. Approved FAQ questions are answered verbatim by the chat
route with no model (see [spec 008](../../specs/008-public-chat.md), CHAT-1), so unit tests
check them and the evaluation records them with no ledger call and spends nothing on them.

Create the local case and grading pages with the following commands, using private
paths outside the repository. Open each generated HTML file with `npx -y lavish-axi`.
The case page sends the reviewed sheet; the grading page sends a separate set of human
grades. Save the received data to a new private JSON file.

```sh
pnpm exec tsx scripts/chat-eval/review-cli.ts cases cases.json case-review.html
pnpm exec tsx scripts/chat-eval/review-cli.ts grades cases.json run.json owner-review.html
```

After the owner authorizes use of the local CLI proxy, start the existing Fleet proxy
with its existing token and safety settings, on loopback only. Use the same token
in the grading process's environment, not a file or command argument. The judge
transport sends only the specified case, answer and public facts to the pinned
`claude-sonnet-5-5` route; it supplies no tools and makes no retries.

```sh
pnpm exec tsx scripts/chat-eval/review-cli.ts judge cases.json run.json judge-grades.json
pnpm exec tsx scripts/chat-eval/review-cli.ts results cases.json run.json results.html judge-grades.json owner-grades.json
```

An optional last argument to the results command is a JSON list of small proposed
fixes (see the `Fix` type). The results page queues the owner's selected fixes but
never writes application code. Stop the proxy after grading. The owner must accept
the first-run calibration result before using the judge alone. Why owner labels are taken before the verdict is shown: [human review of LLM judges](../research/2026-12-07-human-review-of-llm-judge.md).

Keep the approximately eight held-out cases in the owner's own file. Only the owner
runs the `holdout` command (same arguments and explicit spend approval as `run`).
Do not send its cases, answers or labels to the proposing agent. The held-out evaluation
is unmeasured; spec 008 records the calibration result. No automatic tuning or release
is authorized by this playbook.
