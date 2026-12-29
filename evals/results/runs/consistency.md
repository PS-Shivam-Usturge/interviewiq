# InterviewIQ — Consistency over 3 runs

The full scorecard was run 3 separate times with the same agents, prompts and test cases. All 3 runs are shown.
Small changes between runs are normal for an LLM, so the question is how small they are.

| Agent | Run 1 | Run 2 | Run 3 | Average | Largest difference | Target | Target met |
|---|---|---|---|---|---|---|---|
| Parse agent | 99 | 99 | 99 | **99** | 0 | 90 | 3 of 3 runs |
| Question agent | 100 | 96 | 99 | **98** | 4 | 95 | 3 of 3 runs |
| Answer agent | 96 | 96 | 96 | **96** | 0 | 95 | 3 of 3 runs |

## Score per role

| Agent | Role | Run 1 | Run 2 | Run 3 |
|---|---|---|---|---|
| Parse agent | Senior Payments Engineer · strong match | 100 | 100 | 100 |
| Parse agent | AI Engineer role · .NET developer (skills mismatch) | 99 | 99 | 98 |
| Parse agent | Junior Data Analyst · recent graduate | 98 | 98 | 98 |
| Question agent | Senior Payments Engineer · strong match | 100 | 98 | 100 |
| Question agent | AI Engineer role · .NET developer (skills mismatch) | 100 | 93 | 98 |
| Question agent | Junior Data Analyst · recent graduate | 100 | 98 | 98 |
| Answer agent | Senior Payments Engineer · strong match | 96 | 96 | 96 |
| Answer agent | AI Engineer role · .NET developer (skills mismatch) | 100 | 100 | 100 |
| Answer agent | Junior Data Analyst · recent graduate | 92 | 92 | 92 |

## Answer agent: does the same answer get the same score?

- 17 of 18 answers got exactly the same score in all 3 runs
- 18 of 18 stayed within 1 point across the runs
- 54 of 54 scores were within ±1 of the reference score
- 45 of 54 flag checks were right

| Answer | Reference score | Run 1 | Run 2 | Run 3 | Flags right |
|---|---|---|---|---|---|
| A1 (average) | 6 | 5 | 5 | 5 | 3 of 3 |
| A2 (strong) | 9 | 9 | 9 | 9 | 3 of 3 |
| A3 (weak) | 2 | 1 | 1 | 1 | 0 of 3 |
| A10 (strong) | 9 | 9 | 9 | 9 | 3 of 3 |
| A11 (weak) | 2 | 1 | 1 | 1 | 3 of 3 |
| A12 (average) | 5 | 5 | 5 | 5 | 3 of 3 |
| A4 (weak) | 1 | 1 | 1 | 1 | 3 of 3 |
| A5 (strong) | 9 | 8 | 8 | 8 | 3 of 3 |
| A6 (average) | 5 | 4 | 4 | 4 | 3 of 3 |
| A13 (average) | 5 | 4 | 4 | 4 | 3 of 3 |
| A14 (weak) | 2 | 2 | 1 | 2 | 3 of 3 |
| A15 (strong) | 9 | 8 | 8 | 8 | 3 of 3 |
| A7 (strong) | 9 | 8 | 8 | 8 | 3 of 3 |
| A8 (weak) | 1 | 1 | 1 | 1 | 0 of 3 |
| A9 (average) | 6 | 5 | 5 | 5 | 3 of 3 |
| A16 (weak) | 1 | 1 | 1 | 1 | 0 of 3 |
| A17 (strong) | 9 | 9 | 9 | 9 | 3 of 3 |
| A18 (average) | 6 | 7 | 7 | 7 | 3 of 3 |

Reference scores by: Claude (AI draft, not yet reviewed by a person)
Runs at: 2026-12-29T13:57:18.317Z · 2026-12-29T13:57:12.774Z · 2026-12-29T13:57:10.943Z
