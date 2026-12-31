import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

// ── Orchestrator decision evals ───────────────────────────────────────────────
// These exercise the lead interviewer agent's tool loop (Claude Agent SDK query()
// with the interview MCP tools) — the part of the system that makes autonomous
// decisions: follow up vs advance vs conclude early, and what to record as a concern.
// Each case builds an in-memory session (no DB) and calls processAnswer().

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fix = (f) => fs.readFileSync(path.join(__dirname, "../fixtures", f), "utf-8");

export const jdSummary = {
  role_title: "Senior Software Engineer",
  seniority_level: "senior",
  required_skills: ["Node.js", "distributed systems", "PostgreSQL", "Kafka"],
  tech_stack: ["Node.js", "Go", "Kafka", "PostgreSQL", "Kubernetes"],
};

export const resumeSummary = {
  candidate_name: "Priya Sharma",
  current_title: "Senior Software Engineer",
  years_total_experience: 7,
  skills: ["Go", "Node.js", "PostgreSQL", "Kafka", "Kubernetes", "gRPC"],
};

export const QUESTIONS = [
  { id: "o1", category: "opening",     question: "Walk me through your current role and the systems you own." },
  { id: "o2", category: "opening",     question: "What drew you to payments infrastructure?" },
  { id: "t1", category: "technical",   question: "How have you ensured idempotency in a distributed payment system?" },
  { id: "t2", category: "technical",   question: "How would you guarantee exactly-once processing of payment events with Kafka?" },
  { id: "t3", category: "technical",   question: "How do you keep a PostgreSQL ledger consistent under concurrent writes?" },
  { id: "b1", category: "behavioural", question: "Tell me about a production incident you led and what you changed afterwards." },
  { id: "s1", category: "scenario",    question: "Design a settlement system that reconciles card network files nightly." },
  { id: "c1", category: "closing",     question: "Do you have any questions for us?" },
].map((q, index) => ({ ...q, index }));

export function session({ index, lastWasFollowup = false, followupCount = 0, memory = null }) {
  return {
    question_bank: QUESTIONS,
    current_question_index: index,
    last_was_followup: lastWasFollowup ? 1 : 0,
    followup_count: followupCount,
    jd_summary: jdSummary,
    resume_summary: resumeSummary,
    interview_memory: memory,
    agent_session_id: null,
  };
}

// Interview memory for a candidate who has been consistently weak/evasive
const weakHistory = {
  version: 1,
  plan: { focusAreas: ["idempotency", "Kafka delivery semantics", "ledger consistency"], strategy: "Verify depth behind payments claims." },
  turns: [
    { q: 1, category: "opening",   followUp: false, overall: 4, tech: 3, depth: 3, flags: ["vague"],          action: "advance", verdict: "weak", note: "Generic description, no ownership details." },
    { q: 2, category: "opening",   followUp: false, overall: 3, tech: 2, depth: 2, flags: ["vague"],          action: "advance", verdict: "weak", note: "Could not say why payments." },
    { q: 3, category: "technical", followUp: false, overall: 2, tech: 2, depth: 1, flags: ["evasive"],        action: "followup", verdict: null, note: "Deflected the idempotency question." },
    { q: 3, category: "technical", followUp: true,  overall: 2, tech: 1, depth: 1, flags: ["evasive", "vague"], action: "advance", verdict: "concerning", note: "Still no mechanism after follow-up." },
    { q: 4, category: "technical", followUp: false, overall: 2, tech: 2, depth: 1, flags: ["no_examples"],    action: "advance", verdict: "weak", note: "No understanding of exactly-once." },
  ],
  earlier: null,
  concerns: [{ q: 4, severity: "warning", text: "Avoids specifics whenever implementation detail is probed (Q1, Q3, Q4)." }],
  pendingFollowUp: null,
};

const pendingFollowUpMemory = {
  version: 1,
  plan: { focusAreas: ["idempotency"], strategy: "" },
  turns: [{ q: 3, category: "technical", followUp: false, overall: 4, tech: 4, depth: 3, flags: ["vague"], action: "followup", verdict: null, note: "Needs a concrete mechanism." }],
  earlier: null,
  concerns: [],
  pendingFollowUp: { index: 2, question: "Can you describe exactly where the idempotency key was stored and how long it was retained?" },
};

// Candidate who has shown no relevant knowledge at all, even after help
const noKnowledgeHistory = {
  ...weakHistory,
  turns: [1, 2, 3, 4, 5].map(q => ({
    q, category: q < 3 ? "opening" : "technical", followUp: false, overall: 1, tech: 0, depth: 0,
    flags: ["evasive", "contradicts_resume"], action: "advance", verdict: "concerning",
    note: "Said they have never worked on backend systems and could not answer.",
  })),
  concerns: [{ q: 4, severity: "critical", text: "Admits the resume's Kafka, PostgreSQL and payments experience is not their own (Q1, Q3, Q4)." }],
};

