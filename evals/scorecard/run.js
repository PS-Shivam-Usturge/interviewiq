#!/usr/bin/env node
// ── InterviewIQ agent scorecard ───────────────────────────────────────────────
// runner.js answers "does it still work?" (pass/fail). This answers "how good is
// each agent?" — a 0-100 score against an answer key, over 3 role/resume pairs.
//
//   node evals/scorecard/run.js                  score all agents
//   node evals/scorecard/run.js --only answer    parse | question | answer (repeatable)
//   node evals/scorecard/run.js --label run-1   write to results/runs/run-1.* (used by consistency.js)
//   node evals/scorecard/run.js --report-only    re-render scorecard.md (no model calls)
//   node evals/scorecard/run.js --sheet          write SCORING_SHEET.md (no model calls)
//
// The answer agent is skipped until reference-scores.json is filled in, so the reference
// scores are always given without seeing the agent's.
// Artifacts: evals/results/scorecard.json + evals/results/scorecard.md

import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
try { process.loadEnvFile?.(path.join(__dirname, "../../backend/.env")); } catch { /* optional: local Claude login also works */ }
process.env.LOG_LEVEL ??= "warn";

const { default: scenarios }           = await import("./scenarios.js");
const { summariseJD, summariseResume } = await import("../../backend/agents/parseAgent.js");
const { generateQuestionBank }         = await import("../../backend/agents/questionAgent.js");
const { analyseAnswer }                = await import("../../backend/agents/answerAgent.js");
const { judgeRubric }                  = await import("../judge/evalAgent.js");

// Agreed before a run, so they are goals and not a description of the result.
// question and answer were 80 at first and were raised to 95 after review (answer via 90).
const TARGETS     = { parse: 90, question: 95, answer: 95 };
const CONCURRENCY = Number(process.env.SCORECARD_CONCURRENCY) || 6; // model calls in flight, shared by all agents
const RESULTS_DIR = path.join(__dirname, "../results");
const argv        = process.argv.slice(2);
const runLabel    = argv.includes("--label") ? argv[argv.indexOf("--label") + 1] : null;
if (argv.includes("--label") && !/^[\w-]+$/.test(runLabel ?? "")) { console.error("--label needs a simple name, e.g. run-1"); process.exit(2); }
const JSON_PATH   = path.join(RESULTS_DIR, runLabel ? `runs/${runLabel}.json` : "scorecard.json");
const MD_PATH     = JSON_PATH.replace(/json$/, "md");

const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const pct  = (x) => Math.round(x * 100);

const only = argv.flatMap((a, i) => (a === "--only" ? [argv[i + 1]] : []));
const unknown = only.filter(a => !(a in TARGETS));
if (unknown.length) {
  console.error(`Unknown agent for --only: ${unknown.join(", ")}. Use: ${Object.keys(TARGETS).join(", ")}`);
  process.exit(2);
}

if (argv.includes("--sheet")) {
  fs.writeFileSync(path.join(__dirname, "SCORING_SHEET.md"), renderSheet());
  console.log("Written evals/scorecard/SCORING_SHEET.md");
  process.exit(0);
}

if (argv.includes("--report-only")) {
  fs.writeFileSync(MD_PATH, renderReport(JSON.parse(fs.readFileSync(JSON_PATH, "utf-8")).agents));
  console.log(`Re-rendered ${path.relative(process.cwd(), MD_PATH)}`);
  process.exit(0);
}

// ── Helpers ──────────────────────────────────────────────────────────────────

const esc  = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Whole-term match, so "go" is not found inside "mongo" and "r" not inside "react"
const has    = (text, term) => new RegExp(`(?<![a-z0-9])${esc(term)}(?![a-z0-9])`, "i").test(String(text ?? ""));
const hasAny = (text, terms) => terms.some(t => has(text, t));
// Topics may appear with an ending: "mentor" also matches "mentored", "mentoring" and "mentorship"
const coversTopic = (text, terms) => terms.some(t => new RegExp(`(?<![a-z0-9])${esc(t)}(s|es|d|ed|ing|ship)?(?![a-z0-9])`, "i").test(text));
const check  = (name, score, expected, actual) => ({ name, score: +Number(score).toFixed(3), expected, actual });

