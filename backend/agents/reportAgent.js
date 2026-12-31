import { tool } from "@anthropic-ai/claude-agent-sdk";
import { z } from "zod";
import { agentQuery, AGENT_CONFIG } from "../agentClient.js";
import { safeJsonParse } from "../llm.js";
import { getSession, getAnswers } from "../db/sessionStore.js";
import db from "../db/database.js";
import { sanitizeInput } from "../utils/sanitize.js";
import logger from "../logger.js";
import { checkContract } from "./contracts.js";
import { runAgentLoop, toolResult, toolError } from "./agentLoop.js";
import { answerLabels } from "./interviewMemory.js";
import { prompt, render } from "../prompts/index.js";

const log = logger.child({ component: "ReportAgent" });

// ── Generate report ────────────────────────────────────────────────────────────
// plan: focus areas + strategy chosen at setup.
// agentAssessment (optional): why the interviewer ended early — { reasoning, preliminary_recommendation }.
// Returns { report, toolEvents, concernReview }.

export async function generateReport(sessionId, { plan, agentAssessment, runLoop } = {}) {
  const session = await getSession(sessionId);
  if (!session) throw new Error("Session not found");

  // Return cached report if already generated
  const existing = await getStoredReport(sessionId);
  if (existing) {
    log.info({ sessionId }, "Returning cached report");
    return { report: existing, toolEvents: [], concernReview: [] };
  }

  const answers = await getAnswers(sessionId);
  if (!answers.length) throw new Error("No answers found for this session");

  const jdS     = session.jd_summary;
  const resumeS = session.resume_summary;

  log.info({ sessionId, candidate: resumeS?.candidate_name, answers: answers.length }, "Generating report");

  const { report, toolEvents, concernReview } = await writeReport({
    jdSummary:     jdS,
    resumeSummary: resumeS,
    answers,
    observations:  session.agent_observations || [],
    plan,
    agentAssessment,
    runLoop,
  });

  await storeReport(sessionId, report);

  log.info({ sessionId, recommendation: report.recommendation, score: report.overall_score }, "Report generated");
  return {
    report: { ...report, sessionId, candidateName: resumeS?.candidate_name, roleTitle: jdS?.role_title },
    toolEvents,
    concernReview,
  };
}

// ── The report agent (agent loop, no DB) ──────────────────────────────────────
// It starts with short excerpts of the answers and decides for itself which ones to open
// in full, whether each concern recorded during the interview holds up, and when it has
// enough evidence to submit.
// Code enforces: a report is accepted only once, only if it reviews every concern, and only
// if its recommendation is in line with the answer scores.

const EXCERPT_CHARS = 400;
const MAX_FULL_ANSWER_CHARS = 5000;

const REPORT_FIELDS = {
  overall_score:         z.number().describe("0-100"),
  technical_score:       z.number().describe("0-100"),
  communication_score:   z.number().describe("0-100"),
  problem_solving_score: z.number().describe("0-100"),
  culture_fit_score:     z.number().describe("0-100"),
  recommendation:        z.enum(["strong_hire", "hire", "maybe", "no_hire"]),
  confidence:            z.enum(["high", "medium", "low"]),
  headline:              z.string().describe("One sentence verdict"),
  strengths:             z.array(z.string()).describe("Specific strengths, each with evidence"),
  gaps:                  z.array(z.string()).describe("Specific gaps, each with evidence"),
  red_flags:             z.array(z.string()).describe("Concerning patterns that hold up, or an empty array"),
  skill_ratings:         z.array(z.object({
    skill:    z.string().describe("Skill name from the job description"),
    rating:   z.number().describe("1-5"),
    evidence: z.string().describe("What the candidate said"),
  })),
  narrative:             z.string().describe("3-4 paragraphs: overall impression; technical; soft skills and culture fit; recommendation"),
  suggested_next_steps:  z.array(z.string()),
};

const LEVELS = ["no_hire", "maybe", "hire", "strong_hire"];

const overallOf = (a) => a.overall_score != null
  ? Number(a.overall_score) || 0
  : ((Number(a.score_technical) || 0) + (Number(a.score_communication) || 0) + (Number(a.score_depth) || 0)) / 3;

/**
 * Keep the recommendation in line with the answer scores, so that similar interviews get
 * similar results. It may be one level lower than the average suggests, but only with a
 * recorded reason: an upheld concern, an early end, or an answer scoring below 4.
 * Returns the problem, or null if the recommendation is fine.
 */
