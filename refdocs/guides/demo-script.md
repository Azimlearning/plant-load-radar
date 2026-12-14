# Demo script

Two versions. **On stage (slide 6, 80 seconds):** use the guided demo, below. **Longer demo or Q&A (about 5 minutes):**
the table after it. Every figure is **illustrative**, from the synthetic dataset (`data/MANIFEST.md`), except the public
facts on "Fill the line", which carry their sources on the page. Say once, at the start: "Every party and figure here is
invented; this is not Chin Hin data."

**Before you start (2 minutes, off stage)**
- Open https://plant-load-radar-one.vercel.app/tour in a fresh browser window (no earlier decisions in it), dark mode, zoom 110%. Click **Start the guided demo**: a bar on each page says the step and links to the next one.
- The model is live on that copy (voice notes need it). Backup: the same app locally (`npm run build`, then `npx next start -p 3111`) and the PDF deck. If the network goes, switch without comment, and skip the voice note.

## On stage: 80 seconds (`/tour`)

| Seconds | Page | Say |
|---|---|---|
| 0–10 | Overview | "Week 43 is 2,000 m³ short. The rule ranks Velquin first: RM435,616 at stake if it waits a week." |
| 10–25 | Read a new message | Click **Transcribe and read it** on the Velquin voice note. "A site supervisor's voice note in Malay. The AI transcribes and reads it; every field stays Inferred for a person to check." |
| 25–35 | All requests | "Group projects and outside orders on one list, one rule for both." |
| 35–55 | Review & decide | "Both waits priced in ringgit. Before anyone waits: can the sister plant make it, can we buy it in? Then a name, and Approve and send." |
| 55–65 | Decision log | Open the receipt. "Logged with a name and a reason, and a receipt for the site's WhatsApp group." |
| 65–80 | Fill the line | "The bigger prize: the new line's idle weeks, sold forward for deposits before a block is made." |

## Longer demo: about 5 minutes

| Time | Page (click) | Do | Say |
|---|---|---|---|
| 0:00 | **Overview** `/` | Point at the headline, then the load strip | "Monday morning. Week 43 is 2,000 m³ short: four requests want 3,800 m³ and there is 1,800 m³ free after confirmed orders. Today this is a WhatsApp argument. Here the rule ranks it: Velquin Residences first, RM435,616 at stake if it waits a week." |
| 0:45 | **View requests** `/requests` | Point at the four "Decision needed" rows and the 50 confirmed orders | "Every request on one list, from WhatsApp, the sales-order export or a paper DO. Confirmed orders are committed capacity: the rule never touches them." |
| 1:30 | **Review & decide** `/decisions` | Scroll the ranking, pause on Pelvoro's make-move-buy line, then the offer | "Ranked by what one more week of waiting costs each side: late-handover cost for our project, margin at risk for the outside order. Before anyone moves, it checks the sister plant: Kota Tinggi plant has 800 m³ spare, so Pelvoro can be served this week from there. If not, a draft offer for the later week, capped so the plant still comes out ahead." |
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

## Blank canvas: when a judge asks to start from nothing (about 3 minutes)

Inputs are in `~/Downloads/Plant_Load_Radar_Demo_Inputs` (texts, photos, voice notes, with what each should read as).

1. Settings → **Start from an empty board**. The overview reads "The board is empty"; capacity and confirmed orders stay.
2. Read a new message: Velquin 1,500 m³ by Fri 18 Dec, PO 4417 → **Add to the board**.
3. Pelvoro 600 m³ Wed 16 Dec, PO B-2231 → add. Week 43 is 300 m³ over, but stock built ahead covers it.
4. Torvelle 2,400 m³ Thu 17 Dec, PO T-900 → add. Week 43 is 2,700 m³ short: a decision appears.
5. A customer not on the list (Tavrenne, PO TV-221) → **Add as a new customer** (priced at the dataset average, said on screen).
6. Review & decide → approve → decision log → receipt. Then let the judge type, upload a photo or a voice note.
7. Settings → **Back to the full story**.
