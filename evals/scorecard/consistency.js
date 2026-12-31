#!/usr/bin/env node
// ── Consistency check ─────────────────────────────────────────────────────────
// LLM output differs from run to run. This runs the full scorecard 3 separate times
// and shows how much the numbers move. Every run is kept and reported.
//
//   node evals/scorecard/consistency.js                 3 fresh runs + summary
//   node evals/scorecard/consistency.js --report-only   re-render the summary (no model calls)
//
// Artifacts: evals/results/runs/run-{1,2,3}.{json,md} + evals/results/runs/consistency.md

import path from "path";
import fs from "fs";
import { spawn } from "child_process";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RUNS_DIR  = path.join(__dirname, "../results/runs");
const LABELS    = ["run-1", "run-2", "run-3"];
const NAMES     = { parse: "Document parsing", question: "Question writing", answer: "Answer scoring" };

// Exit 0 = targets met, 1 = a target missed. Both are valid results; anything else is a crash.
const runOnce = (label) => new Promise((resolve, reject) => {
  const p = spawn(process.execPath, [path.join(__dirname, "run.js"), "--label", label],
    { stdio: "inherit", env: { ...process.env, SCORECARD_CONCURRENCY: "3" } });
  p.on("error", reject);
  p.on("exit", (code) => (code === 0 || code === 1 ? resolve() : reject(new Error(`${label} crashed (exit ${code})`))));
});

if (!process.argv.includes("--report-only")) {
  // Old files go first, so a crashed run can never be mixed with results from an earlier one
  for (const l of LABELS) for (const ext of ["json", "md"]) fs.rmSync(path.join(RUNS_DIR, `${l}.${ext}`), { force: true });
  await Promise.all(LABELS.map(runOnce));
}

const runs  = LABELS.map(l => JSON.parse(fs.readFileSync(path.join(RUNS_DIR, `${l}.json`), "utf-8")).agents);
const range = (xs) => (Math.min(...xs) === Math.max(...xs) ? `${xs[0]}` : `${Math.min(...xs)}–${Math.max(...xs)}`);
const row   = (cells) => `| ${cells.join(" | ")} |`;

const overall = Object.entries(NAMES).map(([n, title]) => {
  const xs = runs.map(r => r[n].score);
  const met = runs.filter(r => r[n].ok).length;
  return row([title, ...xs, `**${Math.round(xs.reduce((a, b) => a + b, 0) / xs.length)}**`, Math.max(...xs) - Math.min(...xs), runs[0][n].target, `${met} of ${runs.length} runs`]);
});
const perRole = Object.entries(NAMES).flatMap(([n, title]) =>
  runs[0][n].scenarios.map((s, i) => row([title, s.title, ...runs.map(r => r[n].scenarios[i].score)])));

const answers = runs[0].answer.scenarios.flatMap((s, i) => s.checks.filter(c => c.name.endsWith(": score")).map(c => {
  const find = (r, kind) => r.answer.scenarios[i].checks.find(x => x.name === c.name.replace(/score$/, kind));
  const given = runs.map(r => Number(find(r, "score").actual.match(/[\d.]+(?=\/10)/)[0]));
  return { name: c.name.replace(": score", ""), expected: c.expected.match(/[\d.]+(?=\/10)/)[0], given,
    spread: Math.max(...given) - Math.min(...given), inRange: runs.filter(r => find(r, "score").score === 1).length, flags: runs.filter(r => find(r, "flags").score === 1).length };
}));
const same  = answers.filter(a => a.spread === 0).length;
const close = answers.filter(a => a.spread <= 1).length;
const total = answers.length * runs.length;
const sum   = (k) => answers.reduce((t, a) => t + a[k], 0);

fs.writeFileSync(path.join(RUNS_DIR, "consistency.md"), `# InterviewIQ — Consistency over 3 runs

The full scorecard was run 3 separate times with the same agents, prompts and test cases. All 3 runs are shown.
Small changes between runs are normal for an LLM, so the question is how small they are.

| Part | Run 1 | Run 2 | Run 3 | Average | Largest difference | Target | Target met |
|---|---|---|---|---|---|---|---|
${overall.join("\n")}

## Score per role

| Part | Role | Run 1 | Run 2 | Run 3 |
|---|---|---|---|---|
${perRole.join("\n")}

## Answer scoring: does the same answer get the same score?

- ${same} of ${answers.length} answers got exactly the same score in all 3 runs
- ${close} of ${answers.length} stayed within 1 point across the runs
- ${sum("inRange")} of ${total} scores were within ±1 of the reference score
- ${sum("flags")} of ${total} flag checks were right

| Answer | Reference score | Run 1 | Run 2 | Run 3 | Flags right |
|---|---|---|---|---|---|
${answers.map(a => row([a.name, a.expected, ...a.given, `${a.flags} of ${runs.length}`])).join("\n")}

Reference scores by: ${runs[0].answer.scoredBy}
Runs at: ${runs.map(r => r.answer.runAt).join(" · ")}
`);
console.log("Written evals/results/runs/consistency.md");
