# L26 — Any judge input works

**Why:** user, 2026-12-14: "judges may want to type in their own case"; "make sure all input ai tools are working, accurate
and dynamic"; "they may ask for a blank canvas tour"; "no hard coded rule anywhere".

## Scope

- **Message kind.** The model labels every message: order, change, cancel, enquiry, chase, complaint, other. A message that
  is not a new order adds nothing and says so. A rules fallback reads the same kinds in English and Malay.
- **Typed text defaults to the model reader** when the model is on; "Add to the board" reads the text again with the same
  reader the page used, so the preview and the result agree.
- **Reader fixes from live probing:** "end of this week" / "minggu ni" is the Friday of the week received; "bata ringan" is
  AAC; a thickness the model drops is taken from the text; a date written in full is Confirmed, not Inferred.
- **A customer who is not on the list.** The page offers "Add as a new customer" with the name read, editable. The new
  customer is priced at the dataset's average price and cost per m³, an assumption shown on the screen.
- **A judge's own photo.** Upload a PNG, JPG or WebP (3 MB); read once by the model, then dropped; only the reading is kept
  in a short-lived cookie.
- **Empty board.** Settings → "Start from an empty board": capacity and confirmed orders stay, open requests, history and
  the sample inbox go. "Back to the full story" returns. Per browser, cookie mode only.

**Out of scope:** adding a new internal project (the rule needs its handover penalty and float, which a message never gives);
reading HEIC photos; recording in the browser.

**Exit criteria:** an empty board fills from typed text and the booking form to a priced decision; every page answers on an
empty board; unit, lint, typecheck, literals, build, e2e, smoke pass.
