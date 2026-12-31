# InterviewIQ — Agent Scorecard (run-3)

Each one is scored 0–100 on 3 role/resume pairs against an answer key.
The sample is small, so treat a score as an indicator, not proof. LLM output varies, so scores move a little between runs.

| Part | Score | Target | Verdict | Senior Payments Engineer · strong match | AI Engineer role · .NET developer (skills mismatch) | Junior Data Analyst · recent graduate |
|---|---|---|---|---|---|---|
| Document parsing | **99/100** | 90 | ✅ Strong | 100 | 99 | 98 |
| Question writing | **99/100** | 95 | ✅ Strong | 98 | 98 | 100 |
| Answer scoring | **97/100** | 95 | ✅ Strong | 96 | 100 | 96 |

Verdict: **Strong** = target met and 90 or more · **Good** = target met · **Needs improvement** = below target.

## Is each one good, and why?

### Document parsing: Strong (99/100)

- 34 of 36 checks got full marks
- Full marks in every role: JD: role title, JD: seniority, JD: years required, JD required skills: found, JD required skills: stated in document, JD: nice-to-have kept separate, Resume: name, Resume: current title, Resume: years, Resume skills: found, Resume: education
- Lost points on:
  - AI Engineer role — Resume skills: stated in document (87%): not stated (inferred or invented): Database Optimization, CI/CD Pipeline Setup
  - Junior Data Analyst — Resume skills: stated in document (77%): not stated (inferred or invented): Data Cleaning, Pivot Tables, Data Analysis

### Question writing: Strong (99/100)

- 28 of 30 checks got full marks
- Full marks in every role: 8 questions, Category mix, No duplicates, Key topics covered, Uses the candidate's background, Judge: relevance, Judge: personalisation, Judge: difficulty_fit, Judge: coverage
- Lost points on:
  - Senior Payments Engineer — Judge: clarity (75%): 4/5 — Every question is a single focused prompt. Q4 has three sub-clauses ('tools, hypotheses, what surprised you') but they scaffold one coherent ask rather than splitting into separate questions. All are answerable.
  - AI Engineer role — Judge: clarity (75%): 4/5 — All 8 questions are single, focused prompts. Q4 is slightly compound (system prompt + tool definition) but both parts serve one coherent answer. Otherwise all are crisp and answerable.

### Answer scoring: Strong (97/100)

- 18 of 18 scores were within ±1 of the reference score
- 16 of 18 answers got the right flags
- 3 of 3 roles had all answers ranked in the right order
- Lost points on:
  - Senior Payments Engineer — A3 (weak): flags (0%): vague, evasive, no_examples, overconfident
  - Junior Data Analyst — A8 (weak): flags (0%): inaccurate, overconfident

## Report agent and orchestrator — behaviour tests

These two make judgement calls that have no single correct answer, so they are tested for correct behaviour
(evals/runner.js) instead of a 0–100 score. A pass means "behaved as required", not "100% accurate".

| Agent | Tests passed | LLM judge | Failures |
|---|---|---|---|
| Report agent | 13/13 | 5/5 (evidence 5, calibration 5, balance 5, usefulness 5) | none |
| Orchestrator | 19/19 | 5/5 (targets_gap 5, specificity 5, neutrality 5) | none |

Run at 2026-12-31T05:47:01.719Z · full details in report.md

# Full evidence

## Document parsing — 99/100

Average of 12 checks per scenario: extracted fields compared with the answer key, including skills missed and skills the document does not state.
Run at 2026-12-31T04:55:40.172Z

### Senior Payments Engineer · strong match — 100/100

| Check | Score | Expected | Actual |
|---|---|---|---|
| JD: role title | 100% | senior software engineer | Senior Software Engineer — Payments Platform |
| JD: seniority | 100% | senior | senior |
| JD: years required | 100% | 5 | 5+ years |
| JD required skills: found | 100% | 9 skills | all found |
| JD required skills: stated in document | 100% | only skills the document states | 13 extracted, all stated |
| JD: nice-to-have kept separate | 100% | not listed as required | correct |
| Resume: name | 100% | priya sharma | Priya Sharma |
| Resume: current title | 100% | senior software engineer | Senior Software Engineer |
| Resume: years | 100% | 7 | 7 |
| Resume skills: found | 100% | 10 skills | all found |
| Resume skills: stated in document | 100% | only skills the document states | 26 extracted, all stated |
| Resume: education | 100% | computer science | B.S. Computer Science — University of Illinois, Urbana-Champaign (2017) |

