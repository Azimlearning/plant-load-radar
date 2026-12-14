# Plant Load Radar: presentation script (deck v45)

**Length:** 11 minutes 30 seconds spoken, 10 slides, five speakers: Dzul opens, Jie Hao, Fakhrul, Dzul again for the demo, Ameer, Jie Hao again for the evaluation, and Farah closes. **Hybrid:** Dzul and Farah are in the room; Fakhrul, Jie Hao and Ameer join online. Confirm the slot with the organisers; the cut list at
the end brings it to 10 minutes.
**The one sentence the panel must leave with:** in a short week, one rule prices both waits in ringgit, a named person
decides, and the log shows why. One rule. One owner. One board.
**The deck:** `~/Downloads/Plant_Load_Radar_Final_v44_ChinHin.pptx`. **The app:** https://plant-load-radar-one.vercel.app

| # | Slide | Speaker | Time | Words |
|---|---|---|---|---|
| 1 | One week runs short | Dzul (in room) | 0:00–0:45 | ~105 |
| 2 | Problem & objectives | Dzul (in room) | 0:45–2:00 | ~175 |
| 3 | Key considerations | Jie Hao (online) | 2:00–2:55 | ~125 |
| 4 | Recommendation | Fakhrul (online) | 2:55–3:55 | ~145 |
| 5 | Beyond the brief | Fakhrul (online) | 3:55–4:55 | ~150 |
| 6 | Live demo | Dzul (in room, drives the laptop) | 4:55–6:25 | ~185 + clicks |
| 7 | System architecture | Ameer (online) | 6:25–7:55 | ~210 |
| 8 | Evaluation | Jie Hao (online) | 7:55–9:20 | ~200 |
| 9 | Conclusion and pilot | Farah (in room) | 9:20–10:35 | ~170 |
| 10 | The short week decided, the ask | Farah (in room) | 10:35–11:30 | ~130 |

## How to deliver it

- **Pace:** about 140 words a minute. The word counts above fit that pace with no rushing.
- **`[PAUSE]`** means a full two-second stop. Every one sits after a number the panel must remember.
- **`[POINT]`** means point at that part of the slide with your hand, not the laser.
- **Say numbers the same way every time:** "four hundred and thirty-five thousand ringgit", "eighteen thousand ringgit",
  "two thousand cubic metres". Never switch to "RM435k" out loud.
- **Fiction is said once,** on slide 1; the case (Velquin, Pelvoro, week 43) is introduced only in the demo, slide 6. Don't add "fictional" after names later; the deck and app already label it.
- **Names:** Velquin (VEL-kwin), Pelvoro (pel-VOR-oh), Serendah (seh-REN-dah), Kota Tinggi (KOH-tah TING-gee).
- **Hand-offs** are written in: the last words of each speaker name the next one. Don't add "thank you" chains.

## Hybrid: two in the room, three online

- **In the room:** Dzul and Farah. Dzul runs the laptop for the whole talk: slides and the demo. Farah stands on the
  other side of the screen.
- **Online:** Fakhrul, Jie Hao and Ameer, camera on, muted until their slide, headphones (no echo), plugged in rather
  than on Wi-Fi if they can.
- **Online speakers can't point.** Where their part says `[POINT: …]`, they name it instead ("on the left", "the bottom
  row"), and Farah points at the screen for them.
- **Slides for online speakers:** Dzul advances. The speaker says "next slide" only if Dzul misses it; Dzul watches for
  the last line of each part.
- **Hand-off to someone online:** say their name, then wait one beat for them to unmute. If nothing in three seconds,
  Dzul says "We'll come back to Jie Hao" and the in-room person reads that part from this script (Dzul takes 3, 4, 5;
  Farah takes 7 and 8). Both carry this PDF.
- **Q&A:** online owners answer, but Dzul or Farah answers first if audio lags; they hand over with "Fakhrul, anything to
  add?"

---

## Slide 1 — Dzul — 0:00 to 0:45

*Slide 1 is up before anyone speaks. Dzul stands centre and opens alone. Read each message in a slightly different voice, as
if off a phone.*

**Dzul:** Monday, eight a.m. Two WhatsApps reach the plant. The first, from the group's own project: "Boss, need the
blocks this week, or the handover slips." `[PAUSE]` The second, from an outside contractor: "Please deliver this week."

