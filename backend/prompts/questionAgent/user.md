<!--
questionAgent — adapting during the interview · USER PROMPT TEMPLATE
Variables: {{role_title}} {{seniority}} {{difficulty}} {{required_skills}} {{responsibilities}}
           {{candidate_skills}} {{focus_areas}}
           {{brief}}    (what the interviewer agent wants changed, from adapt_brief)
           {{answers}}  (numbered: question, score, flags, short analysis)
           {{upcoming}} (id, category and text of every question that may change)
-->
ROLE: {{role_title}} ({{seniority}}), {{difficulty}}-level interview
REQUIRED SKILLS: {{required_skills}}
KEY RESPONSIBILITIES: {{responsibilities}}
CANDIDATE SKILLS (resume): {{candidate_skills}}
FOCUS AREAS: {{focus_areas}}

ANSWERS SO FAR:
{{answers}}

UPCOMING QUESTIONS (you may change these):
{{upcoming}}

LEAD INTERVIEWER'S REQUEST:
{{brief}}
