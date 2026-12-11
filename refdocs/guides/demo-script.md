# Demo script: the four steps plus "Fill the line" (about 5 minutes)

The live demo walks only this path. Everything else waits for questions (`judge-qa.md` maps each question to its page).
Every figure below is **illustrative**, from the synthetic dataset (`data/MANIFEST.md`), except the public facts on "Fill the
line", which carry their sources on the page. Say once, at the start: "Every party and figure here is invented; this is not
Chin Hin data."

**Before you start (2 minutes, off stage)**
- Open https://plant-load-radar.vercel.app/ in a fresh browser window (no earlier decisions in it), dark mode, zoom 110%.
- Backup: the same app running locally (`npm run build`, then `npx next start -p 3111`) and the PDF deck. If the network goes, switch without comment.
- The model layer is off on stage: offline-safe, no cost. If asked "is the AI real?", show `refdocs/evals/model-reader.md` (step 6).

| Time | Page (click) | Do | Say |
|---|---|---|---|
| 0:00 | **Overview** `/` | Point at the headline, then the load strip | "Monday morning. Week 43 is 2,000 m³ short: four requests want 3,800 m³ and there is 1,800 m³ free after confirmed orders. Today this is a WhatsApp argument. Here the rule ranks it: Velquin Residences first, RM435,616 at stake if it waits a week." |
| 0:45 | **View requests** `/requests` | Point at the four "Decision needed" rows and the 50 confirmed orders | "Every request on one list, from WhatsApp, the sales-order export or a paper DO. Confirmed orders are committed capacity: the rule never touches them." |
| 1:30 | **Review & decide** `/decisions` | Scroll the ranking, pause on Pelvoro's make-move-buy line, then the offer | "Ranked by what one more week of waiting costs each side: late-handover cost for our project, margin at risk for the outside order. Before anyone moves, it checks the sister plant: Tanjung Merbau has 800 m³ spare, so Pelvoro can be served this week from there. If not, a draft offer for the later week, capped so the plant still comes out ahead." |
| 2:45 | same page, **Approve** | Type a name, click **Approve and send** | "The rule recommends; a person decides. Nothing goes out without a name on it." |
| 3:15 | **Decision log** `/ledger` | Point at the new row above the seeded history | "Every decision, with the ringgit on both sides as the calculator saw it that day. Rows are only ever added: finance audits this, not opinions." |
| 3:45 | **Next: Fill the line** `/fill` | Point at the utilisation figure and the public-facts table | "The short week is the small problem. The new Serendah line is the big one: the last new line ran at 35% for over a year against a 75% plan. At that rate the gap is about RM11 million a year. The same board that ranks a short week sells the empty weeks forward." |
| 4:30 | close | Back to the overview | "One rule, one owner, one board, live in 12 weeks with no new ERP. The pilot ends in a ringgit verdict." |

**If something goes wrong**
- A page is slow or errors: open the same route on the local backup.
- You approved by mistake or want to rerun: **Start the demo again** at the bottom of `/decisions` or `/ledger` clears this browser's decisions.
- Asked to read a real message: `/inbox/try`, pick sample msg-01, **Read it** (rules reader, no network needed).

**6. Proof for "is the AI real?" (Q&A only)**
The model reader ran live on 2026-12-11 (OpenAI `gpt-4o-mini`) on the 22 invented sample messages: every order line found,
customer, volume, date and reference all right, product 20 of 21, nothing marked Confirmed that the gold says is unsure; about
US$0.004 for the run. Numbers on screen never come from the model. Source: `refdocs/evals/model-reader.md`.