Same week. And the plant cannot make both. `[PAUSE]` Who gets the plant?

Today that call is made deal by deal, and nobody writes down why.

Good morning. We are Team Need More Token from Universiti Teknologi PETRONAS. I'm Dzul. With me here is Farah, and joining
online are Fakhrul, Jie Hao and Ameer. Every customer you will meet in the demo is invented, and every figure is labelled. Our answer is Plant Load Radar: one rule
that decides who waits, without replacing the systems that run the plant.

---

## Slide 2 — Dzul — 0:45 to 2:00

`[POINT: the left panel]` Chin Hin passed four billion ringgit in revenue last year, and its AAC capacity is going from
1.2 to 2.2 million cubic metres a year. The plant sells two ways: to outside contractors, who can walk if they are made
to wait; and to the group's own builder, which builds for the group's listed developer, 57.8 percent owned.

`[POINT: the two cards]` When a week runs short, someone waits, and both waits cost money. If the contractor waits,
its margin is at risk: it can walk. If the group project waits, its handover slips, and the developer owes its home buyers
a late penalty, counted every day. `[PAUSE]` Today, nobody puts those two costs side by side.

`[POINT: the right panel]` That is the problem: in a short week, nothing decides who waits. Four causes: allocation deal
by deal, with no owner; neither wait priced; each plant forecasting alone; and orders in WhatsApp and paper.

`[POINT: the blue band]` Our four objectives answer them one for one: one rule and one owner; both sides priced in
ringgit; one view of all demand; and a tool the scheduler actually uses. Jie Hao.

---

## Slide 3 — Jie Hao — 2:00 to 2:55

Any fix has to work for five departments. `[POINT: the centre]` The plant wants a call it can defend, made fast. Group
projects want blocks on time. Sales wants to keep its contractors. Finance wants cost rates it trusts, and less stock.
Compliance wants one rule for everyone, and a full trail.

`[POINT: section two]` The data is plain: capacity and volumes in cubic metres, dates, penalties and margins in ringgit,
and the chance an order walks. Each piece has a department that owns it.

`[POINT: the right]` And three limits. Business: the developer is listed, so group and outside customers need the same
rule. Data: orders are scattered, and each plant forecasts alone. Technology: it must sit on Kingdee and Microsoft 365,
and AI must never invent a figure.

So here is what we recommend. Fakhrul.

---

## Slide 4 — Fakhrul — 2:55 to 3:55

Plant Load Radar: one weekly allocation rule, owned by the plant.

`[POINT: "Today"]` Today: WhatsApp and paper, deal by deal, no record. `[POINT: the four steps]` With Plant Load Radar,
four steps. Check: all demand on one board, and confirmed orders never move. Price: each side's cost of one more week's
wait, in ringgit. Rank: that cost divided by the cubic metres it needs, highest first. Decide: a named person approves,
and the reason is logged.

`[POINT: the last box]` Every short week ends the same way: the costlier wait is served, and the other order is offered
the next week with room. You will see one decided live in a minute.

`[POINT: governance]` Who decides? Our draft limits: under fifty thousand ringgit, the scheduler. Up to two hundred
thousand, with the plant manager. Above that, the plant's own committee. A project director never votes on their own
project. Every level sits at the plant: no consultant, no transfer price, no escalation to head office.

---

## Slide 5 — Fakhrul — 3:55 to 4:55

The brief asks about the short week. We found a bigger number: the empty one.

`[POINT: the dark band]` Chin Hin's new Serendah line adds over a million cubic metres a year. The last new line, at Kota
Tinggi, ran at 25, then 35 percent, against a 75 percent plan. If Serendah repeats that, on our illustrative margin, the
idle capacity costs about eleven point three million ringgit a year. `[PAUSE]` `[POINT: 5×]` That is about five
times what today's whole arrangement costs.

So we don't forecast that demand. We contract it. `[POINT: the three arrows]` Outside customers commit a weekly volume,
pay a deposit credited against deliveries, and get a guaranteed week. Cash comes in before production. And developers have a reason to pay: they bill ten percent of a home's
price once the walls are up, and our blocks are the walls.