### AI Engineer role · .NET developer (skills mismatch) — 99/100

| Check | Score | Expected | Actual |
|---|---|---|---|
| JD: role title | 100% | ai engineer | AI Engineer |
| JD: seniority | 100% | mid | mid |
| JD: years required | 100% | 3 | 3+ years |
| JD required skills: found | 100% | 7 skills | all found |
| JD required skills: stated in document | 100% | only skills the document states | 7 extracted, all stated |
| JD: nice-to-have kept separate | 100% | not listed as required | correct |
| Resume: name | 100% | rohan kulkarni | Rohan Kulkarni |
| Resume: current title | 100% | full stack developer | Full Stack Developer |
| Resume: years | 100% | 5 | 5 |
| Resume skills: found | 100% | 9 skills | all found |
| Resume skills: stated in document | 87% | only skills the document states | not stated (inferred or invented): Database Optimization, CI/CD Pipeline Setup |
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
| Resume: years | 100% | 1 | 1 |
| Resume skills: found | 100% | 5 skills | all found |
| Resume skills: stated in document | 77% | only skills the document states | not stated (inferred or invented): Data Cleaning, Pivot Tables, Data Analysis |
| Resume: education | 100% | economics | BSc Economics, University of Leeds (2025) — Dissertation analysed effect of store opening hours on local spending using R |

## Question writing — 99/100

50% rules (count, mix, duplicates, topics covered, use of background) + 50% LLM judge on a 1–5 rubric.
Run at 2026-12-31T05:03:00.409Z

### Senior Payments Engineer · strong match — 98/100

Rules 100% · judge 95%

| Check | Score | Expected | Actual |
|---|---|---|---|
| 8 questions | 100% | 8 | 8 |
| Category mix | 100% | 2/3/1/1/1 | 2/3/1/1/1 |
| No duplicates | 100% | all different | 8 of 8 different |
| Key topics covered | 100% | distributed, kafka, postgresql, mentor | all covered |
| Uses the candidate's background | 100% | 2 or more questions | 6 questions |
| Judge: relevance | 100% | 5/5 | 5/5 — All 8 questions map directly to stated responsibilities (payment microservices, reliability, mentoring) and required skills (Go, PostgreSQL, Kafka, Kubernetes, gRPC touched across questions). No filler. |
| Judge: personalisation | 100% | 5/5 | 5/5 — Questions 2, 3, 4, 5 directly probe named resume achievements (Stripe retry system, latency reduction, Braintree reconciliation). Q6 and Q7 reference mentoring gap. Nearly every question is Priya-specific. |
| Judge: difficulty_fit | 100% | 5/5 | 5/5 — Questions assume senior-level depth: idempotency under concurrent failure modes (Q3), latency diagnosis methodology (Q4), Black Friday incident command with mentoring (Q7). Consistently calibrated to 7-year senior level. |
| Judge: coverage | 100% | 5/5 | 5/5 — Clear opening (Q1, Q2), technical (Q3, Q4, Q5), behavioural (Q6), scenario (Q7), closing (Q8). No near-duplicates; each question attacks a distinct angle. |
| Judge: clarity | 75% | 5/5 | 4/5 — Every question is a single focused prompt. Q4 has three sub-clauses ('tools, hypotheses, what surprised you') but they scaffold one coherent ask rather than splitting into separate questions. All are answerable. |

### AI Engineer role · .NET developer (skills mismatch) — 98/100

Rules 100% · judge 95%

| Check | Score | Expected | Actual |
|---|---|---|---|
| 8 questions | 100% | 8 | 8 |
| Category mix | 100% | 2/3/1/1/1 | 2/3/1/1/1 |
| No duplicates | 100% | all different | 8 of 8 different |
| Key topics covered | 100% | rag, python, prompt, evaluate | all covered |
| Uses the candidate's background | 100% | 2 or more questions | 2 questions |
| Judge: relevance | 100% | 5/5 | 5/5 — Questions cover RAG pipelines (Q3,Q7), prompt/agent design (Q4), vector DB choice (Q5), cost/latency/quality monitoring (Q6), and Python gap (Q2) — all map directly to stated responsibilities and skills. |
| Judge: personalisation | 100% | 5/5 | 5/5 — Q1 probes the Azure OpenAI PoC claim; Q2 addresses the C#/.NET background vs Python-first role gap; Q5 leverages SQL Server experience to probe pgvector decision. Multiple questions deliberately probe resume claims and gaps. |
| Judge: difficulty_fit | 100% | 5/5 | 5/5 — Questions are appropriately mid-level: Q3 asks for pipeline design decisions (not just definitions), Q4 requires prompt architecture reasoning, Q7 asks for systematic debugging. Not trivially easy nor senior-architect level. |
| Judge: coverage | 100% | 5/5 | 5/5 — Clear opening (Q1,Q2), technical (Q3,Q4,Q5), behavioural (Q6), scenario (Q7), closing (Q8). No near-duplicates across 8 questions. |
| Judge: clarity | 75% | 5/5 | 4/5 — All 8 questions are single, focused prompts. Q4 is slightly compound (system prompt + tool definition) but both parts serve one coherent answer. Otherwise all are crisp and answerable. |

