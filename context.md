# InterviewIQ — Codebase Context

> Paste this file at the start of a new chat to give a quick, accurate picture of the project.
> The README is the full reference; this is the short version.

## What it is

An agentic AI interviewer. HR uploads a JD + resume; code runs the fixed steps, a **lead interviewer agent** (Claude Agent SDK tool loop) runs the voice interview (follow up / move on / end early), a **question agent** adapts the remaining questions, and a **report agent** checks the evidence and writes the hiring report. Built for the L3 AI certification capstone.

## Stack

| Layer | Technology |
|---|---|
| Agent runtime | `@anthropic-ai/claude-agent-sdk` `query()` — in-process MCP tools, per-phase allow-lists, SDK sessions |
| LLM | Claude via Claude Pro/Max OAuth (`CLAUDE_CODE_OAUTH_TOKEN`) — no pay-per-use API |
| A2A | `@a2a-js/sdk` — A2A protocol v1.0 (`/.well-known/agent-card.json`, `/a2a/jsonrpc`) |
| STT / TTS | Groq Whisper (free tier) / browser SpeechSynthesis |
| Backend | Node.js ESM, Express 4, SQLite (`@libsql/client`), pino, Zod |
| Frontend | React 18 + Vite |

## Agents

Fixed steps are plain code; an agent loop is used only where the next step depends on what was found.

- **Setup (code)** — `setupInterview()`: parse → `planInterview()` (focus areas + strategy) → `generateQuestionBank()`.
- **Interviewer agent** — `backend/agents/interviewAgent.js`. After code scores an answer it chooses exactly one of `request_followup` / `advance_to_next_question` / `conclude_interview_early`, plus optional `note_cumulative_concern`. `decisionGate.js` accepts one valid decision and rejects the rest. When advancing it can ask for new questions.
- **Question agent** — `questionAgent.js` `adaptQuestionBank()`: `read_answer`, `update_questions`. Limits enforced in code.
- **Report agent** — `reportAgent.js`: `read_full_answer`, `submit_report`. Must give a verdict on every recorded concern.
- **Single model calls** (no decisions to make): `documentParser`, `questionWriter`, `answerScorer` (in `backend/steps/`) and planning. Contracts in `contracts.js`; shared tool loop in `agentLoop.js`.
- **Context engineering** — `backend/agents/interviewMemory.js`: compact per-turn decisions, compaction after 6 turns, plan + concerns never dropped, pending follow-up tracked. Plus SDK session resume across turns (`sessions.agent_session_id`).
- **Prompts** — `backend/prompts/`: Markdown templates per agent; `system.md` (role, rules, output format, and how to decide for agents with tools) + `*.user.md` templates with `{{placeholders}}` filled by `render()`.
- **Least privilege** — `backend/agentClient.js`: `tools: []`, `settingSources: []`, `strictMcpConfig`, per-phase `allowedTools`, deny-by-default `canUseTool`, timeout + retry, safe fallbacks.

## Access

Web UI (setup, candidate interview, live monitor, report, trace) · REST API (`/api/...`) · CLI (`backend/cli.js`) · A2A (`backend/a2a/`, demo: `npm run a2a:demo`). Optional `X-API-Key` auth (`API_KEYS`), rate limits, 4 MB body limit.

## Evals

`evals/` — 95 cases: every agent, the interviewer's decisions, and 23 scripted tests of the orchestration rules (no model calls); LLM-as-judge (rubric, reference-guided, pairwise with A/B swap); quality gates: pass rate ≥80% and no regressions vs `evals/baseline.json`. Run from `backend/`: `npm run eval`, `npm run eval:quick`, `npm run eval:baseline`. Results: `evals/results/results.json` + `report.md`.

## Run

```bash
cd backend && npm install && cp .env.example .env && npm run dev   # :3001
cd frontend && npm install && npm run dev                          # :5173
```
