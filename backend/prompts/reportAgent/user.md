<!--
reportAgent · USER PROMPT TEMPLATE
Variables: {{role_title}} {{seniority}} {{required_skills}} {{candidate_name}} {{current_title}} {{years}}
           {{focus_areas}} {{answer_count}} {{averages}} {{answers_json}}
           {{observations}} (optional block, see observations.md)
           {{assessment}}   (optional block, see assessment.md)
-->
Generate a complete eligibility report for this candidate.

ROLE APPLIED FOR: {{role_title}} ({{seniority}})
REQUIRED SKILLS: {{required_skills}}

CANDIDATE: {{candidate_name}}
CURRENT TITLE: {{current_title}}
EXPERIENCE: {{years}} years

FOCUS AREAS PLANNED FOR THIS INTERVIEW: {{focus_areas}}

AVERAGE SCORES (0-10, calculated): {{averages}}

INTERVIEW ANSWERS ({{answer_count}}, in order; "n" is the answer number for read_full_answer, "question" is how concerns refer to it):
{{answers_json}}

{{observations}}

{{assessment}}
