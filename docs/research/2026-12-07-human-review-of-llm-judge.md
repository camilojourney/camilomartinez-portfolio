# Human review of LLM-judge verdicts

Status: finished. Confidence: **reduced: one provider (Perplexity), no second opinion.**

## Question

How should one human reviewer check the pass/fail verdicts of an LLM judge on chat answers,
so that the agreement number means something?

## Recommendation

Use a **blind-first, two-pass** review.

- **Pass 1, blind (every card).** Show the question, the answer, the reference answer and the
  rubric. Hide the judge's verdict and its reasoning. The reviewer records Pass, Fail or Unsure,
  plus an optional one-line note. Labels lock when submitted. These blind labels are the measurement.
- **Pass 2, reveal (disagreements only).** Queue the disagreements, the Unsure cards and about five
  random agreements. Show the judge's verdict and reasoning, ask "Is the judge's evaluation accurate?",
  and record a failure-type tag and a note. Pass 2 produces notes for improving the judge prompt;
  it does not produce the agreement number.

Options considered and not chosen:

- **Verdict visible up front.** Faster, but agreement then becomes an upper bound, not an estimate.
- **Reveal after each card.** A close second. It protects each card equally, but the judge's
  reasoning on one card may shape the next card. No study measured that cross-card effect.
- **Half blind, half visible.** Too few blind labels to detect anchoring or to tighten the estimate.

### Main reasons

- Reviewers are pulled toward what they see. The studies reviewed found anchoring of very
  different sizes, from negligible to more than 30 points of agreement, depending on task and population.
- The judge's written reasoning is an anchor in its own right, not only its verdict. Hide both in Pass 1.
- The number you want is agreement made before seeing the verdict. Only blind labels give that.
- Unsure is a real answer. Report it as its own count, not folded into agree or disagree.
- Report failures separately (true positive and true negative rates, with failure as the positive
  class), not one pooled accuracy. Raw agreement alone misleads when failures are rare.
- With one reviewer and 40 items, the result is a smoke test and a preliminary calibration set,
  not a certification. Keep a fresh held-out set for the final estimate.

## Key sources

Titles and URLs as listed in the Phrona citations file for this study:

- [Hamel Husain's judge guide](https://hamel.dev/llm-judge/)
- [Langfuse calibration guide](https://langfuse.com/guides/llm-as-a-judge-calibration-skill)
- [Arize align-evals workflow](https://arize.com/docs/ax/evaluate/align-evals-to-human-feedback.md)
- [Braintrust human review](https://docs.braintrust.dev/annotate/human-review)
- [Potato annotator guide](https://www.potatoannotator.com/docs/guides/llm-judge-human-agreement)
- [Dietz's guidance on human-in-the-loop judging](https://www.cs.unh.edu/~dietz/blog/how-to-incorporate-humans-into-llm-eval.html)
- [Dietz and colleagues](https://arxiv.org/html/2504.19076)
- [Agudo et al. 2024](https://cognitiveresearchjournal.springeropen.com/articles/10.1186/s41235-023-00529-3)
- [The LLM Effect](https://arxiv.org/html/2410.04699v1)
- [Just Put a Human in the Loop?](https://arxiv.org/html/2507.15821)
- [Bias in the Loop](https://arxiv.org/html/2509.08514)
- [Kim et al.](https://arxiv.org/html/2502.08554v1)
- [Bansal et al.](https://arxiv.org/html/2006.14779v1)
- [Buçinca et al.](https://arxiv.org/html/2102.09692)
- [Rastogi et al.](https://arxiv.org/html/2010.07938v2)
- [Eugene Yan](https://eugeneyan.com/writing/llm-evaluators)
- [agreement-metrics paper](https://arxiv.org/html/2606.00093v1)
- [FAQ](https://hamel.dev/blog/posts/evals-faq/how-do-i-know-if-i-can-trust-my-automated-eval.html)
- [Annotators' judgments change with the order they see items](https://aclanthology.org/2024.uncertainlp-1.8/)

The full list (34 entries) is in the study's citations file. Some of its entries carry generic
titles (for example "blog" or "judge study"), which are reproduced here as the file gives them.

## Confidence

**Reduced: one provider (Perplexity), no second opinion.** A second study with Gemini failed setup
before sending, and the Grok fallback failed with `custody-uncertain`, so no second report exists.
The Wilson and bootstrap intervals and the deference arithmetic in the report are the report's own
calculations, not published results. Effect sizes come mostly from crowd workers and students; no
study in the set covers one expert checking binary QA verdicts, so the effect size for this setup is unknown.

## How it was applied in this repo

Two rounds of owner review of the chat evaluation, run on 2026-12-07 and 2026-12-08:

- **Review design.** Each card shows the question, the answer and the reference first. The judge's
  verdict stays hidden until the reviewer makes an own call (Pass, Fail or Not sure). Picking a call
  is also the reveal. This is the report's per-card reveal (option B), not the full two-pass flow:
  disagreements were analysed after scoring, not sent as a separate Pass 2 deck. Unsure is counted
  separately and excluded from the score.
- **Agreement, round 1 (40 cards).**
  - Own calls before the reveal (the calibration number): 30/40 = 75% agreement with the judge.
    The old judge on the same answers: 21/40 = 52%.
  - Verdict visible when the reviewer chose: 32/37 = 86% (3 Unsure excluded). The old judge: 19/37 = 51%.
  - The gap between 75% and 86% is the anchoring the research describes. On 6 cards the final
    choice differed from the reviewer's earlier own call.
  - The judge was stricter than the reviewer on dropped qualifications and unsupported negative claims.
  - The reviewer called Pass on 38 of 40 own calls, so leniency or reflex use of one key is possible.
  - Wilson 95% interval for 30/40: about 59-86%. Preliminary.
- **Confidence-threshold review, round 2 (run 3, 2026-12-08).** The owner asked for a confidence level
  on each grade and to see only grades under 80%. Every answer now carries a reviewer confidence
  estimate. That estimate is uncalibrated and was not checked against the owner's calls. 84 answers
  on 42 questions were at or above 80% and were accepted on that rule without owner review, including
  some judged failures. The owner's deck kept 17 questions (34 answers) under 80%. The 80% threshold
  has not been validated.

## Provenance

- Phrona study: `eval-human-review-judge-20261207` (topic "Human review of LLM judges"), 2026-12-07
- Report: Perplexity, authentic file sha256
  `fb97cb8a75317d035d61b860f35dfa714a4a72c2878769af46b6263c5c1f703b` (13,067 bytes)
- Study outcome: reduced (no second provider report)
