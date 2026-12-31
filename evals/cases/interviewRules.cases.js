// ── Interview rules (no model calls) ──────────────────────────────────────────
// A scripted "agent" makes fixed tool calls against the real orchestration code, so these
// check what the application guarantees whatever the model does: one valid decision per
// answer, rule-breaking decisions refused, follow-ups and adapted questions saved and used.

import { QUESTIONS, jdSummary, resumeSummary, session } from "./orchestrator.cases.js";

const ADVANCE  = ["advance_to_next_question", { verdict: "adequate", adapt_upcoming: false }];
const FOLLOWUP = ["request_followup", { follow_up_question: "Which part of that did you build yourself?" }];
const CONCLUDE = ["conclude_interview_early", { preliminary_verdict: "no_hire" }];
const ADAPT    = ["advance_to_next_question", { verdict: "strong", adapt_upcoming: true, adapt_brief: "Go deeper on Kafka." }];
const NEW_Q    = "How would you handle a Kafka consumer rebalance in the middle of a payment batch?";
const UPDATE   = (ids, ask_next_id) => ["update_questions", { ask_next_id, replacements: ids.map(id => ({ question_id: id, new_question: NEW_Q, change: "harder", skill_tested: "Kafka", intent: "Depth", reason: "Shown strong Kafka knowledge" })) }];

const LONG_FOLLOWUP = `You said the service recovered on its own. ${"Think about the retries, the queue and the database. ".repeat(9)}Which of these did you change?`;

const base  = { agent: "interviewRules" };
const one   = (index, calls, extra = {}) => ({ session: session({ index, ...extra }), script: { "orchestrator.answer": calls, ...(extra.adapt ? { "questionAgent.adapt": extra.adapt } : {}) } });
const setup = { jdSummary, resumeSummary, questionBank: QUESTIONS, plan: { focusAreas: ["Kafka"], strategy: "Verify depth." } };
const is    = (label, fn) => ({ type: "predicate", label, fn });
const same  = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const REPORT = {
  overall_score: 50, technical_score: 50, communication_score: 50, problem_solving_score: 50, culture_fit_score: 50,
  recommendation: "maybe", confidence: "medium", headline: "First report", strengths: [], gaps: [], red_flags: [],
  skill_ratings: [], narrative: "Text", suggested_next_steps: [],
};
const REVIEW = [{ concern_number: 1, verdict: "upheld", evidence: "Q2" }, { concern_number: 2, verdict: "dismissed", evidence: "Q3" }];
const CONCERNS = [{ severity: "warning", observation: "Vague on detail" }, { severity: "info", observation: "Short answers" }];

