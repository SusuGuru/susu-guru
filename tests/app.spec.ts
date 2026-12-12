import {
  test,
  expect,
  request,
  type APIRequestContext,
  webkit,
  chromium,
} from "@playwright/test";
import { randomUUID } from "node:crypto";
import { blank, areas, kinds, type Data } from "../lib/model";
const baseURL = "http://localhost:3000",
  password = randomUUID();
const user = () => ({
  email: randomUUID() + "@example.invalid",
  password,
  code: process.env.INVITE_CODE,
});
const post = (client: APIRequestContext, data: object, upload = false) =>
  client.post("/api", {
    headers: { origin: baseURL },
    multipart: {
      data: JSON.stringify(data),
      ...(upload
        ? {
            file: {
              name: "note.pdf",
              mimeType: "application/pdf",
              buffer: Buffer.from("%PDF-1.5 test"),
            },
          }
        : {}),
    },
  });
const profile = { ...blank, name: "Test User", action: "profile" };
const save = {
  action: "save",
  kind: "Daily journal",
  area: "Journal",
  title: "Test entry",
  body: "**Private**",
  tags: "test",
  date: "2026-12-01",
  time: "",
  deadline: "",
  priority: "Normal",
  status: "To do",
  progress: 0,
  details: {},
  parentId: null,
  pillarId: null,
};
test("sessions, all record types, attachments, isolation, persistence and erasure", async () => {
  const a = await request.newContext({ baseURL }),
    b = await request.newContext({ baseURL }),
    u = user();
  try {
    expect((await a.get("/api")).status()).toBe(401);
    expect(
      (await post(a, { action: "register", ...u, code: "invalid" })).status(),
    ).toBe(403);
    for (const client of [a, b]) {
      expect(
        (
          await post(client, {
            action: "register",
            ...(client === a ? u : user()),
          })
        ).status(),
      ).toBe(200);
      expect((await post(client, profile)).ok()).toBeTruthy();
    }
    const { id } = await (await post(a, save, true)).json();
    expect(id).toBeTruthy();
    expect(
      (await post(a, { ...save, id, title: "Updated" })).ok(),
    ).toBeTruthy();
    await post(a, { action: "logout" });
    expect((await a.get("/api")).status()).toBe(401);
    expect(
      (
        await post(a, { action: "login", ...u, password: randomUUID() })
      ).status(),
    ).toBe(403);
    expect((await post(a, { action: "login", ...u })).status()).toBe(200);
    const data: Data = await (await a.get("/api")).json();
    expect(data.rows[0].title).toBe("Updated");
    expect(data.pillars).toHaveLength(10);
    const file = "/api?file=" + data.rows[0].files[0].id;
    expect((await a.get(file)).ok()).toBeTruthy();
    expect((await b.get(file)).status()).toBe(404);
    expect((await post(b, { ...save, id })).status()).toBe(404);
    expect((await post(b, { ...save, parentId: id })).status()).toBe(404);
    expect((await post(b, { action: "delete", id })).status()).toBe(404);
    expect((await (await b.get("/api")).json()).rows).toHaveLength(0);
    expect((await post(a, { action: "delete", id })).ok()).toBeTruthy();
    expect((await a.get(file)).status()).toBe(404);
    let savings = "";
    for (const [i, types] of kinds.entries())
      for (const kind of types) {
        const res = await post(a, {
          ...save,
          area: areas[i],
          kind,
          days: [0, 1, 2, 3, 4, 5, 6],
          pillarId: data.pillars[0].id,
          status: kind === "Application" ? "Applied" : "To do",
          finance: {
            amount: "100.30",
            category: "Test",
            method: "Cash",
            price: null,
            quantity: null,
          },
          parentId: kind === "Contribution" ? savings : null,
        });
        expect(res.status(), kind + ": " + (await res.text())).toBe(200);
        const entry = (await res.json()).id;
        if (kind === "Savings goal") savings = entry;
        if (kind === "Habit")
          expect(
            (
              await post(a, {
                action: "log",
                id: entry,
                day: "2025-01-01",
                checked: true,
              })
            ).status(),
          ).toBe(400);
      }
    const exported = await (await a.get("/api?export")).json();
    expect(exported.rows).toHaveLength(kinds.flat().length);
  } finally {
    for (const client of [a, b]) {
      await post(client, { action: "erase", password });
      expect((await client.get("/api")).status()).toBe(401);
      await client.dispose();
    }
  }
});
for (const engine of [webkit, chromium])
  test(
    engine.name() + " phone portrait, landscape, tablet and desktop",
    async () => {
      const browser = await engine.launch();
      const context = await browser.newContext({
        baseURL,
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
        deviceScaleFactor: 1,
      });
      const page = await context.newPage(),
        u = user();
      page.setDefaultTimeout(15000);
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const button = (name: string) =>
        page.getByRole("button", { name, exact: true });
      const fits = async () => {
        await expect
          .poll(() =>
            page.evaluate(() =>
              Array.from(
                document.querySelectorAll(
                  "html,dialog,header,main,.card,table",
                ),
              )
                .filter((el) => el.scrollWidth > el.clientWidth + 2)
                .map((el) => [
                  el.tagName,
                  el.className,
                  el.scrollWidth,
                  el.clientWidth,
                ]),
            ),
          )
          .toEqual([]);
      };
      const navigate = async (name: string) => {
        await expect(page.locator("header")).toBeVisible();
        if (await button("Open menu").isVisible())
          await button("Open menu").tap();
        await page
          .locator("nav")
          .getByRole("button", { name, exact: true })
          .tap();
      };
      try {
        await page.goto("/");
        await button("I have an invitation").tap();
        await page.getByLabel("Email address").fill(u.email);
        await page.getByLabel("Password").fill(password);
        await page.getByLabel("Invitation code").fill(u.code!);
        await fits();
        await button("Create account").tap();
        await page.getByLabel("Full name").fill("Test Person");
        await fits();
        await button("Begin my journey").tap();
        await expect(page.getByText("Daily focus")).toBeVisible();
        await expect(page.locator(".chart svg").first()).toBeVisible();
        await fits();
        await page.screenshot({
          path: "test-results/" + engine.name() + "-phone.png",
        });
        await button("Write in journal").tap();
        await page
          .getByLabel("Title", { exact: true })
          .fill("First reflection");
        await page
          .getByLabel("Journal entry", { exact: false })
          .fill("**A small step**");
        await fits();
        await button("Save daily journal").tap();
        await expect(page.locator("dialog")).toHaveCount(0);
        await page.reload();
        await navigate("Journal");
        await page.getByText("First reflection").tap();
        await expect(
          page.locator("strong").getByText("A small step"),
        ).toBeVisible();
        await button("Close").tap();
        await navigate("Calendar");
        await expect(page.locator("table")).toBeVisible();
        await fits();
        await button("Week").tap();
        await fits();
        await button("Day").tap();
        await fits();
        await page.setViewportSize({ width: 844, height: 390 });
        await button("Month").tap();
        await fits();
        await button("Add event").tap();
        await fits();
        await button("Close").tap();
        await navigate("Overview");
        await fits();
        await page.setViewportSize({ width: 768, height: 1024 });
        await fits();
        await page.setViewportSize({ width: 1440, height: 960 });
        await fits();
        await page.screenshot({
          path: "test-results/" + engine.name() + "-desktop.png",
        });
        for (const name of areas) {
          await navigate(name);
          await fits();
        }
        if (engine === chromium) {
          await page.evaluate(async () => {
            await navigator.serviceWorker.ready;
          });
          expect(
            await page.evaluate(async () => {
              const urls = [];
              for (const key of await caches.keys())
                for (const r of await (await caches.open(key)).keys())
                  urls.push(new URL(r.url).pathname);
              return urls;
            }),
          ).toEqual(["/offline.html"]);
          await context.setOffline(true);
          await page.reload();
          await expect(page.getByText(/You’re offline/)).toBeVisible();
          await context.setOffline(false);
        }
        expect(errors).toEqual([]);
      } finally {
        await context.setOffline(false);
        await post(context.request, { action: "erase", password });
        await browser.close();
      }
    },
  );
