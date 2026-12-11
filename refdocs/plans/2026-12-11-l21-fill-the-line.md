# L21 — Fill the line

**Why:** user, 2026-12-11: "Yes, build 1–3" after the research in `refdocs/research/2026-12-11-beyond-the-brief.md`.
Chin Hin's new Serendah line takes AAC capacity from about 1.2M to over 2.2M m³ a year; the last new line (Kota Tinggi)
ran at about 25–35% for over a year against a 75% plan. The short week is the brief's question; the idle week is the
bigger number.

## Scope

1. **Utilisation and payback.** The new line's capacity, capex and the 2018–20 precedent (public), the placeholder margin
   per m³ (illustrative, same as `/value`), and a utilisation slider: ringgit per utilisation point, contribution a year,
   simple payback.
2. **Supply Assurance contracts (ADR D-38).** An outside customer commits m³ a week for a run of weeks far enough ahead;
   it pays a deposit credited against deliveries and gets a guaranteed week. The committed volume is held like a
   reserved slot, so it comes off free capacity everywhere and the rule never takes it back. A person signs it with a
   typed name; nothing is sent.
3. **Idle-week offer list.** For each week with capacity nobody is asking for, who to offer it to (outside customers with
   good records, internal projects whose programmes need blocks later) and a drafted message for a person to send.
4. The page joins the demo path as its fifth stop.

**Out of scope:** charging internal projects (no transfer price), raising prices in a short week, forecasting, sending.

**Exit criteria:** every figure from `src/core` or labelled data; honesty test on the page; unit, lint, typecheck,
literals, e2e, smoke pass.
