# UI/UX audit and makeover v2 (2026-12-15)

Asked: user, after the first makeover (L29): "analyse with suitable and relevant ui ux analysis model/framework on the system first … all banners, heroes ensure it is dynamic to what current data/input. fix all, i want major changes. and significantly improved UX". Earlier in the same thread: "drop any hard coded clarification, info button … term used here … do not overexplain, do not repeat yourself … all sections and elements must be properly and strategically color coded, to ensure one glance terus faham … the charts … confusing and the color is off"; "if incomplete info should be able to manually masukkan the relevant input then post button be allowed".

This file is the plan and the execution doc for L30.

## Frameworks used

| Framework | What it checks here |
|---|---|
| **Nielsen's 10 heuristics** | H1 visibility of status, H2 match with the real world, H3 user control, H4 consistency, H5 error prevention, H6 recognition over recall, H7 efficiency, H8 aesthetic and minimalist design, H9 error recovery, H10 help |
| **Gestalt (proximity, similarity, common region)** | Does what belongs together look together; does one colour mean one thing |
| **Pre-attentive attributes (colour, size, position)** | Can a scheduler read the state of a week in under a second, without reading words |
| **Hick's law and cognitive load** | How many choices and how many words stand between the person and the one action the page exists for |
| **Fitts's law** | Is the main action big, near the content it acts on, and always the same colour |

## Findings (severity: 3 = blocks the one-glance read, 2 = slows it, 1 = polish)

### Whole system

| # | Finding | Heuristic | Sev |
|---|---|---|---|
| S1 | Page heroes are static text ("The rule recommends; a person decides.", "Empty weeks on the new line cost more…"). They never change with the data, so the most prominent line on each page tells the user nothing about *now*. | H1, H8 | 3 |
| S2 | Colour means different things on different pages: green is "outside customer" in charts and "OK / confirmed" in Try it; blue is "internal" and also "spare"; red is both the brand and "short". A colour cannot be read pre-attentively when it has two meanings. | H4, Gestalt similarity | 3 |
| S3 | Supplementary text everywhere: "Terms used here", "How this works", ⓘ notes with "Why / assumptions", footers, per-card "illustrative" lines. The global banner already says every figure is illustrative. Repetition costs reading time and hides the one line that matters. | H8, cognitive load | 3 |
| S4 | Several ways to say the same state on one card (headline, sub line, tag, note). | H8 | 2 |
| S5 | Main actions are not always the same colour or place (red button here, outline there, summary-as-button elsewhere). | H4, Fitts | 2 |

### Try it (read a message)

| # | Finding | Heuristic | Sev |
|---|---|---|---|
| T1 | A line with a missing field shows a disabled button and a warning, but no way to supply the field. A dead end: the scheduler knows the PO number and cannot type it. | H3, H9 | 3 |
| T2 | The capacity outcome is a long sentence. The state (short / fits) is not coloured. | H1, H8 | 2 |

### Review & decide

| # | Finding | Heuristic | Sev |
|---|---|---|---|
| D1 | The page reads like a report: four stacked panels, tables, a strip chart with a squashed legend, then a form. The decision (who is served, what it is worth) is not the first and biggest thing. | H8, Hick | 3 |
| D2 | Secondary analysis (input gaming, your own numbers, walls billing, the make/move/buy rows that are not worth doing) sits on the decision path. | Hick, cognitive load | 3 |
| D3 | Served and moved requests look identical apart from the column heading. | Gestalt common region, pre-attentive colour | 3 |
| D4 | Drafts take most of the page height before the buttons. | Fitts, H7 | 2 |

### Charts (Overview "Demand by week", board)

| # | Finding | Heuristic | Sev |
|---|---|---|---|
| C1 | Free capacity is a floating white line on a shared scale; with one big spare week the short weeks look small. The eye has to compare a bar with a line at a different height in every column. | Pre-attentive (length on a common baseline) | 3 |
| C2 | Series colours are internal/outside, which is not the question. The question is "is this week short, and by how much". | H2 | 3 |
| C3 | "none asked" labels and value labels above every column add noise. | H8 | 1 |

### Fill the line, inbox, board, smaller pages

| # | Finding | Heuristic | Sev |
|---|---|---|---|
| F1 | Fill the line: the hero is static and the page repeats the same idea in the hero, notes and callout. | H1, H8 | 2 |
| B1 | Board: the stat tiles carry sub-labels that restate the tile title. | H8 | 1 |
| P1 | Smaller pages: long intros and footers repeat the banner. | H8 | 2 |

## Changes (L30)

1. **One colour code, everywhere** (S2, C2, D3): red = short / needs you now; amber = missing, blocked or moved; green = OK, served, spare; navy/grey = information. The main action is always the red filled button. Chart series stop using green and blue for internal and outside.
2. **Remove supplementary text** (S3, S4, P1): "Terms used here", "How this works", ⓘ notes and "Why / assumptions" disclosures, page footers and per-card illustrative lines are removed. The one global banner stays: CLAUDE.md rule 7 requires every figure to be labelled, and it labels them all.
3. **Data-driven heroes** (S1, F1): every page's lede is a status line built from the current data (and the current input on Try it), coloured by state. Static intros go.
4. **Try it: fill the gap, then add** (T1, T2): a missing field becomes an input on its card; once filled the line can be added. The capacity outcome is a coloured status line.
5. **Review & decide as a decision screen** (D1–D4): a verdict hero (who is served, ringgit at stake), served cards in green and moved cards in amber, only the options worth acting on, one action bar, drafts folded under "Messages to send".
6. **Bullet-bar capacity chart** (C1–C3): one row per week, the track is free capacity, the fill is what is asked, overflow in red with "N m³ short", spare in green text.

Verification: unit tests, typecheck, lint, literals, e2e, deploy, smoke; tests that asserted removed wording are updated to assert the new structure.
