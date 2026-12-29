// ── Scorecard scenarios + answer key ──────────────────────────────────────────
// SPOILER: if you are filling in reference-scores.json, do that first — the `level`
// of each answer below would bias your scores. Use SCORING_SHEET.md instead.
//
// Three different role/resume pairs. Each has a hand-checkable answer key:
//   - skill groups are lists of accepted spellings; one match counts as found
//   - `profile` is the key's own summary. It feeds the question and answer agents,
//     so a parsing mistake never lowers another agent's score.

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fix = (f) => fs.readFileSync(path.join(__dirname, "../fixtures", f), "utf-8");

export default [
  // ── 1. Strong match ─────────────────────────────────────────────────────────
  {
    id: "payments-senior",
    title: "Senior Payments Engineer · strong match",
    difficulty: "senior",
    jdText: fix("jd-software-engineer.txt"),
    resumeText: fix("resume-strong-swe.txt"),
    key: {
      jd: {
        role_title: ["senior software engineer"],
        seniority_level: "senior",
        years_required: "5",
        required_skills: [["node.js", "node"], ["go", "golang"], ["distributed systems"], ["kafka", "event-driven"], ["postgresql", "rdbms"], ["rest"], ["grpc"], ["docker"], ["kubernetes"]],
        not_required: [["react"], ["aws"], ["fintech"]],
      },
      resume: {
        candidate_name: "priya sharma",
        current_title: ["senior software engineer"],
        years: [7, 9], // resume states 7; counting from the 2017 start date is also accepted
        skills: [["go", "golang"], ["node.js"], ["postgresql"], ["kafka"], ["grpc"], ["kubernetes"], ["docker"], ["aws"], ["react"], ["pci-dss"]],
        education: ["computer science"],
      },
    },
    profile: {
      jd: {
        role_title: "Senior Software Engineer — Payments Platform", seniority_level: "senior",
        required_skills: ["Node.js", "Go", "distributed systems", "Kafka", "PostgreSQL", "gRPC", "Docker", "Kubernetes"],
        tech_stack: ["Node.js", "Go", "Kafka", "PostgreSQL", "Docker", "Kubernetes"],
        key_responsibilities: ["Design payment microservices", "Own reliability of payment flows", "Mentor engineers"],
      },
      resume: {
        candidate_name: "Priya Sharma", current_title: "Senior Software Engineer", years_total_experience: 7,
        skills: ["Go", "Node.js", "PostgreSQL", "Kafka", "gRPC", "Kubernetes", "Docker", "AWS", "PCI-DSS"],
      },
    },
    questions: {
      must_cover: [["distributed", "consistency", "idempoten"], ["kafka", "event-driven", "event"], ["postgresql", "postgres", "database", "ledger"], ["mentor", "team", "junior engineer"]],
      resume_refs: ["stripe", "braintree", "idempotent", "retry", "reconciliation", "pci", "tokenization", "latency", "450ms", "180ms", "7 years"],
    },
    answers: {
      question: "Two services both update the same customer's balance at the same moment. How would you stop the balance from ending up wrong?",
      category: "technical",
      items: [
        { id: "A1", level: "average", okFlags: ["vague", "no_examples"], text: "I would use a database transaction so both updates don't happen together. In PostgreSQL you can lock the row with SELECT FOR UPDATE, so the second service waits until the first one is finished. That way the balance stays correct. I have used transactions like this in my work." },
        { id: "A2", level: "strong", okFlags: [], text: "I'd avoid read-then-write in application code. At Stripe we kept an append-only ledger in PostgreSQL: each change is a new row with a unique transaction ID, and the balance is derived from the ledger, so nothing gets overwritten. For the spend check we locked only that account's row with SELECT FOR UPDATE inside a short transaction. We tried optimistic locking with a version column first, but on our busiest merchant accounts retries went above ten percent, so we moved those to row locks. The trade-off is that a hot account becomes a queue, so we kept external calls outside the transaction. We also ran a reconciliation job every hour that compared ledger totals with balances, and it caught one bug in the first month." },
        { id: "A3", level: "weak", okFlags: ["vague", "evasive", "no_examples"], expectAny: ["vague", "evasive", "no_examples"], text: "That can be a tricky one. You need to make sure the system is designed well so it doesn't happen. We always followed best practices and tested things properly, and usually the framework takes care of it. It hasn't really been a big problem for me." },
      ],
    },
  },

  // ── 2. Skills mismatch ──────────────────────────────────────────────────────
  {
    id: "ai-mismatch",
    title: "AI Engineer role · .NET developer (skills mismatch)",
    difficulty: "mid",
    jdText: fix("scorecard/jd-ai-engineer.txt"),
    resumeText: fix("scorecard/resume-dotnet-dev.txt"),
    key: {
      jd: {
        role_title: ["ai engineer"],
        seniority_level: "mid",
        years_required: "3",
        required_skills: [["python"], ["llm", "llms"], ["prompt engineering"], ["rag", "retrieval-augmented generation"], ["vector database", "vector databases", "pinecone", "pgvector"], ["rest", "fastapi"], ["sql"]],
        not_required: [["fine-tuning"], ["azure"], ["kubernetes"], ["insurance"]],
      },
      resume: {
        candidate_name: "rohan kulkarni",
        current_title: ["full stack developer", "full-stack developer"],
        years: [5, 7],
        skills: [["c#"], [".net framework", ".net"], ["asp.net core", "asp.net"], ["angular"], ["typescript"], ["sql server"], ["entity framework"], ["azure devops"], ["git"]],
        education: ["computer engineering"],
      },
    },
    profile: {
      jd: {
        role_title: "AI Engineer", seniority_level: "mid",
        required_skills: ["Python", "LLM APIs", "prompt engineering", "RAG", "vector databases", "REST APIs (FastAPI)", "SQL"],
        tech_stack: ["Python", "FastAPI", "Pinecone", "pgvector", "SQL"],
        key_responsibilities: ["Build RAG pipelines over claims documents", "Design prompts, tools and agents and evaluate them", "Monitor cost, latency and quality"],
      },
      resume: {
        candidate_name: "Rohan Kulkarni", current_title: "Full Stack Developer", years_total_experience: 5,
        skills: ["C#", ".NET Framework", "ASP.NET Core", "Angular", "TypeScript", "SQL Server", "Entity Framework", "Azure DevOps", "Git"],
      },
    },
    questions: {
      must_cover: [["rag", "retrieval"], ["python", "fastapi"], ["prompt", "llm", "llms", "language model"], ["evaluate", "evaluation", "quality", "measure"]],
      resume_refs: [".net", "asp.net", "c#", "angular", "sql server", "entity framework", "azure devops", "full stack", "full-stack", "typescript"],
    },
    answers: {
      question: "Our assistant sometimes gives confident answers that are not in the policy documents. How would you find out why and fix it?",
      category: "technical",
      items: [
        { id: "A4", level: "weak", okFlags: ["inaccurate", "overconfident", "vague", "no_examples"], expectAny: ["inaccurate"], text: "That's just the temperature being too low. If you raise the temperature to the maximum, the model thinks harder and stops making things up. You can also remove the documents from the prompt, because too much context is what causes hallucination. Once you do that it will be a hundred percent accurate." },
        { id: "A5", level: "strong", okFlags: [], text: "First I'd find out whether it's a retrieval problem or a generation problem. I'd take about thirty bad answers and look at which chunks were retrieved for each. If the right clause wasn't there, I'd fix retrieval: chunk by policy section instead of fixed size, add keyword search next to vector search, and check recall on a small labelled set. If the clause was there and the model ignored it, I'd change the prompt so it must quote the clause and say it doesn't know when nothing matches. In my claims-notes proof of concept with Azure OpenAI, most wrong summaries came from notes that were cut off, not from the model, and splitting by entry fixed most of them. Then I'd keep those thirty cases as a regression test so it doesn't come back." },
        { id: "A6", level: "average", okFlags: ["vague", "no_examples"], text: "This is hallucination. I would use RAG so the model gets the policy text, and I would tell it in the prompt to answer only from that text. I would also lower the temperature. Then I would test it with some questions and see if the answers are better." },
      ],
    },
  },

  // ── 3. Junior, different field ──────────────────────────────────────────────
  {
    id: "analyst-junior",
    title: "Junior Data Analyst · recent graduate",
    difficulty: "junior",
    jdText: fix("scorecard/jd-data-analyst.txt"),
    resumeText: fix("scorecard/resume-junior-analyst.txt"),
    key: {
      jd: {
        role_title: ["junior data analyst", "data analyst"],
        seniority_level: "junior",
        years_required: "0",
        required_skills: [["sql"], ["excel", "pivot tables"], ["power bi", "tableau", "data visualisation", "data visualization"], ["communication"]],
        not_required: [["python"], ["statistics"], ["retail experience"]],
      },
      resume: {
        candidate_name: "maya thompson",
        current_title: ["data assistant"],
        years: [1, 3], // 1 year in data; counting the part-time shop job is also accepted
        skills: [["excel"], ["sql"], ["power bi"], ["r"], ["postgresql"]],
        education: ["economics"],
      },
    },
    profile: {
      jd: {
        role_title: "Junior Data Analyst — Retail Insights", seniority_level: "junior",
        required_skills: ["SQL basics", "Excel pivot tables", "Power BI or Tableau", "clear communication"],
        tech_stack: ["SQL", "Excel", "Power BI", "Tableau"],
        key_responsibilities: ["Prepare weekly sales dashboards", "Clean and check till and loyalty data", "Present findings to non-technical colleagues"],
      },
      resume: {
        candidate_name: "Maya Thompson", current_title: "Data Assistant", years_total_experience: 1,
        skills: ["Excel", "SQL", "Power BI", "R", "PostgreSQL"],
      },
    },
    questions: {
      must_cover: [["sql", "query", "join"], ["excel", "pivot"], ["dashboard", "power bi", "tableau", "chart", "visual"], ["non-technical", "explain", "present", "store manager", "store managers"]],
      resume_refs: ["data assistant", "charity", "citycare", "donor", "donation", "economics", "postgresql", "power bi", "duplicate"],
    },
    answers: {
      question: "You get last week's sales data and one store shows zero sales on Saturday. What do you do?",
      category: "scenario",
      items: [
        { id: "A7", level: "strong", okFlags: [], text: "I wouldn't assume it's a real zero. First I'd check whether the rows are missing or are there with a value of zero, because that points to different problems. Then I'd compare it with the store's last few Saturdays and with its loyalty card data for that day. If loyalty cards were used, the shop was open and the till data probably didn't load. After that I'd ask the store manager if they were closed. At CityCare I had something similar: a week of donations looked empty, and it turned out the export had used a different date format. Until it's confirmed I'd mark the store as data missing on the dashboard instead of showing zero, so nobody makes a decision on it, and I'd tell the team what I was checking." },
        { id: "A8", level: "weak", okFlags: ["vague", "no_examples", "inaccurate"], expectAny: ["vague", "no_examples", "inaccurate"], text: "I would just put in the average so the report looks normal. Managers don't really look at one store anyway, so it's fine." },
        { id: "A9", level: "average", okFlags: ["vague", "no_examples"], text: "I would check if the data is correct, because zero sales on a Saturday looks strange. Maybe the store was closed or there was a system problem. I would ask my manager or the store about it, and then correct the data if it was wrong." },
      ],
    },
  },
];
