# Numbers audit: every input and every formula, and what backs it (2026-12-13, deck v34)

User, 2026-12-13: "pricing, financial, logic, all the numbers part all backed? by facts and chin hin's/market number
publicly available? make sure no number is used just because" and "calculation / mathematical logic as well. backed by
what".

**Short answer.** Every figure is now one of four kinds, and each says which:

| Kind | Meaning | Count below |
|---|---|---|
| **Public** | A published fact with a source (Chin Hin filings, press, statute, government data) | 14 |
| **Derived** | Arithmetic on public facts, or on public facts plus a stated assumption | 11 |
| **Assumed, with a basis** | No public figure exists; the value has a written reason and a range that is tested | 14 |
| **Story** | Chosen to tell the week-43 story (volumes, names, which week is short) | 6 |

No number is "just because": the last two kinds are labelled illustrative everywhere they appear, each has a written
reason in its data file, and the pilot replaces each with Chin Hin's own figure. **What is not public, and cannot be:**
Chin Hin's ex-factory AAC price, per-plant capacity, stock levels, order history and cost rates. The deck says so (A1, A7);
the pilot's first month collects them.

## Fixed in this audit

| Was | Problem | Now |
|---|---|---|
| Haul cost RM25/m³, "a short inter-plant haul" | With the real plant names (ADR D-46), Serendah to Kota Tinggi is about 390 km. RM25/m³ had no basis | **RM60/m³, derived** from the public diesel price and road distance (below). The card's answer flips: hauling 600 m³ costs RM36,000, double Pelvoro's RM18,073 wait, so the card says let it wait. Deck slide 5 now shows "RM36k > 18k" (v34) |
| Buy-in premium RM45/m³, "above the haul cost" | No basis | **RM115/m³, derived** from public retail prices: RM347 retail low end minus the plant's own variable cost of about RM232 |
| AAC price RM260/m³, "no public price exists" | Public retail prices do exist | Kept as an ex-factory assumption, now **checked against public retail** of RM347 to RM517/m³ delivered (RM260 is 75% of the retail low end). MANIFEST row updated |
| Ayanna GDV "RM628m" in `pitch-references.json` | Stale; the deck's A1 says RM732.1m | **RM732.1m, 824 units, 95% sold** (EdgeProp, 1 Sep 2026) |
| A1: Velquin "RM530m sold value" | RM530m is Avantro Residences' GDV, not a sold value | "Avantro's RM530m GDV, as if all sold" (an upper bound) |
| Supply-assurance credit RM25/m³ "equal to the haul cost" | Tied to a number that changed | Kept at RM25/m³, now reasoned as about 10% of the ex-factory price, the same share as the deposit |
| Sister-plant note "an invented sister plant" | Now a real plant name | Notes say: real name, illustrative figures |

## 1. Inputs

### Public (sourced)

| Figure | Used for | Source |
|---|---|---|
| Revenue RM4.07b (FY2025) | Slide 2 scale | Chin Hin FY2025 results (Focus Malaysia, 27 Feb 2026) |
| AAC capacity 1.2m → 2.2m m³ a year; new line +1.0m m³; RM80m capex | Slides 2, 5; Fill the line | Jiangsu Teeyer MoU release; FY2025 results; The Sun (`data/public/chinhin-capacity-statements.json`) |
| Kota Tinggi used 25% (Oct 2018), 35% (Jan 2020) against a 75% plan | Slide 5 precedent | The Edge, 8 Oct 2018; Focus Malaysia, Jan 2020 (`kota-tinggi-rampup.json`) |
| AAC and precast PBT margin 10.8% (RM19.59m ÷ RM180.97m) | Every outside order's margin | Bursa 2Q FY2026 interim report (`chinhin-segments-q2fy26.json`) |
| 57.8% owned listed developer | Slides 2, 3; related-party note | The Star, 26 Nov 2026 |
| Late-handover damages: 10% a year of the price, counted daily | Every project's cost of waiting | HDA Regulations 1989, Schedules G and H; PJD Regency (Federal Court, 2021) (`lad-terms.json`) |
| Walls stage: 10% of the price billed when walls are up | Walls-stage billing line | HDA Schedule H (`hda-billing-stages.json`) |
| Avantro Residences GDV RM530m, 842 units | Velquin's price (upper bound); home price per unit | The Edge, Sep 2026; EdgeProp listing |
| Ayanna Resort Residences GDV RM732.1m, 95% sold | RM190k a day ceiling | EdgeProp, 1 Sep 2026 |
| AAC retail RM4.16 to RM6.20 per 100 mm block (RM347 to RM517/m³) | Check on the price placeholder; buy-in premium | lightweightblock.my, detikmedia.my, vivaonline.com.my (2026; low authority) |
| Diesel RM4.37/litre, unsubsidised, Peninsular | Haul cost | Ministry of Finance weekly price, 10–16 Dec 2026 (Business Today, The Edge) |
| Tipper lorries for building materials are outside the diesel fleet subsidy | Why the unsubsidised price applies | MalaysiaNow, 13 Jun 2024 |
| Road distance KL Sentral to Kota Tinggi 346 km | Haul distance | Rome2Rio |
| Construction GDP and building-materials price index (seasonality, growth) | Shape of the synthetic demand | DOSM (CC BY 4.0) |

