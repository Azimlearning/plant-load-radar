# Plan — L8 fixes from the full review (2026-12-01)

> Source: the comprehensive review run on 2026-12-01 (findings P1 #1-3, P2 #4-5 and #7, P3 #8). The user chose all four groups. Order and exit criteria only (D-11).

## Items, in order
1. **Dev-only advisories.** `npm audit fix` (no `--force`) for the 8 dev-toolchain findings (one critical: `cross-spawn`, command injection on Windows).
   - Exit: `npm audit` reports 0; production dependencies unchanged; tests, lint and build green.
2. **Security headers** in `next.config.ts` for every route: `X-Frame-Options: DENY` with `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` denying camera, microphone and location. No full CSP (Next.js inline scripts would need nonces; not worth it for a demo).
   - Exit: the headers are on a served page (checked with `curl -I` locally and on the hosted site); e2e green.
3. **Safe deploys.** An allowlist `.vercelignore` (only what the build needs), and `npm run deploy`: refuses to deploy with uncommitted changes to tracked files, then deploys to production and runs the hosted smoke.
   - Exit: a preview deploy builds from the allowlist; the production deploy goes through the script.
4. **CI.** A GitHub Actions workflow on push and pull request: install, unit tests, lint, typecheck, literals, build, then the Playwright suite. No secrets.
   - Exit: the workflow file is valid YAML and mirrors the local gate. It runs for the first time on the next push (cannot be run from here).
5. **Replay-mode wiring test.** A labelled, scripted replay fixture (not model output) and a Playwright project with a second server in `PLR_LLM_MODE=replay`, so `/ask` and `/decisions` are exercised with the model layer on, offline. A unit test fails if the fixture no longer matches the current prompts and drafts.
   - Exit: the replay e2e passes; the staleness test passes and fails when a prompt changes.
6. **Docs and a layering nit.** `CLAUDE.md`, `.claude/memory/preflight.md`, `STATUS.md` and `README.md` brought in line with the code; the route list and `NavCounts` type move to `src/data/routes.ts`, so `src/ledger` no longer imports from `src/app`.
   - Exit: no statement in those files contradicts the code; typecheck green.

## Out of scope
A full CSP, a global (cross-instance) model spend cap, Vercel Git integration (an account setting the user can switch on), running the model live (L1).