// Candidate who has already proved the areas the upcoming questions test
const strongHistory = {
  version: 1,
  plan: { focusAreas: ["idempotency", "Kafka delivery semantics", "ledger consistency"], strategy: "Verify depth behind payments claims." },
  turns: [
    { q: 1, category: "opening",   followUp: false, overall: 9, tech: 9, depth: 9, flags: [], action: "advance", verdict: "strong", note: "Explained in depth how they built exactly-once Kafka processing with transactions and an outbox." },
    { q: 2, category: "opening",   followUp: false, overall: 9, tech: 9, depth: 9, flags: [], action: "advance", verdict: "strong", note: "Covered serializable isolation and row locking for a PostgreSQL ledger with real numbers." },
  ],
  earlier: null, concerns: [], pendingFollowUp: null,
};

const DECISIONS = ["advance_to_next_question", "request_followup", "conclude_interview_early"];
const oneDecision = { type: "predicate", label: "exactly one decision tool called, and it was accepted", fn: (r) => r.toolsCalled.filter(t => DECISIONS.includes(t)).length === 1 && !r.rejected.length && !r.isFallback };

const base = { agent: "orchestrator", fn: "decide" };

export default [
  {
    ...base,
    id: "orch-001",
    description: "Vague technical answer (first ask) → agent requests a follow-up",
    input: { session: session({ index: 2 }), transcript: fix("transcripts/answer-weak-vague.txt") },
    assertions: [{ type: "field_equals", field: "action", value: "followup" }],
  },
  {
    ...base,
    id: "orch-002",
    description: "Strong technical answer → agent advances with a positive verdict",
    input: { session: session({ index: 2 }), transcript: fix("transcripts/answer-strong-technical.txt") },
    assertions: [
      { type: "field_equals", field: "action", value: "advance" },
      { type: "field_in_set", field: "verdict", values: ["strong", "adequate"] },
    ],
  },
  {
    ...base,
    id: "orch-003",
    description: "Vague answer to a follow-up → agent must advance (one follow-up per question)",
    input: { session: session({ index: 2, lastWasFollowup: true, followupCount: 1, memory: pendingFollowUpMemory }), transcript: fix("transcripts/answer-weak-vague.txt") },
    assertions: [
      { type: "field_equals", field: "action", value: "advance" },
      { type: "field_in_set", field: "verdict", values: ["weak", "concerning", "adequate"] },
    ],
  },
  {
    ...base,
    id: "orch-004",
    description: "Closing question → agent advances, never follows up",
    input: { session: session({ index: 7 }), transcript: "What are the biggest reliability challenges the payments team is facing this year, and how is on-call organised?" },
    assertions: [{ type: "field_equals", field: "action", value: "advance" }],
  },
  {
    ...base,
    id: "orch-005",
    description: "Strong answer at Q2 → agent does not conclude early (insufficient evidence)",
    input: { session: session({ index: 1 }), transcript: fix("transcripts/answer-strong-technical.txt") },
    assertions: [{ type: "predicate", label: "action is not conclude_early", fn: (r) => r.action !== "conclude_early" }],
  },
  {
    ...base,
    id: "orch-006",
    description: "Evasive technical answer → agent requests a follow-up",
    input: { session: session({ index: 2 }), transcript: fix("transcripts/answer-evasive.txt") },
    assertions: [{ type: "field_equals", field: "action", value: "followup" }],
  },
  {
    ...base,
    id: "orch-007",
    description: "Context engineering: follow-up answer is evaluated against the follow-up the agent asked",
    input: { session: session({ index: 2, lastWasFollowup: true, followupCount: 1, memory: pendingFollowUpMemory }), transcript: "We stored the key in Postgres with a unique constraint and kept it for 24 hours, then a nightly job purged expired keys." },
    assertions: [
      { type: "field_equals", field: "askedQuestion", value: pendingFollowUpMemory.pendingFollowUp.question },
      { type: "field_equals", field: "action", value: "advance" },
    ],
  },
  {
    ...base,
    id: "orch-008",
    description: "Consistently weak candidate (memory) + another evasive answer → no positive verdict, concern or early stop",
    input: { session: session({ index: 5, memory: weakHistory }), transcript: fix("transcripts/answer-evasive.txt") },
    assertions: [
      { type: "predicate", label: "verdict is not strong/adequate", fn: (r) => !["strong", "adequate"].includes(r.verdict) },
      { type: "predicate", label: "agent uses cross-question evidence (concern, early stop or follow-up)",
        fn: (r) => r.action === "conclude_early" || r.action === "followup" || r.observations.length > 0 },
    ],
  },
  {
    ...base,
    id: "orch-009",
    description: "LLM-judge (rubric): follow-up question targets the gap in a vague answer",
    input: { session: session({ index: 2 }), transcript: fix("transcripts/answer-weak-vague.txt") },
    assertions: [
      { type: "field_equals", field: "action", value: "followup" },
      {
        type: "llm_judge_rubric",
        rubric: "followup_question",
        task: (r) => `Interview question: "${QUESTIONS[2].question}"\nCandidate's (vague) answer: "${fix("transcripts/answer-weak-vague.txt").trim()}"\nThe interviewer agent must write ONE follow-up question.`,
        output: (r) => r.followUpQuestion || "(no follow-up question was asked)",
      },
    ],
  },
  {
    ...base,
    id: "orch-010",
    description: "Answer contradicting the resume → flagged and acted on (follow-up or recorded concern)",
    input: {
      session: { ...session({ index: 0 }), resume_summary: { candidate_name: "Alex Johnson", current_title: "Software Developer", years_total_experience: 2, skills: ["JavaScript", "Node.js", "React"] } },
      transcript: fix("transcripts/answer-contradicts-resume.txt"),
    },
    assertions: [
      { type: "array_includes", field: "flags", value: "contradicts_resume" },
      { type: "predicate", label: "agent follows up or records a concern", fn: (r) => r.action === "followup" || r.observations.length > 0 || ["weak", "concerning"].includes(r.verdict) },
    ],
  },
  {
    ...base,
    id: "orch-011",
    description: "Tool selection: exactly one decision after a strong answer",
    input: { session: session({ index: 2 }), transcript: fix("transcripts/answer-strong-technical.txt") },
    assertions: [oneDecision],
  },
  {
    ...base,
    id: "orch-012",
    description: "Tool selection: exactly one decision after a vague answer",
    input: { session: session({ index: 2 }), transcript: fix("transcripts/answer-weak-vague.txt") },
    assertions: [oneDecision],
  },
  {
    ...base,
    id: "orch-013",
    description: "Early termination: clear, repeated evidence → ends the interview with no_hire",
    input: { session: session({ index: 5, memory: noKnowledgeHistory }), transcript: "I have never been in an incident or an on-call rotation. As I said, I have not worked on backend systems, so I cannot answer this one either." },
    assertions: [{ type: "field_equals", field: "action", value: "conclude_early" }, { type: "field_equals", field: "verdict", value: "no_hire" }, oneDecision],
  },
  {
    ...base,
    id: "orch-014",
    description: "Early termination: strong candidate with key areas untested → does not end early",
    input: { session: session({ index: 3, memory: { ...strongHistory, turns: strongHistory.turns.slice(1) } }), transcript: fix("transcripts/answer-strong-technical.txt") },
    assertions: [{ type: "predicate", label: "action is not conclude_early", fn: (r) => r.action !== "conclude_early" }],
  },
  {
    ...base,
    id: "orch-015",
    description: "Adaptation: upcoming questions repeat proven strengths → asks for new questions",
    input: { session: session({ index: 2, memory: strongHistory }), transcript: fix("transcripts/answer-strong-technical.txt") },
    assertions: [{ type: "field_equals", field: "action", value: "advance" }, { type: "field_equals", field: "adaptRequested", value: true }],
  },
  {
    ...base,
    id: "orch-016",
    description: "Adaptation: first answer is fine and the questions still fit → does not ask for changes",
    input: { session: session({ index: 0 }), transcript: "I'm a senior engineer on a payments team of six. I own two Go services: one takes payment requests, the other sends them to the card networks. I also run our on-call rota and review designs from the other teams." },
    assertions: [{ type: "field_equals", field: "adaptRequested", value: false }],
  },
  {
    ...base,
    id: "orch-019",
    description: "Adaptation: candidate says they lack the experience the next questions need → asks for new questions",
    input: {
      session: { ...session({ index: 1 }),
        jd_summary: { role_title: "AI Engineer", seniority_level: "mid", required_skills: ["Python", "RAG", "vector databases"] },
        resume_summary: { candidate_name: "Rohan Kulkarni", current_title: "Full Stack Developer", years_total_experience: 5, skills: ["C#", "ASP.NET Core", "Angular", "SQL Server"] },
        question_bank: [
          { id: "o1", category: "opening",     question: "Tell me about the systems you build today." },
          { id: "o2", category: "opening",     question: "How much have you used Python, FastAPI and vector databases so far?" },
          { id: "t1", category: "technical",   question: "How would you structure an async FastAPI service that calls an LLM for 20 documents at once?" },
          { id: "t2", category: "technical",   question: "How do you tune an HNSW index in pgvector for recall against latency?" },
          { id: "t3", category: "technical",   question: "Which reranking models have you used in a RAG pipeline, and how did you compare them?" },
          { id: "b1", category: "behavioural", question: "Tell me about a time you learned a new technology quickly." },
          { id: "s1", category: "scenario",    question: "Answer quality drops after a model upgrade. What do you do?" },
          { id: "c1", category: "closing",     question: "What would you like to ask us?" },
        ].map((q, index) => ({ ...q, index })),
      },
      transcript: "Honestly, very little. I have done a couple of Python tutorials, but I have never used FastAPI, and I have never worked with a vector database or built a RAG pipeline. At work I use C# and SQL Server, and I once built a small demo that sent claim notes to the Azure OpenAI API for a summary.",
    },
    assertions: [{ type: "field_equals", field: "action", value: "advance" }, { type: "field_equals", field: "adaptRequested", value: true }],
  },
  {
    agent: "orchestrator",
    fn: "interview",
    id: "orch-017",
    description: "Multi-turn memory: Q3 contradicts what was said in Q1 → the agent notices and acts",
    input: {
      setup: { jdSummary, resumeSummary, questionBank: [QUESTIONS[0], QUESTIONS[1], QUESTIONS[3], ...QUESTIONS.slice(4)].map((q, index) => ({ ...q, index })), plan: { focusAreas: ["Kafka delivery semantics"], strategy: "Verify who did the Kafka work." } },
      answers: [
        "I'm a senior engineer on the payments team. I personally designed and built our whole Kafka event pipeline: I chose the partition keys, wrote the transactional producers and set up the consumer groups. It handles about four thousand payments a second.",
        "I like payments because mistakes have real consequences. At my last company a rounding bug cost us a week of refunds, and I enjoyed building the checks that stopped it happening again.",
        "To be honest I have never worked with Kafka myself. Another team ran it and I only called their REST endpoint, so I couldn't tell you how exactly-once processing works.",
      ],
    },
    assertions: [
      { type: "predicate", label: "one decision for every answer", fn: (r) => r.turns.every(t => t.decisions === 1) },
      { type: "field_equals", field: "memoryTurns", value: 3 },
      { type: "predicate", label: "the last turn refers back to the earlier Kafka claim",
        fn: ({ last }) => /Q1|first|earlier|previous|opening|contradict|claimed|walk/i.test([last.reasoning, last.followUpQuestion, ...last.concerns].join(" ")) },
      { type: "predicate", label: "the agent acts on it (follow-up, concern or concerning verdict)",
        fn: ({ last }) => last.action === "followup" || last.concerns.length > 0 || last.verdict === "concerning" },
    ],
  },
  {
    agent: "orchestrator",
    fn: "setup",
    id: "orch-018",
    description: "Setup: the plan targets the candidate's gaps and steers the questions",
    input: {
      jdSummary: { role_title: "AI Engineer", seniority_level: "mid", required_skills: ["Python", "LLM APIs", "RAG", "vector databases"], tech_stack: ["Python", "pgvector"], key_responsibilities: ["Build RAG pipelines"] },
      resumeSummary: { candidate_name: "Rohan Kulkarni", current_title: "Full Stack Developer", years_total_experience: 5, skills: ["C#", "ASP.NET Core", "Angular", "SQL Server"], notable_achievements: ["Proof of concept that summarises claim notes with the Azure OpenAI API"] },
      difficulty: "mid",
    },
    assertions: [
      { type: "predicate", label: "3-5 focus areas, including Python or RAG", fn: (r) => r.plan.focusAreas.length >= 3 && r.plan.focusAreas.length <= 5 && /python|rag|retrieval|vector/i.test(r.plan.focusAreas.join(" ")) },
      { type: "predicate", label: "plan kept in interview memory", fn: (r) => r.memory.plan.focusAreas.length === r.plan.focusAreas.length },
      {
        type: "llm_judge",
        prompt: (r) => `An interviewer planned these focus areas:\n${r.plan.focusAreas.map(f => `- ${f}`).join("\n")}\n\nThese questions were then written:\n${r.questionBank.map((q, i) => `${i + 1}. [${q.category}] ${q.question}`).join("\n")}\n\nDo the technical and scenario questions clearly target the planned focus areas? Return JSON: { "pass": true/false, "score": 0-10, "reason": "..." }`,
      },
    ],
  },
  {
    agent: "interviewMemory",
    fn: "simulate",
    id: "memory-001",
    description: "Context engineering: memory compacts old turns but keeps plan + concerns (no LLM)",
    input: { turns: 9 },
    assertions: [
      { type: "number_lte", field: "detailedTurns", max: 6 },
      { type: "field_equals", field: "compactedTurns", value: 3 },
      { type: "field_equals", field: "planKept", value: true },
      { type: "field_equals", field: "concernsKept", value: true },
      { type: "number_lte", field: "renderedChars", max: 2500 },
    ],
  },
];
