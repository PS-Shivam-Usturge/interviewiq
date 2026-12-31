import { tool } from "@anthropic-ai/claude-agent-sdk";
import { z } from "zod";
import { agentQuery, AGENT_CONFIG } from "../agentClient.js";
import { safeJsonParse } from "../llm.js";
import { sanitizeInput } from "../utils/sanitize.js";
import { checkContract } from "./contracts.js";
import { runAgentLoop, toolResult, toolError } from "./agentLoop.js";
import { answerLabels } from "./interviewMemory.js";
import { prompt, render } from "../prompts/index.js";
import logger from "../logger.js";

const log = logger.child({ component: "QuestionAgent" });

const DIFFICULTIES = ["junior", "mid", "senior", "principal"];
const list = (arr, n, sep = ", ") => (arr || []).slice(0, n).join(sep);

// ── 1. Starting question bank ─────────────────────────────────────────────────
// One writing task with one result, so it is a single model call.
// Prompts: backend/prompts/questionAgent/{system,user,interviewer-plan}.md

export async function generateQuestionBank({ jdSummary, resumeSummary, difficulty, focusAreas = [], strategy = "" }) {
  // The interview plan from planInterview() — it decides what the questions target
  const safeFocus    = (focusAreas || []).slice(0, 5).map(f => sanitizeInput(String(f), 120)).filter(Boolean);
  const safeStrategy = sanitizeInput(strategy || "", 600);
  const interviewerPlan = safeFocus.length || safeStrategy
    ? render("questionAgent/interviewer-plan", {
        focus_areas: safeFocus.join("; ") || "n/a",
        strategy:    safeStrategy || "n/a",
      })
    : "";

  const content = await agentQuery(
    render("questionAgent/user", {
      role_title:       sanitizeInput(jdSummary.role_title || "", 200),
      seniority:        jdSummary.seniority_level ?? "",
      required_skills:  list(jdSummary.required_skills, 8),
      tech_stack:       list(jdSummary.tech_stack, 6),
      responsibilities: list(jdSummary.key_responsibilities, 3, "; "),
      candidate_name:   sanitizeInput(resumeSummary.candidate_name || "", 100),
      current_title:    sanitizeInput(resumeSummary.current_title || "", 100),
      years:            resumeSummary.years_total_experience ?? "unknown",
      candidate_skills: list(resumeSummary.skills, 10),
      achievements:     sanitizeInput(list(resumeSummary.notable_achievements, 4, "; "), 700) || "not stated",
      difficulty:       DIFFICULTIES.includes(difficulty) ? difficulty : "mid",
      interviewer_plan: interviewerPlan,
    }),
    { label: "questionAgent", systemPrompt: prompt("questionAgent/system"), effort: AGENT_CONFIG.effort.generation },
  );
  const bank = safeJsonParse(content, "question bank");

  // Flatten into ordered array
  const ordered = [
    ...(bank.opening     || []),
    ...(bank.technical   || []),
    ...(bank.behavioural || []),
    ...(bank.scenario    || []),
    ...(bank.closing     || []),
  ].map((q, idx) => ({ ...q, index: idx }));

  if (ordered.length === 0) throw new Error("Question bank generation returned no questions");

  log.info({ count: ordered.length, focusAreas: safeFocus }, "Generated question bank");
  return checkContract("questionAgent", ordered);
}

// ── 2. Adapting the remaining questions (agent loop) ──────────────────────────
// Runs during the interview when the interviewer agent asks for it. The question agent
// decides for itself: which past answers to re-read, whether to change anything, which
// questions to replace or bring forward, and whether to go easier, harder or somewhere new.
//
// Code enforces the limits: only unasked questions can change, the closing question stays
// last, and the number and mix of questions never changes.

export const MAX_REPLACEMENTS = 2; // per adaptation

/** Positions that may still change: after the current question, excluding closing. */
export function adaptableQuestions(questionBank, currentIndex) {
  return questionBank.filter((q, i) => i > currentIndex && q.category !== "closing");
}

