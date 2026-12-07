/**
 * Production deploy (L8 review): `npm run deploy`.
 *  1. Refuses if tracked files have uncommitted changes, so the live site is always a commit you can point to.
 *     (Untracked files are kept out of the upload by the allowlist in .vercelignore.)
 *  2. Deploys to production with the Vercel CLI (the project is linked in .vercel/).
 *  3. Runs the smoke check against the live site. DEPLOY_URL overrides the address.
 */
import { execSync, spawnSync } from "node:child_process";

const LIVE_URL = process.env.DEPLOY_URL ?? "https://plant-load-radar.vercel.app";

const dirty = execSync("git status --porcelain --untracked-files=no", { encoding: "utf8" }).trim();
if (dirty) {
  console.error(`Refusing to deploy: tracked files have uncommitted changes. Commit or stash them first.\n${dirty}`);
  process.exit(1);
}
const head = execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim();
console.log(`Deploying commit ${head} to production...`);

// Fixed commands and arguments only; `shell` is needed on Windows to find vercel.cmd and npm.cmd.
const run = (cmd, args, env = {}) => spawnSync(cmd, args, { stdio: "inherit", shell: process.platform === "win32", env: { ...process.env, ...env } });

const deployed = run("vercel", ["--prod", "--yes"]);
if (deployed.status !== 0) process.exit(deployed.status ?? 1);

console.log(`Smoke check against ${LIVE_URL} ...`);
const smoke = run("npm", ["run", "smoke"], { BASE_URL: LIVE_URL });
process.exit(smoke.status ?? 1);
