# SusuGuru · Becoming Her

Know yourself. Build yourself. Become yourself.

A private, invitation-only Next.js App Router application. One responsive shell contains the 15 workspaces. React Hook Form handles sign-in, server-side Zod schemas validate requests, Prisma targets PostgreSQL and Tailwind v4 uses CSS configuration in app/globals.css. The Button follows the shadcn/ui Slot and class-variance-authority pattern. Outfit is self-hosted. Recharts and React DayPicker render activity and calendar views.

## Local setup

Use Node 22.15 or a newer supported Node 22 release, npm and Git. Work on a volume with space for the npm cache, dependencies, Next build and test browsers.

1. Run `npm ci`.
2. For a local development PostgreSQL cluster, run `npm run db` in a dedicated terminal. Leave it running. The helper creates a persistent .local/db, a password and, only if missing, a .env with a random invitation code. It listens on 127.0.0.1 port 55438. The embedded package is development-only. For an existing PostgreSQL service skip the helper, copy .env.example to .env and set DATABASE_URL, APP_ORIGIN and INVITE_CODE yourself. Never commit .env or .local.
3. In another terminal run `npx prisma migrate deploy`, then `npm run dev -- -H 127.0.0.1`. Open [localhost](http://localhost:3000) using this exact hostname to match APP_ORIGIN.
4. Select **I have an invitation**, enter your own email, a unique password of 12–160 characters and the value of INVITE_CODE. Use a password manager. Set your full name, optional photo, preferred name, currency, time zone and transformation dates. No user or private records are seeded.
5. For a production-mode rehearsal, stop the dev server, run `npm run build`, then `npm start -- -H 127.0.0.1`. To restart a stopped local installation use the same working directory, start the database again and run the server. Back up the database before changing versions.

## Using the workspace

- Use Quick add anywhere or New entry in a workspace. Select the type to reveal additional fields. Open a saved card to edit, delete, add steps, see history and view attachments. Search matches writing, fields, dates, tags and titles across the account.
- In Becoming Her choose a pillar and create a Pillar vision. Add habits, goals, tasks or reviews. Use the pillar selector elsewhere to associate work with the programme. The timeline percentage measures elapsed days. It does not score your worth.
- Goal, course and project progress averages linked tasks, milestones, modules or lessons when present. Leaf records use manual progress. In Projects switch to Kanban and use the status selector to move a card. Habit streaks skip unscheduled days and allow today to remain open. Calendar lets you mark historical scheduled dates and edit dates or times to reschedule. In-app reminders appear on the bell for overdue items and the next seven days.
- In Education open a course and attach modules, lessons and certificates. In Career create a separate CV record per version, fill its sections and choose Print / Save PDF. Select Save as PDF in the browser print dialog. Portfolio projects accept images, documents and links.
- Finance summaries use the current month and selected currency. Changing currency does not convert existing records. Link contributions to a savings goal in the same currency. Budget matching uses the exact category, or all expenses for a blank category. Enter positive amounts with a decimal point and at most two decimal places.
- Journal entries render Markdown after saving. Wait for Saved before leaving. Entries are private to the account. Settings offers JSON export including base64 attachments and permanent account deletion with password confirmation. Protect downloaded exports. No external AI calls run. lib/intelligence.ts defines an optional server-side provider contract.

## Career Vault

Open **Career → Add to vault**. Start with a professional profile for your headline, biography, contact details and skills. Add work experience, internships, volunteering, awards, technical and soft skills, references and projects. Under Work experience use the Date field for the start date. Describe results in your own words. Attach screenshots to projects and work samples. Education, personal growth skills, archive achievements and projects already saved elsewhere are available without re-entry.

Choose **Existing CV** to import selectable text from PDF, DOCX or TXT. Common English section headings populate editable fields. Review detected fields and move unmatched material from notes before saving. The importer runs locally, supports up to 3.5 MB and 30 PDF pages and does not perform OCR. For scanned or complex documents paste the relevant text. Use attachments to retain an original PDF. A DOCX import retains extracted text, not the binary document.

1. Choose **Generate document** and select CV, Portfolio, Cover letter, Professional bio or LinkedIn profile.
2. Enter the role and employer. Paste or import the vacancy. Supply any additional skills you want checked. Matching uses keyword overlap and a skills dictionary on the device. This is guidance, not a hiring prediction or an external AI service. A missing term may be a synonym or an unrecorded skill. Add it only if true.
3. Review the selected sources. Previous CVs, references, notes and photos are opt-in. For a portfolio select individual screenshots. For a letter include the recipient and a sentence about your interest. A role title can appear as a target. It is never treated as a job you held.
4. Generate and review the preview. Choose Classic, Editorial or Minimal. Edit, reorder, add or remove sections. Check all facts before sharing. Use Word for an editable DOCX, Print / Save PDF for the browser print sheet or Copy text for LinkedIn. Disable browser print headers and footers if desired.
5. Choose **Save version** before closing. Reopen it under Documents, edit and save a new version. Versions preserve text and link to the original photos. Deleting a source photo removes access from past versions, so download copies before deleting source images. Unsaved drafts and job descriptions are not retained. Each saved document is limited to 40,000 serialized characters.

Career Vault uses the existing private Entry and UploadedFile tables. No new migration, external service or AI key is needed. Use the updated lockfile with npm ci and rebuild the application. Never run browser tests against your personal database.

## GitHub, managed PostgreSQL and Vercel

**Read [the deployment checklist](DEPLOYMENT.md) first.** Use a new random invitation code of at least 32 characters. The Vercel build validates the public HTTPS origin and PostgreSQL TLS settings.

1. Create a private GitHub repository. Review `git status --short` and ensure secrets, local database files and test output are ignored. Commit the source including package-lock.json and prisma/migrations, then push to the private remote. Keep the application root at the repository root.
2. Create a managed PostgreSQL database with TLS, backups and a dedicated application role. Keep production and previews on separate databases. Obtain a direct migration connection with DDL permissions and a runtime URL suitable for serverless connection pooling. Use the provider’s Prisma-compatible TLS and pool settings.
3. From a trusted checkout with dependencies installed, set DATABASE_URL in that terminal to the **direct** migration connection. Back up existing data. Run `npx prisma migrate status`, review pending SQL, then `npx prisma migrate deploy` and verify status again. Release schema changes before dependent application versions. Never use migrate reset or db push on production.
4. Import the GitHub repository into Vercel, choose Next.js and Node 22, use npm ci and npm run build. Set server-side environment variables in project settings. DATABASE_URL is the managed runtime connection. APP_ORIGIN must exactly equal the canonical HTTPS origin without a trailing slash. INVITE_CODE should be a long random secret generated with a password manager. Do not prefix any of these with NEXT_PUBLIC_. If the final hostname is assigned on first deployment update APP_ORIGIN and redeploy.
5. Deploy, inspect the build log and open the assigned HTTPS URL. Verify registration, logout, login, saving, file access and export on a disposable account. Register the intended owner, then clear INVITE_CODE and redeploy to close registration. The invitation code is reusable while enabled. Preview deployments require their own origin and isolated secrets.
6. Before relying on the service for sensitive information, enable provider access controls, rate limiting, database encryption and restore testing. Review the limitations and device checklist in TESTING.md.

## How to get SusuGuru on an iPhone

1. Deploy to Vercel following the steps above.
2. Copy the production HTTPS application URL.
3. Open that URL in Safari on the iPhone.
4. Tap **Share**.
5. Select **Add to Home Screen**.
6. Confirm **SusuGuru**, enable Open as Web App if offered, then tap **Add**.
7. Open SusuGuru from the Home Screen.
8. Sign in and begin testing. Create an entry, close and reopen the app, and verify the saved entry. Check both orientations, keyboard clearance and the safe areas.

On Android, visit the HTTPS URL in Chrome and use Install app or Add to Home screen. The service worker is network-first for page navigations and only stores the public offline fallback. Authentication, reading and writing require a connection. A phone cannot reach a computer's localhost URL.

## Security and operations

Passwords use salted scrypt. Random session tokens are stored as SHA-256 digests and expire after seven days. Cookies are HTTP-only, SameSite Lax and Secure on HTTPS. Mutations enforce the configured Origin. The login limiter is per email. All private queries require a session and ownership filters. PostgreSQL cascades delete account data and files. Shared Entry rows cover dated domain records with kind-specific JSON writing fields. Separate tables hold profile, programme, pillars, habit schedules, logs, monetary values, progress revisions, reminders and private file bytes.

PDF, PNG, WebP and JPEG uploads are signature checked and limited to 3.5 MB per save. This is intended for a small private library. No malware scanning, password recovery, MFA, automated backups, push notifications or background sync are included. Monitor database and response sizes. Before large-scale use implement pagination and streaming exports or private object storage. The client reads all account metadata after saves. The API streams JSON and exports attachments one at a time.

See [testing report](TESTING.md) for commands and coverage.