`[POINT: the bottom row]` And before anyone waits, the decision card checks another plant and a buy-in. If the haul costs more than the wait, the card says let it wait.

All of this runs in the app today. Dzul will show you.

---

## Slide 6 — Dzul — 4:55 to 6:25 (live demo, 80 seconds)

*Laptop already on https://plant-load-radar-one.vercel.app/tour in a second window, signed into nothing, tab zoomed so the
back row can read. Dzul clicks and talks, half-turned to the panel. If the call is screen-sharing, share the browser
window, not the whole screen.*

**Dzul:** This is the live app, on synthetic data. Scan the code and follow along: there is no login.

Here is our case. `[PAUSE]` Velquin Residences, a group project, needs fifteen hundred cubic metres in week 43.
Pelvoro Builders, an outside contractor, needs six hundred. Week 43 is two thousand cubic metres short. `[PAUSE]` Let's
watch the rule decide it. Six stops.

| Stop | Dzul clicks | Dzul says |
|---|---|---|
| Start | "Start the guided demo" | — |
| 1. Overview | — | "I'm the Serendah scheduler this morning: that's the label at the top. Week 43 is two thousand cubic metres short, and the rule already ranks Velquin first, in ringgit." |
| 2. Read a new message | Next → on the first voice note, "Transcribe and read it" | "A site supervisor's voice note, in Malay. The AI transcribes it and reads it: Velquin Residences, five hundred cubic metres, PO 4417. Every field is marked Inferred, because a person must listen and check." *(Takes about 4 seconds: speak through it.)* |
| 3. All requests | Next | "Group projects and outside orders, one list, one rule." |
| 4. Review & decide | Next, type a name, Approve | "Velquin's wait: about four hundred and thirty-five thousand. Pelvoro's: about eighteen thousand. Before anyone waits, it checks the Kota Tinggi plant: 390 kilometres away, the haul costs double the wait, so it says let it wait. A person approves." |
| 5. Decision log | Next | "Logged: who, when and why. And a receipt, ready for the site's WhatsApp group." |
| 6. Fill the line | Next | "And Fill the line: if three customers accept, about one hundred and sixty thousand ringgit of deposits is in the bank before a single block is made." |

**Dzul:** That's the whole loop: a message in, a decision out, on the record. Now, how it's built. Ameer.

**If something fails (say the line, keep going, never debug on stage):**

- *Voice note slow or fails:* "The reader works on text too", then Next. The rest of the tour needs no AI.
- *Wi-Fi down:* switch to the phone hotspot, or play the backup recording: "Here is the same loop, recorded this morning."
- *Overview says "every short week is decided":* the browser was used in rehearsal. Settings → "Clear my demo decisions", or open a private window. Do this before you walk on.

---

## Slide 7 — Ameer — 6:25 to 7:55

`[POINT: inputs]` Orders come in where they already live: WhatsApp text and voice notes, photos of paper orders, Kingdee
exports, project programmes, and the plant's own capacity. Nobody changes how they order.

`[POINT: the pipeline]` Then seven steps: read, match, board, price, recommend, draft, approve. AI helps in two of them
only. It reads the messy order, a Malay voice note or a photo of a delivery order, and it drafts the reply. Everything it
reads is marked Inferred until a person checks it. Everything that decides, the matching, the board, the price and the
recommendation, is business rules on a calculator that is fully tested.

`[POINT: the checks]` Three things hold that line. The AI may not add a figure: if a draft contains a number the
calculator did not produce, it is rejected. A data file with no source is refused. And the last step is always a person:
nothing is sent or logged without a named approver, and overriding the rule needs a written reason.

`[POINT: the bottom row]` The AI is off by default, and the decision log is locked: entries are added, never edited.
Every change to the software runs our checks before release, and the live site is checked after.

`[POINT: the last line]` Where is AI premature? Forecasting, and letting AI choose who gets the plant. Both wait for three
months of clean orders. For the pilot, the same pipeline runs inside Chin Hin's Microsoft 365, reading Kingdee exports.
No new ERP. Jie Hao.

---

## Slide 8 — Jie Hao — 7:55 to 9:20

Does the rule actually pick the right customer? We tested it two ways.

