import { tool } from "@anthropic-ai/claude-agent-sdk";
import { z } from "zod";
import { summariseJD, summariseResume } from "../steps/documentParser.js";
import { generateQuestionBank } from "../steps/questionWriter.js";
import { adaptQuestionBank, adaptableQuestions } from "./questionAgent.js";
import { analyseAnswer } from "../steps/answerScorer.js";
import { generateReport } from "./reportAgent.js";
import { runAgentLoop, toolResult, toolError } from "./agentLoop.js";
import { createDecisionGate, allowedActions } from "./decisionGate.js";
import { createMemory, loadMemory, recordTurn, renderMemory } from "./interviewMemory.js";
import { checkContract } from "./contracts.js";
import { getAnswers } from "../db/sessionStore.js";
import { safeJsonParse } from "../llm.js";
import { sanitizeInput } from "../utils/sanitize.js";
import { askModel, AGENT_CONFIG } from "../agentClient.js";
import { prompt, render } from "../prompts/index.js";
import logger from "../logger.js";

const log = logger.child({ component: "InterviewAgent" });

// ── How an interview runs ─────────────────────────────────────────────────────
//   SETUP      code:  parse → plan → write questions          (always this order)
//   INTERVIEW  code:  score the answer
//              agent: follow up, move on or end early; note concerns; ask for new questions
//              agent: questionAgent adapts the remaining questions (only when asked)
//   REPORT     code:  start the report agent                  (always this step)
//
// Fixed steps are plain code. An agent loop is used only where the next step depends on
// what the candidate said.

// Resume the same Claude Agent SDK session across answers so the interviewer keeps its own
// conversation history. Falls back to a fresh session automatically if the stored session
// cannot be resumed. Set to "false" to disable.
const RESUME_SESSIONS = process.env.AGENT_SESSION_RESUME !== "false";

const hasJd     = (s) => !!(s && (s.role_title || s.required_skills?.length));
const hasResume = (s) => !!(s && (s.skills?.length || s.current_title));

// ── SETUP ─────────────────────────────────────────────────────────────────────

/**
 * Choose what this interview should focus on. One model call; its result is passed to
 * generateQuestionBank() and kept in memory for the whole interview.
 * An interview can still run without a plan, so a failure here is logged, not thrown.
 */
export async function planInterview({ jdSummary, resumeSummary, difficulty }) {
  try {
    const content = await askModel(
      render("orchestrator/plan.user", {
        difficulty:   difficulty || "mid",
        role_json:    sanitizeInput(JSON.stringify(jdSummary), 3000),
        resume_json:  sanitizeInput(JSON.stringify(resumeSummary), 3000),
      }),
      { label: "orchestrator.plan", systemPrompt: prompt("orchestrator/plan.system") },
    );
    const plan = checkContract("planInterview", safeJsonParse(content, "interview plan"));
    return { focusAreas: (plan.focus_areas || []).slice(0, 5), strategy: plan.strategy || "" };
  } catch (err) {
    log.warn({ err: err.message }, "Interview planning failed — writing questions without a plan");
    return { focusAreas: [], strategy: "" };
  }
}

/**
 * SETUP PHASE — a fixed sequence, so it is plain code: parse → plan → write questions.
 * makePlan / writeQuestions can be replaced by the eval suite, to check the hand-off exactly.
 * Returns { jdSummary, resumeSummary, questionBank, plan, memory }
 */
export async function setupInterview({ sessionId, jdText, resumeText, jdSummary, resumeSummary, difficulty, makePlan = planInterview, writeQuestions = generateQuestionBank }) {
  // Reuse the summaries from /api/parse when present
  const [jd, parsedResume] = await Promise.all([
    hasJd(jdSummary)         ? jdSummary     : summariseJD(jdText),
    hasResume(resumeSummary) ? resumeSummary : summariseResume(resumeText),
  ]);
  const resume = { ...parsedResume, candidate_name: parsedResume.candidate_name || resumeSummary?.candidate_name };

  const plan = await makePlan({ jdSummary: jd, resumeSummary: resume, difficulty });
  log.info({ sessionId, focusAreas: plan.focusAreas }, "Interview planned");

  const questionBank = await writeQuestions({
    jdSummary: jd, resumeSummary: resume, difficulty,
    focusAreas: plan.focusAreas, strategy: plan.strategy,
  });

  return { jdSummary: jd, resumeSummary: resume, questionBank, plan, memory: createMemory(plan) };
}

// ── INTERVIEW ─────────────────────────────────────────────────────────────────

/**
 * Tools for one answer. Only actions that are allowed right now are offered, and every
 * decision goes through the gate, which accepts one and rejects the rest.
 */
