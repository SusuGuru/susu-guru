import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { unzipSync } from "fflate";
import { Document, Packer, Paragraph } from "docx";
import { blank } from "../lib/model";

test("Career Vault on mobile: imports, tailoring, privacy, Word and version history", async ({
  browser,
}) => {
  const baseURL = process.env.APP_ORIGIN!;
  if (new URL(baseURL).hostname !== "localhost")
    throw Error("Use the local test database");
  const context = await browser.newContext({
    baseURL,
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    acceptDownloads: true,
  });
  const page = await context.newPage();
  const request = context.request;
  const password = randomUUID();
  const post = async (data: object, photo = false) => {
    const result = await request.post("/api", {
      headers: { origin: baseURL },
      multipart: {
        data: JSON.stringify(data),
        ...(photo
          ? {
              file: {
                name: "example.png",
                mimeType: "image/png",
                buffer: readFileSync("public/icon-180.png"),
              },
            }
          : {}),
      },
    });
    expect(result.status()).toBe(200);
    return result.json();
  };
  const button = (name: string | RegExp) =>
    page.getByRole("button", { name, exact: typeof name === "string" });
  const paper = page.locator(".careerPaper");
  const fit = async () =>
    expect(
      await page.evaluate(() =>
        [
          document.documentElement,
          ...document.querySelectorAll("dialog,.careerPaper"),
        ].every((e) => e.scrollWidth <= e.clientWidth + 2),
      ),
    ).toBe(true);
  const open = async () => {
    await button("Open menu").tap();
    await page.locator("nav").getByText("Career", { exact: true }).tap();
  };
  try {
    await post({
      action: "register",
      email: randomUUID() + "@example.invalid",
      password,
      code: process.env.INVITE_CODE,
    });
    await post({ ...blank, name: "Casey", action: "profile" });
    const base = {
      action: "save",
      date: "2025-01-01",
      status: "To do",
      priority: "Normal",
      parentId: null,
      pillarId: null,
      progress: 0,
      deadline: "",
      time: "",
      body: "Private note",
      tags: "",
      area: "Career",
    };
    await post({
      ...base,
      title: "Analyst",
      kind: "Work experience",
      details: { Organisation: "Studio", Achievements: "Created SQL reports" },
    });
    await post(
      {
        ...base,
        title: "Annual report",
        kind: "Portfolio project",
        details: { Technologies: "SQL", Results: "Reviewed by finance" },
      },
      true,
    );
    await post({
      ...base,
      title: "Referee",
      kind: "Reference",
      details: { "Contact information": "private@example.invalid" },
    });
    await page.goto("/");
    await open();
    await fit();
    await button("Add to vault").tap();
    await button("Existing CV").tap();
    const docx = await Packer.toBuffer(
      new Document({
        sections: [
          {
            children: ["Skills", "SQL, Excel", "Education", "Design"].map(
              (t) => new Paragraph(t),
            ),
          },
        ],
      }),
    );
    await page
      .getByLabel(/Import text from/)
      .setInputFiles({
        name: "Resume.docx",
        mimeType:
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        buffer: docx,
      });
    await expect(page.getByLabel("Skills", { exact: true })).toHaveValue(
      "SQL, Excel",
      { timeout: 20000 },
    );
    await button("Save existing cv").tap();
    await expect(page.locator("dialog")).toHaveCount(0);
    await button("Generate document").tap();
    await page.getByLabel("Target job title").fill("Data analyst");
    const pdfPage = await context.newPage();
    await pdfPage.setContent("<p>SQL and Python</p>");
    const buffer = await pdfPage.pdf();
    await pdfPage.close();
    await page
      .getByLabel("Read a job description")
      .setInputFiles({ name: "role.pdf", mimeType: "application/pdf", buffer });
    await expect(
      page.getByRole("textbox", { name: "Job description", exact: true }),
    ).toHaveValue(/SQL and Python/, { timeout: 30000 });
    await expect(page.locator(".advice")).toContainText("Python");
    await button(/Generate CV ·/).tap();
    await expect(paper).toContainText("Created SQL reports");
    await expect(paper).not.toContainText(
      /Python|Private note|private@example/,
    );
    await fit();
    await button("Editorial").tap();
    await page.getByLabel("Version name").fill("Analyst one");
    await button("Save version").tap();
    await expect(page.locator("dialog")).toHaveCount(0);
    await button(/Documents ·/).tap();
    await page.locator(".vaultRow").filter({ hasText: "Analyst one" }).tap();
    await button("Edit draft").tap();
    await page.getByLabel("Version name").fill("Analyst two");
    await page.getByLabel("Section text").first().fill("Edited for the role");
    await button("Preview").first().tap();
    await button("Save new version").tap();
    await expect(page.locator("dialog")).toHaveCount(0);
    await page.reload();
    await open();
    await button(/Documents ·/).tap();
    await page.locator(".vaultRow").filter({ hasText: "Analyst two" }).tap();
    await expect(paper).toContainText("Edited for the role");
    await page
      .locator("dialog .vaultRow")
      .filter({ hasText: "Analyst one" })
      .tap();
    await expect(paper).not.toContainText("Edited for the role");
    await button("Close").tap();
    await button("Generate document").tap();
    await page.getByLabel("Document type").selectOption("Portfolio");
    await page.getByLabel("example.png").check();
    await button(/Generate Portfolio ·/).tap();
    await expect(paper.locator("img")).toBeVisible();
    await fit();
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      button("Word (.docx)").tap(),
    ]);
    const zip = unzipSync(readFileSync(await download.path()));
    expect(
      Object.keys(zip).some(
        (k) => k.startsWith("word/media/") && zip[k].length > 0,
      ),
    ).toBeTruthy();
    expect(new TextDecoder().decode(zip["word/document.xml"])).toContain(
      "Annual report",
    );
    await page.emulateMedia({ media: "print" });
    await expect(paper).toBeVisible();
    await expect(page.locator(".studioTop")).toBeHidden();
    expect((await page.pdf()).length).toBeGreaterThan(2000);
    await page.emulateMedia({ media: "screen" });
    await button("Close").tap();
    await button("Generate document").tap();
    await page.getByLabel("Document type").selectOption("Cover letter");
    await page.getByLabel("Company", { exact: true }).fill("Fieldworks");
    await page.getByLabel("Target job title").fill("Analyst");
    await button(/Generate Cover letter ·/).tap();
    await expect(paper).toContainText("Analyst position at Fieldworks");
    await expect(paper).toContainText("Created SQL reports");
  } finally {
    await post({ action: "erase", password });
    await context.close();
  }
});
