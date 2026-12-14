import { expect, test } from "@playwright/test";
import { REPLAY_QUESTION } from "../src/llm/replay-fixture";

// The model layer switched on, in replay mode, against a scripted stand-in fixture (NOT model output). These tests
// prove the wiring only: a model reading reaches the calculator, reworded drafts reach the screen behind the guards,
// and every page says which reader did the work. What a real model would answer is L1's live evaluation.

test("Capacity enquiry: the model reads what the rules cannot, and the calculator answers", async ({ page }) => {
  await page.goto(`/ask?q=${encodeURIComponent(REPLAY_QUESTION)}`);
  const answer = page.getByRole("status");
  await expect(answer).toContainText("Read as: 800 m³ in Week 44 for Johor");
  await expect(answer).toContainText("Read by Model reader (replaying recorded answers); the answer is the calculator's.");
  await expect(answer).toContainText(/Week 44/);
});

test("Capacity enquiry: a question the rules reader can read never reaches the model", async ({ page }) => {
  await page.goto(`/ask?q=${encodeURIComponent("Can we take 800 m3 for Johor next week?")}`);
  const answer = page.getByRole("status");
  await expect(answer).toContainText("Read as: 800 m³ in Week 43 for Johor");
  await expect(answer).not.toContainText("Read by");
});

test("Decisions: the drafts are reworded behind the number guard, and the page says so", async ({ page }) => {
  await page.goto("/decisions");
  await page.getByText("Outgoing communications").click();
  await expect(page.getByText(/drafts were reworded by a language model \(Model reader \(replaying recorded answers\)\)/)).toBeVisible();
  await expect(page.getByText(/checked to add no number the calculator did not give/)).toBeVisible();
  const brief = page.getByLabel("Planning review brief for the plant manager");
  await expect(brief).toHaveValue(/Your call:/);
  await expect(brief).not.toHaveValue(/Approval required:/);
});
