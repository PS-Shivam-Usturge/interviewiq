// ── Decision gate ─────────────────────────────────────────────────────────────
// Application-level guarantee: at most ONE valid decision per candidate answer.
//
// The interviewer agent proposes decisions through its tools; the gate accepts the first
// valid one and locks. Anything after that — or anything that breaks an interview rule —
// is rejected and recorded, and can never overwrite the accepted decision.
// Pure code, no model calls, so every rule can be tested exactly.

export const MIN_ANSWERED_BEFORE_EARLY_END = 3;
export const MAX_FOLLOWUP_CHARS = 600; // a longer one is asking several things; also never cut off when saved or scored

const isClosing = (state) => state.category === "closing";

/** Why this action is not allowed right now, or null if it is. */
function ruleAgainst(action, state) {
  if (action === "advance") return null;
  if (action === "followup") {
    if (state.lastWasFollowup || state.followupCount >= 1) return "a follow-up was already asked for this question";
    if (isClosing(state)) return "closing questions cannot have follow-ups";
    return null;
  }
  if (action === "conclude_early") {
    if (isClosing(state)) return "this is already the last question";
    if (state.currentIndex < MIN_ANSWERED_BEFORE_EARLY_END) return `at least ${MIN_ANSWERED_BEFORE_EARLY_END} earlier questions must be answered before ending early`;
    return null;
  }
  return `unknown action '${action}'`;
}

function followUpProblem(question) {
  if (!question?.trim()) return "the follow-up question is empty";
  if (question.length > MAX_FOLLOWUP_CHARS) return `the follow-up question is longer than ${MAX_FOLLOWUP_CHARS} characters; ask one short question`;
  return null;
}

/** Actions the agent may choose from for this answer. Only these tools are offered to it. */
export function allowedActions(state) {
  return ["advance", "followup", "conclude_early"].filter(a => !ruleAgainst(a, state));
}

export function createDecisionGate(state) {
  let decision = null;
  const rejected = [];

  return {
    /** Propose a decision. Returns { accepted, reason }. */
    submit(proposal) {
      const reason = decision
        ? `a decision was already made for this answer (${decision.action}); only one is allowed`
        : ruleAgainst(proposal.action, state)
          || (proposal.action === "followup" ? followUpProblem(proposal.followUpQuestion) : null);
      if (reason) {
        rejected.push({ action: proposal.action, reason });
        return { accepted: false, reason };
      }
      decision = Object.freeze({ ...proposal });
      return { accepted: true, reason: null };
    },
    get decision() { return decision; },
    get rejected() { return [...rejected]; },
  };
}
