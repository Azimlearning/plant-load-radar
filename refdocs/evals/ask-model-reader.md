# Question reader evaluation: Model reader (gpt-4o-mini), alone

On the 12 invented questions in data/synthetic/ask-questions.json with hand-written gold readings. The gold shares an author with both readers and the questions are invented, so this shows behaviour on these cases, not accuracy on real ones.

- Questions where "can be answered" matches the gold: 10 of 12 (83%)

| Field | Right | Wrong | Accuracy | Invented | Correctly left empty |
|---|---|---|---|---|---|
| volume (m3) | 9 | 0 | 100% | 0 | 3 |
| week | 8 | 3 | 73% | 0 | 1 |
| place | 6 | 0 | 100% | 1 | 5 |

**Invented** is the number to watch: a value the gold says the words do not give, which the reader gave anyway. It should be zero; for the volume it must be.

- Model: gpt-4o-mini. Run on 2026-12-11. Failed calls (scored as nothing read): 0.
- Tokens for the model-alone run: 5726 in, 658 out. Cost: about US$0.0013. The combined run repeats some of the same requests, served from memory at no cost.

# Question reader evaluation: Rules reader, then Model reader (gpt-4o-mini) when the rules cannot read it (what the page does)

On the 12 invented questions in data/synthetic/ask-questions.json with hand-written gold readings. The gold shares an author with both readers and the questions are invented, so this shows behaviour on these cases, not accuracy on real ones.

- Questions where "can be answered" matches the gold: 12 of 12 (100%)

| Field | Right | Wrong | Accuracy | Invented | Correctly left empty |
|---|---|---|---|---|---|
| volume (m3) | 9 | 0 | 100% | 0 | 3 |
| week | 10 | 1 | 91% | 0 | 1 |
| place | 6 | 0 | 100% | 1 | 5 |

**Invented** is the number to watch: a value the gold says the words do not give, which the reader gave anyway. It should be zero; for the volume it must be.
