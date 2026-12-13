# Career Vault · 13 December 2026

Tested the production build on Windows against an isolated local PostgreSQL cluster. Next.js compilation, strict TypeScript, ESLint, five unit tests and six Playwright scenarios passed. The production dependency audit reported zero known findings. No schema changes or external AI credentials were required.

The new Chromium phone scenario imported a Word CV, parsed a PDF vacancy, checked matched and missing skills, excluded private notes and references, generated and edited a CV, saved two versions and reopened the original after reload. It checked an exported DOCX for a portfolio image and project text, printed a portfolio to PDF and verified the employer and work evidence in the cover letter. Unit assertions cover all five formats, including professional bio and LinkedIn. The general WebKit and Chromium regressions, API isolation and large export checks passed separately. The two early Career Vault test failures were ambiguous selectors for the vacancy and Preview controls. Both were corrected and rerun.

The browser tests used localhost port 3155 in a separate copy. Use only a disposable database for automated tests. Physical iPhone testing, complex or scanned CV layouts, external applicant tracking systems and rendering in desktop Word were not tested. Generated text uses saved facts, templates and keyword matches. A user should review every document before sharing it.

# Deployment preflight · 12 December 2026

This release was tested locally on Windows, not hosted. The running installation and the database on port 55438 were left in place. The audit initially found zero users, entries and uploaded files in that database. Recheck before cutover. No remote repository or live cloud credentials were configured.

## Results on the deployment candidate

- Clean npm ci, Prisma generation, TypeScript, ESLint, four unit tests and the optimized Next.js build passed. The original npm audit --omit=dev listed five high findings. The revised lockfile uses Sharp 0.35.6 and scoped Prisma configuration overrides for deepmerge-ts 8.0.0 and effect 3.22.1. The repeat production dependency audit reported zero findings. Recheck these overrides before updating Prisma. The build warned about multiple lockfiles in the nested test location. The release contains just one.
- The initial SQL migration applied to an isolated empty PostgreSQL cluster on port 55439. Migration status reported current and the schema diff was empty. The existing local migration checksum matched. The updated Prisma toolchain also reported current. No production database operations were attempted.
- A local TLS reverse proxy used a temporary self-signed certificate on localhost:3443. Test-only browser contexts accepted this certificate and Chromium trusted its specific key for service workers. Test changes to local hostnames and certificate trust are excluded from the package.
- The HTTPS API test, Chromium responsive and offline test, phone workflows and new upload/export/security test passed. WebKit initially crashed during resource pressure and later exceeded the five-second header wait. A separate repeat with a 30-second assertion allowance passed. All five scenarios passed across these runs, not in one uninterrupted run. An earlier concurrent export test ran out of memory before execution and passed when run sequentially.
- Verified HTTP-only Secure host cookie flags, logout clearing, origin rejection, persistence, access isolation, every catalog type, journal reload, mobile layouts, calendar, habit, project, contribution and CV print flows. A 3,499,999-byte synthetic attachment survived both download and a streamed JSON export larger than 4.5 MB with exact byte equality. The real Vercel response path still needs a staging check.
- Scanned 80 candidate source, public and generated files for known local credential values, owner names and common secret patterns. No matches. Anonymous API and export requests returned 401 and private, no-store. This is a targeted check rather than a guarantee. The release excludes database files, environment values, certificates, build caches and browser results.
- The Vercel configuration check rejected the local settings and accepted a syntactically valid sample without connecting to it. It does not verify DNS, TLS, privileges or connectivity. The hosted database pool, Vercel Linux runtime, HTTPS domain, physical Safari installation and real device safe areas require a staging deployment and device test. See [DEPLOYMENT.md](DEPLOYMENT.md).

The earlier local baseline follows. The additional deployment.spec.ts test also runs with the normal localhost setup and checks Secure flags when run through HTTPS.

# SusuGuru verification · 12 December 2026

Local Windows run using Node 22.15.1, npm, Next.js 16.5.2 (Webpack), Prisma 6.19.3, PostgreSQL on 127.0.0.1 and Playwright. The test database was initialized on a separate volume due to limited space on the system drive. Test accounts use randomly generated addresses and passwords and the tests request account deletion at teardown.

## Reproduce

1. Complete the local setup in README.md using a dedicated database and a fresh invitation secret. Keep .env local.
2. Run `npx prisma migrate deploy` on the new database and `npx prisma migrate status`.
3. Run `npm run typecheck`, `npm run lint`, `npm test` and `npm run build`.
4. Start `npm start -- -H 127.0.0.1`. In a second terminal run `npx playwright install webkit chromium` followed by `npm run e2e`. The suite expects http://localhost:3000 and reads INVITE_CODE from .env. Never point it at production.

## Results

| Check | Result | Observed coverage |
| --- | --- | --- |
| Migration | Pass | Initial SQL applied to an empty PostgreSQL cluster. Prisma reported up to date on the next status check. |
| TypeScript | Pass | Strict check of application and tests. |
| ESLint | Pass | App, components, library and tests. |
| Production | Pass | Next production compile, route generation and local server startup. |
| Unit tests | 4 passed | Exact decimal addition and currency separation, negative net formatting, savings cap, linked goal progress, selected weekdays, missed occurrences, streaks, weekly and monthly rates, manifest fields and actual icon dimensions. |
| API | Pass | Registration, invalid invite and password, sign-in/out, user-owned profile and ten pillars, all catalog types created and exported, journal update, persisted reads after sign-in, file access and deletion, cross-user reads/writes/links denied, account erasure. |
| WebKit and Chromium | Pass | Touch input, registration and onboarding, chart visibility, journal save and Markdown after reload, navigation, calendar table and day/week/month views, event form and overflow checks. Phone 390×844 and 844×390, tablet 768×1024, desktop 1440×960. |
| Chromium service worker | Pass | Cache contained only /offline.html and an offline reload showed the public fallback. |
| Additional Chromium phone flow | Pass | Habit completion, Kanban move, linked savings and CV print rendering to PDF. |

The first browser run observed the page before session restoration and before the chart had resized. Tests now wait for the header and verify settled widths. Visual review also identified a wrapped percentage and a retained scroll position after onboarding. Both were corrected.

## Remaining checks before real use

- These were browser-engine simulations. Actual iOS Safari, Android Chrome, Home Screen installation, device safe-area insets, camera uploads, OS print sheets, software keyboards and rotation on physical hardware remain unverified. CSS includes viewport-fit and safe-area insets. Use the README installation steps and verify on the target phones.
- No production hosting, DNS, managed database, provider backups or HTTPS cookie round trip were exercised. No third-party penetration test, malware scan, high-load test or complete accessibility audit was performed.
- Record types share a configurable editor and relational storage. Creating every type at the API layer does not prove every field combination or workflow. Test the intended CV layout, long documents, historical reviews and a representative export before trusting the app with important records.
- Test the production origin, invitation shutdown, recovery from a backup, logout, ownership checks and user deletion on a staging copy before storing sensitive information. Keep the invitation secret private.

