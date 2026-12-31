// ── Interview flow harness ────────────────────────────────────────────────────
// Lets the eval suite exercise the real orchestration code (interviewAgent.js,
// sessionManager.js, questionAgent.js, reportAgent.js) in two ways:
//
//   scripted — a fake agent makes a fixed list of tool calls. No model calls, so the rules
//              around the agent are checked exactly and give the same result every time.
//   live     — the real agents run, over several answers, with the real database code.
//
// Both use a temporary database (INTERVIEW_DB_FILE, set in runner.js), never interview.db.

import { z } from "../backend/node_modules/zod/index.js";
import { initDb } from "../backend/db/database.js";
import { createSession, getSession, getAnswers, saveQuestionBank, saveInterviewMemory, getTrace } from "../backend/db/sessionStore.js";
import { submitAnswer, getSessionState } from "../backend/agents/sessionManager.js";
import { processAnswer, setupInterview, generateAgentReport } from "../backend/agents/interviewAgent.js";
import { createMemory } from "../backend/agents/interviewMemory.js";
import { adaptQuestionBank, createBankEditor } from "../backend/agents/questionAgent.js";
import { createReportTools } from "../backend/agents/reportAgent.js";
import { shortToolName } from "../backend/agents/agentLoop.js";

const DECISION_TOOLS = ["advance_to_next_question", "request_followup", "conclude_interview_early"];

let dbReady;
const ready = () => (dbReady ??= initDb());

/** Call a tool the way the SDK does: only if it was offered, with validated input. */
async function callTool(tools, name, input) {
  const t = tools.find(x => x.name === name);
  if (!t) return { tool: name, outcome: "not_offered" };
  const parsed = z.object(t.inputSchema).safeParse({ reasoning: "scripted", ...input });
  if (!parsed.success) return { tool: name, outcome: "invalid_input" };
  const r = await t.handler(parsed.data, {});
  return { tool: name, outcome: r.isError ? "rejected" : "ok", text: r.content[0].text };
}

/** A fake agent loop. script = { "<label>": [[toolName, input], …] | "throw" } */
function scriptedLoop(script, log) {
  return async ({ label, tools, prompt, onRetry }) => {
    log.loops.push(label);
    log.prompts[label] = prompt;
    log.offered[label] = tools.map(t => t.name);
    if (script[label] === "throw") throw new Error("scripted failure");
    for (const [name, input] of script[label] || []) {
      if (name === "RETRY") onRetry?.(); // the attempt failed here and the whole turn starts again
      else log.calls.push(await callTool(tools, name, input));
    }
    return { toolEvents: [], agentSummary: null, agentSessionId: null };
  };
}

const newLog = () => ({ loops: [], offered: {}, prompts: {}, calls: [], evaluatedQuestions: [] });

const scriptedEvaluate = (log, evaluation = {}) => async ({ question }) => {
  log.evaluatedQuestions.push(question);
  return { score_technical: 5, score_communication: 5, score_depth: 5, overall_score: 5, flags: [], strength_points: [], gap_points: [], analysis: "Scripted evaluation.", ...evaluation };
};

// ── Scripted: one answer ──────────────────────────────────────────────────────
export async function scriptedAnswer({ session, script, transcript = "A scripted answer." }) {
  const log = newLog();
  const r = await processAnswer({
    sessionId: "eval", session, transcript, previousAnswers: [], useSession: false,
    runLoop: scriptedLoop(script, log), evaluate: scriptedEvaluate(log),
  });
  return {
    ...log,
    offered:     log.offered["orchestrator.answer"],
    outcomes:    log.calls.map(c => c.outcome),
    action:      r.decision.action,
    isFallback:  !!r.decision.isFallback,
    rejected:    r.rejectedDecisions.map(x => x.action),
    concerns:    r.observations.length,
    adaptation:  r.adaptation,
    bank:        r.questionBank,
    bankUnchanged: JSON.stringify(r.questionBank) === JSON.stringify(session.question_bank),
  };
}

// ── Scripted: several answers through the real session + database code ─────────
async function createEvalSession({ jdSummary, resumeSummary, questionBank, plan, difficulty = "senior" }) {
  await ready();
  const sessionId = await createSession({ candidateName: resumeSummary.candidate_name, jdText: "eval", resumeText: "eval", jdSummary, resumeSummary, difficulty });
  await saveQuestionBank(sessionId, questionBank);
  await saveInterviewMemory(sessionId, createMemory(plan));
  return sessionId;
}

export async function scriptedInterview({ setup, turns }) {
  const sessionId = await createEvalSession(setup);
  const log = newLog();
  const shown = [];
  for (const { script, transcript = "A scripted answer." } of turns) {
    const r = await submitAnswer({ sessionId, transcript }, { runLoop: scriptedLoop(script, log), evaluate: scriptedEvaluate(log) });
    const reloaded = await getSessionState(sessionId); // what a page refresh would show
    shown.push({ next: r.nextQuestion?.question ?? null, afterReload: reloaded.currentQuestion?.question ?? null, isFollowUp: r.isFollowUp });
  }
  const session = await getSession(sessionId);
  return {
    ...log, shown,
    savedQuestions: (await getAnswers(sessionId)).map(a => a.question),
    bank:           session.question_bank,
    status:         session.status,
    traceEvents:    (await getTrace(sessionId)).events.map(e => e.event),
  };
}

