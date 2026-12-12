# SusuGuru • Vercel release checklist

This is a release candidate. No cloud resources or deployments are created by this checklist. Use the clean source package, never a local runtime or database folder.

## Server settings

| Setting | Production value | Where |
| --- | --- | --- |
| DATABASE_URL | Managed PostgreSQL pooled URL with credentials, database name and sslmode=require. Use the provider's Prisma 6 pool options. | Vercel production secret |
| APP_ORIGIN | Exact canonical public HTTPS origin, e.g. https://your-project.vercel.app with no trailing slash, path or query | Vercel production |
| INVITE_CODE | New random code of at least 32 characters for initial registration. Remove and redeploy after registration. Leave unset if restoring existing accounts. | Vercel production secret, optional after setup |
| DATABASE_URL for migrations | Direct TLS connection with DDL rights, set only in a trusted terminal for the migration command | Temporary operator environment, never client-side |

No separate auth token, mail, AI, file-service or DIRECT_URL variable is used. Do not use NEXT_PUBLIC_ for credentials. Keep preview deployments disabled or isolated with a different database, invitation and origin. A preview must never point to production data. Keep the Vercel hostname stable. A changed origin needs updated settings, a redeploy and a new sign-in.

## Before authorizing deployment

1. Review the source package. Use a private GitHub repository. Exclude .env, .local, exports, test artifacts, certificates and runtime folders. Do not upload the Windows build. Importing a repository into Vercel or pushing to an already connected branch can trigger a deployment. Wait for approval first.
2. Select a managed PostgreSQL service with backups, restore testing and TLS. Use an application role with access only to the application schema and required table operations. Use a separate migration role and grant the runtime role privileges on the created tables. Prefer a pool in the same region as the Vercel function. Start with a small connection limit per instance, e.g. connection_limit=1, and tune with the provider. Use provider-specific transaction pooler options and URL-encode credentials.
3. Decide whether the target is empty or a local-data transfer. Check local counts again immediately before cutover. Migrations create tables only. They do not copy accounts, attachments or journals. For a populated local database pause writes, take an encrypted PostgreSQL backup, test a restore to an isolated empty target, verify row counts and attachment hashes, invalidate copied sessions on the target and test sign-in. Keep the original database intact. Check source and target PostgreSQL version compatibility before a restore. A JSON export is not a database backup. Never merge a restore into a populated target without a separate reviewed plan.
4. For a fresh target verify the host and database name privately, run npm ci, then set DATABASE_URL to the direct URL in a trusted terminal. Run npx prisma migrate status. A pending initial migration is expected on an empty target. Review prisma/migrations/20261212000000_init/migration.sql. After authorization run npx prisma migrate deploy, then npx prisma migrate status. Compare with npx prisma migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel prisma/schema.prisma --exit-code. Stop on drift or unexpected existing tables. Never run reset, db push, or a destructive restore. Remove the direct credential from the terminal afterward.
5. Configure Vercel for Next.js, repository root, Node 22.x. Set production variables before the first build. vercel.json selects npm ci and checks configuration before npm run build. No migrations run during installation, startup or build. The checker validates syntax only. It deliberately rejects loopback and insecure URLs on Vercel. For a private local syntax check with deployment settings in the process environment use node scripts/check-deployment.mjs. The normal local build remains independent.
6. Keep deployment logs private. Set rate limits on /api at the hosting layer and monitor errors. Confirm production HTTPS and its certificate. Verify sign-in, cookie expiry and logout, save and reload, uploads and downloads, export and account isolation on a disposable staging account. Keep the invitation disabled after owner setup and restrict access to old deployments with earlier settings. Roll back code only to a version compatible with the current schema. Keep backups and a tested restore procedure.
7. On iPhone open the canonical HTTPS URL in Safari, tap Share, Add to Home Screen, confirm SusuGuru and Open as Web App if offered, and tap Add. Launch from the Home Screen, sign in, save a journal entry and reopen it. Test portrait, landscape, the keyboard, file selection, offline fallback, reconnection and logout. A standalone session may require its own sign-in.

## Storage and privacy

PostgreSQL stores all private state, including file bytes. Only the local development helper uses .local/db and .local/password. No writable Vercel filesystem or object-storage bucket is required. Uploads accept JPEG, PNG, WebP and PDF with 3.5 MB combined per save and a 4.1 MB request guard. Convert large iPhone photos or HEIC files before upload. The API streams JSON and base64 exports. Metadata is still read in memory, so monitor large accounts, function timeouts and backup growth. Use private managed object storage with authorized downloads if the library outgrows PostgreSQL. Files are signature checked, not virus scanned.

The public shell and offline page contain no account records. The service worker caches only the offline page. The API requires session ownership and returns private, no-store. Passwords use scrypt, session digests expire after seven days, and HTTPS cookies use the __Host- prefix. Keep exports private. Browser tests and dependency scans do not substitute for an independent security review.

References: [Vercel function limits](https://vercel.com/docs/functions/limitations), [Prisma on Vercel](https://www.prisma.io/docs/orm/prisma-client/deployment/serverless/deploy-to-vercel).
