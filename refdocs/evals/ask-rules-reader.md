# Question reader evaluation: Rules reader

On the 12 invented questions in data/synthetic/ask-questions.json with hand-written gold readings. The gold shares an author with both readers and the questions are invented, so this shows behaviour on these cases, not accuracy on real ones.

- Questions where "can be answered" matches the gold: 9 of 12 (75%)

| Field | Right | Wrong | Accuracy | Invented | Correctly left empty |
|---|---|---|---|---|---|
| volume (m3) | 7 | 2 | 78% | 0 | 3 |
| week | 8 | 3 | 73% | 0 | 1 |
| place | 4 | 2 | 67% | 0 | 6 |

**Invented** is the number to watch: a value the gold says the words do not give, which the reader gave anyway. It should be zero; for the volume it must be.
