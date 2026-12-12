import EmbeddedPostgres from "embedded-postgres";
import { existsSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { resolve } from "node:path";
mkdirSync(".local", { recursive: true });
const secret = () => randomBytes(24).toString("hex");
if (!existsSync(".local/password"))
  writeFileSync(".local/password", secret(), { mode: 0o600 });
const password = readFileSync(".local/password", "utf8");
const databaseDir = resolve(".local/db");
const pg = new EmbeddedPostgres({
  databaseDir,
  user: "postgres",
  password,
  port: 55438,
  persistent: true,
  autoRehydrateSymlinks: true,
  initdbFlags: ["--auth=scram-sha-256", "--encoding=UTF8", "--locale=C"],
  postgresFlags: ["-h", "127.0.0.1"],
});
if (!existsSync(databaseDir + "/PG_VERSION")) await pg.initialise();
await pg.start();
if (!existsSync(".env"))
  writeFileSync(
    ".env",
    'DATABASE_URL="postgresql://postgres:' +
      password +
      '@127.0.0.1:55438/postgres"\nINVITE_CODE="' +
      secret() +
      '"\nAPP_ORIGIN="http://localhost:3000"\n',
    { mode: 0o600 },
  );
console.log(
  "Local PostgreSQL ready on 55438. Use the code in .env to register.",
);
process.on("SIGINT", async () => {
  await pg.stop();
  process.exit();
});
