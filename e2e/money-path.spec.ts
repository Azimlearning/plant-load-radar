import { expect, test } from "@playwright/test";

// The money path: a scheduler decides week 43, edits the reply, approves and sends; the outbox, the finance view and the
// board all show it. Each test is a fresh visitor (cookie mode), so nothing leaks between them.

const EDITED_REPLY = "Hi Pelvoro, sorry about the wait. We can do Mon 21 Dec instead. Please confirm. (edited in the e2e test)";

test("approve and send: ledger, outbox, finance and the board agree", async ({ page }) => {
  await page.goto("/board");
  const waiting = page.locator(".kpi", { hasText: "Decisions waiting" });
  await expect(waiting.locator(".kpi-value")).toHaveText("1");

  await page.goto("/decisions");
  await expect(page.getByRole("heading", { name: /Week 43 is 2,000 m³ short/ })).toBeVisible();
  await page.getByLabel("Your name (required)").fill("Siti (e2e)");
  const reply = page.getByLabel(/^Reply to Pelvoro/);
  await reply.fill(EDITED_REPLY);
  await page.getByRole("button", { name: "Approve and send" }).click();

  await expect(page).toHaveURL(/\/outbox$/);
  await expect(page.getByText(EDITED_REPLY)).toBeVisible();
  await expect(page.getByText("Siti (e2e)").first()).toBeVisible();
  const send = page.getByRole("link", { name: /^Send on WhatsApp to Pelvoro/ });
  await expect(send).toHaveAttribute("href", "https://wa.me/?text=" + encodeURIComponent(EDITED_REPLY));

  await page.goto("/finance");
  await expect(page.getByText("Week 43").first()).toBeVisible();
  await expect(page.getByText("RM435,616").first()).toBeVisible();

  await page.goto("/ledger");
  await expect(page.getByText("Siti (e2e)").first()).toBeVisible();

  await page.goto("/board");
  await expect(waiting.locator(".kpi-value")).toHaveText("0");
  await expect(page.getByText(/Decided by Siti \(e2e\)/)).toBeVisible();
});

test("a decision needs a named person: the form will not submit without one", async ({ page }) => {
  await page.goto("/decisions");
  const posts: string[] = [];
  page.on("request", (r) => {
    if (r.method() === "POST") posts.push(r.url());
  });
  await page.getByRole("button", { name: "Record decision only" }).click();
  // The browser itself refuses: the name field is invalid and no request is sent.
  expect(await page.getByLabel("Your name (required)").evaluate((el) => (el as HTMLInputElement).validity.valueMissing)).toBe(true);
  expect(posts).toEqual([]);
  await page.goto("/board");
  await expect(page.locator(".kpi", { hasText: "Decisions waiting" }).locator(".kpi-value")).toHaveText("1");
});

