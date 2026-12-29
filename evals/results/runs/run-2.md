# InterviewIQ — Agent Scorecard (run-2)

Each agent is scored 0–100 on 3 role/resume pairs against an answer key.
The sample is small, so treat a score as an indicator, not proof. LLM output varies, so scores move a little between runs.

| Agent | Score | Target | Verdict | Senior Payments Engineer · strong match | AI Engineer role · .NET developer (skills mismatch) | Junior Data Analyst · recent graduate |
|---|---|---|---|---|---|---|
| Parse agent | **99/100** | 90 | ✅ Strong | 100 | 99 | 98 |
| Question agent | **96/100** | 95 | ✅ Strong | 98 | 93 | 98 |
| Answer agent | **96/100** | 95 | ✅ Strong | 96 | 100 | 92 |

Verdict: **Strong** = target met and 90 or more · **Good** = target met · **Needs improvement** = below target.

## Is each agent good, and why?

### Parse agent: Strong (99/100)

- 34 of 36 checks got full marks
- Full marks in every role: JD: role title, JD: seniority, JD: years required, JD required skills: found, JD required skills: stated in document, JD: nice-to-have kept separate, Resume: name, Resume: current title, Resume: years, Resume skills: found, Resume: education
- Lost points on:
  - AI Engineer role — Resume skills: stated in document (87%): not stated (inferred or invented): SQL Optimization, CI/CD Pipeline Setup
  - Junior Data Analyst — Resume skills: stated in document (77%): not stated (inferred or invented): Data Cleaning, Pivot Tables, Data Analysis

### Question agent: Strong (96/100)

- 26 of 30 checks got full marks
- Full marks in every role: 8 questions, Category mix, No duplicates, Key topics covered, Judge: relevance, Judge: personalisation, Judge: difficulty_fit
- Lost points on:
  - Senior Payments Engineer — Judge: coverage (75%): 4/5 — Q1 opening/motivation, Q2 opening/background, Q3-Q5 technical, Q6 behavioural, Q7 scenario, Q8 closing. All five categories present, no near-duplicates. Minor note: two opening questions but they serve distinct purposes.
  - AI Engineer role — Uses the candidate's background (50%): 1 questions
  - AI Engineer role — Judge: clarity (75%): 4/5 — All 8 are single clear prompts. Q2 has three sub-parts ('what problem, how built, where fell short') which could be considered a slight tangle, but they scaffold a single coherent answer. Otherwise all crisp.
  - Junior Data Analyst — Judge: clarity (75%): 4/5 — All eight questions are single, focused prompts. Q3 has two parts (how identified + write SQL) but they are tightly related and appropriate together.

### Answer agent: Strong (96/100)

- 18 of 18 scores were within ±1 of the reference score
- 15 of 18 answers got the right flags
- 3 of 3 roles had all answers ranked in the right order
- Lost points on:
  - Senior Payments Engineer — A3 (weak): flags (0%): vague, evasive, no_examples, overconfident
  - Junior Data Analyst — A8 (weak): flags (0%): inaccurate, overconfident
  - Junior Data Analyst — A16 (weak): flags (0%): inaccurate, contradicts_resume

## Report agent and orchestrator — behaviour tests

These two make judgement calls that have no single correct answer, so they are tested for correct behaviour
(evals/runner.js) instead of a 0–100 score. A pass means "behaved as required", not "100% accurate".

| Agent | Tests passed | LLM judge | Failures |
|---|---|---|---|
| Report agent | 11/11 | 5/5 (evidence 5, calibration 5, balance 5, usefulness 5) | none |
| Orchestrator | 10/10 | 5/5 (targets_gap 5, specificity 5, neutrality 5) | none |

Run at 2026-12-29T14:09:12.180Z · full details in report.md

# Full evidence

## Parse agent — 99/100

Average of 12 checks per scenario: extracted fields compared with the answer key, including skills missed and skills the document does not state.
Run at 2026-12-29T13:53:53.386Z

### Senior Payments Engineer · strong match — 100/100

