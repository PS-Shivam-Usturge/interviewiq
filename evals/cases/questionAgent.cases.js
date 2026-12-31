import { jdSummary, strongResume, weakResume } from "./questionWriter.cases.js";

// Interview in progress: Q3 of 8 has just been answered
const bankInProgress = [
  { id: "o1", category: "opening",     question: "Walk me through the systems you own today." },
  { id: "o2", category: "opening",     question: "What made you apply for this role?" },
  { id: "t1", category: "technical",   question: "What is Kafka used for in your current system?" },
  { id: "t2", category: "technical",   question: "What is a Kafka consumer group, and when would you use one?" },
  { id: "t3", category: "technical",   question: "How would you scale a PostgreSQL ledger to handle ten times the write load?" },
  { id: "b1", category: "behavioural", question: "Tell me about a time you mentored a junior engineer." },
  { id: "s1", category: "scenario",    question: "Design a nightly settlement system that reconciles card network files." },
  { id: "c1", category: "closing",     question: "What would you like to ask us?" },
].map((q, index) => ({ ...q, index }));

const answered = (i, transcript, overall_score, flags, analysis) =>
  ({ question: bankInProgress[i].question, question_category: bankInProgress[i].category, transcript, overall_score, flags, analysis });

const inProgress = {
  questionBank: bankInProgress, currentIndex: 2, jdSummary, difficulty: "senior",
  plan: { focusAreas: ["Kafka delivery semantics", "PostgreSQL ledger consistency", "mentoring"], strategy: "Verify depth behind the resume." },
};

const adaptStrong = {
  ...inProgress, resumeSummary: strongResume,
  brief: "The candidate has shown expert Kafka knowledge, including consumer groups and rebalancing. The next Kafka question is far too basic for them.",
  answers: [
    answered(0, "I own the payment event platform. It runs on Kafka with forty consumer groups and I designed how partitions are assigned.", 9, [], "Expert ownership of a Kafka platform; explained partition assignment and consumer groups in depth."),
    answered(1, "I want to work on settlement at a larger scale.", 7, [], "Clear motivation."),
    answered(2, "All payment events go through Kafka. We use transactional producers, idempotent consumers and cooperative rebalancing, and I tuned consumer lag from ten minutes to five seconds.", 10, [], "Excellent depth on delivery guarantees, consumer groups and rebalancing with measured results."),
  ],
};

const adaptWeak = {
  ...inProgress, resumeSummary: weakResume,
  brief: "The candidate has never used Kafka and has only written simple SQL queries. The coming questions assume deep Kafka and PostgreSQL knowledge.",
  answers: [
    answered(0, "I mostly build React pages and small Node.js endpoints that read from MySQL.", 4, [], "Front-end focused; simple endpoints only."),
    answered(1, "I want to learn more about back-end work.", 5, [], "Honest motivation, little evidence."),
    answered(2, "I haven't used Kafka. I think it is something like a queue? We only call REST APIs. For the database I write simple selects and inserts.", 2, ["underconfident"], "No Kafka experience; database knowledge limited to simple queries."),
  ],
};

const adaptFits = {
  ...inProgress, resumeSummary: strongResume,
  questionBank: bankInProgress.map(q => q.id === "t2" ? { ...q, question: "How would you guarantee that a payment event is processed exactly once with Kafka?" } : q),
  brief: "Please check whether the remaining questions still fit. The answers so far are solid but do not yet cover delivery guarantees, the ledger, mentoring or design.",
  answers: [
    answered(0, "I own two Go services that take card payments and I run the on-call rota.", 7, [], "Clear ownership; no technical depth shown yet."),
    answered(1, "I want to work on settlement at a larger scale.", 7, [], "Clear motivation."),
    answered(2, "We publish an event for every payment and other teams subscribe to them.", 6, [], "Correct but high-level; delivery guarantees not discussed."),
  ],
};

const adaptationRubric = (input) => ({
  type: "llm_judge_rubric",
  rubric: "adaptation",
  task: () => `Adapt the unasked questions of a senior engineering interview.\nANSWERS SO FAR:\n${input.answers.map(a => `- "${a.question}" → ${a.transcript} (${a.overall_score}/10)`).join("\n")}\nUPCOMING QUESTIONS BEFORE:\n${input.questionBank.slice(3).map(q => `- [${q.category}] ${q.question}`).join("\n")}\nAt most 2 questions may be replaced; categories, the closing question and the total number must stay the same.`,
  output: (r) => `UPCOMING QUESTIONS AFTER:\n${r.questions.slice(3).map(q => `- [${q.category}] ${q.question}`).join("\n")}`,
});

export default [
  {
    id: "question-014",
    description: "Adapt: strong candidate → harder or new questions, structure kept",
    agent: "questionAgent", fn: "adapt",
    input: adaptStrong,
    assertions: [
      { type: "number_gte", field: "changed", min: 1 },
      { type: "field_equals", field: "structureKept", value: true },
      { type: "predicate", label: "no question made easier", fn: (r) => !r.directions.includes("easier") },
      adaptationRubric(adaptStrong),
    ],
  },
  {
    id: "question-015",
    description: "Adapt: candidate lacks the basics → easier or more basic questions, structure kept",
    agent: "questionAgent", fn: "adapt",
    input: adaptWeak,
    assertions: [
      { type: "number_gte", field: "changed", min: 1 },
      { type: "field_equals", field: "structureKept", value: true },
      { type: "predicate", label: "no question made harder", fn: (r) => !r.directions.includes("harder") },
      adaptationRubric(adaptWeak),
    ],
  },
  {
    id: "question-016",
    description: "Adapt: the questions already fit → the agent decides to keep them",
    agent: "questionAgent", fn: "adapt",
    input: adaptFits,
    assertions: [{ type: "field_equals", field: "changed", value: 0 }, { type: "field_exists", field: "kept" }],
  },
];