### Derived (arithmetic on the above)

| Figure | Working |
|---|---|
| RM145k a day; RM435k a week for Velquin | RM530m × 10% ÷ 365 = RM145,205 a day × 3 days of slip = RM435,616 |
| RM190k a day ceiling | RM695.5m sold (RM732.1m × 95%) × 10% ÷ 365 |
| RM18k at stake for Pelvoro | RM167k order × 10.8% public margin = RM18,073 |
| Margin about RM28/m³ | RM260 × 10.8% |
| About RM283k a utilisation point a year | 1.0m m³ × 1% × about RM28/m³ |
| ≈ RM11.3m a year idle | (75% plan − 35% precedent) = 40 points × RM283k |
| 8.1-year payback at 35% | RM80m capex ÷ RM9.89m contribution a year |
| ≈ 5× | RM11.3m ÷ RM2.1m |
| RM3.9m–5.6m walls billing for 1,500 m³ | 1,500 m³ × RM260 = RM390k of blocks; ÷ 0.7–1% of a home's price = RM39m–56m of homes; × 10% walls stage |
| Haul RM60/m³ | 390 km each way (346 km + about 45 km Serendah to KL), 780 km round trip × 0.4 L/km × RM4.37 = RM1,364 a trip; ÷ 40 m³ a load = RM34/m³ fuel alone; doubled for tolls, driver and lorry |
| Buy-in premium RM115/m³ | RM347 retail low end − RM232 own variable cost (RM260 × (1 − 10.8% public margin)) |
| Approval limits RM50k and RM200k | RM50k ≈ the top of one order's margin range (RM58k); RM200k ≈ one day of the largest penalty exposure (RM190k) |

### Assumed, with a basis (no public figure exists)

| Figure | Basis written in the data | Range tested |
|---|---|---|
| Ex-factory AAC price RM260/m³ | Below public retail (no reseller margin, no delivery) | RM230–320 in the simulation |
| Velquin slips 3 days for a week's wait | A project programme's schedule sensitivity; slide 13 shows it is the planner's input | Buffer 0–30 days, slip 1.4–7 days a week (A6); the call flips only with 3+ days of buffer |
| Chance an outside order walks 5–50% | No public data; widened on purpose | Whole range in A2 and A6; doubled in A6 |
| Public PBT margin used as the contribution margin | The scenario the app shows prices every outside customer at the public 10.8% (variable cost = price × 89.2%). A contribution margin is higher than PBT, so the margin at risk is understated: conservative. (The generated base scenario adds a 10% fixed-cost share; the shown scenario does not use it.) | Margin range 15–35% in A2 and A6 |
| Carrying cost 20–30% a year; capital 6–15% | Generic inventory benchmarks (low authority; `carrying-cost-range.json`) | Low, base, high on Cost of today's process |
| Excess stock 0.5 / 1 / 2 weeks of output | The brief says plants hold excess stock but gives no figure | Low, base, high |
| Short weeks 2 / 4 / 8 a year | One short week in twelve in the generated scenario | Low, base, high |
| Outside m³ lost per short week 0 / 300 / 600 | Half of the story's 600 m³ order (not every customer walks) | Low, base, high |
| Delay days 0 / 7 / 14 a year | Damages start only past the deadline; one week of slip on the largest project | Low, base, high |
| 0.4 L/km fuel use; 40 m³ a lorry load | A loaded prime mover; AAC at about 600 kg/m³ on a 24 t payload | Fuel alone already exceeds the RM30/m³ break-even |
| AAC 0.7–1% of a home's price | 15–22 m³ of blocks a unit at about RM260–280/m³ against RM629k a unit | Shown as a range |
| Deposit 10%; missed-week credit RM25/m³; 12-week longest contract | Proposed contract terms, not facts: a round deposit, a credit of the same share, no contract beyond the board's horizon | The pilot tests what customers accept |
| Key account worth RM50k–500k (A6) | Account value counts only if on the customer's card beforehand, capped (rule step 8) | Range in A6 |
| Idle site cost RM0 a day | No public source, so zero rather than invented | Makes project costs conservative |

