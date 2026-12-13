# Final analysis against the brief (2026-12-11, deck v31, app at `7539c0a`)

Checked: the brief (`refdocs/context/02_PROBLEM_STATEMENT.md`), every slide and speaker note of deck v31, the live app at
https://plant-load-radar-one.vercel.app (model on), the eval scorecards, `judge-qa.md`, `demo-script.md`, `STATUS.md`.
No judging rubric exists in the repo, so the lenses below are the brief's own five asks, its constraints, its success
test, and what a Chin Hin panel will probe.

## 1. Scorecard against the brief

| The brief asks | Where we answer | Verdict | What would make it airtight |
|---|---|---|---|
| How allocation is decided, and by whom | Slide 4 (rule, draft approval limits), A3, A4; app Decisions + ledger | **Strong** | A one-line answer to "isn't Level 3 just escalation?" (see 3.4) |
| Quantify today's cost, show working (working capital, margin, programme days) | App `/value`: RM2.09m a year base (stock carrying RM1.04m, delay RM1.02m, margin RM34k), RM4.1m cash tied up, every step sourced. Deck: per-week figures on slides 2 and 8, A2 | **Weakest in the deck.** The app answers it fully; the main slides never show the annual figure with its three parts | Put the three-part cost (and the RM4.1m of cash) on a main slide |
| Internal + external demand viewed together | Board, requests, early warning (programmes as expected demand) | **Strong for one plant**; "across the group" is a stated limitation (slide 9) | A small group view: both plants plus the project pipeline, one page (needs an ADR) |
| Where AI helps, where it is premature | Slide 7; live eval: 22/22 lines, nothing invented and confirmed, US$0.004; Malay messages; photo of a paper DO | **Strong, now proven live** | WhatsApp voice notes, the one channel site supervisors use most, are not covered |
| Build it, usable by a scheduler day to day | Live app, 694 + 125 checks, phone layout, model on | **Strong** | Show a scheduler's Monday in 80 seconds, not a tour |
| Constraints: no ERP, no consultant, no transfer price, 12 weeks, no escalation | Kingdee exports, pilot, "no transfer price" stated on slide 5 and the card | **Met** | Escalation answer (3.4) |
| Success = business outcome, not adoption | Pilot scorecard: delay days, zero displaced, orders lost, stock days | **Met** | — |
| Beyond the brief | Slide 5: idle new line ≈ RM11.3m a year, Supply Assurance contracts, walls billing | **Outstanding**: the panel's own capex problem, from public sources | Keep the "if" honest: the line's start-up is not confirmed (A1) |

Honest overall: the substance is in the top band. What can still cost marks is **consistency and delivery**, not missing
ideas: a judge who spots one stale number starts doubting the rest.

## 2. Must fix (errors a judge can see)

1. **Slide 8 says "765 unit and browser checks"**; slide 9 says 819 and A7 says 694 + 125. Make it 819 everywhere.
2. **Slide 5 labels RM2.1m "Short-week cost today"**. The figure is the whole of today's arrangement (excess stock, lost margin and delay), not short weeks only. Relabel "Today's arrangement, a year".
3. **A1 (evidence register) says "every public figure in the deck"** but lacks slide 5's new facts: the new line over 1M m³ a year, Kota Tinggi 25% (Oct 2018) and 35% (Jan 2020) against a 75% plan. Add them with status "Verified (press, secondary)".
4. **Speaker-note time stamps are out of order**: slide 5 is 7:20–8:20 but sits before slides 6 (6:00) and 7 (5:00); 3:10–4:05 is missing. Re-time in deck order.
5. **Slides 3 and 4 notes are 249 and 270 words for about a minute each**, roughly twice speaking pace. Trim each to about 150, or give them the time.
6. **The demo script (5 minutes) does not fit the deck's demo slot (slide 6, 80 seconds).** Pick one: an 80-second demo inside the talk, or a separate demo segment with the deck timings changed.
7. **STATUS.md and CLAUDE.md still say the model never ran** (L1 "blocked", P2 "not run", the Running-it row names `ANTHROPIC_API_KEY`). Judges will not read them; teammates will.

