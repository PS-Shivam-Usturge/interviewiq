# InterviewIQ — Agent Scorecard (run-2)

Each agent is scored 0–100 on 3 role/resume pairs against an answer key.
The sample is small, so treat a score as an indicator, not proof. LLM output varies, so scores move a little between runs.

| Agent | Score | Target | Verdict | Senior Payments Engineer · strong match | AI Engineer role · .NET developer (skills mismatch) | Junior Data Analyst · recent graduate |
|---|---|---|---|---|---|---|
| Parse agent | **99/100** | 90 | ✅ Strong | 100 | 98 | 98 |
| Question agent | **96/100** | 80 | ✅ Strong | 93 | 98 | 98 |
| Answer agent | **96/100** | 90 | ✅ Strong | 96 | 100 | 92 |

Verdict: **Strong** = target met and 90 or more · **Good** = target met · **Needs improvement** = below target.

## Is each agent good, and why?

### Parse agent: Strong (99/100)

- 34 of 36 checks got full marks
- Full marks in every role: JD: role title, JD: seniority, JD: years required, JD required skills: found, JD required skills: stated in document, JD: nice-to-have kept separate, Resume: name, Resume: current title, Resume: years, Resume skills: found, Resume: education
- Lost points on:
  - AI Engineer role — Resume skills: stated in document (80%): not stated (inferred or invented): Database Optimization, CI/CD Pipeline Setup, AI/LLM Integration (Beginner)
  - Junior Data Analyst — Resume skills: stated in document (75%): not stated (inferred or invented): Data Cleaning, Data Analysis, Pivot Tables

### Question agent: Strong (96/100)

- 26 of 30 checks got full marks
- Full marks in every role: 8 questions, Category mix, No duplicates, Uses the candidate's background, Judge: relevance, Judge: coverage
- Lost points on:
  - Senior Payments Engineer — Key topics covered (50%): missed: distributed, mentor
  - Senior Payments Engineer — Judge: clarity (75%): 4/5 — Every question is a single, well-scoped prompt. Q4 and Q7 have multiple sub-parts but they guide rather than confuse; all are answerable without ambiguity.
  - AI Engineer role — Judge: difficulty_fit (75%): 4/5 — Q3 (RAG pipeline design at scale) and Q7 (cost+latency diagnosis) are appropriately mid-level — requiring real design knowledge without expecting staff-level architecture. Q5 asks for systematic diagnosis which fits mid seniority. Consistent calibration throughout.
  - Junior Data Analyst — Judge: personalisation (75%): 4/5 — Q1 probes her current Data Assistant role; Q3 specifically uses PostgreSQL which matches her listed skill, probing depth of knowledge; Q2 probes a gap (no retail experience mentioned). Multiple questions reference her actual background.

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
Run at 2026-12-29T13:21:15.427Z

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
| Resume skills: stated in document | 100% | only skills the document states | 26 extracted, all stated |
| Resume: education | 100% | computer science | B.S. Computer Science — University of Illinois, Urbana-Champaign (2017) |

### AI Engineer role · .NET developer (skills mismatch) — 98/100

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
| Resume skills: stated in document | 80% | only skills the document states | not stated (inferred or invented): Database Optimization, CI/CD Pipeline Setup, AI/LLM Integration (Beginner) |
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
| Resume skills: stated in document | 75% | only skills the document states | not stated (inferred or invented): Data Cleaning, Data Analysis, Pivot Tables |
| Resume: education | 100% | economics | BSc Economics, University of Leeds (2025) |

## Question agent — 96/100

50% rules (count, mix, duplicates, topics covered, use of background) + 50% LLM judge on a 1–5 rubric.
Run at 2026-12-29T13:24:00.092Z

### Senior Payments Engineer · strong match — 93/100

Rules 90% · judge 95%

| Check | Score | Expected | Actual |
|---|---|---|---|
| 8 questions | 100% | 8 | 8 |
| Category mix | 100% | 2/3/1/1/1 | 2/3/1/1/1 |
| No duplicates | 100% | all different | 8 of 8 different |
| Key topics covered | 50% | distributed, kafka, postgresql, mentor | missed: distributed, mentor |
| Uses the candidate's background | 100% | 2 or more questions | 2 questions |
| Judge: relevance | 100% | 5/5 | 5/5 — Every question maps to stated skills (Go, Kafka, gRPC, PostgreSQL, Kubernetes) and responsibilities (design microservices, own reliability, mentor implicit in Q8/Q2). No off-role filler. |
| Judge: personalisation | 100% | 5/5 | 5/5 — Q1 probes her end-to-end ownership claim; Q2 directly leverages her PCI-DSS credential (not on generic candidates); Q4 targets her Go+gRPC combo; Q5 targets PostgreSQL. Multiple questions deliberately probe resume items. |
| Judge: difficulty_fit | 100% | 5/5 | 5/5 — All questions are pitched at senior level: exact-once Kafka semantics, double-entry ledger concurrency, 10k RPS gRPC design, Black Friday incident response. Nothing trivially easy or unreasonably hard. |
| Judge: coverage | 100% | 5/5 | 5/5 — Clear tagging: 2 opening, 3 technical, 1 behavioural, 1 scenario, 1 closing. No near-duplicates; each question is distinct in focus. |
| Judge: clarity | 75% | 5/5 | 4/5 — Every question is a single, well-scoped prompt. Q4 and Q7 have multiple sub-parts but they guide rather than confuse; all are answerable without ambiguity. |