export default [
  {
    ...base, fn: "scriptedAnswer", id: "rules-001",
    description: "Conflicting decisions: follow-up then advance → first kept, second rejected",
    input: one(2, [FOLLOWUP, ADVANCE]),
    assertions: [{ type: "field_equals", field: "action", value: "followup" }, is("advance was rejected", r => same(r.rejected, ["advance"]))],
  },
  {
    ...base, fn: "scriptedAnswer", id: "rules-002",
    description: "Conflicting decisions: advance then end early then follow-up → advance kept",
    input: one(5, [ADVANCE, CONCLUDE, FOLLOWUP]),
    assertions: [{ type: "field_equals", field: "action", value: "advance" }, is("both later decisions were rejected", r => same(r.rejected, ["conclude_early", "followup"]))],
  },
  {
    ...base, fn: "scriptedAnswer", id: "rules-003",
    description: "Second follow-up on the same question is not available",
    input: one(2, [FOLLOWUP, ADVANCE], { lastWasFollowup: true, followupCount: 1 }),
    assertions: [is("follow-up not offered", r => same(r.outcomes, ["not_offered", "ok"])), { type: "field_equals", field: "action", value: "advance" }],
  },
  {
    ...base, fn: "scriptedAnswer", id: "rules-004",
    description: "Closing question → moving on is the only decision available",
    input: one(7, [CONCLUDE, FOLLOWUP, ["advance_to_next_question", { verdict: "adequate" }]]),
    assertions: [is("only advance offered", r => same(r.outcomes, ["not_offered", "not_offered", "ok"])), { type: "field_equals", field: "action", value: "advance" }],
  },
  {
    ...base, fn: "scriptedAnswer", id: "rules-005",
    description: "Ending early is not available before 3 questions are answered",
    input: one(2, [CONCLUDE, ADVANCE]),
    assertions: [is("early end not offered at Q3", r => same(r.outcomes, ["not_offered", "ok"]))],
  },
  {
    ...base, fn: "scriptedAnswer", id: "rules-006",
    description: "Ending early is available once 3 questions are answered",
    input: one(3, [CONCLUDE]),
    assertions: [{ type: "field_equals", field: "action", value: "conclude_early" }],
  },
  {
    ...base, fn: "scriptedAnswer", id: "rules-007",
    description: "Invalid decision (empty follow-up) is rejected and the agent can choose again",
    input: one(2, [["request_followup", { follow_up_question: " " }], ADVANCE]),
    assertions: [is("rejected, then accepted", r => same(r.outcomes, ["rejected", "ok"])), { type: "field_equals", field: "action", value: "advance" }],
  },
  {
    ...base, fn: "scriptedAnswer", id: "rules-008",
    description: "Agent fails or makes no decision → interview moves on safely",
    input: { session: session({ index: 2 }), script: { "orchestrator.answer": "throw" } },
    assertions: [{ type: "field_equals", field: "action", value: "advance" }, { type: "field_equals", field: "isFallback", value: true }],
  },
  {
    ...base, fn: "scriptedAnswer", id: "rules-009",
    description: "Question agent runs only when the interviewer asks for it",
    input: one(2, [ADVANCE]),
    assertions: [is("one loop only", r => same(r.loops, ["orchestrator.answer"])), { type: "field_equals", field: "bankUnchanged", value: true }],
  },
  {
    ...base, fn: "scriptedAnswer", id: "rules-010",
    description: "Question agent fails → current questions are kept",
    input: { session: session({ index: 2 }), script: { "orchestrator.answer": [ADAPT], "questionAgent.adapt": "throw" } },
    assertions: [is("adaptation was attempted", r => r.loops.length === 2), { type: "field_equals", field: "bankUnchanged", value: true }, { type: "field_equals", field: "action", value: "advance" }],
  },
  {
    ...base, fn: "editBank", id: "rules-011",
    description: "Asked, closing, unknown and duplicate questions cannot be changed; max 2 replacements",
    input: {
      questionBank: QUESTIONS, currentIndex: 2,
      edits: [
        ["replace", "t1", { question: NEW_Q }], ["replace", "c1", { question: NEW_Q }], ["replace", "zz", { question: NEW_Q }], ["askNext", "c1"],
        ["replace", "t2", { question: QUESTIONS[4].question }],
        ["replace", "t2", { question: NEW_Q }], ["replace", "t3", { question: `${NEW_Q} And why?` }], ["replace", "s1", { question: "Design a ledger for refunds." }],
        ["askNext", "s1"],
      ],
    },
    assertions: [
      is("only valid edits accepted", r => same(r.refused, [true, true, true, true, true, false, false, true, false])),
      is("order: s1 moved next, closing last", r => same(r.order, ["o1", "o2", "t1", "s1", "t2", "t3", "b1", "c1"])),
      { type: "field_equals", field: "count", value: 8 }, { type: "field_equals", field: "indexesInOrder", value: true },
    ],
  },
  {
    ...base, fn: "scriptedInterview", id: "rules-012",
    description: "Follow-up is saved, survives a page refresh, and the next answer is scored against it",
    input: { setup, turns: [{ script: { "orchestrator.answer": [FOLLOWUP] } }, { script: { "orchestrator.answer": [ADVANCE] } }] },
    assertions: [
      is("shown now and after a refresh", r => r.shown[0].next === FOLLOWUP[1].follow_up_question && r.shown[0].afterReload === FOLLOWUP[1].follow_up_question),
      is("scored against the follow-up", r => same(r.evaluatedQuestions, [QUESTIONS[0].question, FOLLOWUP[1].follow_up_question])),
      is("saved with the answer", r => r.savedQuestions[1] === FOLLOWUP[1].follow_up_question),
      is("then moves to question 2", r => r.shown[1].next === QUESTIONS[1].question),
    ],
  },
  {
    ...base, fn: "scriptedInterview", id: "rules-013",
    description: "Adapted question is saved, asked next, and recorded in the trace",
    input: { setup, turns: [{ script: { "orchestrator.answer": [ADAPT], "questionAgent.adapt": [UPDATE(["t2"], "t2")] } }] },
    assertions: [
      is("asked next, also after a refresh", r => r.shown[0].next === NEW_Q && r.shown[0].afterReload === NEW_Q),
      { type: "array_length", field: "bank", length: 8 },
      is("trace shows the adaptation", r => r.traceEvents.includes("adaptation")),
    ],
  },
  {
    ...base, fn: "scriptedAnswer", id: "rules-015",
    description: "Question update with one invalid change is refused as a whole; only one update is accepted",
    input: { session: session({ index: 2 }), script: { "orchestrator.answer": [ADAPT], "questionAgent.adapt": [UPDATE(["t2", "c1"]), UPDATE(["t2"]), UPDATE(["t3"])] } },
    assertions: [
      is("refused, accepted, refused", r => same(r.outcomes, ["ok", "rejected", "ok", "rejected"])),
      is("only t2 changed", r => same(r.adaptation.changes.map(c => c.id), ["t2"])),
    ],
  },
  {
    ...base, fn: "scriptedReport", id: "rules-014",
    description: "Report is refused until every recorded concern is reviewed, and accepted only once",
    input: {
      observations: CONCERNS,
      calls: [
        ["read_full_answer", { answer_number: 1 }],
        ["submit_report", { ...REPORT, concern_review: [REVIEW[0]] }],
        ["submit_report", { ...REPORT, concern_review: REVIEW }],
        ["submit_report", { ...REPORT, headline: "Second report", concern_review: REVIEW }],
      ],
    },
    assertions: [
      is("refused, accepted, refused", r => same(r.outcomes, ["ok", "rejected", "ok", "rejected"])),
      { type: "field_equals", field: "headline", value: "First report" },
      is("both verdicts kept", r => same(r.reviewed, ["upheld", "dismissed"])),
      { type: "field_equals", field: "fullAnswerRead", value: true },
    ],
  },
  {
    ...base, fn: "scriptedReport", id: "rules-016",
    description: "Recommendation must match the scores: 9/10 average cannot be 'maybe' without a recorded reason",
    input: { observations: [], answers: [9, 9, 9].map(overall_score => ({ question: "Q", transcript: "A", overall_score })),
      calls: [["submit_report", { ...REPORT, recommendation: "maybe", concern_review: [] }], ["submit_report", { ...REPORT, recommendation: "hire", concern_review: [] }]] },
    assertions: [is("refused, then accepted", r => same(r.outcomes, ["rejected", "ok"]))],
  },
  {
    ...base, fn: "scriptedReport", id: "rules-017",
    description: "An upheld concern allows one level lower, but never two",
    input: { observations: [CONCERNS[0]], answers: [9, 9, 9].map(overall_score => ({ question: "Q", transcript: "A", overall_score })),
      calls: [["submit_report", { ...REPORT, recommendation: "no_hire", concern_review: [REVIEW[0]] }], ["submit_report", { ...REPORT, recommendation: "maybe", concern_review: [REVIEW[0]] }]] },
    assertions: [is("refused, then accepted", r => same(r.outcomes, ["rejected", "ok"]))],
  },
  {
    ...base, fn: "scriptedSetup", id: "rules-018",
    description: "Setup hands the plan's focus areas and strategy to the question writer and keeps them in memory",
    input: { plan: { focusAreas: ["Kafka", "Ledger"], strategy: "Verify depth." }, setup: { jdSummary, resumeSummary, questionBank: QUESTIONS, difficulty: "senior" } },
    assertions: [
      is("question writer received the plan", r => same(r.focusAreas, ["Kafka", "Ledger"]) && r.strategy === "Verify depth."),
      is("plan kept in memory", r => same(r.memoryPlan.focusAreas, ["Kafka", "Ledger"])),
    ],
  },
  {
    ...base, fn: "scriptedInterview", id: "rules-019",
    description: "A long follow-up is saved and scored word for word; one over the limit is refused",
    input: { setup, turns: [{ script: { "orchestrator.answer": [["request_followup", { follow_up_question: "x".repeat(601) }], ["request_followup", { follow_up_question: LONG_FOLLOWUP }]] } }, { script: { "orchestrator.answer": [ADVANCE] } }] },
    assertions: [
      is("over the limit refused, long one accepted", r => same(r.calls.slice(0, 2).map(c => c.outcome), ["rejected", "ok"])),
      is("asked, reloaded, scored and saved identically", r => [r.shown[0].next, r.shown[0].afterReload, r.evaluatedQuestions[1], r.savedQuestions[1]].every(q => q === LONG_FOLLOWUP)),
    ],
  },
  {
    ...base, fn: "doubleSubmit", id: "rules-020",
    description: "Same answer sent twice at once → one decision, one saved answer",
    input: { setup, script: { "orchestrator.answer": [ADVANCE] }, transcripts: ["My answer to this.", "My answer to this."] },
    assertions: [is("one decision", r => same(r, { statuses: ["ok", "ok"], decisions: 1, savedAnswers: 1, questionIndex: 1 }))],
  },
  {
    ...base, fn: "doubleSubmit", id: "rules-021",
    description: "A different answer while one is being processed is refused",
    input: { setup, script: { "orchestrator.answer": [ADVANCE] }, transcripts: ["My answer to this.", "Something else."] },
    assertions: [is("second refused with 409", r => same(r, { statuses: ["ok", 409], decisions: 1, savedAnswers: 1, questionIndex: 1 }))],
  },
  {
    ...base, fn: "concernToReport", id: "rules-022",
    description: "A concern noted in the interview reaches the report agent and must be reviewed",
    input: {
      setup,
      turns: [[FOLLOWUP], [["note_cumulative_concern", { observation: "Avoids detail in Q1 and its follow-up", severity: "warning" }], ADVANCE], [ADVANCE]],
      reportCalls: [["submit_report", { ...REPORT, concern_review: [] }], ["submit_report", { ...REPORT, concern_review: [REVIEW[0]] }]],
    },
    assertions: [
      is("concern is in the report agent's prompt", r => r.prompt.includes("1. [warning] Avoids detail in Q1 and its follow-up")),
      is("answers use the interviewer's numbering", r => ["Q1", "Q1 follow-up", "Q2"].every(q => r.prompt.includes(`"question": "${q}"`))),
      is("refused without a review, accepted with one", r => same(r.outcomes, ["rejected", "ok"]) && same(r.verdicts, ["upheld"])),
    ],
  },
  {
    ...base, fn: "scriptedAnswer", id: "rules-023",
    description: "Turn is retried after a failure → its concern is recorded once, not twice",
    input: one(4, [["note_cumulative_concern", { observation: "Vague again", severity: "info" }], ["RETRY"], ["note_cumulative_concern", { observation: "Vague again", severity: "info" }], ADVANCE]),
    assertions: [{ type: "field_equals", field: "concerns", value: 1 }],
  },
];
