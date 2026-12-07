import { defineConfig, devices } from "@playwright/test";
import { REPLAY_FIXTURE_PATH } from "./src/llm/replay-fixture";

// End-to-end tests run against the production build (`npm run build` first; `npm run e2e` does both), in the same
// hosted-style cookie mode a judge's browser gets, so every test starts as a fresh visitor with nothing recorded.
// Port 3112 is deliberately not the dev or smoke port: an old `next start` on a shared port serves a stale build.
// A second server on 3113 runs the model layer in replay mode against a scripted stand-in fixture (not model output),
// so the pages' model wiring is exercised offline with no key (L8).
const PORT = 3112;
const REPLAY_PORT = 3113;
const REPLAY_SPEC = /replay\.spec\.ts/;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  retries: 0,
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 900 } }, testIgnore: REPLAY_SPEC },
    { name: "phone", use: { ...devices["Desktop Chrome"], viewport: { width: 390, height: 800 }, hasTouch: true }, testMatch: /layout\.spec\.ts/ },
    { name: "replay", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 900 }, baseURL: `http://localhost:${REPLAY_PORT}` }, testMatch: REPLAY_SPEC },
  ],
  webServer: [
    {
      command: `npm run start -- -p ${PORT}`,
      url: `http://localhost:${PORT}`,
      reuseExistingServer: false,
      timeout: 60_000,
      env: { PLR_LEDGER_MODE: "cookie", PLR_LLM_MODE: "off" },
    },
    {
      command: `npm run start -- -p ${REPLAY_PORT}`,
      url: `http://localhost:${REPLAY_PORT}`,
      reuseExistingServer: false,
      timeout: 60_000,
      env: { PLR_LEDGER_MODE: "cookie", PLR_LLM_MODE: "replay", PLR_LLM_RECORDINGS: REPLAY_FIXTURE_PATH },
    },
  ],
});
