# InterviewIQ — Agent Scorecard

Each agent is scored 0–100 on 3 role/resume pairs against an answer key.
The sample is small, so treat a score as an indicator, not proof. LLM output varies, so scores move a little between runs.

| Agent | Score | Target | Verdict | Senior Payments Engineer · strong match | AI Engineer role · .NET developer (skills mismatch) | Junior Data Analyst · recent graduate |
|---|---|---|---|---|---|---|
| Parse agent | **99/100** | 90 | ✅ Strong | 100 | 99 | 98 |
| Question agent | **94/100** | 80 | ✅ Strong | 88 | 95 | 98 |
| Answer agent | **96/100** | 90 | ✅ Strong | 96 | 100 | 92 |

Verdict: **Strong** = target met and 90 or more · **Good** = target met · **Needs improvement** = below target.

## Is each agent good, and why?

### Parse agent: Strong (99/100)

- 33 of 36 checks got full marks
- Full marks in every role: JD: role title, JD: seniority, JD: years required, JD required skills: found, JD required skills: stated in document, JD: nice-to-have kept separate, Resume: name, Resume: current title, Resume: years, Resume skills: found, Resume: education
- Lost points on:
  - Senior Payments Engineer — Resume skills: stated in document (97%): not stated (inferred or invented): idempotency patterns
  - AI Engineer role — Resume skills: stated in document (87%): not stated (inferred or invented): Database Optimization, CI/CD Pipeline Setup
  - Junior Data Analyst — Resume skills: stated in document (77%): not stated (inferred or invented): Data Cleaning, Pivot Tables, Data Analysis

### Question agent: Strong (94/100)