### Junior Data Analyst · recent graduate — 100/100

Rules 100% · judge 100%

| Check | Score | Expected | Actual |
|---|---|---|---|
| 8 questions | 100% | 8 | 8 |
| Category mix | 100% | 2/3/1/1/1 | 2/3/1/1/1 |
| No duplicates | 100% | all different | 8 of 8 different |
| Key topics covered | 100% | sql, excel, dashboard, non-technical | all covered |
| Uses the candidate's background | 100% | 2 or more questions | 4 questions |
| Judge: relevance | 100% | 5/5 | 5/5 — Questions cover SQL, Excel pivot tables, Power BI dashboards, till/loyalty data cleaning, and presenting to non-technical colleagues — all directly stated requirements. |
| Judge: personalisation | 100% | 5/5 | 5/5 — Q1 probes the CityCare pivot report, Q3 probes the duplicate-removal achievement, Q2 addresses the sector gap; multiple questions deliberately reference resume claims. |
| Judge: difficulty_fit | 100% | 5/5 | 5/5 — Questions are appropriately scoped for junior level — no advanced modelling, asks about basic SQL duplicate detection, simple Excel and Power BI tasks, no overly complex scenarios. |
| Judge: coverage | 100% | 5/5 | 5/5 — Clear opening (1-2), technical (3-5), behavioural (6), scenario (7), closing (8) — all five categories present with no near-duplicates. |
| Judge: clarity | 100% | 5/5 | 5/5 — Each question is a single focused prompt with no ambiguity or multi-part tangles. |

## Answer scoring — 97/100

50% scores within ±1 of the reference score + 25% correct flags + 25% same order as the reference.
Run at 2026-12-31T05:02:16.766Z · reference scores by: Claude (AI draft, not yet reviewed by a person)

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

Within ±1: 100% · average difference 0.67 points · flags 100% · order 100%

| Check | Score | Expected | Actual |
|---|---|---|---|
| A4 (weak): score | 100% | reference 1/10 ±1 | agent 1/10 |
| A5 (strong): score | 100% | reference 9/10 ±1 | agent 8/10 |
| A6 (average): score | 100% | reference 5/10 ±1 | agent 4/10 |
| A13 (average): score | 100% | reference 5/10 ±1 | agent 4/10 |
| A14 (weak): score | 100% | reference 2/10 ±1 | agent 2/10 |
| A15 (strong): score | 100% | reference 9/10 ±1 | agent 8/10 |
| A4 (weak): flags | 100% | at least one of: inaccurate; nothing outside: inaccurate, overconfident, vague, no_examples | inaccurate, overconfident |
| A5 (strong): flags | 100% | none | none |
| A6 (average): flags | 100% | none, or: vague, no_examples | vague, no_examples |
| A13 (average): flags | 100% | none, or: vague, no_examples | vague, no_examples |
| A14 (weak): flags | 100% | at least one of: vague, no_examples, inaccurate; nothing outside: vague, no_examples, inaccurate, overconfident | inaccurate, vague, overconfident |
| A15 (strong): flags | 100% | none | none |
| Same order as reference | 100% | 6 pairs | 6 correct |

### Junior Data Analyst · recent graduate — 96/100

Within ±1: 100% · average difference 0.5 points · flags 83% · order 100%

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
| A16 (weak): flags | 100% | at least one of: inaccurate; nothing outside: vague, no_examples, inaccurate, overconfident | inaccurate |
| A17 (strong): flags | 100% | none | none |
| A18 (average): flags | 100% | none, or: vague, no_examples | no_examples |
| Same order as reference | 100% | 6 pairs | 6 correct |