const normalise = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** The editable copy of the question bank and its rules. No model calls. */
export function createBankEditor(questionBank, currentIndex) {
  let bank = questionBank.map(q => ({ ...q }));
  const changes = [];

  const locate = (id) => {
    const position = bank.findIndex((q, i) => i > currentIndex && q.id === id);
    if (position < 0) return { problem: `'${id}' is not an upcoming question` };
    if (bank[position].category === "closing") return { problem: "the closing question cannot be changed" };
    return { position };
  };

  return {
    replace(id, { question, skill_tested, intent, change, good_answer_signals, reasoning }) {
      const { position, problem } = locate(id);
      if (problem) return problem;
      if (changes.filter(c => c.type === "replaced").length >= MAX_REPLACEMENTS) return `at most ${MAX_REPLACEMENTS} questions can be replaced at a time`;
      const text = sanitizeInput(question || "", 600)?.trim();
      if (!text || text.length < 15) return "the new question is empty or too short";
      if (bank.some(q => normalise(q.question) === normalise(text))) return "this question is already in the interview";
      const old = bank[position];
      bank[position] = {
        ...old,
        question: text,
        intent: intent || old.intent,
        ...(skill_tested ? { skill_tested } : {}),
        good_answer_signals: good_answer_signals?.length ? good_answer_signals : [],
        follow_ups: [],
        adapted: true,
      };
      changes.push({ type: "replaced", id, category: old.category, from: old.question, to: text, change, reasoning });
      return null;
    },
    askNext(id, { reasoning }) {
      const { position, problem } = locate(id);
      if (problem) return problem;
      if (position === currentIndex + 1) return "this is already the next question";
      const [q] = bank.splice(position, 1);
      bank.splice(currentIndex + 1, 0, q);
      changes.push({ type: "moved_next", id, category: q.category, question: q.question, reasoning });
      return null;
    },
    get changes()   { return [...changes]; },
    get questions() { return bank.map((q, index) => ({ ...q, index })); },
  };
}

function createAdaptTools({ questionBank, currentIndex, answers, outcome }) {
  return [
    tool(
      "read_answer",
      "Read one of the candidate's earlier answers in full. Use it when the summary is not enough to choose the right next question.",
      {
        reasoning:     z.string().describe("What you need to find out from this answer"),
        answer_number: z.number().int().describe("Number of the answer in the ANSWERS SO FAR list"),
      },
      async ({ answer_number }) => {
        const a = answers[answer_number - 1];
        return a ? toolResult({ question: a.question, answer: sanitizeInput(a.transcript || "", 3000), flags: a.flags }) : toolError(`there is no answer ${answer_number}`);
      },
      { annotations: { readOnlyHint: true } },
    ),
    tool(
      "update_questions",
      "Decide the upcoming questions. Call once. Leave replacements empty and ask_next_id out to keep the questions as they are.",
      {
        reasoning: z.string().describe("Evidence from the answers for these changes, or why the questions already fit"),
        replacements: z.array(z.object({
          question_id:         z.string().describe("id of the upcoming question to replace"),
          new_question:        z.string().describe("The exact question to ask the candidate — one clear question"),
          change:              z.enum(["easier", "harder", "new_topic"]).describe("How it differs from the question it replaces"),
          skill_tested:        z.string().describe("Skill or area the new question tests"),
          intent:              z.string().describe("What a good answer will tell us"),
          good_answer_signals: z.array(z.string()).optional().describe("2-3 signs of a good answer"),
          reason:              z.string().describe("Why this is more useful than the question it replaces"),
        })).describe(`At most ${MAX_REPLACEMENTS}`),
        ask_next_id: z.string().optional().describe("id of the upcoming question to ask next, if the order should change"),
      },
      async ({ reasoning, replacements, ask_next_id }) => {
        if (outcome.editor) return toolError("the questions were already updated");
        // All or nothing: one invalid change refuses the whole update, so the agent can correct it
        const trial = createBankEditor(questionBank, currentIndex);
        for (const { question_id, new_question, change, reason, ...rest } of replacements) {
          const problem = trial.replace(question_id, { question: new_question, change, reasoning: reason, ...rest });
          if (problem) return toolError(`${question_id}: ${problem}`);
        }
        if (ask_next_id) {
          const problem = trial.askNext(ask_next_id, { reasoning });
          if (problem) return toolError(`${ask_next_id}: ${problem}`);
        }
        outcome.editor = trial;
        if (!trial.changes.length) outcome.kept = reasoning;
        return toolResult({ status: trial.changes.length ? "updated" : "kept" });
      },
    ),
  ];
}