export function recommendationProblem({ recommendation, answers, concernReview = [], endedEarly = false }) {
  const average = answers.reduce((s, a) => s + overallOf(a), 0) / Math.max(1, answers.length);
  const [low, high] = average >= 8 ? ["hire", "strong_hire"] : average >= 6.5 ? ["hire", "hire"] : average >= 5 ? ["maybe", "maybe"] : ["no_hire", "no_hire"];
  const given = LEVELS.indexOf(recommendation);
  const expected = low === high ? low : `${low} or ${high}`;
  if (given >= LEVELS.indexOf(low) && given <= LEVELS.indexOf(high)) return null;
  const hasReason = endedEarly || concernReview.some(c => c.verdict !== "dismissed") || answers.some(a => overallOf(a) < 4);
  if (given === LEVELS.indexOf(low) - 1 && hasReason) return null;
  return `the average answer score is ${average.toFixed(1)}/10, which means ${expected}. One level lower is allowed only with an upheld concern, an early end or an answer scoring below 4`;
}

/** Add the text of each concern to its verdict, for the trace page. */
const describeReview = (review, observations) => (review || [])
  .filter(c => observations[c.concern_number - 1])
  .map(c => ({ ...c, concern: observations[c.concern_number - 1].observation, severity: observations[c.concern_number - 1].severity }));

/** The report agent's tools and their rules. */
export function createReportTools({ answers, observations, outcome, endedEarly = false }) {
  return [
    tool(
      "read_full_answer",
      "Read one complete answer. Use it when an excerpt is cut off, or to check the evidence behind a score, flag or concern.",
      {
        reasoning:     z.string().describe("What you want to check in this answer"),
        answer_number: z.number().int().describe("Number of the answer in the INTERVIEW ANSWERS list"),
      },
      async ({ answer_number }) => {
        const a = answers[answer_number - 1];
        return a ? toolResult({ question: a.question, answer: sanitizeInput(a.transcript || "", MAX_FULL_ANSWER_CHARS) }) : toolError(`there is no answer ${answer_number}`);
      },
      { annotations: { readOnlyHint: true } },
    ),
    tool(
      "submit_report",
      "Submit the finished report. Call once, when you have checked the evidence you need.",
      {
        reasoning: z.string().describe("Why the evidence supports this recommendation"),
        ...REPORT_FIELDS,
        concern_review: z.array(z.object({
          concern_number: z.number().int(),
          verdict:        z.enum(["upheld", "partly_upheld", "dismissed"]),
          evidence:       z.string().describe("What in the answers supports this verdict, and how it affected the report"),
        })).describe("One entry for every numbered concern; an empty array if there are none"),
      },
      async ({ reasoning: _reasoning, concern_review, ...report }) => {
        if (outcome.report) return toolError("a report was already submitted");
        const reviewed = new Set((concern_review || []).map(c => c.concern_number));
        const missing  = observations.map((_, i) => i + 1).filter(n => !reviewed.has(n));
        if (missing.length) return toolError(`concern_review must cover every concern; missing: ${missing.join(", ")}`);
        const problem = recommendationProblem({ recommendation: report.recommendation, answers, concernReview: concern_review, endedEarly });
        if (problem) return toolError(problem);
        outcome.report = report;
        outcome.concernReview = describeReview(concern_review, observations);
        return toolResult({ status: "report submitted" });
      },
    ),
  ];
}

/** Averages are calculated in code so the report always starts from the same numbers. */
export function averageScores(answers) {
  const num  = (v) => Number(v) || 0;
  const mean = (pick) => (answers.reduce((s, a) => s + pick(a), 0) / Math.max(1, answers.length)).toFixed(1);
  return `overall ${mean(overallOf)}, technical ${mean(a => num(a.score_technical))}, communication ${mean(a => num(a.score_communication))}, depth ${mean(a => num(a.score_depth))}`;
}