`[POINT: the bar chart]` First, ten thousand simulated short weeks, every way of deciding run on the same weeks. Serving
the highest revenue or the highest margin first costs about eighty thousand ringgit a week in waiting. Booking order, our
stand-in for today's deal-by-deal calls, costs seventy-two thousand. Our rule: twenty-one thousand. `[PAUSE]` That is
within seven hundred ringgit of perfect hindsight. So on these weeks, today's way costs about fifty-one thousand ringgit
more per short week.

`[POINT: the squares]` Second, twenty-two hand-built business scenarios: close calls, bad inputs, five competing requests,
a listed subsidiary. Booking order finds the best call in eight. Our rule finds it in all twenty-two.

One honest caveat: the rule is scored on its own cost model. So we made every estimate up to 2.7 times wrong, and it still
costs only about twenty-five thousand a week.

`[POINT: the blue box]` Over a year, today's arrangement costs about two point one million ringgit, plus four point one
million of cash tied up. All illustrative. `[POINT: the bottom left]` And 841 automated checks pass, and no confirmed
order was ever displaced. Farah.

---

## Slide 9 — Farah — 9:20 to 10:35

`[POINT: the left]` Our four objectives. One rule, one owner: met. One view of demand, and a scheduler's tool: met, in
the prototype. Pricing the call in ringgit: partly met. We can price the exposure; the actual loss needs Chin Hin's own
orders. `[PAUSE]` So the honest conclusion is a pilot.

`[POINT: the right]` Twelve weeks on the new Serendah line. Weeks one to four: sit beside the scheduler, rebuild three
months of calls, and replay the rule on real past orders. Weeks five to ten: live, with a thirty-minute weekly huddle and
every call logged. Weeks eleven and twelve: compare with the baseline, and a go or no-go in ringgit.

It worked if delay days fall, stock days fall, more outside margin is kept, and no confirmed order is displaced. We stop
if a confirmed order is displaced twice, or if more than thirty percent of calls are overridden.

`[POINT: the limitations bar]` And our limits, plainly: illustrative data, one plant decided, the planner must own the
schedule buffer, and legal review before go-live.

---

## Slide 10 — Farah — 10:35 to 11:30

So: Monday, eight a.m., two WhatsApps, one short week.

`[POINT: the chart]` As you saw in the demo, Velquin Residences is served. Pelvoro Builders is offered week 44, which
has room to spare. And the log records who decided, and why.

One rule. One owner. One board. `[PAUSE]`

`[POINT: the right]` We ask management to approve the draft approval limits, a twelve-week pilot at Serendah, and access
to orders and programmes. And to provide two weeks with the scheduler, three months of orders, plant finance's cost
rates, and one compliance review.

`[POINT: the red box]` No budget. Just access. For a problem worth about two million ringgit a year today, and eleven
million a year if the new line sits idle. Both illustrative.

Thank you. We welcome your questions.

---

## Q&A: who takes what

Answer in two sentences, then stop. Say what isn't known yet, then how the pilot finds out. Never imply Chin Hin data was
used. Longer answers: `refdocs/guides/judge-qa.md`.

| Question | Owner | Say |
|---|---|---|
| "Is RM435k real?" | Jie Hao | "It's illustrative: the 10 percent late-handover rate is law, the project value is ours. The pilot's first two weeks price your real calls." |
| "Is RM190k a day real?" | Jie Hao | "It's the ceiling if every sold unit were late. Real penalties are per buyer, only past each buyer's date." |
| "Isn't this just group first?" | Fakhrul | "No. A project with three or more days of buffer loses to an outside order. Group first cost about three times more in our tests." |
| "Can a project director game the inputs?" | Fakhrul | "The card shows how far an input must move to flip the call: Velquin keeps first place unless its ringgit falls 95 percent. Buffer comes from the programme, and the director never votes on their own project." |
| "Isn't the plant committee escalation?" | Fakhrul | "No. The rule decides; levels only check it was followed. Level 3 is the plant's own committee, not head office." |
| "Why not let AI decide?" | Ameer | "There's no clean history to learn from yet, and the brief wants a person accountable. AI reads and drafts; a person decides." |
| "How does data get in from WhatsApp?" | Ameer | "Today a person pastes a message or uploads a voice note, and the app reads photos of paper orders too. A live WhatsApp connector is a separate, small job once Chin Hin picks the channel." |
| "Sites send voice notes." | Dzul | "So does our reader: five clips, 25 of 25 fields, every one marked Inferred for a person to check. A computer voice is clearer than a windy site, so the pilot tests real ones." |
| "You show one plant; the brief says group." | Jie Hao | "The Group view puts group projects, programme demand and outside orders side by side. Allocating across plants is a decision at the end of the pilot." |
| "Is Serendah's new line running?" | Fakhrul | "Start-up isn't confirmed publicly, and our evidence register says so. Slide 5 is conditional, and that's why the pilot is there." |
| "What does it cost?" | Farah | "No budget: access, two weeks of the scheduler's time, three months of orders and one compliance review." |
| "Who owns it after you leave?" | Farah | "The scheduler runs it, the plant manager owns the rule, finance owns the rates. It sits on the plant's Microsoft 365: no new system to maintain." |
| Anything about the market or Chin Hin's strategy | Dzul | Bridge back: "What we can show is the decision itself", then hand to the owner above. |

