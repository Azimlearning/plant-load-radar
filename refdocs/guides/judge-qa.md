# Judge Q&A — the honest answers (2026-12-08)

> From the honest gap review (L18). Each gap has the short answer to give out loud, then what backs it.
> Rule for every answer: say what is not known yet, then how the pilot finds out. Never imply Chin Hin data was used.

## 1. "How do you know it's worth RM435k?"
**Say:** "We don't yet. Every ringgit in the demo comes from invented inputs, and every figure is labelled illustrative. What the demo shows is the method: the same rule turns your real delay clauses and margins into a ranking anyone can check. The pilot's first two weeks rebuild three months of your real decisions and price them. That is where the number comes from."
**Backed by:** the pilot page (phases and empty baselines); `/value` shows every formula step and what real data replaces each assumed input.

## 2. "Where is the AI?"
**Say:** "Rules first, a model only where rules can't read. A rules reader handles clean text; on the live demo a model reader (OpenAI gpt-4o-mini) reads messy messages, photos of paper orders and voice notes, and everything it reads stays Inferred until a person checks it. The model is never allowed to produce a number. Every figure comes from the calculator, and a guard rejects any model output that adds one."
**Honest status (2026-12-11):** the model reader has run live (OpenAI `gpt-4o-mini`, ADR D-42) on the 22 sample messages for about US$0.004: every line found, customer, volume, date and reference all right, product 20 of 21, and **nothing invented and confirmed** (`refdocs/evals/model-reader.md`). That score came after four fixes in code, not in the prompt: the model's wording is turned into catalogue and customer names, dates are worked out by the calculator (the model put "Monday" two days early), and a message that gives two volumes goes to a person. The messages are invented, so it shows behaviour, not real accuracy. In the demo the model is still off by default.

## 3. "Your schedulers work in WhatsApp. How does data get in?"
**Say:** "That's the hardest part, and the demo doesn't pretend to solve it. The inbox reads a fixed sample of messages; there's no WhatsApp, Teams or Kingdee connection. The app only needs order messages in and approved replies out, so a connector is a small, separate job once Chin Hin picks the channel. Until then, a person can complete and add any line in one step."

## 4. "Can't a project director inflate their delay cost to jump the queue?"
**Say:** "Yes, whoever owns an input can move the ranking. So the decision screen shows how far each input would have to move to change the call. A small change that flips it is the one to check. Each input has a proposed owner and a checker: project director and finance for delay, sales and finance for margin. Chin Hin would agree those owners in the pilot."
**Backed by:** Decisions → "Could an input be gamed?" (ADR D-35): Velquin keeps first place unless its ringgit falls by 95%; Pelvoro would need 21.7 times its ringgit. Don't say "holds at 2.7× error": that was a noise level in the audit, not a flip point. Then open "Try your own numbers" and let the judge type a penalty.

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
**Say:** "The interface is in English. The message reader already understands Bahasa Malaysia number words in orders. A BM interface is translation work, not a design change." Be honest about the reader: on five mixed Malay-English sample messages the rules reader gets every customer and product but only 3 of 5 volumes and 1 of 3 references (`refdocs/evals/mixed-rules-reader.md`). That is the case for the model reader: run live on the same five, it gets every customer, product and volume, and 4 of 5 dates (`refdocs/evals/mixed-model-reader.md`). A thickness with no "AAC" written ("blok 100mm") is read as AAC but only as Inferred, for a person to check.

## 10. "What if another plant has room?"
**Say:** "Before anyone is told to wait, the decision card checks the sister plant. In the demo, Kota Tinggi plant has 800 m³ spare in week 43, but it is about 390 km from Serendah: hauling Pelvoro's 600 m³ costs about RM36,000, double the RM18,073 its wait costs, so the card says let it wait and offer week 44. Moving pays only below about RM30 a m³, so it is for nearby plants or the new line next door."
**Backed by:** Decisions → "Before moving anyone: make, move or buy" (ADR D-37, D-39). Haul cost: an estimate from the public diesel price and road distance (deck-story params note); fuel alone is about RM34 a m³, above the break-even. The pilot replaces it with a haulier's quote.

