import { expect, test } from "@playwright/test";

// Live capture (L14, ADR D-31): a confirmed order read from a message is added to the board by a named person, and then
// every page treats it as a request. Cookie mode: each test is a fresh visitor.

test("a confirmed order read from a message goes on the board", async ({ page }) => {
  await page.goto("/requests");
  const before = await page.locator(".kpi", { hasText: "New requests" }).locator(".kpi-value").innerText();

  await page.goto("/inbox/try?sample=msg-04");
  const add = page.locator(".result-card").first();
  await expect(add.getByRole("button", { name: "Add to the board" })).toBeEnabled();
  await add.getByLabel("Your name").fill("Aina (e2e)");
  await add.getByRole("button", { name: "Add to the board" }).click();

  await expect(page).toHaveURL(/\/requests\?added=/);
  await expect(page.getByText(/^Added to the board\. It now competes/)).toBeVisible();
  const after = await page.locator(".kpi", { hasText: "New requests" }).locator(".kpi-value").innerText();
  expect(Number(after)).toBe(Number(before) + 1);

  // Adding the same order again is refused in words, not silently duplicated.
  await page.goto("/inbox/try?sample=msg-04");
  await expect(page.getByText("This order is already on the board for that week.").first()).toBeVisible();
});

test("a line with no needed-by date cannot be added: there is no week to put it in", async ({ page }) => {
  await page.goto("/inbox/try?sample=msg-05");
  await expect(page.getByText(/No needed-by date was read/).first()).toBeVisible();
  // The line is held back, and the missing date is the field a person fills in to add it (L30).
  await expect(page.locator(".fill-gap .is-missing input[name=date]").first()).toBeVisible();
  await expect(page.locator(".fill-gap").first()).toContainText("Complete the highlighted field to post");
});

// Book it and fix in place (L17, ADR D-34): one checked booking path from "Capacity enquiry" and from the inbox.
const newRequests = async (page: import("@playwright/test").Page) => Number(await page.locator(".kpi", { hasText: "New requests" }).locator(".kpi-value").innerText());

test("a sales executive books an answered question straight onto the board", async ({ page }) => {
  await page.goto("/requests");
  const before = await newRequests(page);

  await page.goto("/ask");
  const ask = page.locator("section", { hasText: "Can we take this volume in this week?" }).last();
  const weeks = ask.getByLabel("Week");
  const last = await weeks.locator("option").last().getAttribute("value");
  await weeks.selectOption(last!);
  await ask.getByLabel("Volume, in cubic metres").fill("10");
  await ask.getByRole("button", { name: "Ask" }).click();

  const book = page.locator("form.book");
  await expect(book).toBeVisible();
  await book.getByLabel("Customer or project").selectOption({ index: 1 });
  await book.getByLabel("PO or call-off reference").fill("PO-E2E-ASK");
  await book.getByLabel("Your name").fill("Aina (e2e)");
  await book.getByRole("button", { name: "Book it" }).click();

  await expect(page).toHaveURL(/\/requests\?added=/);
  expect(await newRequests(page)).toBe(before + 1);
});

test("a scheduler completes an inbox line that needs a person and adds it to the board", async ({ page }) => {
  await page.goto("/requests");
  const before = await newRequests(page);
  // A needed-by date inside the horizon: the Monday of the last week "Capacity enquiry" offers (ISO week).
  await page.goto("/ask");
  const week = (await page.getByLabel("Week").locator("option").last().getAttribute("value"))!;
  const [y, w] = week.split("-W").map(Number);
  const jan4 = Date.UTC(y!, 0, 4);
  const monday = new Date(jan4 - ((new Date(jan4).getUTCDay() + 6) % 7) * 864e5 + (w! - 1) * 7 * 864e5).toISOString().slice(0, 10);

  await page.goto("/inbox");
  const fix = page.locator("details.fix").first();
  await fix.locator("summary").click();
  await fix.getByLabel("Customer or project").selectOption({ index: 1 });
  await fix.getByLabel("Needed by").fill(monday);
  await fix.getByLabel("Volume, m³").fill("10");
  await fix.getByLabel("PO or call-off reference").fill("PO-E2E-FIX");
  await fix.getByLabel("Your name").fill("Aina (e2e)");
  await fix.getByRole("button", { name: "Add to the board" }).click();

  await expect(page).toHaveURL(/\/requests\?added=/);
  expect(await newRequests(page)).toBe(before + 1);
});

test("voice notes show their length before play and the server answers byte ranges", async ({ page, request }) => {
  await page.goto("/inbox/try");
  const audio = page.locator("audio").first();
  await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.duration)).toBeGreaterThan(0);
  const r = await request.get("/voice-note/vn-01", { headers: { range: "bytes=0-1" } });
  expect(r.status()).toBe(206);
});
