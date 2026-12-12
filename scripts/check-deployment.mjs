// This gate checks configuration only. It does not access or change a database.
import { loadEnvFile } from "node:process";
if (process.argv.includes("--local-file")) loadEnvFile();
const { APP_ORIGIN, DATABASE_URL, INVITE_CODE } = process.env;
const errors = [];
try {
  const origin = new URL(APP_ORIGIN);
  if (origin.protocol !== "https:" || origin.origin !== APP_ORIGIN ||
    /^(localhost|127\.|\[::1\])/.test(origin.hostname)) throw Error();
} catch {
  errors.push("APP_ORIGIN must be the exact public HTTPS origin without a path or trailing slash.");
}
try {
  const db = new URL(DATABASE_URL);
  if (!["postgresql:", "postgres:"].includes(db.protocol) ||
      !db.username || !db.password || db.pathname.length < 2 ||
      /^(localhost|127\.|\[::1\]|host$)/i.test(db.hostname) ||
      db.searchParams.get("sslmode") !== "require" ||
      db.searchParams.get("sslaccept") === "accept_invalid_certs") throw Error();
} catch {
  errors.push("Use an authenticated managed PostgreSQL DATABASE_URL with sslmode=require.");
}
if (INVITE_CODE && (INVITE_CODE.trim().length < 32 || INVITE_CODE !== INVITE_CODE.trim()))
  errors.push("Remove INVITE_CODE to disable registration or use a fresh random code of at least 32 characters.");
for (const key of ["DATABASE_URL", "INVITE_CODE", "DIRECT_URL"])
  if (process.env["NEXT_PUBLIC_" + key]) errors.push("Remove NEXT_PUBLIC_" + key + ".");
if (errors.length) {
  console.error(errors.join("\n"));
  process.exitCode = 1;
} else console.log("Deployment settings passed syntax checks. Database connectivity still requires verification.");
