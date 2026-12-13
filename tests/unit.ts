import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import sharp from "sharp";
import { compose, eligible, matchJob } from "../lib/career";
import { parseCV } from "../lib/career-files";
import { documentSchema, formats } from "../lib/document-schema";
import { blank } from "../lib/model";
import { money, total, stats, progress, due, type Row } from "../lib/model";
const row = (data: Partial<Row>) => data as Row;
test("Career Vault selects relevant evidence, excludes private notes and never fills gaps", () => {
  const role = row({
    id: "a",
    area: "Career",
    kind: "Work experience",
    title: "Analyst",
    date: "2025-01-01",
    body: "Private salary",
    details: { Organisation: "Studio", Achievements: "Built SQL reports" },
    files: [],
  });
  const skill = row({
    ...role,
    id: "b",
    title: "French",
    kind: "Soft skill",
    details: {},
  });
  assert.ok(eligible(role));
  assert.ok(
    !eligible(row({ ...role, area: "Journal", kind: "Daily journal" })),
  );
  const { ranked, gaps } = matchJob(
    [skill, role],
    "Data Analyst",
    "SQL and Python",
    "Power BI",
  );
  assert.equal(ranked[0].r.id, "a");
  assert.deepEqual(gaps, ["Python", "Power BI"]);
  const target = {
    role: "Analyst",
    company: "Example",
    recipient: "Hiring team",
    motivation: "",
  };
  for (const format of formats) {
    const d = compose(
      format,
      [role],
      { ...blank, name: "Test" },
      target,
      [],
      [],
    );
    assert.ok(documentSchema.safeParse(d).success);
    const text = JSON.stringify(d.sections);
    assert.match(text, /Built SQL reports/);
    assert.doesNotMatch(text, /Private salary|Python|Power BI|French/);
  }
  assert.deepEqual(
    parseCV("Skills: SQL\nExperience\nBuilt reports\nReferences\nDo not use"),
    { Skills: "SQL", "Work experience": "Built reports" },
  );
});
const cash = (amount: string, kind = "Contribution", currency = "GHS") =>
  row({ kind, parentId: "s", finance: { amount, currency } as Row["finance"] });
test("decimal precision, currency boundaries and negative net", () => {
  assert.equal(
    total(
      [cash("0.1"), cash("0.20"), cash("5", "Contribution", "USD")],
      "Contribution",
      "GHS",
    ),
    30n,
  );
  assert.equal(
    money(-10000000000000000001n, "GHS"),
    "GHS -100,000,000,000,000,000.01",
  );
});
test("savings cap and linked goals", () => {
  const goal = { ...cash("10", "Savings goal"), id: "s", parentId: null };
  assert.equal(progress(goal, [cash("2.75")]), 27);
  assert.equal(progress(goal, [cash("12")]), 100);
  assert.equal(
    progress(row({ id: "a" }), [
      row({ id: "b", parentId: "a", kind: "Task", progress: 50 }),
      row({ id: "c", parentId: "a", kind: "Milestone", progress: 100 }),
    ]),
    75,
  );
});
test("habit schedules, missed days, streak and partial week", () => {
  const habit = row({
    date: "2026-12-07",
    habit: {
      weekdays: [1, 3, 5],
      logs: [{ date: "2026-12-09" }, { date: "2026-12-11" }],
    },
  });
  assert.equal(due(habit, "2026-12-12"), false);
  assert.deepEqual(stats(habit, "2026-12-12"), {
    streak: 2,
    week: 67,
    month: 67,
    missed: 1,
  });
});
test("install fields, same-origin start, icon dimensions and offline file", async () => {
  const manifest = JSON.parse(
    readFileSync("public/manifest.webmanifest", "utf8"),
  );
  assert.equal(manifest.name, "SusuGuru");
  assert.equal(manifest.short_name, "SusuGuru");
  assert.equal(manifest.start_url, "/");
  assert.equal(manifest.display, "standalone");
  assert.deepEqual(
    manifest.icons.map((x: { sizes: string }) => x.sizes),
    ["192x192", "512x512"],
  );
  for (const size of [180, 192, 512]) {
    const m = await sharp("public/icon-" + size + ".png").metadata();
    assert.equal(m.width, size);
    assert.equal(m.height, size);
  }
  assert.match(readFileSync("public/offline.html", "utf8"), /offline/);
});
