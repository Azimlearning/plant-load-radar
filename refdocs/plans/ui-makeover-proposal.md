# UI makeover proposal: no walls of text, clear roles

Status: proposal, 2026-12-15. Nothing is built yet. If approved, an execution doc follows (CLAUDE.md rule 2).

Asked for (user, 2026-12-14 and 2026-12-15):
- the decision card and Fill the line read as walls of words;
- "what each step did" is not needed;
- the read result should appear on top, so you can see it finished;
- "ask the customer to confirm" can go;
- Add to board should not be its own card: a red button under the match, with a warning under it when it can't add;
- the voice notes show 0:00;
- every part must clearly show whether it is view-only, something you can use, or something that needs you.

---

## 1. One visual language: five roles

Every block on every page gets exactly one role. The role decides its look, so a glance says what it is.

| Role | What it is | Look | Never |
|---|---|---|---|
| **Info** (view only) | Figures, tables, charts, explanations | Flat panel, no border, grey labels, no hover, no pointer cursor | Looks clickable |
| **Control** (you can use it) | Inputs, selects, sliders, file pickers, toggles | Bordered field, focus ring, hover state; grouped in one **"Your input"** panel with a pencil icon in its header | Mixed inside an info table |
| **Action needed** | The one thing waiting for a person | Red left rail and red eyebrow ("Decision needed"); **one** red primary button per section | Two red buttons in one section |
| **Draft to send** | Text a person will send (WhatsApp, Teams, huddle brief) | Message bubble with a header chip `To: Pelvoro Builders · WhatsApp`, then Copy / Send on WhatsApp | Looks like an info paragraph |
| **Note** | Assumptions, "illustrative", method | One grey line with an ⓘ icon; the detail opens on click ("Why / assumptions") | More than one visible line |

Buttons and chips, so they are never confused:
- **Primary button:** red, filled, rectangular. One per section.
- **Secondary button:** outlined, rectangular.
- **Link:** underlined text with an arrow →.
- **Status chip:** pill shape, no hover, never clickable (`Likely`, `Internal`, `Built`, `Let it wait`).

Word budget, enforced in review:
- section intro: 1 sentence, at most ~20 words;
- stat-tile label: at most 8 words;
- table cell: at most 12 words;
- anything longer goes behind ⓘ.

Tables only when the reader compares rows. A list of 3–4 items becomes cards; a time series becomes a chart with "Show as a table".

---

## 2. Bug: voice notes show 0:00 (fix first)

**Cause, checked on the live site:**
- `/voice-note/[id]` ignores `Range` requests and always answers `200`.
- Safari plays audio only when the server answers byte ranges with `206 Partial Content`, so Safari stays at 0:00 and won't play.
- Chrome plays it, which is why the tests passed.
- Separately, `preload="none"` makes every browser show 0:00 until play is pressed.

**Fix (small):**
- the route answers `Range` with `206` and `Content-Range`, and sends `Accept-Ranges: bytes`;
- the players use `preload="metadata"`, so the real length (e.g. 0:15) shows at once;
- add a Playwright WebKit check that the duration is greater than 0.

---

## 3. Page by page

### 3.1 Try it: read a new message (`/inbox/try`)

Today the result appears **below** all three input cards, then "What each step did" (five long rows), then a separate "Add to the board" card that only says why it can't add.

**New order:** the result goes on top and scrolls into view with a short highlight. The inputs follow, collapsed to one line each once a result exists.

```
┌ RESULT ─────────────────────────────────────────────────────────┐
│ ● Read ✓   Matched ✓   Planned ✓   Waiting for you               │  ← one-line progress strip,
│                                                                  │    replaces "What each step did"
│ WhatsApp · Siti (Velquin site) · 7 Dec                           │
│ "Boss, Velquin site need 1,500 m3 AAC 100mm by Tue 15 Dec…"      │
│                                                                  │
│ [Customer ✓][Product ✓][Volume ✓][Needed by ✓][PO ? Missing]     │  ← tiles already show what to check
│ Matched to Velquin Residences  (Likely)                          │
│ Week 43 is full · next week with room: Week 44                   │  ← planner in one line
│                                                                  │
│ [ Add to the board ]   (red; disabled when it can't add)         │
│ ⚠ Can't add yet: no PO or call-off number.                       │  ← amber line directly under the button
└──────────────────────────────────────────────────────────────────┘
  Read another:  [ Type or paste ▾ ]  [ Photo of an order ▾ ]  [ Voice note ▾ ]
```

**Removed:**
- "What each step did" (replaced by the progress strip);
- the "Needs a person to check" bullet list, which repeats the tiles;
- "ask the customer to confirm";
- the separate "Add to the board" card;
- the writer's planner message (it moves into an optional "Draft a check message" bubble, closed by default).

**When it can add:** the button is red and active, and under it a confirmed line reads "Adds 1,500 m³ to Week 44 as Velquin Residences".

### 3.2 Orders inbox (`/inbox`)

- The same card as 3.1: the tiles carry the flags, and the bullet list is dropped.
- **Filter tabs:** Needs a person (18) / Ready (3) / All.
- "Complete and add to the board" becomes the red button, with the same warning line under it.

### 3.3 Review & decide (`/decisions`), the live-demo page

