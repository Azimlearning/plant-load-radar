# L16 — Commercial levers: spare capacity to sell, price of patience, margin after payment terms

**Why:** the user asked (2026-12-08) for low-effort additions that benefit the company, measured the way the brief measures success: margin, working capital, idle capacity. Picked from the shortlist: "Yes, build them" (#1, #2, #3).

**Scope (one new page `/levers`, under Allocation; shown only, like D-31)**
1. **Spare capacity to sell.** Per future week: free capacity after confirmed orders, the rule's placements (requests served there, including those moved in), the build-ahead plan and the programmes' expected demand. What is left is sellable; its margin is a band over the outside customers' price − variable cost.
2. **Price of patience.** For each outside request the rule moves: the break-even offer to make it wait = chance it walks × what the plant loses if it does (walk chance from its record, D-31, or the assumed range). Capped by how far the rule beats serving that request first (recomputed with `recommendationWithChoice`), so the plant is still ahead after paying. Internal projects get no offer (no transfer pricing: brief constraint).
3. **Margin after payment terms.** Per outside customer with a record: financing cost of its days-to-pay = revenue × cost-of-capital rate (public range, `carrying.component.capital.*`) × days ÷ 365, and the margin left. Shown beside the ranking; the ranking is unchanged.

**Out of scope:** changing what the rule allocates; sending offers (a person decides); any Chin Hin pricing or discount policy.

**Exit criteria:** pure functions in `src/core/levers.ts` with tests; view-model with the honesty test (every figure registered); page passes axe in both themes; all checks and smoke pass.
