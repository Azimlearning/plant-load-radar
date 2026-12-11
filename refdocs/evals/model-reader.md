# Reader evaluation: Model reader (gpt-4o-mini)

On the 22 invented sample messages with hand-written gold readings. The gold shares an author with the rules reader and the messages are invented, so this shows behaviour on these cases, not accuracy on real ones.

- Messages whose number of order lines matches the gold: 22 of 22 (100%)
- Messages where "needs a person" matches the gold: 20 of 22 (91%)
- Values the grounding step had to demote (the reader said confirmed, the words did not support it): 1

| Field | Right | Wrong | Value accuracy | Invented and confirmed | Correctly left unsure |
|---|---|---|---|---|---|
| customer | 21 | 0 | 100% | 0 | 0 |
| product | 20 | 1 | 95% | 0 | 0 |
| volumeM3 | 16 | 0 | 100% | 0 | 5 |
| neededBy | 20 | 0 | 100% | 0 | 1 |
| reference | 5 | 0 | 100% | 0 | 16 |

**Invented and confirmed** is the number to watch: a value the gold says is missing or conflicting that the reader still marked Confirmed after grounding. It should be zero.

- Model: gpt-4o-mini. Run on 2026-12-11. Calls that failed and were scored as no lines: 0.
- Tokens: 12749 in, 2873 out. Cost: about US$0.0036 at the published price (see PRICES_USD_PER_MTOK in src/llm/eval.ts for the source and date).
