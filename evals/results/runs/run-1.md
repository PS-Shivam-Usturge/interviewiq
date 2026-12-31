# InterviewIQ — Agent Scorecard (run-1)

Each one is scored 0–100 on 3 role/resume pairs against an answer key.
The sample is small, so treat a score as an indicator, not proof. LLM output varies, so scores move a little between runs.

| Part | Score | Target | Verdict | Senior Payments Engineer · strong match | AI Engineer role · .NET developer (skills mismatch) | Junior Data Analyst · recent graduate |
|---|---|---|---|---|---|---|
| Document parsing | **99/100** | 90 | ✅ Strong | 100 | 99 | 98 |
| Question writing | **98/100** | 95 | ✅ Strong | 98 | 98 | 98 |
| Answer scoring | **97/100** | 95 | ✅ Strong | 96 | 100 | 96 |

Verdict: **Strong** = target met and 90 or more · **Good** = target met · **Needs improvement** = below target.

## Is each one good, and why?

### Document parsing: Strong (99/100)

- 34 of 36 checks got full marks
- Full marks in every role: JD: role title, JD: seniority, JD: years required, JD required skills: found, JD required skills: stated in document, JD: nice-to-have kept separate, Resume: name, Resume: current title, Resume: years, Resume skills: found, Resume: education
- Lost points on:
  - AI Engineer role — Resume skills: stated in document (87%): not stated (inferred or invented): Database Optimization, CI/CD Pipeline Setup
  - Junior Data Analyst — Resume skills: stated in document (77%): not stated (inferred or invented): Data Cleaning, Pivot Tables, Data Analysis

### Question writing: Strong (98/100)

- 27 of 30 checks got full marks
- Full marks in every role: 8 questions, Category mix, No duplicates, Key topics covered, Uses the candidate's background, Judge: relevance, Judge: personalisation, Judge: difficulty_fit, Judge: coverage
- Lost points on:
  - Senior Payments Engineer — Judge: clarity (75%): 4/5 — Each question is a single focused prompt. Q5 has three adjectives (auditable, replayable, consistent) but they define scope rather than fragment the question. All are answerable.
  - AI Engineer role — Judge: clarity (75%): 4/5 — All eight questions are single-focus prompts. Q6 is slightly compound ('what did you measure, find, change') but flows naturally as one behavioural question. Otherwise all crisp.
  - Junior Data Analyst — Judge: clarity (75%): 4/5 — Each question is a single focused prompt. Q5 lists three sub-items but they are clearly enumerated and form one coherent question. All are answerable without ambiguity.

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
Run at 2026-12-31T04:55:46.581Z

### Senior Payments Engineer · strong match — 100/100

| Check | Score | Expected | Actual |
|---|---|---|---|
| JD: role title | 100% | senior software engineer | Senior Software Engineer — Payments Platform |
| JD: seniority | 100% | senior | senior |
| JD: years required | 100% | 5 | 5+ years |
| JD required skills: found | 100% | 9 skills | all found |
| JD required skills: stated in document | 100% | only skills the document states | 11 extracted, all stated |
| JD: nice-to-have kept separate | 100% | not listed as required | correct |
| Resume: name | 100% | priya sharma | Priya Sharma |
| Resume: current title | 100% | senior software engineer | Senior Software Engineer |
| Resume: years | 100% | 7 | 7 |
| Resume skills: found | 100% | 10 skills | all found |
| Resume skills: stated in document | 100% | only skills the document states | 28 extracted, all stated |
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
| Resume: education | 100% | economics | BSc Economics, University of Leeds (2025) |

## Question writing — 98/100

50% rules (count, mix, duplicates, topics covered, use of background) + 50% LLM judge on a 1–5 rubric.
Run at 2026-12-31T05:03:03.350Z

### Senior Payments Engineer · strong match — 98/100

Rules 100% · judge 95%

| Check | Score | Expected | Actual |
|---|---|---|---|
| 8 questions | 100% | 8 | 8 |
| Category mix | 100% | 2/3/1/1/1 | 2/3/1/1/1 |
| No duplicates | 100% | all different | 8 of 8 different |
| Key topics covered | 100% | distributed, kafka, postgresql, mentor | all covered |
| Uses the candidate's background | 100% | 2 or more questions | 5 questions |
| Judge: relevance | 100% | 5/5 | 5/5 — Questions cover payment microservices design (Q5), reliability/latency (Q4,Q7), Kafka/PostgreSQL/Kubernetes (Q5,Q7), and mentoring (Q6) — all stated responsibilities and stack items. |
| Judge: personalisation | 100% | 5/5 | 5/5 — Q2,Q3 probe the Stripe retry system claim; Q4 probes the specific latency numbers; Q1 references both Stripe and Braintree; Q8 implicitly follows from discussed background. Multiple questions directly challenge resume claims. |
| Judge: difficulty_fit | 100% | 5/5 | 5/5 — Q3 (exactly-once semantics under ambiguous timeout) and Q5 (audit/replay/consistency triad) are appropriately senior. Q7 is a realistic on-call scenario for a senior owner. No questions are trivially easy or unreasonably abstract. |
| Judge: coverage | 100% | 5/5 | 5/5 — Q1,Q2=opening; Q3,Q4,Q5=technical; Q6=behavioural; Q7=scenario; Q8=closing. All five categories present, no near-duplicates. |
| Judge: clarity | 75% | 5/5 | 4/5 — Each question is a single focused prompt. Q5 has three adjectives (auditable, replayable, consistent) but they define scope rather than fragment the question. All are answerable. |

