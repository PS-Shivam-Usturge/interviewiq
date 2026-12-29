# InterviewIQ — Evaluation Report

Run at 2026-12-29T13:13:55.055Z · 56 cases · LLM judge on · filter: all

## Summary

**56/56 passed (100%)**

| Agent | Passed | Pass rate |
|---|---|---|
| parseAgent | 10/10 | 100% |
| questionAgent | 13/13 | 100% |
| answerAgent | 11/11 | 100% |
| reportAgent | 11/11 | 100% |
| orchestrator | 10/10 | 100% |
| interviewMemory | 1/1 | 100% |

## Quality gates

| Gate | Result |
|---|---|
| Pass rate ≥ 80% | ✅ 100% |
| No regressions vs baseline | ✅ (baseline 2026-10-09T10:26:56.756Z) |

## LLM-as-judge results

| Case | Method | Result | Detail |
|---|---|---|---|
| question-010 | free-form judge | pass | 9/10 |
| question-011 | rubric `question_bank` | pass | mean 4.8/5 — relevance 5, personalisation 4, difficulty_fit 5, coverage 5, clarity 5 |
| question-012 | pairwise vs reference (swapped) | win | position-consistent: true |
| answer-011 | rubric `answer_evaluation` | pass | mean 5/5 — grade_agreement 5, justification 5, flag_accuracy 5 |
| report-010 | free-form judge | pass | 9/10 |
| report-011 | rubric `report` | pass | mean 5/5 — evidence 5, calibration 5, balance 5, usefulness 5 |
| orch-009 | rubric `followup_question` | pass | mean 4.33/5 — targets_gap 5, specificity 5, neutrality 3 |

## Failures and failure modes

No failing cases.

## Watch list (borderline signals in passing cases)

- **orch-009** (followup_question): neutrality 3/5 — Mentions idempotency keys by name which slightly hints at the answer, but framed as hypothetical and not leading toward a specific answer