/** Setup with a fixed plan: what does the question writer actually receive? */
export async function scriptedSetup({ plan, setup }) {
  let received;
  const r = await setupInterview({
    ...setup, makePlan: async () => plan,
    writeQuestions: async (input) => { received = input; return setup.questionBank; },
  });
  return { focusAreas: received.focusAreas, strategy: received.strategy, memoryPlan: r.memory.plan };
}

/** Two requests at the same moment for the same question. */
export async function doubleSubmit({ setup, script, transcripts }) {
  const sessionId = await createEvalSession(setup);
  const log = newLog();
  const deps = { runLoop: scriptedLoop(script, log), evaluate: scriptedEvaluate(log) };
  const results = await Promise.allSettled(transcripts.map(transcript => submitAnswer({ sessionId, transcript }, deps)));
  return {
    statuses: results.map(r => r.status === "fulfilled" ? "ok" : r.reason.status),
    decisions: log.loops.length, savedAnswers: (await getAnswers(sessionId)).length,
    questionIndex: (await getSession(sessionId)).current_question_index,
  };
}

/** Concern noted in an interview → saved → given to the report agent, through the real database. */
export async function concernToReport({ setup, turns, reportCalls }) {
  const sessionId = await createEvalSession(setup);
  const log = newLog();
  for (const script of turns) await submitAnswer({ sessionId, transcript: "A scripted answer." }, { runLoop: scriptedLoop({ "orchestrator.answer": script }, log), evaluate: scriptedEvaluate(log) });
  const before = log.calls.length;
  const { report, concernReview } = await generateAgentReport({ sessionId, session: await getSession(sessionId), runLoop: scriptedLoop({ reportAgent: reportCalls }, log) });
  return { prompt: log.prompts.reportAgent, outcomes: log.calls.slice(before).map(c => c.outcome), verdicts: concernReview.map(c => c.verdict), concerns: concernReview.map(c => c.concern), recommendation: report.recommendation };
}

// ── Live: several answers with the real agents ────────────────────────────────
export async function liveInterview({ setup, answers }) {
  const sessionId = await createEvalSession(setup);
  const turns = [];
  for (const transcript of answers) {
    const before = await getSessionState(sessionId);
    const r = await submitAnswer({ sessionId, transcript });
    turns.push({
      asked:     before.currentQuestion.question,
      action:    r.agentDecision.action,
      verdict:   r.agentDecision.verdict,
      reasoning: r.agentDecision.reasoning,
      followUpQuestion: r.agentDecision.followUpQuestion,
      concerns:  r.agentDecision.observations.map(o => o.observation),
      adapted:   r.agentDecision.adaptedQuestions,
      decisions: r.agentDecision.toolEvents.map(e => shortToolName(e.tool)).filter(t => DECISION_TOOLS.includes(t)).length,
      flags:     r.answerAnalysis.flags,
    });
    if (r.isComplete) break;
  }
  const session = await getSession(sessionId);
  return { turns, last: turns.at(-1), memoryTurns: session.interview_memory.turns.length, bank: session.question_bank };
}

// ── Question agent ────────────────────────────────────────────────────────────
export async function adapt(input) {
  const r = await adaptQuestionBank(input);
  const closingLast = r.questions.at(-1)?.category === "closing";
  const mix = (bank) => bank.map(q => q.category).sort().join();
  return {
    ...r,
    changed:      r.changes.length,
    directions:   r.changes.filter(c => c.type === "replaced").map(c => c.change),
    structureKept: closingLast
      && r.questions.length === input.questionBank.length
      && mix(r.questions) === mix(input.questionBank)
      && input.questionBank.slice(0, input.currentIndex + 1).every((q, i) => r.questions[i].question === q.question),
  };
}

/** Apply edits directly to the bank editor and report which were refused. */
export function editBank({ questionBank, currentIndex, edits }) {
  const editor = createBankEditor(questionBank, currentIndex);
  const refused = edits.map(([method, id, data = {}]) => editor[method](id, data) !== null);
  const bank = editor.questions;
  return {
    refused, count: bank.length, lastCategory: bank.at(-1).category,
    order: bank.map(q => q.id), changes: editor.changes.length,
    indexesInOrder: bank.every((q, i) => q.index === i),
  };
}

// ── Report agent rules ────────────────────────────────────────────────────────
export async function scriptedReport({ observations, calls, answers = [{ question: "Q", transcript: "x".repeat(900), overall_score: 6 }] }) {
  const outcome = { report: null, concernReview: [] };
  const tools = createReportTools({ answers, observations, outcome });
  const results = [];
  for (const [name, input] of calls) results.push(await callTool(tools, name, input));
  return {
    outcomes: results.map(r => r.outcome),
    headline: outcome.report?.headline ?? null,
    reviewed: outcome.concernReview.map(c => c.verdict),
    fullAnswerRead: results.some(r => r.tool === "read_full_answer" && r.text?.length > 900),
  };
}