## 3. Points of improvement (cheap, high value)

1. **Cost of today on a main slide.** The brief's second ask, in three lines with the working one click away in the app: excess stock about RM1.0m a year (plus RM4.1m of cash tied up), project delay about RM1.0m, lost outside margin about RM34k, all illustrative. Best home: slide 2's background panel or slide 8's closing line.
2. **Make the demo a live audience moment.** The model is now on: a judge scans the QR on slide 6, types "Velquin nak 500 kubik AAC 100mm Jumaat" on `/inbox/try` with the model reader, and sees it priced. Keep a local backup and the rules reader as fallback.
3. **Cold open.** Slide 1 opens on a chart. Two WhatsApp bubbles (project director: "we need 1,500 m³ by Tuesday or we pay penalties"; contractor: "if you push us we go to a competitor") make the problem felt in five seconds. Invented names, labelled.
4. **Escalation answer** (add to A11 and `judge-qa.md`): "The rule decides; the levels only check it was followed. Level 3 is the plant's own committee, not head office, and nobody senior sets the rule."
5. **The ask on slide 10 has no prize next to it.** "No budget, just access" is strong; add what the access is worth: today's arrangement about RM2.1m a year, the idle line about RM11.3m a year (both illustrative).
6. **Record a backup demo video** (the user's: L5). A dead venue network is the most likely way to lose the demo.

## 4. Brilliant additions (ranked by wow per effort)

| # | Idea | Why it wows this panel | Effort | Risk |
|---|---|---|---|---|
| A | **WhatsApp voice-note reader.** A site supervisor's Malay-English voice note becomes a transcript and an order line, Inferred, for a person to check | Voice notes are how sites actually order; it is the clearest "AI genuinely helps" case left, and nobody else will have it | Medium: one transcription call (OpenAI), a synthetic voice sample, eval on 5 clips, ADR | Low: same guards as the photo path |
| B | **Decision receipt for WhatsApp.** One tap turns an approved decision into an image (who was served, who waits, the ringgit on each side, who approved) to paste into the site's group chat | Puts the output back where the plant already works; makes the decision visibly defensible | Small: an image route built into Next.js | Low |
| C | **Group view** (both plants plus the project pipeline, committed demand by week) | Closes O3's asterisk and the brief's "across the group" | Medium: needs an ADR (CLAUDE.md constraint 7) | Medium: must stay honest that the sister plant's data is an input |
| D | **"Your Monday" mode**: the demo path as a guided 80-second walkthrough with a step counter | The demo fits the slot and cannot go wrong on stage | Small | Low |
| E | **Payback of the pilot itself**: on Fill the line, the deposit cash a few Supply Assurance contracts would bring in before production | Turns slide 5 into a cash story, the brief's own success measure | Small: figures exist in `assurance.ts` | Low; label illustrative |

Not recommended: dynamic pricing (anti-profiteering optics, already rejected in D-38), forecasting models (the brief's
trap), a full multi-plant rebuild (weeks of work, little extra on stage).

## 5. Likely panel questions not yet in A11 or `judge-qa.md`

- "Isn't the plant committee just escalation?" (3.4)
- "Is the new Serendah line even running?" Answer: start-up not confirmed (A1); slide 5 is conditional ("if it ramps up like Kota Tinggi did"), and the pilot is planned on it.
- "Why would a contractor pay a deposit?" Already in Q&A 11 ("refundable against deliveries").
- "Who owns this after you leave?" The scheduler and plant manager; it runs on the plant's Microsoft 365 in the pilot; no new system to maintain.
- "What happens to WhatsApp messages' personal data?" A8 (PDPA): keep only needed fields; set retention.

## 6. Recommended order

1. Must fix 2.1 to 2.7 (deck v32 and docs).
2. Improvements 3.1, 3.4, 3.5 (deck), 3.2 (rehearsal), and 3.6 (the user records it).
3. Build B (receipt) and D (80-second mode): small, and they strengthen the demo itself.
4. Build A (voice notes) if there is time before the pitch: the biggest single wow left.
5. C (group view) only with an ADR and time to spare.