test("phone habit, project board, contribution and CV print", async ({
  browser,
}) => {
  const context = await browser.newContext({
    baseURL,
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  const client = context.request;
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const navigate = async (name: string) => {
    await button("Open menu").tap();
    await page.locator("nav").getByRole("button", { name, exact: true }).tap();
  };
  try {
    expect(
      (await post(client, { action: "register", ...user() })).ok(),
    ).toBeTruthy();
    await post(client, profile);
    const date = new Date().toISOString().slice(0, 10);
    const add = async (
      area: string,
      kind: string,
      title: string,
      other: object = {},
    ) => {
      const response = await post(client, {
        ...save,
        area,
        kind,
        title,
        date,
        ...other,
      });
      expect(response.ok()).toBeTruthy();
      return (await response.json()).id;
    };
    await add("Goals & Habits", "Habit", "Read", {
      days: [0, 1, 2, 3, 4, 5, 6],
    });
    await add("Projects", "Personal project", "Garden");
    const finance = {
      amount: "100",
      price: null,
      quantity: null,
      category: "",
      method: "",
    };
    const parentId = await add("Finances", "Savings goal", "Reserve", {
      finance,
    });
    await add("Finances", "Contribution", "Transfer", {
      parentId,
      finance: { ...finance, amount: "25" },
    });
    await add("Career", "CV", "First version", {
      details: { Name: "Test Person", Skills: "Writing" },
    });
    await page.goto("/");
    await button("Complete Read").tap();
    await expect(button("Undo Read")).toBeVisible();
    await navigate("Projects");
    await button("Kanban").tap();
    await page.getByLabel("Move Garden").selectOption("Done");
    await expect(page.locator(".board section").last()).toContainText("Garden");
    await navigate("Finances");
    await expect(page.locator("main")).toContainText("25%");
    await navigate("Career");
    await page.getByText("First version").tap();
    await expect(button("Print / Save PDF")).toBeVisible();
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".resume")).toBeVisible();
    await expect(page.locator("header")).toBeHidden();
    expect((await page.pdf()).length).toBeGreaterThan(1000);
  } finally {
    await post(client, { action: "erase", password });
    await context.close();
  }
});
