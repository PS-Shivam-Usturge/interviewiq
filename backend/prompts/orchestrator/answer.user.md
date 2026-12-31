<!--
Interviewer agent · USER PROMPT TEMPLATE (one per answer)
Variables: {{role_title}} {{question_number}} {{total_questions}} {{category}}
           {{history}}        (optional block: memory.md or previous-answers.md)
           {{followup_label}} (", follow-up" or empty)
           {{question}} {{answer}}
           {{evaluation}}     (scores, flags and analysis from the answer step)
           {{upcoming}}       (questions that can still change)
           {{options}}        (options.md: the decisions allowed for this answer)
-->
A new answer has arrived.

Interview context:
- Role: {{role_title}}
- Progress: Question {{question_number}} of {{total_questions}} ({{category}} category)

{{history}}

Current question (Q{{question_number}}{{followup_label}}): "{{question}}"
<candidate_answer>
{{answer}}
</candidate_answer>

Evaluation of this answer:
{{evaluation}}

Upcoming questions:
{{upcoming}}

{{options}}
