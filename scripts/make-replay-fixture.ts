/**
 * Writes (or with --check, verifies) the replay fixture for the end-to-end wiring test.
 *   npm run replay:fixture            rewrite e2e/fixtures/replay-recordings.json
 *   npm run replay:fixture -- --check exit 1 if the committed file is stale
 * The fixture is a scripted stand-in, NOT model output (see src/llm/replay-fixture.ts).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fixtureJson, REPLAY_FIXTURE_PATH } from "../src/llm/replay-fixture";

const fresh = fixtureJson();
if (process.argv.includes("--check")) {
  const committed = existsSync(REPLAY_FIXTURE_PATH) ? readFileSync(REPLAY_FIXTURE_PATH, "utf8").replace(/\r\n/g, "\n") : "";
  if (committed !== fresh) {
    console.error(`${REPLAY_FIXTURE_PATH} is stale. Run: npm run replay:fixture`);
    process.exit(1);
  }
  console.log(`${REPLAY_FIXTURE_PATH} is current.`);
} else {
  mkdirSync(dirname(REPLAY_FIXTURE_PATH), { recursive: true });
  writeFileSync(REPLAY_FIXTURE_PATH, fresh);
  console.log(`wrote ${REPLAY_FIXTURE_PATH}`);
}