### AI Engineer role · .NET developer (skills mismatch) — 98/100

Rules 100% · judge 95%

| Check | Score | Expected | Actual |
|---|---|---|---|
| 8 questions | 100% | 8 | 8 |
| Category mix | 100% | 2/3/1/1/1 | 2/3/1/1/1 |
| No duplicates | 100% | all different | 8 of 8 different |
| Key topics covered | 100% | rag, python, prompt, evaluate | all covered |
| Uses the candidate's background | 100% | 2 or more questions | 3 questions |
| Judge: relevance | 100% | 5/5 | 5/5 — Questions cover RAG pipelines (Q3), prompt evaluation (Q4), pgvector+SQL (Q5), FastAPI/cost/latency monitoring (Q7) — all stated requirements. Python gap (Q2) also maps to required skills. |
| Judge: personalisation | 100% | 5/5 | 5/5 — Q1 probes the Azure OpenAI POC claim, Q2 challenges the C#/.NET background vs Python requirement, Q4 digs into evaluation from the POC, Q5 connects the SQL optimisation achievement to pgvector. Multiple questions deliberately probe resume claims and gaps. |
| Judge: difficulty_fit | 100% | 5/5 | 5/5 — Questions assume some AI exposure (via POC) but don't expect production LLM experience — appropriate for a mid-level candidate transitioning into AI engineering. Q7 is a realistic scenario without being overly advanced. |
| Judge: coverage | 100% | 5/5 | 5/5 — Labelled opening (x2), technical (x3), behavioural (x1), scenario (x1), closing (x1). No near-duplicates; each question targets a distinct area. |
| Judge: clarity | 75% | 5/5 | 4/5 — All eight questions are single-focus prompts. Q6 is slightly compound ('what did you measure, find, change') but flows naturally as one behavioural question. Otherwise all crisp. |

### Junior Data Analyst · recent graduate — 98/100

Rules 100% · judge 95%

| Check | Score | Expected | Actual |
|---|---|---|---|
| 8 questions | 100% | 8 | 8 |
| Category mix | 100% | 2/3/1/1/1 | 2/3/1/1/1 |
| No duplicates | 100% | all different | 8 of 8 different |
| Key topics covered | 100% | sql, excel, dashboard, non-technical | all covered |
| Uses the candidate's background | 100% | 2 or more questions | 5 questions |
| Judge: relevance | 100% | 5/5 | 5/5 — Questions cover SQL, Power BI dashboards, data cleaning, pivot tables, and presenting to non-technical colleagues — all stated requirements. Q3/Q5/Q7 map directly to key responsibilities. |
| Judge: personalisation | 100% | 5/5 | 5/5 — Q1 probes CityCare pivot-table claim, Q2 addresses sector gap, Q4 directly references the 1,800 duplicate achievement and extends it to the new context. Multiple questions deliberately probe resume specifics. |
| Judge: difficulty_fit | 100% | 5/5 | 5/5 — SQL query (Q3) is appropriately basic (GROUP BY, ORDER BY, date filter). Power BI question (Q5) asks for visual selection rationale — right depth for junior. Scenario (Q7) is realistic but not overwhelming. All calibrated to junior level. |
| Judge: coverage | 100% | 5/5 | 5/5 — Clear opening (Q1,Q2), technical (Q3,Q4,Q5), behavioural (Q6), scenario (Q7), closing (Q8). No near-duplicates; all categories represented with 8 questions. |
| Judge: clarity | 75% | 5/5 | 4/5 — Each question is a single focused prompt. Q5 lists three sub-items but they are clearly enumerated and form one coherent question. All are answerable without ambiguity. |

## Answer scoring — 97/100

50% scores within ±1 of the reference score + 25% correct flags + 25% same order as the reference.
Run at 2026-12-31T05:02:22.406Z · reference scores by: Claude (AI draft, not yet reviewed by a person)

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
| A16 (weak): flags | 100% | at least one of: inaccurate; nothing outside: vague, no_examples, inaccurate, overconfident | inaccurate, overconfident |
| A17 (strong): flags | 100% | none | none |
| A18 (average): flags | 100% | none, or: vague, no_examples | no_examples |
| Same order as reference | 100% | 6 pairs | 6 correct |
