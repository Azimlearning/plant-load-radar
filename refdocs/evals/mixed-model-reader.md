# Reader evaluation: Model reader (gpt-4o-mini)

On the 5 invented sample messages with hand-written gold readings. The gold shares an author with the rules reader and the messages are invented, so this shows behaviour on these cases, not accuracy on real ones.

- Messages whose number of order lines matches the gold: 5 of 5 (100%)
- Messages where "needs a person" matches the gold: 5 of 5 (100%)
- Values the grounding step had to demote (the reader said confirmed, the words did not support it): 5

| Field | Right | Wrong | Value accuracy | Invented and confirmed | Correctly left unsure |
|---|---|---|---|---|---|
| customer | 5 | 0 | 100% | 0 | 0 |
| product | 5 | 0 | 100% | 0 | 0 |
| volumeM3 | 5 | 0 | 100% | 0 | 0 |
| neededBy | 4 | 1 | 80% | 0 | 0 |
| reference | 2 | 1 | 67% | 0 | 2 |

**Invented and confirmed** is the number to watch: a value the gold says is missing or conflicting that the reader still marked Confirmed after grounding. It should be zero.

- Model: gpt-4o-mini. Run on 2026-12-11. Calls that failed and were scored as no lines: 0.
- Tokens: 3092 in, 811 out. Cost: about US$0.0010 at the published price (see PRICES_USD_PER_MTOK in src/llm/eval.ts for the source and date).
