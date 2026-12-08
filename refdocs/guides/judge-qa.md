# Judge Q&A — the honest answers (2026-12-08)

> From the honest gap review (L18). Each gap has the short answer to give out loud, then what backs it.
> Rule for every answer: say what is not known yet, then how the pilot finds out. Never imply Chin Hin data was used.

## 1. "How do you know it's worth RM435k?"
**Say:** "We don't yet. Every ringgit in the demo comes from invented inputs, and every figure is labelled illustrative. What the demo shows is the method: the same rule turns your real delay clauses and margins into a ranking anyone can check. The pilot's first two weeks rebuild three months of your real decisions and price them. That is where the number comes from."
**Backed by:** the pilot page (phases and empty baselines); `/value` shows every formula step and what real data replaces each assumed input.

## 2. "Where is the AI?"
**Say:** "Rules first, a model only where rules can't read. Reading orders and questions is done by rules today; a model reader sits behind them, switched off in the demo. The model is never allowed to produce a number. Every figure comes from the calculator, and a guard rejects any model output that adds one."
**Honest status:** the model layer is built and tested against a scripted stand-in, but has **never made a live call**. To change that: put `ANTHROPIC_API_KEY` in `.env`, run `npm run eval:model` (a few cents), and keep the score in `refdocs/evals/`.

## 3. "Your schedulers work in WhatsApp. How does data get in?"
**Say:** "That's the hardest part, and the demo doesn't pretend to solve it. The inbox reads a fixed sample of messages; there's no WhatsApp, Teams or Kingdee connection. The app only needs order messages in and approved replies out, so a connector is a small, separate job once Chin Hin picks the channel. Until then, a person can complete and add any line in one step."

## 4. "Can't a project director inflate their delay cost to jump the queue?"
**Say:** "Yes, whoever owns an input can move the ranking. So the decision screen shows how far each input would have to move to change the call. A small change that flips it is the one to check. Each input has a proposed owner and a checker: project director and finance for delay, sales and finance for margin. Chin Hin would agree those owners in the pilot."
**Backed by:** Decisions → "Could an input be gamed?" (ADR D-35).

## 5. "One capacity number per week? Real AAC planning is more complex."
**Say:** "Agreed. The MVP treats capacity as cubic metres per week after confirmed orders, which is enough to show the decision. Product mix (blocks vs panels), autoclave cycles and changeovers are the next layer, per product line, once real plant data is available."

## 6. "Too many screens?"
The demo opens on a four-step path (Overview → Capacity & ranking → Review & decide → Decision log) with a "Next" button. Everything else is behind "Show all pages". Show the extras only after the loop has landed.

## 7. "Who approved this? Anyone can type a name."
**Say:** "True. The demo has no sign-in, and it says so on the screen. A pilot would use the group's own sign-in, so every decision log row is a verified person. The rule never approves anything by itself."
**Also true:** on the hosted demo, decisions are kept per browser, so two judges don't see each other's decisions.

## 8. "Your tests pass, but do they prove it works?"
**Say:** "They prove the app is consistent: every displayed figure comes from the calculator, and nothing is sent without a person. They don't prove accuracy on real messages. The reader scores 22 of 22 on messages we wrote ourselves, which shows behaviour, not real-world accuracy. Real messages from the pilot are the test that matters."

## 9. "Is this in Bahasa Malaysia?"
**Say:** "The interface is in English. The message reader already understands Bahasa Malaysia number words in orders. A BM interface is translation work, not a design change."
