# Scoring sheet

Score each answer **0–10 overall**, before looking at any agent output or at scenarios.js.
Write the numbers in `reference-scores.json` and put your name in `scoredBy`.

| Score | Meaning |
|---|---|
| 0–2 | No useful answer, or wrong |
| 3–4 | Weak: vague or major gaps |
| 5–6 | Acceptable: right idea, little depth |
| 7–8 | Good: correct, specific, with an example |
| 9–10 | Excellent: deep, with trade-offs and evidence |

Judge each answer for the level of the role (senior, mid or junior).

## Senior Software Engineer — Payments Platform (senior)

**Question:** Two services both update the same customer's balance at the same moment. How would you stop the balance from ending up wrong?

**A1** — score: ____

> I would use a database transaction so both updates don't happen together. In PostgreSQL you can lock the row with SELECT FOR UPDATE, so the second service waits until the first one is finished. That way the balance stays correct. I have used transactions like this in my work.

**A2** — score: ____

> I'd avoid read-then-write in application code. At Stripe we kept an append-only ledger in PostgreSQL: each change is a new row with a unique transaction ID, and the balance is derived from the ledger, so nothing gets overwritten. For the spend check we locked only that account's row with SELECT FOR UPDATE inside a short transaction. We tried optimistic locking with a version column first, but on our busiest merchant accounts retries went above ten percent, so we moved those to row locks. The trade-off is that a hot account becomes a queue, so we kept external calls outside the transaction. We also ran a reconciliation job every hour that compared ledger totals with balances, and it caught one bug in the first month.

**A3** — score: ____

> That can be a tricky one. You need to make sure the system is designed well so it doesn't happen. We always followed best practices and tested things properly, and usually the framework takes care of it. It hasn't really been a big problem for me.

**Question:** Tell me about a time you disagreed with a teammate about a technical decision.

**A10** — score: ____

> On the refund pipeline at Braintree, a teammate wanted to publish the Kafka event straight after the database write, and I thought we could lose events if the service crashed between the two. Instead of arguing, I wrote a small test that killed the process at that point, and we lost 3 events out of 1,000. My teammate's concern was that an outbox table would slow the release, which was fair, so we agreed to ship the outbox for refunds only and leave the other events as they were. It took four extra days. We had no missing refunds afterwards, and the teammate later moved the other events over too. I learned to bring evidence early instead of debating opinions.

**A11** — score: ____

> I don't really get into disagreements. I'm easy to work with and I think communication is the key to everything. If there is a problem, we talk and it gets sorted out.

**A12** — score: ____

> A colleague wanted to use MongoDB for a new service and I preferred PostgreSQL because our data was relational and we needed transactions. We discussed it with the team lead, went through the pros and cons, and chose PostgreSQL. It worked fine and we stayed on good terms.

## AI Engineer (mid)

**Question:** Our assistant sometimes gives confident answers that are not in the policy documents. How would you find out why and fix it?

**A4** — score: ____

> That's just the temperature being too low. If you raise the temperature to the maximum, the model thinks harder and stops making things up. You can also remove the documents from the prompt, because too much context is what causes hallucination. Once you do that it will be a hundred percent accurate.

**A5** — score: ____

> First I'd find out whether it's a retrieval problem or a generation problem. I'd take about thirty bad answers and look at which chunks were retrieved for each. If the right clause wasn't there, I'd fix retrieval: chunk by policy section instead of fixed size, add keyword search next to vector search, and check recall on a small labelled set. If the clause was there and the model ignored it, I'd change the prompt so it must quote the clause and say it doesn't know when nothing matches. In my claims-notes proof of concept with Azure OpenAI, most wrong summaries came from notes that were cut off, not from the model, and splitting by entry fixed most of them. Then I'd keep those thirty cases as a regression test so it doesn't come back.

**A6** — score: ____

> This is hallucination. I would use RAG so the model gets the policy text, and I would tell it in the prompt to answer only from that text. I would also lower the temperature. Then I would test it with some questions and see if the answers are better.

**Question:** How would you decide how to split policy documents into chunks for search?

**A13** — score: ____

> I would split the documents into chunks of around 500 tokens with some overlap, so a sentence isn't cut off between two chunks. If the chunks are too big the search gets less precise, and if they are too small the context is lost. I would try a few sizes and see which works better.

**A14** — score: ____

> I would just use the default setting of the library. The people who made it already know the best size, so it works for every document and there is no need to change it.

**A15** — score: ____

> I'd start from how the documents are written. Policies have numbered clauses, so I'd split by clause and keep the section heading and policy name with each chunk, because a clause like 'this does not apply to water damage' means nothing without its heading. Very long clauses I'd split further with a small overlap, and tables I'd keep whole. To choose between options I'd write about forty real questions from claims staff with the clause that answers each one, and measure how often the right clause is in the top five results. The trade-off is that clause-based splitting needs a parser for each document layout, so for messy scans I'd fall back to fixed-size chunks.

## Junior Data Analyst — Retail Insights (junior)

**Question:** You get last week's sales data and one store shows zero sales on Saturday. What do you do?

**A7** — score: ____

> I wouldn't assume it's a real zero. First I'd check whether the rows are missing or are there with a value of zero, because that points to different problems. Then I'd compare it with the store's last few Saturdays and with its loyalty card data for that day. If loyalty cards were used, the shop was open and the till data probably didn't load. After that I'd ask the store manager if they were closed. At CityCare I had something similar: a week of donations looked empty, and it turned out the export had used a different date format. Until it's confirmed I'd mark the store as data missing on the dashboard instead of showing zero, so nobody makes a decision on it, and I'd tell the team what I was checking.

**A8** — score: ____

> I would just put in the average so the report looks normal. Managers don't really look at one store anyway, so it's fine.

**A9** — score: ____

> I would check if the data is correct, because zero sales on a Saturday looks strange. Maybe the store was closed or there was a system problem. I would ask my manager or the store about it, and then correct the data if it was wrong.

**Question:** What is the difference between an inner join and a left join, and when would you use each?

**A16** — score: ____

> They give the same result. A left join is just the older way of writing it and an inner join is faster, so I always use inner join.

**A17** — score: ____

> An inner join keeps only rows that match in both tables. A left join keeps every row from the left table and fills in nulls where there's no match on the right. At CityCare I needed donors who hadn't given that year, so I left joined donors to donations and kept the rows where the donation ID was null. With an inner join those people would have disappeared from the list. For total donations per donor who gave, I used an inner join. One thing I watch for is putting a filter on the right table in the WHERE clause, because that quietly turns a left join into an inner join.

**A18** — score: ____

> An inner join returns only the rows that match in both tables. A left join returns all the rows from the left table, and nulls if there is no match. I would use an inner join when I only need matching data and a left join when I don't want to lose rows.