### AI Engineer role · .NET developer (skills mismatch) — 98/100

Rules 100% · judge 95%

| Check | Score | Expected | Actual |
|---|---|---|---|
| 8 questions | 100% | 8 | 8 |
| Category mix | 100% | 2/3/1/1/1 | 2/3/1/1/1 |
| No duplicates | 100% | all different | 8 of 8 different |
| Key topics covered | 100% | rag, python, prompt, evaluate | all covered |
| Uses the candidate's background | 100% | 2 or more questions | 3 questions |
| Judge: relevance | 100% | 5/5 | 5/5 — Q3 covers RAG pipelines, Q4 covers Pinecone/pgvector, Q5 covers hallucination/quality, Q7 covers cost/latency monitoring — all directly map to stated responsibilities. Q1/Q2/Q6/Q8 are transition/soft questions but still role-contextualised. |
| Judge: personalisation | 100% | 5/5 | 5/5 — Q2 probes Python gap vs C#/.NET background; Q4 leverages SQL Server experience to frame vector DB tradeoff; Q6 prompts stack-switching story relevant to candidate's transition; Q1 probes lack of LLM experience on resume. Multiple questions deliberately address resume gaps. |
| Judge: difficulty_fit | 75% | 5/5 | 4/5 — Q3 (RAG pipeline design at scale) and Q7 (cost+latency diagnosis) are appropriately mid-level — requiring real design knowledge without expecting staff-level architecture. Q5 asks for systematic diagnosis which fits mid seniority. Consistent calibration throughout. |
| Judge: coverage | 100% | 5/5 | 5/5 — Clear labels: 2 opening, 3 technical, 1 behavioural, 1 scenario, 1 closing. No near-duplicates. All five categories present with distinct focus areas. |
| Judge: clarity | 100% | 5/5 | 5/5 — Every question is a single, well-scoped prompt. Q7 is detailed but not tangled. Q4 has a clear either/or framing. All are answerable without clarification. |

### Junior Data Analyst · recent graduate — 98/100

Rules 100% · judge 95%

| Check | Score | Expected | Actual |
|---|---|---|---|
| 8 questions | 100% | 8 | 8 |
| Category mix | 100% | 2/3/1/1/1 | 2/3/1/1/1 |
| No duplicates | 100% | all different | 8 of 8 different |
| Key topics covered | 100% | sql, excel, dashboard, non-technical | all covered |
| Uses the candidate's background | 100% | 2 or more questions | 4 questions |
| Judge: relevance | 100% | 5/5 | 5/5 — Every question maps to stated responsibilities (dashboards Q5/Q7, data cleaning Q4, SQL Q3, communication Q6) and required skills (SQL, Excel, Power BI, communication). |
| Judge: personalisation | 75% | 5/5 | 4/5 — Q1 probes her current Data Assistant role; Q3 specifically uses PostgreSQL which matches her listed skill, probing depth of knowledge; Q2 probes a gap (no retail experience mentioned). Multiple questions reference her actual background. |
| Judge: difficulty_fit | 100% | 5/5 | 5/5 — SQL query (Q3) is appropriately junior-level (basic aggregation/filter); Excel cleaning (Q4) is realistic for 1 year experience; scenario (Q7) is challenging but fair for a junior with guidance implied. |
| Judge: coverage | 100% | 5/5 | 5/5 — Clear opening (Q1,Q2), technical (Q3,Q4,Q5), behavioural (Q6), scenario (Q7), closing (Q8). No near-duplicates across 8 questions. |
| Judge: clarity | 100% | 5/5 | 5/5 — All questions are single-focus prompts. Q4 is slightly multi-part but naturally flows as one scenario. All are clearly answerable. |

## Answer agent — 96/100

50% scores within ±1 of the reference score + 25% correct flags + 25% same order as the reference.
Run at 2026-12-29T13:23:44.859Z · reference scores by: Claude (AI draft, not yet reviewed by a person)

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
