import { createSdkMcpServer } from "@anthropic-ai/claude-agent-sdk";
import { runQuery, baseOptions, denyUnlistedTools } from "../agentClient.js";
import logger from "../logger.js";

const log = logger.child({ component: "AgentLoop" });

// ── Agent loop ────────────────────────────────────────────────────────────────
// Shared by the three agents that make their own decisions: the interviewer
// (interviewAgent.js), the question agent and the report agent. The model chooses which
// of the given tools to call, sees each result, and continues until it is done.
//
// Steps with a fixed order (setup, scoring, report trigger) do NOT use this — they are
// plain code calling agentQuery(), because there is nothing for a model to decide.

const toolId = (server, name) => `mcp__${server}__${name}`;

/** Tool name without the SDK's mcp__<server>__ prefix. */
export const shortToolName = (name = "") => name.replace(/^mcp__.+?__/, "");

/** Standard tool results. A rejected call is returned as an error so the model can correct itself. */
export const toolResult = (data) => ({ content: [{ type: "text", text: typeof data === "string" ? data : JSON.stringify(data) }] });
export const toolError  = (reason) => ({ isError: true, content: [{ type: "text", text: `Rejected: ${reason}` }] });

/**
 * Run one agent loop.
 *
 * isDone()          → true once the agent has committed its outcome; it is never re-run after that
 * onRetry()         → clear anything the tools collected before the turn is attempted again
 * resumeSessionId   → continue an earlier SDK conversation (falls back to a fresh one if it cannot resume)
 * stopWhenDone      → end the loop as soon as isDone(), without waiting for closing remarks
 *                     (only for loops whose conversation is not resumed later)
 * Returns { toolEvents, agentSummary, agentSessionId, turns }.
 */
export async function runAgentLoop({ label, serverName, systemPrompt, prompt, tools, effort, maxTurns = 6, resumeSessionId, persistSession = true, isDone = () => false, stopWhenDone = false, onRetry = () => {}, timeoutMs, retries }) {
  const allowedTools = tools.map(t => toolId(serverName, t.name));
  const toolEvents = [];
  let agentSummary = null;

  // A new attempt repeats the whole turn, so nothing from the failed one may be counted twice
  const startOver = () => { toolEvents.length = 0; onRetry(); };

  const attempt = (resume) => runQuery({
    prompt,
    label,
    timeoutMs,
    // A failed resume falls back to one fresh run (which has its own retry) — don't retry the resume itself
    ...(resume ? { retries: 0 } : retries !== undefined ? { retries } : {}),
    options: baseOptions({
      systemPrompt,
      mcpServers: { [serverName]: createSdkMcpServer({ name: serverName, version: "1.0.0", tools }) },
      allowedTools,
      canUseTool: denyUnlistedTools(label),
      effort,
      maxTurns,
      ...(persistSession ? {} : { persistSession: false }),
      ...(resume ? { resume } : {}),
    }),
    shouldStop: (msg) => stopWhenDone && msg.type === "user" && isDone(), // "user" = tool results came back
    onMessage: (msg) => {
      if (msg.type !== "assistant") return;
      for (const block of msg.message?.content || []) {
        if (block.type === "tool_use") {
          const reasoning = block.input?.reasoning || "";
          toolEvents.push({ tool: block.name, reasoning });
          log.info({ label, tool: shortToolName(block.name), reasoning: reasoning.slice(0, 100) }, "Tool called");
        }
        if (block.type === "text" && block.text) agentSummary = block.text;
      }
    },
    shouldRetry: () => { if (isDone()) return false; startOver(); return true; },
  });

  let run;
  if (resumeSessionId) {
    try {
      run = await attempt(resumeSessionId);
      if (run.result?.subtype !== "success" && !isDone()) throw new Error(`resumed run ended with ${run.result?.subtype}`);
    } catch (err) {
      if (isDone()) {
        log.warn({ label, err: err.message }, "Agent errored after its decision — keeping the decision");
        run = { sessionId: resumeSessionId, result: null };
      } else {
        log.warn({ label, err: err.message }, "Session resume failed — retrying with a fresh session");
        startOver();
        run = await attempt(null);
      }
    }
  } else {
    run = await attempt(null);
  }

  if (run.result && run.result.subtype !== "success") {
    log.warn({ label, subtype: run.result.subtype }, "Agent loop ended early");
  }

  return { toolEvents, agentSummary, agentSessionId: run.sessionId, turns: run.result?.num_turns ?? null };
}