/**
 * Adapt the unasked questions to what the candidate has shown.
 * answers: [{ question, transcript, question_category, overall_score, flags, analysis }], oldest first.
 * Never throws: if the agent fails, the current questions are kept and the interview goes on.
 * Returns { questions, changes, kept, toolEvents, error }.
 */
export async function adaptQuestionBank({ questionBank, currentIndex, jdSummary = {}, resumeSummary = {}, difficulty, plan = {}, brief = "", answers = [], runLoop = runAgentLoop }) {
  const upcoming = adaptableQuestions(questionBank, currentIndex);
  const outcome  = { editor: null, kept: null };
  if (!upcoming.length) return { questions: questionBank, changes: [], kept: "no questions left to adapt", toolEvents: [], error: null };

  const labels = answerLabels(answers);
  let run = { toolEvents: [] };
  let error = null;
  try {
    run = await runLoop({
      label: "questionAgent.adapt",
      serverName: "question_tools",
      systemPrompt: prompt("questionAgent/adapt.system"),
      prompt: render("questionAgent/adapt.user", {
        role_title:       sanitizeInput(jdSummary.role_title || "the role", 200),
        seniority:        jdSummary.seniority_level ?? "",
        difficulty:       DIFFICULTIES.includes(difficulty) ? difficulty : "mid",
        required_skills:  list(jdSummary.required_skills, 8),
        responsibilities: list(jdSummary.key_responsibilities, 3, "; ") || "not stated",
        candidate_skills: list(resumeSummary.skills, 10),
        focus_areas:      (plan.focusAreas || []).join("; ") || "not set",
        answers: answers.map((a, i) => {
          const flags = a.flags?.length ? `; flags: ${a.flags.join(", ")}` : "";
          return `${i + 1}. (${labels[i]}) [${a.question_category}] "${a.question}"\n   score ${a.overall_score ?? "?"}/10${flags}\n   ${sanitizeInput((a.analysis || "").split("\n\n[Agent decision")[0], 350) || ""}`;
        }).join("\n"),
        upcoming: upcoming.map(q => `- ${q.id} [${q.category}] ${q.question}`).join("\n"),
        brief:    sanitizeInput(brief || "Adapt the questions to what the answers show.", 600),
      }),
      tools: createAdaptTools({ questionBank, currentIndex, answers, outcome }),
      effort: AGENT_CONFIG.effort.adaptation,
      maxTurns: 6,
      persistSession: false,
      timeoutMs: AGENT_CONFIG.adaptTimeoutMs,
      retries: 0, // the candidate is waiting — keep the current questions rather than try again
      isDone: () => !!outcome.editor,
      stopWhenDone: true,
    });
  } catch (err) {
    error = err.message;
    log.warn({ err: err.message }, "Question adaptation failed — keeping the current questions");
  }

  const changes = outcome.editor?.changes ?? [];
  log.info({ changes: changes.map(c => `${c.type}:${c.id}`), kept: !!outcome.kept }, "Question adaptation finished");
  return { questions: changes.length ? outcome.editor.questions : questionBank, changes, kept: outcome.kept, toolEvents: run.toolEvents, error };
}