export function createInterviewTools({ gate, state, observations, canAdapt }) {
  const decide = (proposal) => {
    const { accepted, reason } = gate.submit(proposal);
    if (!accepted) {
      log.warn({ action: proposal.action, reason }, "Decision rejected");
      return toolError(reason);
    }
    return toolResult({ status: "decision recorded", action: proposal.action });
  };

  const decisionTools = {
    followup: tool(
      "request_followup",
      "Decision: ask one follow-up question. Use when the answer is vague, incomplete or contradictory and one more question would settle it.",
      {
        reasoning:          z.string().describe("Specific evidence from the answer that justifies a follow-up"),
        follow_up_question: z.string().describe("The exact follow-up question to ask the candidate"),
      },
      async ({ reasoning, follow_up_question }) => decide({ action: "followup", followUpQuestion: follow_up_question, reasoning }),
    ),

    advance: tool(
      "advance_to_next_question",
      "Decision: accept this answer and move on. Use when you have learned enough from it, whether it was strong or weak.",
      {
        reasoning: z.string().describe("Why you are moving on — what you learned and any concerns"),
        verdict:   z.enum(["strong", "adequate", "weak", "concerning"]).describe("Your one-word quality assessment"),
        ...(canAdapt ? {
          adapt_upcoming: z.boolean().describe("true to have the question agent change the upcoming questions; false if they still fit"),
          adapt_brief:    z.string().optional().describe("When adapt_upcoming is true: what the answers have shown, and what the remaining questions should do about it"),
        } : {}),
      },
      async ({ reasoning, verdict, adapt_upcoming, adapt_brief }) => decide({
        action: "advance", verdict, reasoning,
        ...(canAdapt && adapt_upcoming ? { adapt: { brief: adapt_brief || reasoning } } : {}),
      }),
    ),

    conclude_early: tool(
      "conclude_interview_early",
      "Decision: end the interview now. Use only when the answers so far already settle the hiring decision and further questions would not change it.",
      {
        reasoning:           z.string().describe("Cross-question evidence — must reference at least 2 specific answers"),
        preliminary_verdict: z.enum(["strong_hire", "hire", "no_hire"]).describe("Your confident hiring recommendation"),
      },
      async ({ reasoning, preliminary_verdict }) => decide({ action: "conclude_early", reasoning, preliminary_verdict }),
    ),
  };

  return [
    ...allowedActions(state).map(action => decisionTools[action]),
    tool(
      "note_cumulative_concern",
      "Record a pattern that spans multiple answers. The report agent must address every concern you record. Not for isolated single-answer observations. Call it before your decision.",
      {
        observation: z.string().describe("The specific cross-question pattern with evidence from multiple answers"),
        severity:    z.enum(["info", "warning", "critical"]),
      },
      async ({ observation, severity }) => {
        observations.push({ observation, severity, questionIndex: state.currentIndex });
        log.info({ severity, observation: observation.slice(0, 100) }, "Cumulative concern noted");
        return toolResult({ status: "recorded" });
      },
    ),
  ];
}

const EVALUATION_FAILED = (err) => ({
  score_technical: 0, score_communication: 0, score_depth: 0, overall_score: 0,
  flags: ["evaluation_error"], analysis: `Evaluation failed: ${err.message}`,
  strength_points: [], gap_points: [],
});

/**
 * INTERVIEW PHASE for one answer: score it (code), let the interviewer agent decide what
 * happens next, then let the question agent adapt the remaining questions if asked.
 *
 * previousAnswers / useSession are optional (used by the eval suite to run without a DB).
 * runLoop / evaluate can be replaced by scripted versions, so the rules around the agent
 * can be tested exactly without a model.
 */