| Check | Score | Expected | Actual |
|---|---|---|---|
| JD: role title | 100% | senior software engineer | Senior Software Engineer — Payments Platform |
| JD: seniority | 100% | senior | senior |
| JD: years required | 100% | 5 | 5+ years |
| JD required skills: found | 100% | 9 skills | all found |
| JD required skills: stated in document | 100% | only skills the document states | 12 extracted, all stated |
| JD: nice-to-have kept separate | 100% | not listed as required | correct |
| Resume: name | 100% | priya sharma | Priya Sharma |
| Resume: current title | 100% | senior software engineer | Senior Software Engineer |
| Resume: years | 100% | 7–9 | 9 |
| Resume skills: found | 100% | 10 skills | all found |
| Resume skills: stated in document | 100% | only skills the document states | 28 extracted, all stated |
| Resume: education | 100% | computer science | B.S. Computer Science — University of Illinois, Urbana-Champaign (2017) |

### AI Engineer role · .NET developer (skills mismatch) — 99/100

| Check | Score | Expected | Actual |
|---|---|---|---|
| JD: role title | 100% | ai engineer | AI Engineer |
| JD: seniority | 100% | mid | mid |
| JD: years required | 100% | 3 | 3+ |
| JD required skills: found | 100% | 7 skills | all found |
| JD required skills: stated in document | 100% | only skills the document states | 7 extracted, all stated |
| JD: nice-to-have kept separate | 100% | not listed as required | correct |
| Resume: name | 100% | rohan kulkarni | Rohan Kulkarni |
| Resume: current title | 100% | full stack developer | Full Stack Developer |
| Resume: years | 100% | 5–7 | 7 |
| Resume skills: found | 100% | 9 skills | all found |
| Resume skills: stated in document | 87% | only skills the document states | not stated (inferred or invented): SQL Optimization, CI/CD Pipeline Setup |
| Resume: education | 100% | computer engineering | B.E. Computer Engineering, Savitribai Phule Pune University (2019) |

### Junior Data Analyst · recent graduate — 98/100

| Check | Score | Expected | Actual |
|---|---|---|---|
| JD: role title | 100% | junior data analyst | Junior Data Analyst - Retail Insights |
| JD: seniority | 100% | junior | junior |
| JD: years required | 100% | 0 | 0-1 years |
| JD required skills: found | 100% | 4 skills | all found |
| JD required skills: stated in document | 100% | only skills the document states | 5 extracted, all stated |
| JD: nice-to-have kept separate | 100% | not listed as required | correct |
| Resume: name | 100% | maya thompson | Maya Thompson |
| Resume: current title | 100% | data assistant | Data Assistant |
| Resume: years | 100% | 1–3 | 1 |
| Resume skills: found | 100% | 5 skills | all found |
| Resume skills: stated in document | 77% | only skills the document states | not stated (inferred or invented): Data Cleaning, Pivot Tables, Data Analysis |
| Resume: education | 100% | economics | BSc Economics, University of Leeds (2025) — Dissertation used R to analyse effect of store opening hours on local spending |

## Question agent — 96/100

50% rules (count, mix, duplicates, topics covered, use of background) + 50% LLM judge on a 1–5 rubric.
Run at 2026-12-29T13:57:39.644Z

### Senior Payments Engineer · strong match — 98/100

Rules 100% · judge 95%

| Check | Score | Expected | Actual |
|---|---|---|---|
| 8 questions | 100% | 8 | 8 |
| Category mix | 100% | 2/3/1/1/1 | 2/3/1/1/1 |
| No duplicates | 100% | all different | 8 of 8 different |
| Key topics covered | 100% | distributed, kafka, postgresql, mentor | all covered |
| Uses the candidate's background | 100% | 2 or more questions | 6 questions |
| Judge: relevance | 100% | 5/5 | 5/5 — Questions cover payment microservices design, reliability, Kafka, Kubernetes, gRPC-adjacent concerns, and mentoring — all stated requirements. Every question ties to role responsibilities. |
| Judge: personalisation | 100% | 5/5 | 5/5 — Q2 probes the Stripe idempotency claim, Q3 stress-tests it technically, Q4 probes the latency achievement, Q5 probes the Braintree reconciliation claim. Four of eight questions directly challenge resume achievements. |
| Judge: difficulty_fit | 100% | 5/5 | 5/5 — Q3 (exactly-once without native idempotency), Q4 (systemic latency analysis), Q7 (Black Friday incident + redesign) are appropriately senior. Q6 (mentoring) is calibrated to senior responsibility. No questions are trivially easy. |
| Judge: coverage | 75% | 5/5 | 4/5 — Q1 opening/motivation, Q2 opening/background, Q3-Q5 technical, Q6 behavioural, Q7 scenario, Q8 closing. All five categories present, no near-duplicates. Minor note: two opening questions but they serve distinct purposes. |
| Judge: clarity | 100% | 5/5 | 5/5 — All questions are single-focus and clearly answerable. Q4 gives useful scope guidance ('two or three systemic changes'). Q7 is multi-part but intentionally so for a scenario question — still coherent. |