test("send to the huddle: a marker on the open decision, nothing decided", async ({ page }) => {
  await page.goto("/decisions");
  await page.getByLabel("Your name (required)").fill("Hakim (e2e)");
  await page.getByRole("button", { name: "Send to the huddle" }).click();

  await expect(page).toHaveURL(/\/huddle#week-2026-W51$/);
  await expect(page.getByText(/Sent here by Hakim \(e2e\)/)).toBeVisible();

  await page.goto("/decisions");
  await expect(page.getByText(/Sent to the huddle by Hakim \(e2e\)/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Approve and send" })).toBeVisible(); // still open
  await page.goto("/board");
  await expect(page.locator(".kpi", { hasText: "Decisions waiting" }).locator(".kpi-value")).toHaveText("1");

  // Deciding it spends the flag: the huddle's list is empty again.
  await page.goto("/decisions");
  await page.getByLabel("Your name (required)").fill("Hakim (e2e)");
  await page.getByRole("button", { name: "Record decision only" }).click();
  await expect(page).toHaveURL(/\/ledger$/); // wait for the redirect before leaving the page
  await page.goto("/huddle");
  await expect(page.getByText("No week is waiting for a decision.")).toBeVisible();
});

test("a call-off reaches into 2027, shows on the board, and leaves the week-43 decision alone", async ({ page }) => {
  await page.goto("/calloffs");
  const weeks = page.getByLabel("Week");
  await expect(weeks.locator("option")).toHaveCount(8); // the prompt plus the deck's weeks 46 to 52 (2027-W01 to W07)
  await page.getByLabel("Project").selectOption({ label: "Zelvina Court" });
  await weeks.selectOption("2027-W05");
  await page.getByLabel("Volume, in cubic metres").fill("400");
  await page.getByLabel("Your name (required)").fill("Aina (e2e)");
  await page.getByRole("button", { name: "Reserve the slot" }).click();
  await expect(page.getByText(/Slot reserved/)).toBeVisible();

  await page.goto("/board");
  const slots = page.getByRole("region", { name: "Reserved slots" });
  await expect(slots.getByText("Your call-off")).toBeVisible();
  await expect(slots.getByText("Week 50", { exact: true })).toBeVisible(); // 2027-W05 in the deck's numbering (D-36)
  await expect(page.locator(".kpi", { hasText: "Decisions waiting" }).locator(".kpi-value")).toHaveText("1");
  await expect(page.getByRole("heading", { name: /Week 43 is 2,000 m³ short/ }).first()).toBeVisible();
});

test("Fill the line: the slider prices the idle line, and a signed contract holds its weeks without touching week 43 (D-38)", async ({ page }) => {
  await page.goto("/fill");
  await expect(page.getByText(/Utilisation of the new line: 35%/)).toBeVisible();
  await page.getByRole("slider").fill("15"); // index 15 = 75%
  await expect(page.getByText(/Utilisation of the new line: 75%/)).toBeVisible();
  await page.getByLabel("Outside customer").selectOption({ label: "Pelvoro Builders" });
  await page.getByLabel("First week").selectOption("2027-W03");
  await page.getByLabel("For how long").selectOption("4");
  await page.getByLabel("Cubic metres a week").fill("300");
  await page.getByLabel("Your name (required)").fill("Aina (e2e)");
  await page.getByRole("button", { name: "Sign the contract" }).click();
  await expect(page.getByText(/Contract signed/)).toBeVisible();
  const signed = page.getByRole("group", { name: "Signed contracts" });
  await expect(signed.getByText("RM33,400")).toBeVisible();
  await expect(signed.getByText("Week 48 to Week 51")).toBeVisible();

  await page.goto("/decisions");
  await expect(page.getByRole("heading", { name: /Week 43 is 2,000 m³ short/ }).first()).toBeVisible();
});

test("the board shows slide 9's six weeks, and twelve on request", async ({ page }) => {
  await page.goto("/board");
  const bars = page.locator("svg.chart-svg path.bar-short, svg.chart-svg path.bar-spare");
  await expect(bars).toHaveCount(6);
  await page.getByRole("link", { name: "Show 6 more weeks" }).click();
  await expect(page).toHaveURL(/weeks=all/);
  await expect(bars).toHaveCount(12);
  await page.getByRole("link", { name: "Show the first weeks only" }).click();
  await expect(bars).toHaveCount(6);
});

test("try it: a pasted WhatsApp chat export becomes one result per order message", async ({ page }) => {
  await page.goto("/inbox/try");
  await page.getByRole("link", { name: "Read a sample WhatsApp chat export" }).click();
  await expect(page.getByText(/Read 4 messages from a WhatsApp chat export/)).toBeVisible();
  await expect(page.getByText("Hakim (Zelvina)").first()).toBeVisible();
  await expect(page.getByText(/quantity written in words/).first()).toBeVisible();
});

test("a change needs a reason: the Change fields appear on demand, and the server refuses a change without one (ADR D-26)", async ({ page }) => {
  await page.goto("/decisions");
  const reason = page.getByLabel("Reason for the change");
  await expect(reason).toBeHidden();
  await page.getByRole("radio", { name: /Change/ }).check();
  await expect(reason).toBeVisible();
  await page.getByLabel("Serve this request first").selectOption({ index: 1 });
  await page.getByLabel("Your name (required)").fill("Nadia (e2e)");
  await page.getByRole("button", { name: "Record decision only" }).click();
  await expect(page.locator("p.error")).toContainText("a change needs a reason");

  await page.getByRole("radio", { name: /Change/ }).check();
  await page.getByLabel("Serve this request first").selectOption({ index: 1 });
  await page.getByLabel("Reason for the change").selectOption("logistics");
  await page.getByLabel("Your name (required)").fill("Nadia (e2e)");
  await page.getByRole("button", { name: "Record decision only" }).click();
  await expect(page).toHaveURL(/\/ledger$/);
  await expect(page.getByText("Reason: Delivery or logistics constraint", { exact: true })).toBeVisible();
  // The decision receipt (ADR D-45): a PNG built from this browser's logged row.
  await page.getByText("Receipt for the site's WhatsApp group").click();
  const src = await page.locator("details.receipt img").getAttribute("src");
  const png = await page.request.get(src!);
  expect(png.status()).toBe(200);
  expect(png.headers()["content-type"]).toBe("image/png");
});

test("your numbers: a lower late penalty for Velquin changes the call, and nothing is recorded (L20)", async ({ page }) => {
  await page.goto("/decisions");
  await page.getByText("Try your own numbers").click();
  const penalty = page.getByRole("group", { name: /Velquin/ }).getByLabel("Late penalty a day (RM)");
  await expect(penalty).toHaveValue(/^\d+$/);
  await expect(page.getByText("With your numbers the call")).toHaveCount(0);
  await penalty.fill("1000");
  await expect(page.getByText("With your numbers the call changes")).toBeVisible();
  await page.getByRole("button", { name: "Back to the dataset's numbers" }).click();
  await expect(page.getByText("With your numbers the call")).toHaveCount(0);
  await expect(page.getByText("Before moving anyone: make, move or buy")).toBeVisible();
  await expect(page.getByRole("heading", { name: "What these blocks unlock for the developer" })).toBeVisible();
  await expect(page.getByLabel("Draft offer to Pelvoro Builders (edit before sending)")).toHaveValue(/we will take RM635 off/);
  await expect(page.getByText(/waiting costs RM18,073 and hauling costs RM36,000: let it wait/)).toBeVisible();
});