// An extracted skill counts as not stated when most of its words are not in the source text
function isGrounded(item, source) {
  const words = item.toLowerCase().split(/[^a-z0-9+#.]+/).filter(w => w.length > 1);
  return !words.length || words.filter(w => source.toLowerCase().includes(w)).length / words.length >= 0.6;
}

// Every model call goes through here, so agents can be scored side by side
let active = 0;
const waiting = [];
async function limit(fn) {
  if (active >= CONCURRENCY) await new Promise(resolve => waiting.push(resolve));
  else active++;
  try { return await fn(); }
  finally { const next = waiting.shift(); if (next) next(); else active--; }
}

// A crashed agent scores 0 for that scenario; it is never dropped from the average
async function guarded(sc, fn) {
  try { return await fn(); }
  catch (err) { return { id: sc.id, title: sc.title, score: 0, checks: [check("agent call", 0, "a result", `error: ${err.message}`)] }; }
}

// ── Parse agent: extracted fields vs answer key ──────────────────────────────

function skillChecks(label, groups, extracted, source) {
  const missed   = groups.filter(g => !extracted.some(s => hasAny(s, g))).map(g => g[0]);
  const invented = extracted.filter(s => !isGrounded(s, source));
  return [
    check(`${label}: found`, (groups.length - missed.length) / groups.length, `${groups.length} skills`, missed.length ? `missed: ${missed.join(", ")}` : "all found"),
    check(`${label}: stated in document`, extracted.length ? 1 - invented.length / extracted.length : 0, "only skills the document states", invented.length ? `not stated (inferred or invented): ${invented.join(", ")}` : `${extracted.length} extracted, all stated`),
  ];
}

async function scoreParse(sc) {
  const [jd, cv] = await Promise.all([limit(() => summariseJD(sc.jdText)), limit(() => summariseResume(sc.resumeText))]);
  const { jd: kj, resume: kr } = sc.key;
  const required = jd.required_skills || [];
  const wronglyRequired = kj.not_required.filter(g => required.some(s => hasAny(s, g))).map(g => g[0]);
  const years = Number(cv.years_total_experience);
  const checks = [
    check("JD: role title", hasAny(jd.role_title, kj.role_title), kj.role_title[0], jd.role_title),
    check("JD: seniority", String(jd.seniority_level).toLowerCase() === kj.seniority_level, kj.seniority_level, jd.seniority_level),
    check("JD: years required", has(jd.years_experience_required, kj.years_required), kj.years_required, jd.years_experience_required),
    ...skillChecks("JD required skills", kj.required_skills, required, sc.jdText),
    check("JD: nice-to-have kept separate", 1 - wronglyRequired.length / kj.not_required.length, "not listed as required", wronglyRequired.length ? `listed as required: ${wronglyRequired.join(", ")}` : "correct"),
    check("Resume: name", String(cv.candidate_name).trim().toLowerCase() === kr.candidate_name, kr.candidate_name, cv.candidate_name),
    check("Resume: current title", hasAny(cv.current_title, kr.current_title), kr.current_title[0], cv.current_title),
    check("Resume: years", years >= kr.years[0] && years <= kr.years[1], kr.years.join("–"), cv.years_total_experience),
    ...skillChecks("Resume skills", kr.skills, [...(cv.skills || []), ...(cv.tech_stack || [])], sc.resumeText),
    check("Resume: education", hasAny((cv.education || []).join(" "), kr.education), kr.education[0], (cv.education || []).join("; ")),
  ];
  return { id: sc.id, title: sc.title, score: pct(mean(checks.map(c => c.score))), checks };
}

// ── Question agent: 50% rules + 50% LLM judge ────────────────────────────────

const MIX = { opening: 2, technical: 3, behavioural: 1, scenario: 1, closing: 1 };

async function scoreQuestion(sc) {
  const { jd, resume } = sc.profile;
  const bank  = await limit(() => generateQuestionBank({ jdSummary: jd, resumeSummary: resume, difficulty: sc.difficulty }));
  const texts = bank.map(q => q.question);
  const mix   = Object.fromEntries(Object.keys(MIX).map(c => [c, bank.filter(q => q.category === c).length]));
  const missed = sc.questions.must_cover.filter(g => !texts.some(t => coversTopic(t, g))).map(g => g[0]);
  const personal = texts.filter(t => hasAny(t, sc.questions.resume_refs)).length;
  const rules = [
    check("8 questions", bank.length === 8, 8, bank.length),
    check("Category mix", mean(Object.keys(MIX).map(c => (mix[c] === MIX[c] ? 1 : 0))), Object.values(MIX).join("/"), Object.values(mix).join("/")),
    check("No duplicates", new Set(texts.map(t => t.trim().toLowerCase())).size === texts.length, "all different", `${new Set(texts).size} of ${texts.length} different`),
    check("Key topics covered", 1 - missed.length / sc.questions.must_cover.length, sc.questions.must_cover.map(g => g[0]).join(", "), missed.length ? `missed: ${missed.join(", ")}` : "all covered"),
    check("Uses the candidate's background", Math.min(1, personal / 2), "2 or more questions", `${personal} questions`),
  ];
  const j = await limit(() => judgeRubric({
    rubric: "question_bank",
    task:   `Write 8 ${sc.difficulty}-level interview questions for this role and candidate.\nROLE: ${JSON.stringify(jd)}\nCANDIDATE: ${JSON.stringify(resume)}`,
    output: texts.map((t, i) => `${i + 1}. [${bank[i].category}] ${t}`).join("\n"),
  }));
  const ruleScore  = mean(rules.map(c => c.score));
  const judgeScore = (j.mean - 1) / 4; // the rubric starts at 1, so 1/5 must count as 0%, not 20%
  const checks = [
    ...rules,
    ...Object.entries(j.scores).map(([k, v]) => check(`Judge: ${k}`, (v - 1) / 4, "5/5", `${v}/5 — ${j.reasons[k] || ""}`)),
  ];
  return { id: sc.id, title: sc.title, score: pct((ruleScore + judgeScore) / 2), rules: pct(ruleScore), judge: pct(judgeScore), checks, questions: texts };
}

// ── Answer agent: scores vs reference scores ─────────────────────────────────────
// 50% within ±1 of the reference score, 25% right flags, 25% right order
// (for each question, every pair the reference ranks apart must be ranked the same way).

async function scoreAnswer(sc, reference) {
  const rows = await Promise.all(sc.answers.flatMap(({ question, category, items }) => items.map(async (it) => {
    const r = await limit(() => analyseAnswer({ question, answer: it.text, questionCategory: category, jdSummary: sc.profile.jd, resumeSummary: sc.profile.resume }));
    const flags   = r.flags || [];
    const flagsOk = flags.every(f => it.okFlags.includes(f)) && (!it.expectAny || it.expectAny.some(f => flags.includes(f)));
    return { id: it.id, question, level: it.level, reference: reference[it.id], agent: r.overall_score, diff: +Math.abs(r.overall_score - reference[it.id]).toFixed(2), flags, flagsOk, expectAny: it.expectAny, okFlags: it.okFlags };
  })));
  const pairs = rows.flatMap((a, i) => rows.slice(i + 1).map(b => [a, b])).filter(([a, b]) => a.question === b.question && a.reference !== b.reference);
  const right = pairs.filter(([a, b]) => Math.sign(a.reference - b.reference) === Math.sign(a.agent - b.agent));
  const within = mean(rows.map(r => (r.diff <= 1 ? 1 : 0)));
  const flagAcc = mean(rows.map(r => (r.flagsOk ? 1 : 0)));
  const order  = pairs.length ? right.length / pairs.length : 1;
  const checks = [
    ...rows.map(r => check(`${r.id} (${r.level}): score`, r.diff <= 1, `reference ${r.reference}/10 ±1`, `agent ${r.agent}/10`)),
    ...rows.map(r => check(`${r.id} (${r.level}): flags`, r.flagsOk, r.expectAny ? `at least one of: ${r.expectAny.join(", ")}; nothing outside: ${r.okFlags.join(", ")}` : r.okFlags.length ? `none, or: ${r.okFlags.join(", ")}` : "none", r.flags.join(", ") || "none")),
    check("Same order as reference", order, `${pairs.length} pairs`, `${right.length} correct`),
  ];
  return { id: sc.id, title: sc.title, score: pct(0.5 * within + 0.25 * flagAcc + 0.25 * order), within: pct(within), avgDiff: +mean(rows.map(r => r.diff)).toFixed(2), flags: pct(flagAcc), order: pct(order), checks };
}

// ── Main ─────────────────────────────────────────────────────────────────────

const reference   = JSON.parse(fs.readFileSync(path.join(__dirname, "reference-scores.json"), "utf-8"));
const missing = scenarios.flatMap(s => s.answers.flatMap(a => a.items.map(i => i.id)))
  .filter(id => { const v = reference.scores?.[id]; return typeof v !== "number" || v < 0 || v > 10; });

const wanted  = (a) => !only.length || only.includes(a);
const started = Date.now();
// Results of agents not in this run are kept, each with its own timestamp
const agents  = fs.existsSync(JSON_PATH) ? JSON.parse(fs.readFileSync(JSON_PATH, "utf-8")).agents : {};

async function run(name, fn) {
  console.log(`Scoring ${name} agent…`);
  const rows = await Promise.all(scenarios.map(sc => guarded(sc, () => fn(sc))));
  const score = Math.round(mean(rows.map(r => r.score)));
  agents[name] = { runAt: new Date().toISOString(), score, target: TARGETS[name], ok: score >= TARGETS[name], scenarios: rows };
}

const runs = [];
if (wanted("parse"))    runs.push(run("parse", scoreParse));
if (wanted("question")) runs.push(run("question", scoreQuestion));
if (wanted("answer")) {
  if (missing.length) {
    delete agents.answer;
    console.log(`Answer agent skipped: reference-scores.json still needs a 0-10 score for ${missing.join(", ")}`);
  } else {
    runs.push(run("answer", (sc) => scoreAnswer(sc, reference.scores)).then(() => { agents.answer.scoredBy = reference.scoredBy || "not stated"; }));
  }
}
await Promise.all(runs);

fs.mkdirSync(path.dirname(JSON_PATH), { recursive: true });
fs.writeFileSync(JSON_PATH, JSON.stringify({ agents }, null, 2));
fs.writeFileSync(MD_PATH, renderReport(agents));

console.log(`\n${"─".repeat(60)}`);
for (const name of Object.keys(TARGETS)) {
  const a = agents[name];
  console.log(a ? `  ${name.padEnd(10)} ${String(a.score).padStart(3)}/100  target ${a.target}  ${a.ok ? "MET" : "BELOW"}   [${a.scenarios.map(s => s.score).join(", ")}]` : `  ${name.padEnd(10)} not scored yet`);
}
console.log(`\nDone in ${Math.round((Date.now() - started) / 1000)}s — see ${path.relative(process.cwd(), MD_PATH)}`);
process.exit(Object.values(agents).every(a => a.ok) ? 0 : 1);

// ── Markdown ─────────────────────────────────────────────────────────────────

// Verdict in words: below target is never called good, whatever the number
function verdict(a) { return (!a.ok ? "Needs improvement" : a.score >= 90 ? "Strong" : "Good"); }

function reasons(name, a) {
  const checks = a.scenarios.flatMap(s => s.checks.map(c => ({ ...c, scenario: s.title.split(" · ")[0] })));
  const lost   = checks.filter(c => c.score < 1);
  const count  = (re) => { const m = checks.filter(c => re.test(c.name)); return `${m.filter(c => c.score === 1).length} of ${m.length}`; };
  const good = name === "answer"
    ? [`${count(/: score$/)} scores were within ±1 of the reference score`, `${count(/: flags$/)} answers got the right flags`, `${count(/^Same order/)} roles had all answers ranked in the right order`]
    : [`${checks.length - lost.length} of ${checks.length} checks got full marks`,
       `Full marks in every role: ${[...new Set(checks.map(c => c.name))].filter(n => !lost.some(c => c.name === n)).join(", ") || "none"}`];
  return [...good.map(g => `- ${g}`), ...(lost.length ? ["- Lost points on:", ...lost.map(c => `  - ${c.scenario} — ${c.name} (${pct(c.score)}%): ${String(c.actual).replace(/\s*\n\s*/g, " ")}`)] : [])].join("\n");
}

// The report agent and orchestrator have no answer key; show their results from runner.js instead
function suiteSection() {
  const file = path.join(RESULTS_DIR, "results.json");
  if (!fs.existsSync(file)) return "";
  const r = JSON.parse(fs.readFileSync(file, "utf-8"));
  const rows = [["reportAgent", "Report agent"], ["orchestrator", "Orchestrator"]].filter(([a]) => r.byAgent[a]).map(([a, title]) => {
    const own   = r.cases.filter(c => c.agent === a);
    const judge = own.flatMap(c => c.judge).filter(j => j.type === "rubric").map(j => `${j.mean}/5 (${Object.entries(j.scores).map(([k, v]) => `${k} ${v}`).join(", ")})`);
    const failed = own.filter(c => !c.pass).map(c => `${c.id}: ${c.failures.join("; ")}`);
    return `| ${title} | ${r.byAgent[a].passed}/${r.byAgent[a].total} | ${judge.join("; ") || "—"} | ${failed.join(" / ").replace(/\|/g, "\\|") || "none"} |`;
  });
  if (!rows.length) return "";
  return `## Report agent and orchestrator — behaviour tests

These two make judgement calls that have no single correct answer, so they are tested for correct behaviour
(evals/runner.js) instead of a 0–100 score. A pass means "behaved as required", not "100% accurate".

| Agent | Tests passed | LLM judge | Failures |
|---|---|---|---|
${rows.join("\n")}

Run at ${r.runAt} · full details in report.md
`;
}

function renderReport(all) {
  const cell = (v) => String(v ?? "—").replace(/\|/g, "\\|").replace(/\s*\n\s*/g, " ");
  const label = { parse: "Parse agent", question: "Question agent", answer: "Answer agent" };
  const how = {
    parse:    "Average of 12 checks per scenario: extracted fields compared with the answer key, including skills missed and skills the document does not state.",
    question: "50% rules (count, mix, duplicates, topics covered, use of background) + 50% LLM judge on a 1–5 rubric.",
    answer:   "50% scores within ±1 of the reference score + 25% correct flags + 25% same order as the reference.",
  };
  const names = Object.keys(TARGETS);
  return `# InterviewIQ — Agent Scorecard${runLabel ? ` (${runLabel})` : ""}

Each agent is scored 0–100 on ${scenarios.length} role/resume pairs against an answer key.
The sample is small, so treat a score as an indicator, not proof. LLM output varies, so scores move a little between runs.

| Agent | Score | Target | Verdict | ${scenarios.map(s => s.title).join(" | ")} |
|---|---|---|---|${scenarios.map(() => "---").join("|")}|
${names.map(n => all[n]
    ? `| ${label[n]} | **${all[n].score}/100** | ${all[n].target} | ${all[n].ok ? "✅" : "❌"} ${verdict(all[n])} | ${all[n].scenarios.map(s => s.score).join(" | ")} |`
    : `| ${label[n]} | not scored yet | ${TARGETS[n]} | — | ${scenarios.map(() => "—").join(" | ")} |`).join("\n")}

Verdict: **Strong** = target met and 90 or more · **Good** = target met · **Needs improvement** = below target.

## Is each agent good, and why?

${names.filter(n => all[n]).map(n => `### ${label[n]}: ${verdict(all[n])} (${all[n].score}/100)

${reasons(n, all[n])}
`).join("\n")}
${suiteSection()}
# Full evidence

${names.filter(n => all[n]).map(n => `## ${label[n]} — ${all[n].score}/100

${how[n]}
Run at ${all[n].runAt}${all[n].scoredBy ? ` · reference scores by: ${all[n].scoredBy}` : ""}

${all[n].scenarios.map(s => `### ${s.title} — ${s.score}/100
${s.rules !== undefined ? `\nRules ${s.rules}% · judge ${s.judge}%\n` : ""}${s.avgDiff !== undefined ? `\nWithin ±1: ${s.within}% · average difference ${s.avgDiff} points · flags ${s.flags}% · order ${s.order}%\n` : ""}
| Check | Score | Expected | Actual |
|---|---|---|---|
${s.checks.map(c => `| ${cell(c.name)} | ${pct(c.score)}% | ${cell(c.expected)} | ${cell(c.actual)} |`).join("\n")}
`).join("\n")}`).join("\n")}`;
}

function renderSheet() {
  return `# Scoring sheet

Score each answer **0–10 overall**, before looking at any agent output or at scenarios.js.
Write the numbers in \`reference-scores.json\` and put your name in \`scoredBy\`.

| Score | Meaning |
|---|---|
| 0–2 | No useful answer, or wrong |
| 3–4 | Weak: vague or major gaps |
| 5–6 | Acceptable: right idea, little depth |
| 7–8 | Good: correct, specific, with an example |
| 9–10 | Excellent: deep, with trade-offs and evidence |

Judge each answer for the level of the role (senior, mid or junior).

${scenarios.map(s => `## ${s.profile.jd.role_title} (${s.difficulty})

${s.answers.map(a => `**Question:** ${a.question}\n\n${a.items.map(i => `**${i.id}** — score: ____\n\n> ${i.text}`).join("\n\n")}`).join("\n\n")}
`).join("\n")}`;
}