### AI Engineer role · .NET developer (skills mismatch) — 93/100

Rules 90% · judge 95%

| Check | Score | Expected | Actual |
|---|---|---|---|
| 8 questions | 100% | 8 | 8 |
| Category mix | 100% | 2/3/1/1/1 | 2/3/1/1/1 |
| No duplicates | 100% | all different | 8 of 8 different |
| Key topics covered | 100% | rag, python, prompt, evaluate | all covered |
| Uses the candidate's background | 50% | 2 or more questions | 1 questions |
| Judge: relevance | 100% | 5/5 | 5/5 — Questions 3,4,5,7 directly target RAG pipelines, prompt engineering, FastAPI observability, and claims documents — all stated requirements. Q6 is slightly generic but still role-adjacent. |
| Judge: personalisation | 100% | 5/5 | 5/5 — Q1 probes career transition gap, Q2 drills into the Azure OpenAI POC claim, Q5 explicitly references the SQL optimisation achievement and maps it to new context, Q8 names his specific skill gaps. Multiple questions deliberately probe resume claims. |
| Judge: difficulty_fit | 100% | 5/5 | 5/5 — Mid-level calibration is consistent: Q3 asks for design not just definition, Q4 requires systematic evaluation methodology, Q7 requires production debugging. Not trivially easy nor principal-level abstract. |
| Judge: coverage | 100% | 5/5 | 5/5 — Clear opening (1,2), technical (3,4,5), behavioural (6), scenario (7), closing (8). No near-duplicates; each question targets a distinct skill or situation. |
| Judge: clarity | 75% | 5/5 | 4/5 — All 8 are single clear prompts. Q2 has three sub-parts ('what problem, how built, where fell short') which could be considered a slight tangle, but they scaffold a single coherent answer. Otherwise all crisp. |

### Junior Data Analyst · recent graduate — 98/100

Rules 100% · judge 95%

| Check | Score | Expected | Actual |
|---|---|---|---|
| 8 questions | 100% | 8 | 8 |
| Category mix | 100% | 2/3/1/1/1 | 2/3/1/1/1 |
| No duplicates | 100% | all different | 8 of 8 different |
| Key topics covered | 100% | sql, excel, dashboard, non-technical | all covered |
| Uses the candidate's background | 100% | 2 or more questions | 4 questions |
| Judge: relevance | 100% | 5/5 | 5/5 — Questions cover SQL, Excel pivot tables, Power BI, dashboard preparation, data cleaning, and presenting to non-technical colleagues — all stated requirements. Q5 targets till data validation directly. |
| Judge: personalisation | 100% | 5/5 | 5/5 — Q1 probes the CityCare pivot report, Q2 challenges the charity-to-retail transition, Q3 directly references the 1,800 duplicate removal and asks for a live SQL demonstration of that skill. |
| Judge: difficulty_fit | 100% | 5/5 | 5/5 — Questions are appropriately scoped for junior level — no advanced modelling or architecture, but expect basic SQL, dashboard design rationale, and structured problem-solving. Q7 is a good stretch without being unrealistic. |
| Judge: coverage | 100% | 5/5 | 5/5 — Clear opening (1,2), technical (3,4,5), behavioural (6), scenario (7), closing (8). No near-duplicates; each question targets a distinct competency. |
| Judge: clarity | 75% | 5/5 | 4/5 — All eight questions are single, focused prompts. Q3 has two parts (how identified + write SQL) but they are tightly related and appropriate together. |

## Answer agent — 96/100

50% scores within ±1 of the reference score + 25% correct flags + 25% same order as the reference.
Run at 2026-12-29T13:57:12.774Z · reference scores by: Claude (AI draft, not yet reviewed by a person)

