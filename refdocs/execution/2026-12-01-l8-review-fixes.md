# Execution — L8 fixes from the full review

> Plan: `refdocs/plans/2026-12-01-l8-review-fixes.md`. Each step ends with the local gate green. Deviations below.

1. `npm audit fix` (dev toolchain only; production dependency list compared before and after: identical).
2. `next.config.ts` `headers()`: `X-Frame-Options`, `frame-ancestors 'none'`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`.
3. `.vercelignore` (allowlist: `src`, `data`, `package.json`, `package-lock.json`, `next.config.ts`, `tsconfig.json`, `eslint.config.mjs`); `scripts/deploy.mjs` and `npm run deploy`.
4. `.github/workflows/ci.yml`.
5. `questionInput` and `writerInput` exported so fixture keys match the app's requests; `src/llm/replay-fixture.ts` (builder; in `src` so the production type check, which sees only the uploaded allowlist, can resolve the test that imports it), `scripts/make-replay-fixture.ts` (`npm run replay:fixture`, `--check`), `e2e/fixtures/replay-recordings.json`, `src/llm/replay-fixture.test.ts` (staleness and guard checks), `e2e/replay.spec.ts`, and a second Playwright web server on port 3113 in replay mode.
6. `src/data/routes.ts` (page list, `PageHref`, `NavCounts`); `shell.tsx` types its navigation against it; `nav-session.ts` imports from it. `CLAUDE.md`, `preflight.md`, `STATUS.md`, `README.md` updated.

## Status and deviations
All six done and verified locally (changelog Verified line). Deviations and limits:

- **CI is written but not run:** it runs on the first push to GitHub, which needs the user's go-ahead. It may show Linux-only differences.
- **The allowlist is verified by a preview deploy, not by listing the upload:** the Vercel CLI does not print the uploaded files; a preview build from the allowlist succeeding shows nothing the build needs is missing. The upload shrank to 313 KB.
- **The first preview deploy failed, as it should have:** the production build type-checks `src`, and the new replay test imported its fixture builder from `e2e/`, which the allowlist does not upload (`TS2307 Cannot find module '../../e2e/replay-fixture'`). Local builds and CI could not catch it (both have `e2e/`). Fixed by moving the builder to `src/llm/replay-fixture.ts`, and made mechanical with `src/layering.test.ts`: nothing in `src` may import from outside `src`; `src/core` imports only itself; only `src/app` imports `src/app`.
- The fixture lives in `e2e/fixtures/`, not `data/`: it is a test fixture the app never loads outside the replay test server, so it has no manifest row; it labels itself as a scripted stand-in, not model output.
