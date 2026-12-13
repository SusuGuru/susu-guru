import type { CareerDoc } from "./document-schema";

export async function readText(file: File) {
  if (file.size > 3500000) throw Error("Choose a file under 3.5 MB.");
  let text = "";
  if (/\.txt$/i.test(file.name)) text = await file.text();
  else if (/\.docx$/i.test(file.name)) {
    const { unzipSync } = await import("fflate");
    const part = "word/document.xml";
    const zip = unzipSync(new Uint8Array(await file.arrayBuffer()), {
      filter: (f) => f.name === part && f.originalSize <= 4000000,
    });
    if (!zip[part])
      throw Error("Cannot read this Word file. Paste the text instead.");
    const xml = new TextDecoder().decode(zip[part]);
    if (/<!DOCTYPE/i.test(xml)) throw Error("Unsupported document.");
    const body = new DOMParser().parseFromString(xml, "application/xml");
    text = Array.from(body.getElementsByTagNameNS("*", "p"), (p) =>
      Array.from(p.getElementsByTagNameNS("*", "t"), (t) => t.textContent).join(
        "",
      ),
    ).join("\n");
  } else if (/\.pdf$/i.test(file.name)) {
    const pdf = await import("pdfjs-dist");
    pdf.GlobalWorkerOptions.workerSrc = new URL(
      "pdfjs-dist/build/pdf.worker.min.mjs",
      import.meta.url,
    ).toString();
    const task = pdf.getDocument({
      data: new Uint8Array(await file.arrayBuffer()),
      isEvalSupported: false,
      useSystemFonts: true,
    });
    try {
      const doc = await task.promise;
      if (doc.numPages > 30) throw Error("Choose a PDF of 30 pages or fewer.");
      for (let n = 1; n <= doc.numPages; n++) {
        const page = await doc.getPage(n);
        const content = await page.getTextContent();
        text +=
          content.items
            .map((t) => ("str" in t ? t.str + (t.hasEOL ? "\n" : " ") : ""))
            .join("") + "\n";
        page.cleanup();
      }
    } finally {
      await task.destroy();
    }
  } else throw Error("Select PDF, DOCX or TXT.");
  text = text.replace(/\r/g, "").trim();
  if (!text)
    throw Error("No selectable text found. Paste the text from your document.");
  if (text.length > 40000)
    throw Error("Please paste a shorter excerpt (40,000 characters or fewer).");
  return text;
}

export function parseCV(text: string) {
  const result: Record<string, string> = {};
  const headings: Record<string, string> = {
    summary: "Professional summary",
    profile: "Professional summary",
    "professional summary": "Professional summary",
    objective: "Professional summary",
    employment: "Work experience",
    experience: "Work experience",
    "employment history": "Work experience",
    "professional experience": "Work experience",
    "work experience": "Work experience",
    education: "Education",
    qualifications: "Education",
    "education and training": "Education",
    certificates: "Certifications",
    certifications: "Certifications",
    skills: "Skills",
    "technical skills": "Skills",
    "soft skills": "Skills",
    "core competencies": "Skills",
    projects: "Projects",
    "selected projects": "Projects",
    contact: "Contact information",
    "contact information": "Contact information",
    references: "",
    referees: "",
  };
  let field = "";
  for (const raw of text.split("\n")) {
    const line = raw.trim(),
      [first, ...rest] = line.split(":");
    const key = first.trim().toLowerCase();
    if (Object.hasOwn(headings, key)) field = headings[key];
    const value = Object.hasOwn(headings, key) ? rest.join(":").trim() : line;
    if (field && value)
      result[field] = [result[field], value].filter(Boolean).join("\n");
  }
  return result;
}

async function photo(id: string) {
  const res = await fetch("/api?file=" + encodeURIComponent(id), {
    cache: "no-store",
  });
  if (!res.ok)
    throw Error("A portfolio image is missing. Remove it or choose another.");
  const image = await createImageBitmap(await res.blob());
  const canvas = document.createElement("canvas");
  const ratio = Math.min(1, 1400 / image.width, 1400 / image.height);
  canvas.width = Math.round(image.width * ratio);
  canvas.height = Math.round(image.height * ratio);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  const blob = await new Promise<Blob>((ok, fail) =>
    canvas.toBlob(
      (b) => (b ? ok(b) : fail(Error("Unable to convert image."))),
      "image/jpeg",
      0.9,
    ),
  );
  const scale = Math.min(1, 550 / canvas.width, 500 / canvas.height);
  return {
    data: new Uint8Array(await blob.arrayBuffer()),
    transformation: {
      width: Math.round(canvas.width * scale),
      height: Math.round(canvas.height * scale),
    },
  };
}

export async function downloadWord(doc: CareerDoc, title: string) {
  const { Document, Paragraph, TextRun, Packer, ImageRun, HeadingLevel } =
    await import("docx");
  const font =
    doc.template === "Editorial"
      ? "Georgia"
      : doc.template === "Minimal"
        ? "Arial"
        : "Calibri";
  const color = doc.template === "Editorial" ? "765527" : "232620";
  const children: InstanceType<typeof Paragraph>[] = [];
  function line(text: string, level = 0) {
    children.push(
      new Paragraph({
        heading:
          level === 2
            ? HeadingLevel.TITLE
            : level === 1
              ? HeadingLevel.HEADING_1
              : undefined,
        keepNext: level > 0,
        spacing: { before: level === 1 ? 200 : 0, after: 100 },
        children: [
          new TextRun({
            text,
            font,
            bold: level > 0,
            color: level ? color : "202020",
            size: level === 2 ? 40 : level ? 26 : 22,
          }),
        ],
      }),
    );
  }
  line(doc.name, 2);
  if (doc.contact) doc.contact.split("\n").forEach((t) => line(t));
  for (const section of doc.sections) {
    if (section.heading) line(section.heading, 1);
    section.text.split("\n").forEach((t) => line(t));
    for (const id of section.images)
      children.push(
        new Paragraph({
          children: [new ImageRun({ type: "jpg", ...(await photo(id)) })],
        }),
      );
  }
  const file = await Packer.toBlob(
    new Document({
      creator: doc.name,
      title,
      sections: [
        {
          properties: {
            page: { margin: { top: 900, left: 900, right: 900, bottom: 900 } },
          },
          children,
        },
      ],
    }),
  );
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download =
    (title.replace(/[^\p{L}\p{N} ._-]/gu, "").trim() || "Career document") +
    ".docx";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