## 11. "Isn't this just a prioritisation tool? What's the bigger idea?"
**Say:** "The brief prices the short week. The bigger number is the idle one. Chin Hin's new Serendah line adds over a million m³ a year; the last new line, Kota Tinggi, ran at about 25 to 35% for over a year against a 75% plan. On our illustrative margin, a repeat costs about RM11.3m a year, five times everything the short-week problem costs. So we don't forecast demand, we contract it: outside customers commit weekly volume with a deposit credited against deliveries and get a guaranteed week. That fills the line, brings cash in before production, and gives the plant one view of committed demand."
**If pushed on the margin:** "It's the same RM28 per m³ placeholder the cost page uses, since no AAC price is public. Each utilisation point is worth about RM283,000 a year on it; plug in the real margin and the slider updates."
**If pushed on customers refusing deposits:** "It's refundable against deliveries, so it costs them only the time value, and the pilot tests exactly that with three to five customers."
**If asked why a developer would pay:** "Under the Housing Development Act they bill 10% of the price once the walls are up, and our blocks are the walls. On the decision card, Velquin's 1,500 m³ unlocks about RM3.9m to RM5.6m of that billing (illustrative share). They're buying their billing date, not blocks."
**Backed by:** Fill the line (`/fill`, ADR D-38); the decision card's walls line (ADR D-39); sources on the page.

## 12. "The brief says group-wide. You show one plant."
**Say:** "Yes, and the deck says so in its limitations. The demo shows one plant and its sister plant, because the hard part is the rule and the ledger, not the number of plants. Each plant runs the same weekly board; the group view is those boards added up, and the sister-plant check already reads a second plant's spare capacity. Adding plants is a decision at the end of the pilot, with precast and ready-mix, once one plant's data is clean."
**Backed by:** the Group view (`/group`, ADR D-44): group projects (committed, requested and still in programmes) beside outside customers, week by week, against this plant and the sister plant's spare; Decisions → make, move or buy (ADR D-37). Not built: allocating across plants (the rule decides one plant's weeks).

## 13. "Isn't your plant committee just escalation?"
**Say:** "No. The rule decides; the levels only check it was followed. Level 3 is the plant's own committee, not head office, it meets weekly, and nobody senior sets or changes the rule. Most calls are Level 1: the scheduler, same day."
**Backed by:** slide 4 and A4 (draft approval limits); the decision log shows who approved each call.

## 14. "Is the Serendah line even running?"
**Say:** "Start-up is not confirmed publicly; our evidence register says so. Slide 5 is conditional: if it ramps up like Kota Tinggi did, each utilisation point is worth about RM283k a year, illustrative. That is exactly why the pilot is planned there."
**Backed by:** A1 (status "start-up not confirmed"); Fill the line (`/fill`), sources on the page.

## 15. "Sites order by voice note, not text."
**Say:** "So does our reader. A voice note is transcribed, then read like a message, and every field stays Inferred: the transcript is the model's words, so a person listens and checks. Five invented clips scored 25 of 25 fields with nothing marked Confirmed. A misheard name is matched to the closest known party and the screen shows what was heard."
**Backed by:** `/inbox/try` (play a voice note, or upload your own); `refdocs/evals/voice-reader.md` (ADR D-43). A computer voice is clearer than a windy site: behaviour, not real accuracy.

## 16. "Who owns this after you leave?"
**Say:** "The scheduler runs it daily, the plant manager owns the rule, finance owns the cost rates. In the pilot it sits on the plant's Microsoft 365 and reads the exports it already makes: there is no new system to maintain."
**Backed by:** slide 4 (owner), A4, A9 (pilot owners).

## 17. "Can I type my own order, with my own company?"

Yes. Type anything into Read a new message. The model reads it and labels what it is (an order, a change, a cancellation,
an enquiry, a chase, a complaint); only a firm order with a PO and a date inside the plan can be added. A customer not on
the list can be added as a new outside customer by a named person, priced at the dataset's average price per m³: an
assumption the screen states. A photo or voice note of your own works too; whatever is read from it is at most Inferred,
and a person checks it (ADR D-48).