export async function writeReport({ jdSummary: jdS, resumeSummary: resumeS, answers, observations = [], plan, agentAssessment, runLoop = runAgentLoop }) {
  const labels = answerLabels(answers);
  const answerSummary = answers.map((a, i) => {
    const full = a.transcript || "";
    return {
      n:        i + 1,
      question: labels[i],
      q:        a.question,
      category: a.question_category,
      answer:   sanitizeInput(full, EXCERPT_CHARS),
      ...(full.length > EXCERPT_CHARS ? { cut_off: `excerpt of ${full.length} characters` } : {}),
      scores:   { technical: a.score_technical, communication: a.score_communication, depth: a.score_depth },
      flags:    safeJson(a.flags),
      analysis: a.analysis,
    };
  });

  // Prompts: backend/prompts/reportAgent/{system,user,observations,assessment,json-only}.md
  const userPrompt = render("reportAgent/user", {
    role_title:      jdS?.role_title ?? "",
    seniority:       jdS?.seniority_level ?? "",
    required_skills: (jdS?.required_skills || []).join(", "),
    candidate_name:  resumeS?.candidate_name ?? "the candidate",
    current_title:   resumeS?.current_title ?? "",
    years:           resumeS?.years_total_experience ?? "unknown",
    focus_areas:     plan?.focusAreas?.join("; ") || "not set",
    answer_count:    answerSummary.length,
    averages:        averageScores(answers),
    answers_json:    JSON.stringify(answerSummary, null, 1),
    observations: observations.length
      ? render("reportAgent/observations", {
          observation_lines: observations.map((o, i) => `${i + 1}. [${o.severity}] ${sanitizeInput(o.observation || "", 400)}`).join("\n"),
        })
      : "",
    assessment: agentAssessment?.reasoning
      ? render("reportAgent/assessment", {
          recommendation: agentAssessment.preliminary_recommendation || "n/a",
          reasoning:      sanitizeInput(agentAssessment.reasoning, 1500),
        })
      : "",
  });

  const outcome = { report: null, concernReview: [] };
  let toolEvents = [];
  try {
    ({ toolEvents } = await runLoop({
      label: "reportAgent",
      serverName: "report_tools",
      systemPrompt: prompt("reportAgent/system"),
      prompt: userPrompt,
      tools: createReportTools({ answers, observations, outcome, endedEarly: !!agentAssessment?.reasoning }),
      effort: AGENT_CONFIG.effort.generation,
      maxTurns: 10,
      persistSession: false,
      timeoutMs: AGENT_CONFIG.longTimeoutMs,
      isDone: () => !!outcome.report,
      stopWhenDone: true,
    }));
  } catch (err) {
    log.error({ err: err.message }, "Report agent failed");
  }

  // Safe failure mode: one plain model call without tools, so HR still gets a report
  if (!outcome.report) {
    log.warn("Report agent submitted no report — writing it with a single call");
    const content = await agentQuery(`${userPrompt}\n\n${prompt("reportAgent/json-only")}`, {
      label: "reportAgent.fallback", systemPrompt: prompt("reportAgent/system"), effort: AGENT_CONFIG.effort.generation,
    });
    const { concern_review, ...report } = safeJsonParse(content, "eligibility report");
    outcome.report = report;
    outcome.concernReview = describeReview(Array.isArray(concern_review) ? concern_review : [], observations);
  }

  return { report: checkContract("reportAgent", outcome.report), toolEvents, concernReview: outcome.concernReview };
}

/** Report only — used by the eval suite. */
export const buildReport = async (input) => (await writeReport(input)).report;

// ── DB helpers ─────────────────────────────────────────────────────────────────

async function storeReport(sessionId, report) {
  await db.execute({
    sql: `INSERT OR REPLACE INTO reports
          (session_id, overall_score, technical_score, communication_score,
           problem_solving_score, culture_fit_score,
           strengths, gaps, red_flags, recommendation, narrative,
           headline, confidence, skill_ratings, suggested_next_steps)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      sessionId,
      report.overall_score,
      report.technical_score,
      report.communication_score,
      report.problem_solving_score,
      report.culture_fit_score,
      JSON.stringify(report.strengths           || []),
      JSON.stringify(report.gaps                || []),
      JSON.stringify(report.red_flags           || []),
      report.recommendation,
      report.narrative,
      report.headline                           || null,
      report.confidence                         || null,
      JSON.stringify(report.skill_ratings       || []),
      JSON.stringify(report.suggested_next_steps|| []),
    ],
  });
}

export async function getStoredReport(sessionId) {
  const res = await db.execute({
    sql:  "SELECT * FROM reports WHERE session_id = ?",
    args: [sessionId],
  });
  if (!res.rows[0]) return null;
  const r = res.rows[0];
  return {
    ...r,
    strengths:            safeJson(r.strengths),
    gaps:                 safeJson(r.gaps),
    red_flags:            safeJson(r.red_flags),
    skill_ratings:        safeJson(r.skill_ratings),
    suggested_next_steps: safeJson(r.suggested_next_steps),
  };
}

function safeJson(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  try { return JSON.parse(val); } catch { return []; }
}