## If you only have 10 minutes

Cut 90 seconds, in this order: slide 3 to two sentences (−35 s); slide 9's "It worked if … overridden" to "the pilot
has stop rules" (−15 s); slide 7's bottom-row paragraph (−15 s); slide 2's four causes to "four causes, on the right"
(−15 s); slide 4's limits to "every level sits at the plant" (−10 s). Never cut the demo, the slide 8 numbers or the ask.

## Every figure spoken, and where it comes from

| Figure | Where it comes from |
|---|---|
| Week 43 2,000 m³ short; 4,100 m³ spare in week 44 | App and slides 1, 10 (illustrative) |
| Velquin 1,500 m³, Pelvoro 600 m³ messages | App sample messages (invented) |
| RM4b revenue; 1.2m → 2.2m m³; 57.8% owned | A1: FY2025 results; Teeyer MoU; The Star |
| RM18k margin; RM435k a week, 3 days late | A1, A2: 10.8% public margin; HDA 10% a year (illustrative base case) |
| Limits RM50k and RM200k | Slide 4, A4 (a draft, not Chin Hin policy) |
| 1M+ m³ new line; Kota Tinggi 25% → 35% vs 75% | A1 (press); start-up not confirmed |
| ≈ RM11.3m a year idle; ≈ 5× | Slide 5; app Fill the line (illustrative RM28/m³ margin) |
| 10% walls-stage billing | Slide 5 (Housing Development Act schedule) |
| Kota Tinggi haul RM36,000 vs Pelvoro's RM18,073 | App decision card; haul estimated from public diesel price and road distance (numbers audit) |
| Voice note: Velquin, 500 m³, PO 4417 | App sample clip vn-01; checked live 2026-12-13 |
| ≈ RM160k deposits if three accept | App Fill the line: RM161,351 (illustrative terms) |
| 82.5 / 79.6 / 71.7 / 20.7 / 20.0 RM k a week; 51k; 0.7k | Slide 8, A6 (10,000 simulated weeks) |
| 8/22 and 22/22 scenarios | Slide 8, A5 |
| 2.7× wrong → RM24.6k | Slide 8, A6 |
| RM2.1m a year; RM4.1m cash tied up | Slide 8; app Cost of today's process (illustrative) |
| 841 checks (708 unit, 133 browser) | Slide 8, A7; test runs 2026-12-13 |
| 12-week pilot; stop at 2 displaced or 30% overridden | Slide 9, A9 |

## Before you walk on

1. Open https://plant-load-radar-one.vercel.app/tour in a fresh private window on the demo laptop (or Settings → "Clear my demo decisions").
2. Play the first voice note once off-stage; it should read in about 4 seconds.
3. Phone hotspot on; the backup recording on the desktop.
4. Deck v38 in presenter view; check slide 5 says "RM36k > 18k".
5. One full run with a timer, the three online speakers on the real call. Over 11:45? Use the cut list.
6. Online: everyone joined 15 minutes early, cameras and microphones tested in the room's speakers, phones silent.
7. Dzul and Farah each have this PDF open or printed, to read an online speaker's part if their connection drops.