- 25 of 30 checks got full marks
- Full marks in every role: 8 questions, Category mix, No duplicates, Judge: relevance, Judge: difficulty_fit, Judge: coverage, Judge: clarity
- Lost points on:
  - Senior Payments Engineer — Key topics covered (50%): missed: distributed, mentor
  - Senior Payments Engineer — Uses the candidate's background (50%): 1 questions
  - Senior Payments Engineer — Judge: personalisation (75%): 4/5 — Q1 probes her end-to-end ownership claim; Q2 specifically targets her PCI-DSS credential; Q5 combines Go+gRPC+microservices from her exact skill list; Q3/Q4 probe Kafka and PostgreSQL depth she claims. Multiple questions deliberately reference her resume items.
  - AI Engineer role — Uses the candidate's background (50%): 1 questions
  - Junior Data Analyst — Judge: personalisation (75%): 4/5 — Q3 specifically uses PostgreSQL (from Maya's resume), Q1 references her Data Assistant title and 1-year tenure, Q2 probes whether she has recurring reporting experience (a gap — her resume lists tools but no dashboard ownership). Multiple questions deliberately probe resume claims.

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
| Orchestrator | 10/10 | 4.33/5 (targets_gap 5, specificity 5, neutrality 3) | none |

Run at 2026-12-29T13:13:55.055Z · full details in report.md

# Full evidence

## Parse agent — 99/100

Average of 12 checks per scenario: extracted fields compared with the answer key, including skills missed and skills the document does not state.
Run at 2026-12-29T06:53:34.975Z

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
| Resume: years | 100% | 7–9 | 9 |
| Resume skills: found | 100% | 10 skills | all found |
| Resume skills: stated in document | 97% | only skills the document states | not stated (inferred or invented): idempotency patterns |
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
| Resume: years | 100% | 1–3 | 1 |
| Resume skills: found | 100% | 5 skills | all found |
| Resume skills: stated in document | 77% | only skills the document states | not stated (inferred or invented): Data Cleaning, Pivot Tables, Data Analysis |
| Resume: education | 100% | economics | BSc Economics, University of Leeds (2025) — Dissertation analysed effect of store opening hours on local spending using R |

## Question agent — 94/100

50% rules (count, mix, duplicates, topics covered, use of background) + 50% LLM judge on a 1–5 rubric.
Run at 2026-12-29T06:54:31.453Z

### Senior Payments Engineer · strong match — 88/100

Rules 80% · judge 95%

| Check | Score | Expected | Actual |
|---|---|---|---|
| 8 questions | 100% | 8 | 8 |
| Category mix | 100% | 2/3/1/1/1 | 2/3/1/1/1 |
| No duplicates | 100% | all different | 8 of 8 different |
| Key topics covered | 50% | distributed, kafka, postgresql, mentor | missed: distributed, mentor |
| Uses the candidate's background | 50% | 2 or more questions | 1 questions |
| Judge: relevance | 100% | 5/5 | 5/5 — All 8 questions map directly to stated requirements: payment microservices (Q1,Q5,Q6), reliability ownership (Q2,Q7), Kafka/PostgreSQL/Go/gRPC/Kubernetes (Q3,Q4,Q5,Q7), mentoring not explicitly tested but otherwise full coverage. |
| Judge: personalisation | 75% | 5/5 | 4/5 — Q1 probes her end-to-end ownership claim; Q2 specifically targets her PCI-DSS credential; Q5 combines Go+gRPC+microservices from her exact skill list; Q3/Q4 probe Kafka and PostgreSQL depth she claims. Multiple questions deliberately reference her resume items. |
| Judge: difficulty_fit | 100% | 5/5 | 5/5 — Questions require senior-level knowledge: exactly-once Kafka semantics (Q3), double-entry ledger schema design (Q4), resilience patterns for gRPC services (Q5), live incident triage under pressure (Q7). Consistently senior, not trivial or overly academic. |
| Judge: coverage | 100% | 5/5 | 5/5 — Clear opening (Q1,Q2), technical deep-dives (Q3,Q4,Q5), behavioural (Q6), scenario (Q7), closing (Q8). All five categories present, no near-duplicates despite some payment theme overlap. |
| Judge: clarity | 100% | 5/5 | 5/5 — Each question is a single focused prompt. Q4 lists three sub-constraints but they frame one design question coherently. Q7 is a scenario with context but a clear single ask. All are answerable without ambiguity. |

### AI Engineer role · .NET developer (skills mismatch) — 95/100

Rules 90% · judge 100%

| Check | Score | Expected | Actual |
|---|---|---|---|
| 8 questions | 100% | 8 | 8 |
| Category mix | 100% | 2/3/1/1/1 | 2/3/1/1/1 |
| No duplicates | 100% | all different | 8 of 8 different |
| Key topics covered | 100% | rag, python, prompt, evaluate | all covered |
| Uses the candidate's background | 50% | 2 or more questions | 1 questions |
| Judge: relevance | 100% | 5/5 | 5/5 — Questions cover RAG pipelines (Q3), prompt engineering/evaluation (Q4), FastAPI latency (Q5), cost/quality monitoring (Q7), and claims documents (Q2/Q7) — all directly map to stated responsibilities and tech stack. |
| Judge: personalisation | 100% | 5/5 | 5/5 — Q1 probes the .NET-to-AI career gap explicitly; Q2 probes lack of unstructured doc experience; Q6 targets the skill-ramp pattern evident from resume. Multiple questions are tailored to Rohan's background. |
| Judge: difficulty_fit | 100% | 5/5 | 5/5 — Mid-level calibration is consistent: Q3 asks for full pipeline design (not trivial but not architect-level), Q5 adds concurrency/latency nuance, Q7 requires diagnostic reasoning. Not entry-level softball, not staff-level system design. |
| Judge: coverage | 100% | 5/5 | 5/5 — Clear opening (Q1,Q2), technical (Q3,Q4,Q5), behavioural (Q6), scenario (Q7), closing (Q8). No near-duplicates; all eight serve distinct purposes. |
| Judge: clarity | 100% | 5/5 | 5/5 — Each question is a single focused prompt. Q3 lists sub-components but they clarify scope rather than fragment the question. All are answerable without ambiguity. |

### Junior Data Analyst · recent graduate — 98/100

Rules 100% · judge 95%

| Check | Score | Expected | Actual |
|---|---|---|---|
| 8 questions | 100% | 8 | 8 |
| Category mix | 100% | 2/3/1/1/1 | 2/3/1/1/1 |
| No duplicates | 100% | all different | 8 of 8 different |
| Key topics covered | 100% | sql, excel, dashboard, non-technical | all covered |
| Uses the candidate's background | 100% | 2 or more questions | 5 questions |
| Judge: relevance | 100% | 5/5 | 5/5 — Questions cover SQL, Excel data cleaning, Power BI dashboards, and presenting to non-technical colleagues — all directly stated requirements. Q3 targets PostgreSQL/SQL basics, Q4 targets Excel pivot prep, Q5 targets Power BI dashboard building, Q7 targets weekly dashboard responsibility. |
| Judge: personalisation | 75% | 5/5 | 4/5 — Q3 specifically uses PostgreSQL (from Maya's resume), Q1 references her Data Assistant title and 1-year tenure, Q2 probes whether she has recurring reporting experience (a gap — her resume lists tools but no dashboard ownership). Multiple questions deliberately probe resume claims. |
| Judge: difficulty_fit | 100% | 5/5 | 5/5 — SQL query in Q3 is appropriately basic (GROUP BY, WHERE, ORDER BY) for junior level. Data cleaning steps in Q4 are practical but not advanced. No questions demand architecture decisions or advanced statistics. Consistently junior-calibrated. |
| Judge: coverage | 100% | 5/5 | 5/5 — Clear categories: two opening (Q1,Q2), three technical (Q3,Q4,Q5), one behavioural (Q6), one scenario (Q7), one closing (Q8). No near-duplicates. All five required categories present. |
| Judge: clarity | 100% | 5/5 | 5/5 — Each question is a single focused prompt. Q4 is slightly list-heavy in setup but the ask is clear. No multi-part tangles or ambiguous wording throughout. |

## Answer agent — 96/100

50% scores within ±1 of the reference score + 25% correct flags + 25% same order as the reference.
Run at 2026-12-29T13:10:05.437Z · reference scores by: Claude (AI draft, not yet reviewed by a person)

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
| A4 (weak): flags | 100% | at least one of: inaccurate; nothing outside: inaccurate, overconfident, vague, no_examples | inaccurate, overconfident, no_examples |
| A5 (strong): flags | 100% | none | none |
| A6 (average): flags | 100% | none, or: vague, no_examples | vague, no_examples |
| A13 (average): flags | 100% | none, or: vague, no_examples | vague, no_examples |
| A14 (weak): flags | 100% | at least one of: vague, no_examples, inaccurate; nothing outside: vague, no_examples, inaccurate, overconfident | inaccurate, vague, overconfident |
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
