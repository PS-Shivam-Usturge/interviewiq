# InterviewIQ — Evaluation Report

Run at 2026-12-31T05:47:01.719Z · 95 cases · LLM judge on · filter: all

## Summary

**95/95 passed (100%)**

| Part | Passed | Pass rate |
|---|---|---|
| documentParser | 12/12 | 100% |
| questionWriter | 13/13 | 100% |
| questionAgent | 3/3 | 100% |
| answerScorer | 11/11 | 100% |
| reportAgent | 13/13 | 100% |
| orchestrator | 19/19 | 100% |
| interviewMemory | 1/1 | 100% |
| interviewRules | 23/23 | 100% |

## Quality gates

| Gate | Result |
|---|---|
| Pass rate ≥ 80% | ✅ 100% |
| No regressions vs baseline | ✅ (baseline 2026-12-31T05:17:50.930Z) |

## LLM-as-judge results

| Case | Method | Result | Detail |
|---|---|---|---|
| question-010 | free-form judge | pass | 9/10 |
| question-011 | rubric `question_bank` | pass | mean 4.8/5 — relevance 5, personalisation 5, difficulty_fit 5, coverage 5, clarity 4 |
| question-012 | pairwise vs reference (swapped) | tie | position-consistent: false |
| question-014 | rubric `adaptation` | pass | mean 5/5 — responsive 5, level 5, information 5, clarity 5 |
| question-015 | rubric `adaptation` | pass | mean 5/5 — responsive 5, level 5, information 5, clarity 5 |
| answer-011 | rubric `answer_evaluation` | pass | mean 4.67/5 — grade_agreement 5, justification 5, flag_accuracy 4 |
| report-010 | free-form judge | pass | 8/10 |
| report-011 | rubric `report` | pass | mean 5/5 — evidence 5, calibration 5, balance 5, usefulness 5 |
| orch-009 | rubric `followup_question` | pass | mean 5/5 — targets_gap 5, specificity 5, neutrality 5 |
| orch-018 | free-form judge | pass | 9/10 |

## Failures and failure modes

No failing cases.

## Watch list (borderline signals in passing cases)

- **question-012** (pairwise): verdict flipped when A/B order was swapped → position bias detected; scored as **tie**, not as a win.
