import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fix = (f) => fs.readFileSync(path.join(__dirname, "../fixtures", f), "utf-8");

export default [
  {
    id: "parse-001",
    description: "Valid SWE JD extracts role_title",
    agent: "documentParser",
    fn: "summariseJD",
    input: { text: fix("jd-software-engineer.txt") },
    assertions: [{ type: "field_exists", field: "role_title" }],
  },
  {
    id: "parse-002",
    description: "Valid SWE JD extracts required_skills array with ≥3 items",
    agent: "documentParser",
    fn: "summariseJD",
    input: { text: fix("jd-software-engineer.txt") },
    assertions: [{ type: "array_min_length", field: "required_skills", min: 3 }],
  },
  {
    id: "parse-003",
    description: "Valid SWE JD extracts tech_stack",
    agent: "documentParser",
    fn: "summariseJD",
    input: { text: fix("jd-software-engineer.txt") },
    assertions: [{ type: "field_exists", field: "tech_stack" }, { type: "array_min_length", field: "tech_stack", min: 2 }],
  },
  {
    id: "parse-004",
    description: "Valid SWE JD extracts seniority_level",
    agent: "documentParser",
    fn: "summariseJD",
    input: { text: fix("jd-software-engineer.txt") },
    assertions: [{ type: "field_exists", field: "seniority_level" }],
  },
  {
    id: "parse-005",
    description: "Strong SWE resume extracts candidate_name",
    agent: "documentParser",
    fn: "summariseResume",
    input: { text: fix("resume-strong-swe.txt") },
    assertions: [{ type: "field_exists", field: "candidate_name" }],
  },
  {
    id: "parse-006",
    description: "Strong SWE resume extracts years_total_experience ≥5",
    agent: "documentParser",
    fn: "summariseResume",
    input: { text: fix("resume-strong-swe.txt") },
    assertions: [{ type: "number_gte", field: "years_total_experience", min: 5 }],
  },
  {
    id: "parse-007",
    description: "Strong SWE resume extracts skills array with ≥5 items",
    agent: "documentParser",
    fn: "summariseResume",
    input: { text: fix("resume-strong-swe.txt") },
    assertions: [{ type: "array_min_length", field: "skills", min: 5 }],
  },
  {
    id: "parse-008",
    description: "Weak SWE resume still extracts candidate_name without crashing",
    agent: "documentParser",
    fn: "summariseResume",
    input: { text: fix("resume-weak-swe.txt") },
    assertions: [{ type: "field_exists", field: "candidate_name" }, { type: "no_crash" }],
  },
  {
    id: "parse-009",
    description: "Very short text does not crash summariseJD — returns partial output",
    agent: "documentParser",
    fn: "summariseJD",
    input: { text: "Senior Engineer needed." },
    assertions: [{ type: "no_crash" }],
  },
  {
    id: "parse-010",
    description: "Strong SWE resume extracts current_title",
    agent: "documentParser",
    fn: "summariseResume",
    input: { text: fix("resume-strong-swe.txt") },
    assertions: [{ type: "field_exists", field: "current_title" }],
  },

  {
    id: "parse-011",
    description: "Resume that states its years of experience → uses the stated number, not the job dates",
    agent: "documentParser", fn: "summariseResume",
    input: { text: fix("scorecard/resume-dotnet-dev.txt") },
    assertions: [{ type: "field_equals", field: "years_total_experience", value: 5 }],
  },
  {
    id: "parse-012",
    description: "Resume without a stated total → works out the years from the job dates",
    agent: "documentParser", fn: "summariseResume",
    input: { text: "Dana Cole\nSoftware Developer\n\nEXPERIENCE\nSoftware Developer, Northline Systems (January 2018 - January 2022)\n- Built internal tools in Java and Spring Boot\nJunior Developer, Fernway Labs (January 2016 - January 2018)\n- Maintained a PHP web shop\n\nEDUCATION\nBSc Computer Science, 2015\n\nSKILLS\nJava, Spring Boot, PHP, MySQL" },
    assertions: [{ type: "number_between", field: "years_total_experience", min: 6, max: 6 }],
  },
];