### Story (chosen to tell week 43)

Week 43 is 2,000 m³ short; Velquin asks 1,500 m³ and Pelvoro 600 m³; Pelvoro's order is RM167k; Serendah's capacity is
18,269 m³ a week and Kota Tinggi has 800 m³ spare; every customer and project name is invented. Labelled illustrative on
every page and slide. Per-plant capacity is not public, so the 18,269 is not Serendah's real figure (ADR D-46).

## 2. Formulas, and what backs each

| Formula | What backs it | Guarded by |
|---|---|---|
| **Project cost of waiting** = days past the buffer × (price × 10% ÷ 365 + site cost a day) | The statute: HDA Schedules G and H set late-delivery damages at 10% a year of the price, counted daily per buyer. Only days past the buffer count, because damages start at the contractual date | `src/core/costs.test.ts`; A2 |
| **Order cost of waiting** = chance it walks × (margin + account value) + any late penalty | Expected loss: the probability of a loss times its size, the standard way to price an uncertain loss. The margin is the public 10.8% | Unit tests; A2 |
| **Rank by cost ÷ m³, highest first** | Capacity in m³ is the scarce resource, so the rule serves the highest value per unit of the constraint: the greedy rule that is provably optimal for divisible loads (the fractional knapsack). Orders are not divisible, so it is a heuristic, and it is tested against the exact optimum | 10,000 simulated weeks: RM20.7k against RM20.0k for perfect hindsight (exhaustive search over every combination), A6 |
| **Close call within 10% goes to Level 2** | Estimates carry noise; a gap smaller than the noise should not decide alone | 22 scenarios, A5 |
| **Ties: earlier confirmation, then earlier week, then smaller volume** | A predictable, ungameable order | Unit tests |
| **Confirmed orders never move** | A hard constraint, not a cost: keeps promises | Tests; "0 displaced" on slide 8 |
| **Walk chance from a customer's record** = declines ÷ offers, with an 80% Wilson score interval | The standard interval for a proportion from a small sample: a short record gives a wide range | `src/core/addons.test.ts` |
| **Carrying cost** = stock value × annual rate × time held | The standard inventory carrying-cost formula | `src/core/value.test.ts` |
| **Today's arrangement a year** = stock carrying + project delay + lost outside margin | A sum of three costs, each shown with its working on Cost of today's process; cash tied up kept apart and never called profit | `src/core/value.test.ts` |
| **Move before refuse**: move if haul m³ × haul cost < cost of waiting | A like-for-like comparison of two ringgit amounts | `transfer` tests; now "let it wait" |
| **Price of patience**: offer up to the cost of the wait, from the customer's own record | The most the plant can give and still be better off than the wait it avoids | `levers` tests |
| **Utilisation point** = line capacity × 1% × margin per m³; idle gap = (plan − precedent) × that | Plain arithmetic on public capacity, public precedent and the margin placeholder | `utilisation` tests |
| **Walls-stage billing** = m³ × price per m³ ÷ AAC share of a home × 10% | HDA Schedule H's walls stage; kept out of the ringgit at stake (not a cost of waiting) | `walls` tests |
| **Deposit** = weeks × m³ a week × price × 10% | Contract arithmetic on proposed terms | `src/core/utilisation.test.ts` |
| **Flip factor** = how far one input must move to change the call | Re-runs the same rule with one input scaled: an anti-gaming check, not a model | `flip` tests |
| **Early warning** = wall area × block thickness, spread over the wall stage's weeks | Geometry from the programme | `src/core/addons.test.ts` |
| **Simulation** | Monte Carlo: 10,000 weeks drawn from stated ranges (A6), seed 20261207, every policy on the same weeks; stress test multiplies every estimate by random error up to 2.7× | Reproducible from the seed |

Every figure on a page is produced by this code (`src/core`, fully unit-tested) and registered before display; a test
fails if a page shows a number the calculator did not produce, and `npm run check:literals` fails on a number typed into
code.

## What would make it stronger (the pilot's month 1)

Chin Hin's ex-factory price and variable cost per m³; per-plant weekly capacity and stock; three months of orders with
which were delayed or lost; real project programmes (buffer and slip); a haulier's quote between plants; finance's
carrying-cost rate. Each replaces one assumed row above; none changes a formula.
