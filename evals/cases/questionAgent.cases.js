import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fix = (f) => fs.readFileSync(path.join(__dirname, "../fixtures", f), "utf-8");

const jdSummary = {
  role_title: "Senior Software Engineer",
  seniority_level: "Senior",
  required_skills: ["Node.js", "Go", "distributed systems", "Kafka", "PostgreSQL", "Kubernetes"],
  tech_stack: ["Node.js", "Go", "Kafka", "PostgreSQL", "Kubernetes", "Docker"],
  key_responsibilities: ["Design microservices", "Own reliability", "Mentor junior engineers"],
};

const strongResume = {
  candidate_name: "Priya Sharma",
  current_title: "Senior Software Engineer",
  years_total_experience: 7,
  skills: ["Go", "Node.js", "PostgreSQL", "Kafka", "Kubernetes", "gRPC", "AWS"],
};

const weakResume = {
  candidate_name: "Alex Johnson",
  current_title: "Software Developer",
  years_total_experience: 2,
  skills: ["JavaScript", "Node.js", "React", "MySQL"],
};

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
    id: "question-001",
    description: "Generates exactly 8 questions for a strong SWE candidate",
    agent: "questionAgent",
    fn: "generateQuestionBank",
    input: { jdSummary, resumeSummary: strongResume, difficulty: "senior" },
    assertions: [{ type: "array_length", field: "_root", length: 8 }],
  },
  {
    id: "question-002",
    description: "Question bank includes at least one 'technical' category question",
    agent: "questionAgent",
    fn: "generateQuestionBank",
    input: { jdSummary, resumeSummary: strongResume, difficulty: "senior" },
    assertions: [{ type: "array_has_item_with_field_value", field: "_root", itemField: "category", value: "technical" }],
  },
  {
    id: "question-003",
    description: "Question bank includes at least one 'behavioural' category question",
    agent: "questionAgent",
    fn: "generateQuestionBank",
    input: { jdSummary, resumeSummary: strongResume, difficulty: "senior" },
    assertions: [{ type: "array_has_item_with_field_value", field: "_root", itemField: "category", value: "behavioural" }],
  },
  {
    id: "question-004",
    description: "Question bank includes at least one 'opening' category question",
    agent: "questionAgent",
    fn: "generateQuestionBank",
    input: { jdSummary, resumeSummary: strongResume, difficulty: "senior" },
    assertions: [{ type: "array_has_item_with_field_value", field: "_root", itemField: "category", value: "opening" }],
  },
  {
    id: "question-005",
    description: "Question bank includes a 'closing' question",
    agent: "questionAgent",
    fn: "generateQuestionBank",
    input: { jdSummary, resumeSummary: strongResume, difficulty: "senior" },
    assertions: [{ type: "array_has_item_with_field_value", field: "_root", itemField: "category", value: "closing" }],
  },
  {
    id: "question-006",
    description: "Every question has a non-empty 'question' field",
    agent: "questionAgent",
    fn: "generateQuestionBank",
    input: { jdSummary, resumeSummary: strongResume, difficulty: "senior" },
    assertions: [{ type: "every_item_has_nonempty_field", field: "_root", itemField: "question" }],
  },
  {
    id: "question-007",
    description: "Every question has a non-empty 'intent' field",
    agent: "questionAgent",
    fn: "generateQuestionBank",
    input: { jdSummary, resumeSummary: strongResume, difficulty: "senior" },
    assertions: [{ type: "every_item_has_nonempty_field", field: "_root", itemField: "intent" }],
  },
  {
    id: "question-008",
    description: "Generates questions for a weak candidate without crashing",
    agent: "questionAgent",
    fn: "generateQuestionBank",
    input: { jdSummary, resumeSummary: weakResume, difficulty: "junior" },
    assertions: [{ type: "no_crash" }, { type: "array_min_length", field: "_root", min: 5 }],
  },
  {
    id: "question-009",
    description: "Questions are not duplicates — all question texts are unique",
    agent: "questionAgent",
    fn: "generateQuestionBank",
    input: { jdSummary, resumeSummary: strongResume, difficulty: "senior" },
    assertions: [{ type: "array_items_unique", field: "_root", itemField: "question" }],
  },
  {
    id: "question-010",
    description: "LLM-judge: questions are relevant to the payments/distributed-systems role",
    agent: "questionAgent",
    fn: "generateQuestionBank",
    input: { jdSummary, resumeSummary: strongResume, difficulty: "senior" },
    assertions: [{
      type: "llm_judge",
      prompt: (result) => `The following interview questions were generated for a Senior Software Engineer role at a fintech payments company.\n\nQuestions:\n${result.map((q, i) => `${i + 1}. [${q.category}] ${q.question}`).join("\n")}\n\nAre these questions relevant to payments, distributed systems, or backend engineering? Are they appropriately difficult for a senior engineer? Return JSON: { "pass": true/false, "score": 0-10, "reason": "..." }`,
    }],
  },
  {
    id: "question-011",
    description: "LLM-judge (rubric, single-answer grading): question bank quality ≥3.5/5",
    agent: "questionAgent",
    fn: "generateQuestionBank",
    input: { jdSummary, resumeSummary: strongResume, difficulty: "senior" },
    assertions: [{
      type: "llm_judge_rubric",
      rubric: "question_bank",
      task: () => `Write 8 senior-level interview questions for this role and candidate.\nROLE: ${JSON.stringify(jdSummary)}\nCANDIDATE: ${JSON.stringify(strongResume)}`,
      output: (result) => result.map((q, i) => `${i + 1}. [${q.category}] ${q.question}`).join("\n"),
    }],
  },
  {
    id: "question-012",
    description: "LLM-judge (pairwise, position-swapped): not worse than the golden reference bank",
    agent: "questionAgent",
    fn: "generateQuestionBank",
    input: { jdSummary, resumeSummary: strongResume, difficulty: "senior" },
    assertions: [{
      type: "llm_judge_pairwise",
      task: `Interview question bank (8 questions) for ${jdSummary.role_title} at a payments company; candidate ${strongResume.candidate_name}, ${strongResume.years_total_experience} years, skills ${strongResume.skills.join(", ")}.`,
      criteria: "Relevance to the role, use of the candidate's background, senior-level depth, coverage of categories, clarity. Ignore length and formatting.",
      candidate: (result) => result.map((q, i) => `${i + 1}. [${q.category}] ${q.question}`).join("\n"),
      baseline: () => JSON.parse(fix("reference/question-bank-golden.json")).map((q, i) => `${i + 1}. [${q.category}] ${q.question}`).join("\n"),
      allow: ["win", "tie"],
    }],
  },
  {
    id: "question-013",
    description: "Orchestrator's focus areas steer the questions (agent decision has an effect)",
    agent: "questionAgent",
    fn: "generateQuestionBank",
    input: {
      jdSummary, resumeSummary: strongResume, difficulty: "senior",
      focusAreas: ["Kafka exactly-once delivery", "PostgreSQL ledger consistency under concurrency"],
      strategy: "Probe depth on event delivery guarantees and ledger correctness; the resume claims both.",
    },
    assertions: [{
      type: "predicate",
      label: "≥2 questions target the focus areas (kafka / ledger / exactly-once)",
      fn: (result) => result.filter(q => /kafka|exactly[- ]once|ledger/i.test(q.question)).length >= 2,
    }],
  },

  // ── Adapting the remaining questions (agent loop) ───────────────────────────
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
