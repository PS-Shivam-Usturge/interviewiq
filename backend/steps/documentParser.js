import { askModel } from "../agentClient.js";
import { safeJsonParse } from "../llm.js";
import { checkContract } from "../agents/contracts.js";
import { prompt, render } from "../prompts/index.js";

// Prompts: backend/prompts/documentParser/{jd,resume}.{system,user}.md

export async function summariseJD(rawText) {
  const content = await askModel(
    render("documentParser/jd.user", { jd_text: rawText.slice(0, 6000) }),
    { label: "documentParser.jd", systemPrompt: prompt("documentParser/jd.system") },
  );
  return checkContract("documentParser", safeJsonParse(content, "JD summary"), "jd");
}

export async function summariseResume(rawText) {
  const content = await askModel(
    render("documentParser/resume.user", { resume_text: rawText.slice(0, 6000) }),
    { label: "documentParser.resume", systemPrompt: prompt("documentParser/resume.system") },
  );
  return checkContract("documentParser", safeJsonParse(content, "resume summary"), "resume");
}