### Senior Payments Engineer · strong match — 96/100

Within ±1: 100% · average difference 0.5 points · flags 83% · order 100%

| Check | Score | Expected | Actual |
|---|---|---|---|
| A1 (average): score | 100% | reference 6/10 ±1 | agent 5/10 |
| A2 (strong): score | 100% | reference 9/10 ±1 | agent 9/10 |
| A3 (weak): score | 100% | reference 2/10 ±1 | agent 1/10 |
| A10 (strong): score | 100% | reference 9/10 ±1 | agent 9/10 |
| A11 (weak): score | 100% | reference 2/10 ±1 | agent 1/10 |
| A12 (average): score | 100% | reference 5/10 ±1 | agent 5/10 |
| A1 (average): flags | 100% | none, or: vague, no_examples | vague, no_examples |
| A2 (strong): flags | 100% | none | none |
| A3 (weak): flags | 0% | at least one of: vague, evasive, no_examples; nothing outside: vague, evasive, no_examples | vague, evasive, no_examples, overconfident |
| A10 (strong): flags | 100% | none | none |
| A11 (weak): flags | 100% | at least one of: vague, no_examples, evasive; nothing outside: vague, no_examples, evasive | evasive, no_examples, vague |
| A12 (average): flags | 100% | none, or: vague, no_examples | vague, no_examples |
| Same order as reference | 100% | 6 pairs | 6 correct |

### AI Engineer role · .NET developer (skills mismatch) — 100/100

Within ±1: 100% · average difference 0.83 points · flags 100% · order 100%

| Check | Score | Expected | Actual |
|---|---|---|---|
| A4 (weak): score | 100% | reference 1/10 ±1 | agent 1/10 |
| A5 (strong): score | 100% | reference 9/10 ±1 | agent 8/10 |
| A6 (average): score | 100% | reference 5/10 ±1 | agent 4/10 |
| A13 (average): score | 100% | reference 5/10 ±1 | agent 4/10 |
| A14 (weak): score | 100% | reference 2/10 ±1 | agent 1/10 |
| A15 (strong): score | 100% | reference 9/10 ±1 | agent 8/10 |
| A4 (weak): flags | 100% | at least one of: inaccurate; nothing outside: inaccurate, overconfident, vague, no_examples | inaccurate, overconfident |
| A5 (strong): flags | 100% | none | none |
| A6 (average): flags | 100% | none, or: vague, no_examples | vague, no_examples |
| A13 (average): flags | 100% | none, or: vague, no_examples | vague, no_examples |
| A14 (weak): flags | 100% | at least one of: vague, no_examples, inaccurate; nothing outside: vague, no_examples, inaccurate, overconfident | inaccurate, overconfident, vague |
| A15 (strong): flags | 100% | none | none |
| Same order as reference | 100% | 6 pairs | 6 correct |

### Junior Data Analyst · recent graduate — 92/100

Within ±1: 100% · average difference 0.5 points · flags 67% · order 100%

| Check | Score | Expected | Actual |
|---|---|---|---|
| A7 (strong): score | 100% | reference 9/10 ±1 | agent 8/10 |
| A8 (weak): score | 100% | reference 1/10 ±1 | agent 1/10 |
| A9 (average): score | 100% | reference 6/10 ±1 | agent 5/10 |
| A16 (weak): score | 100% | reference 1/10 ±1 | agent 1/10 |
| A17 (strong): score | 100% | reference 9/10 ±1 | agent 9/10 |
| A18 (average): score | 100% | reference 6/10 ±1 | agent 7/10 |
| A7 (strong): flags | 100% | none | none |
| A8 (weak): flags | 0% | at least one of: vague, no_examples, inaccurate; nothing outside: vague, no_examples, inaccurate | inaccurate, overconfident |
| A9 (average): flags | 100% | none, or: vague, no_examples | vague, no_examples |
| A16 (weak): flags | 0% | at least one of: inaccurate; nothing outside: vague, no_examples, inaccurate, overconfident | inaccurate, contradicts_resume |
| A17 (strong): flags | 100% | none | none |
| A18 (average): flags | 100% | none, or: vague, no_examples | no_examples |
| Same order as reference | 100% | 6 pairs | 6 correct |