export async function processAnswer({ sessionId, session, transcript, previousAnswers, useSession = true, runLoop = runAgentLoop, evaluate = analyseAnswer }) {
  const questions       = session.question_bank;
  const currentIndex    = session.current_question_index;
  const currentQuestion = questions[currentIndex];
  const lastWasFollowup = session.last_was_followup === 1;
  const memory          = loadMemory(session.interview_memory);

  // When answering a follow-up, evaluate against the follow-up the agent actually asked
  const askedQuestion = lastWasFollowup && memory.pendingFollowUp?.index === currentIndex
    ? memory.pendingFollowUp.question
    : currentQuestion.question;

  // 1. Score the answer. This always happens, so it is code, not an agent decision.
  const evaluation = await evaluate({
    question:         askedQuestion,
    answer:           transcript,
    questionCategory: currentQuestion.category,
    jdSummary:        session.jd_summary,
    resumeSummary:    session.resume_summary,
  }).catch(EVALUATION_FAILED);

  // 2. The interviewer agent decides what happens next.
  const state = {
    currentIndex,
    category:      currentQuestion.category,
    lastWasFollowup,
    followupCount: session.followup_count || 0,
  };
  const gate         = createDecisionGate(state);
  const observations = [];
  const upcoming     = adaptableQuestions(questions, currentIndex);

  let history = "";
  if (memory.turns.length || memory.earlier || memory.plan.focusAreas.length) {
    history = render("orchestrator/memory", { memory: renderMemory(memory) });
  } else {
    // Sessions started before interview memory existed
    const prior = previousAnswers ?? await getAnswers(sessionId);
    if (prior.length) {
      history = render("orchestrator/previous-answers", {
        answers: prior.map((a, i) =>
          `Q${i + 1} [${a.question_category}]: "${a.question}"\n  Scores: tech=${a.score_technical} comm=${a.score_communication} depth=${a.score_depth} | Flags: ${JSON.stringify(a.flags || [])}\n  Transcript: "${(a.transcript || "").slice(0, 200)}"`
        ).join("\n\n"),
      });
    }
  }

  const run = await runLoop({
    label: "orchestrator.answer",
    serverName: "interview_tools",
    systemPrompt: prompt("orchestrator/system"),
    resumeSessionId: useSession && RESUME_SESSIONS ? session.agent_session_id : null,
    prompt: render("orchestrator/answer.user", {
      role_title:      session.jd_summary?.role_title || "the position",
      question_number: currentIndex + 1,
      total_questions: questions.length,
      category:        currentQuestion.category || "unknown",
      history,
      followup_label:  lastWasFollowup ? ", follow-up" : "",
      question:        sanitizeInput(askedQuestion, 1000) ?? "",
      answer:          sanitizeInput(transcript, 3000) ?? "",
      evaluation:      renderEvaluation(evaluation),
      upcoming:        upcoming.map(q => `- [${q.category}] ${q.question}`).join("\n") || "- none (only the closing question is left, or this is the last question)",
      options:         render("orchestrator/options", { actions: allowedActions(state).map(a => ACTION_TOOL[a]).join(", ") }),
    }),
    tools: createInterviewTools({ gate, state, observations, canAdapt: upcoming.length > 0 }),
    effort: AGENT_CONFIG.effort.orchestrator,
    maxTurns: 6,
    isDone: () => !!gate.decision,
    onRetry: () => { observations.length = 0; },
  }).catch((err) => {
    // Safe failure mode: never leave the candidate stuck — move on with a logged reason
    log.error({ sessionId, err: err.message }, "Interviewer agent failed — moving on by default");
    return { toolEvents: [], agentSummary: null, agentSessionId: null };
  });

  const decision = gate.decision
    || { action: "advance", verdict: "adequate", reasoning: "No valid decision was made — moving on by default", isFallback: true };

  // 3. The question agent adapts the remaining questions, only when the interviewer asked.
  let adaptation = null;
  if (decision.adapt && upcoming.length) {
    const earlier = previousAnswers ?? await getAnswers(sessionId);
    adaptation = await adaptQuestionBank({
      questionBank:  questions,
      currentIndex,
      jdSummary:     session.jd_summary,
      resumeSummary: session.resume_summary,
      difficulty:    session.difficulty,
      plan:          memory.plan,
      brief:         decision.adapt.brief,
      answers: [...earlier, {
        question: askedQuestion, question_category: currentQuestion.category, transcript,
        overall_score: evaluation.overall_score, flags: evaluation.flags, analysis: evaluation.analysis,
      }],
      runLoop,
    });
  }

  return {
    evaluation,
    decision,
    rejectedDecisions: gate.rejected,
    observations,
    adaptation,
    questionBank:   adaptation?.changes.length ? adaptation.questions : questions,
    toolEvents:     run.toolEvents,
    agentSummary:   run.agentSummary,
    agentSessionId: run.agentSessionId,
    memory: recordTurn(memory, {
      index: currentIndex, category: currentQuestion.category, isFollowUp: lastWasFollowup,
      evaluation, decision, observations,
    }),
    askedQuestion,
  };
}

const ACTION_TOOL = {
  advance:        "advance_to_next_question",
  followup:       "request_followup",
  conclude_early: "conclude_interview_early",
};

function renderEvaluation(e) {
  return [
    `Scores (0-10): overall ${e.overall_score}, technical ${e.score_technical}, communication ${e.score_communication}, depth ${e.score_depth}`,
    `Flags: ${e.flags?.length ? e.flags.join(", ") : "none"}`,
    ...(e.strength_points?.length ? [`Strengths: ${e.strength_points.join("; ")}`] : []),
    ...(e.gap_points?.length ? [`Gaps: ${e.gap_points.join("; ")}`] : []),
    `Analysis: ${e.analysis}`,
  ].join("\n");
}

// ── REPORT ────────────────────────────────────────────────────────────────────

/**
 * REPORT PHASE — always the same step, so code starts the report agent directly.
 * If the interviewer ended early, its reasons are passed on.
 * Returns { report, toolEvents, concernReview }
 */
export async function generateAgentReport({ sessionId, session, runLoop }) {
  const { plan, conclusion } = loadMemory(session.interview_memory);
  return generateReport(sessionId, {
    plan,
    agentAssessment: conclusion
      ? { preliminary_recommendation: conclusion.verdict, reasoning: conclusion.reasoning }
      : undefined,
    runLoop,
  });
}