Today: one giant card with seven sub-sections, and name-plus-sentence rows.

**New layout: four numbered steps, each in its own panel.**

1. **The recommendation** (Info): the load strip, then *Serve first* vs *Move to the next week* in two columns. "Could an input be gamed?" and "Try your own numbers" become two secondary buttons that open drawers.
2. **Before anyone waits** (Info, tabs: *Make, move or buy* · *Developer billing* · *Offer the later week*):

   | Who | Checked | Wait costs | Option costs | Verdict |
   |---|---|---|---|---|
   | Pelvoro Builders | Haul from Kota Tinggi | RM18,073 | RM36,000 | `Let it wait` |
   | Zelvina Court | Haul | RM0 | RM39,000 | `Let it wait` |
   | Torvelle Heights | Spare too small | RM0 | — | `Move later` |

   Developer billing becomes a table: Who · m³ · billing unlocked. *Offer the later week*: one line, "Pelvoro: offer RM635–3,342 off", plus the draft as a **bubble**. Each tab ends in one ⓘ line.
3. **Your call** (Action needed): Approve / Change cards plus the name field, in one red-railed panel.
4. **Drafts, then record** (Draft to send): the huddle brief and the reply as bubbles with recipient chips. Primary: **Approve and send**. Secondary: Record only, Send to the huddle.

The model-reader footnote and the "this browser only" note become ⓘ lines.

### 3.4 Fill the line (`/fill`): the value proposition

Today: a paragraph of figures, a 7-row public-facts table, four paragraphs on Supply Assurance, an 11×6 committed-demand table, an 8-row idle-weeks table, and three stacked drafts.

**New layout, top to bottom:**

1. **Hero** (Info). Two bars side by side: idle new line ≈ RM11.3m a year vs today's short weeks ≈ RM2.1m, with a big **5×**. Below them, the utilisation slider (Control, clearly bordered) with 4 stat tiles. The public-facts table moves behind "Sources (7) ⓘ".
2. **How Supply Assurance works** (Info). Three cards, Commit → Deposit → Guarantee, one line each (matching deck slide 5). "Outside customers only; no transfer price" becomes the ⓘ line.
3. **Sign a contract** (Control panel, "Your input"). The form alone, then the signed-contract list. *Deposits in before a block is made* becomes a stat tile.
4. **Committed demand** (Info). The 11×6 table becomes a stacked bar chart per week (confirmed / under contract / waiting / free), with "Show as a table".
5. **Who to offer the idle weeks to** (Info, then Draft to send):
   - the idle-weeks table becomes a bar list (week → m³ nobody is asking for);
   - the three customers become **three cards side by side**: name, reliability chip ("22 of 24 waits", "pays in 41 days"), and the draft bubble;
   - a closing callout: **"If all 3 accept: RM161,351 in deposits before a block is made"**.

### 3.5 Capacity & ranking (`/board`)

- Stat-tile labels cut to 8 words or fewer (e.g. "Orders to check: 18", with "from the sample messages" as an ⓘ).
- The right-hand decision panel keeps the load strip and ranking only. Its two closing paragraphs go, replaced by one line and the red **Review & decide** button.

### 3.6 Pilot scorecard (`/pilot`)

- "It worked if we see": the measure name goes in bold on its own row, with the description as a full-width second line, so no column wraps word by word.
- "How much does this call depend on the margin": the two paragraphs become two stat tiles, "Margin needed to flip: 261%" vs "Possible: under 100%", with a `Holds at any margin` chip.

### 3.7 Cost of today (`/value`)

- "How to read this" (6 bullets) goes behind ⓘ, with 2 short lines visible.
- The assumption table's "Why this range" cells are cut to 12 words or fewer; the full text goes behind ⓘ per row.

### 3.8 Smaller pages

| Page | Change |
|---|---|
| Group view | Intro to one line; the formula footnote goes behind ⓘ |
| Weekly huddle | Bottom note goes behind ⓘ; the timer row is marked as a Control |
| Outbox, Finance, Ledger, Call-offs | Bottom notes go behind ⓘ; the month filter and CSV become a "Your input" row |
| Overview, Early warning, Commercial levers, Scenarios, About | Already clear; apply only the role styles (chips vs buttons, Control panels) |

---

## 4. Build plan and risk

1. **Shared pieces** (one change, used everywhere):
   - CSS roles: `.info`, `.control-panel`, `.action-needed`, `.draft-bubble`, `.note-i`;
   - an `<InfoNote>` disclosure;
   - a `<DraftBubble to channel>` component;
   - a `<Verdict>` chip.
2. **Demo path first:** the voice-note fix, Try it, Review & decide, Fill the line.
3. **Then:** Inbox, Board, Pilot, Value, the smaller pages.

Checks for each step:
- `npm test`, typecheck, lint, `check:literals`;
- `npm run e2e` (many e2e checks read these texts, so they will be updated with the change);
- a WebKit voice-note check;
- the guided tour clicked through on the live site after deploy.

**Timing:** the final pitch is 15 Dec, 2:15 PM. Before it, only the voice-note fix (small, low risk) is safe to ship. The layout work touches the live-demo pages and their e2e tests; it should either go out with a full test run and a tour rehearsal, or wait until after the pitch. The WhatsApp button (L27) is also still waiting to be committed and deployed.
