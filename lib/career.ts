import { areas, type Row, type Profile } from "./model";
import {
  documentSchema,
  type Format,
  type CareerDoc,
  type Section,
} from "./document-schema";
export const sources = [
  "Professional profile",
  "Work experience",
  "Internship",
  "Volunteering",
  "Technical skill",
  "Soft skill",
  "Award",
  "Achievement",
  "Portfolio project",
  "Work sample",
  "Existing CV",
  "Reference",
];
export function eligible(r: Row) {
  return (
    (r.area === areas[7] && [...sources, "CV"].includes(r.kind)) ||
    (r.area === areas[6] &&
      [
        "Qualification",
        "Certification",
        "Training",
        "Certificate",
        "Skill",
        "Course",
      ].includes(r.kind)) ||
    (r.area === areas[4] && r.kind === "Skill") ||
    (r.area === areas[11] &&
      !["Note", "Task", "Resource", "Milestone"].includes(r.kind)) ||
    (r.area === areas[12] && ["Achievement", "Certificate"].includes(r.kind))
  );
}
export function snapshot(r: Row) {
  if (r.kind !== "Career document") return;
  try {
    return documentSchema.parse(JSON.parse(r.details.document));
  } catch {
    return;
  }
}
const split = (s = "") =>
  s
    .split(/[,;|\n]+/)
    .map((v) => v.trim())
    .filter(Boolean);
const unique = (arr: string[]) =>
  Array.from(
    new Map(arr.filter(Boolean).map((v) => [v.toLowerCase(), v])).values(),
  );
const join = (a: (string | undefined)[], sep = " · ") =>
  a.filter(Boolean).join(sep);
const stop = new Set(
  "this that your will have work with skills ability experience required including must should role ideal candidate looking knowledge using years degree team about join strong excellent from into working responsibilities company position highly related based apply other need seeking professional good able preferred relevant ensure".split(
    " ",
  ),
);
const words = (s: string) =>
  unique(
    (s.toLowerCase().match(/[\p{L}][\p{L}\d+#-]*/gu) || []).filter(
      (v) => v.length > 1 && !stop.has(v),
    ),
  );
const glossary =
  "Excel|PowerPoint|Microsoft Office|Word|Google Sheets|SQL|Python|Power BI|Tableau|JavaScript|TypeScript|React|Node.js|Java|C++|C#|Figma|Canva|Photoshop|HTML|CSS|Git|AWS|Azure|Salesforce|QuickBooks|SAP|CRM|SEO|social media|digital marketing|content creation|copywriting|data analysis|data entry|data visualization|statistics|research|customer service|customer support|sales|negotiation|financial analysis|financial modelling|accounting|bookkeeping|budgeting|project management|product management|event planning|reporting|administration|stakeholder management|risk management|leadership|communication|public speaking|teamwork|collaboration|problem solving|time management|attention to detail|French|English|Spanish".split(
    "|",
  );
const norm = (s: string) =>
  " " +
  s
    .toLowerCase()
    .replace(/[^\p{L}\d+#]+/gu, " ")
    .trim() +
  " ";
export function evidence(r: Row) {
  const d = r.details;
  if (["CV", "Existing CV", "Professional profile"].includes(r.kind))
    return join(
      [
        d.Headline,
        d.Biography,
        d.Skills,
        d.Expertise,
        d["Professional summary"],
        d["Work experience"],
        d.Projects,
        d.Education,
        d.Certifications,
      ],
      " ",
    );
  return join(
    [
      r.title,
      ...Object.entries(d)
        .filter(
          ([k]) => !["Contact information", "End date", "Links"].includes(k),
        )
        .map(([, v]) => v),
    ],
    " ",
  );
}
export function matchJob(
  records: Row[],
  title: string,
  description: string,
  custom: string,
) {
  const job = title + " " + description;
  const terms = words(job),
    priority = words(title);
  const requested = unique([
    ...glossary.filter((t) => norm(job).includes(norm(t))),
    ...split(custom),
  ]);
  const ranked = records
    .map((r) => {
      const source = evidence(r),
        tokens = words(source);
      const skills = requested.filter((k) => norm(source).includes(norm(k)));
      const matching = terms.filter((t) => tokens.includes(t));
      const score =
        skills.length * 4 +
        matching.length +
        matching.filter((t) => priority.includes(t)).length * 2;
      return { r, score, hits: unique([...skills, ...matching]).slice(0, 6) };
    })
    .sort((a, b) => b.score - a.score || b.r.date.localeCompare(a.r.date));
  const gaps = requested.filter(
    (k) =>
      !ranked.some(
        ({ r }) =>
          r.kind !== "Reference" && norm(evidence(r)).includes(norm(k)),
      ),
  );
  return { ranked, gaps, requested };
}
export type Target = {
  role: string;
  company: string;
  recipient: string;
  motivation: string;
};
export function compose(
  format: Format,
  records: Row[],
  profile: Profile,
  target: Target,
  media: string[],
  notes: string[],
): CareerDoc {
  const name = profile.name,
    role = target.role.trim(),
    company = target.company.trim();
  const sections: Section[] = [];
  const add = (heading: string, text: string, images: string[] = []) => {
    if (text.trim() || images.length) sections.push({ heading, text, images });
  };
  const skills: string[] = [],
    experience: string[] = [],
    education: string[] = [],
    certs: string[] = [],
    awards: string[] = [],
    projects: { title: string; text: string; images: string[] }[] = [],
    refs: string[] = [],
    summaries: string[] = [],
    highlights: string[] = [];
  let contact = "",
    headline = "";
  for (const r of records) {
    const d = r.details,
      kind = r.kind;
    const note = notes.includes(r.id) ? r.body.trim() : "";
    const images = r.files
      .filter((f) => media.includes(f.id) && f.mime.startsWith("image/"))
      .map((f) => f.id);
    if (["CV", "Existing CV", "Professional profile"].includes(kind)) {
      contact ||= d["Contact information"] || "";
      headline ||= d.Headline || "";
      summaries.push(d["Professional summary"] || d.Biography || note);
      skills.push(...split(d.Skills), ...split(d.Expertise));
      if (d["Work experience"]) experience.push(d["Work experience"]);
      if (d.Education) education.push(d.Education);
      if (d.Certifications) certs.push(d.Certifications);
      if (d.Projects)
        projects.push({
          title: "Project experience",
          text: d.Projects,
          images,
        });
    } else if (
      ["Work experience", "Internship", "Volunteering"].includes(kind)
    ) {
      const job = d["Job title"] || d.Role || r.title;
      const line = join([
        job,
        d.Organisation,
        join([r.date, d["End date"]], " – "),
      ]);
      const text = join([d.Responsibilities, d.Achievements, note], "\n");
      experience.push(join([line, text], "\n"));
      highlights.push(
        join(
          [
            join([job, d.Organisation], " at "),
            d.Achievements || d.Responsibilities || note,
          ],
          " — ",
        ),
      );
      if (images.length) projects.push({ title: job, text, images });
    } else if (kind.toLowerCase().endsWith("skill")) {
      skills.push(...split(r.title));
      if (d.Evidence || note)
        highlights.push(join([r.title, d.Evidence, note], " — "));
    } else if (kind === "Reference")
      refs.push(
        join([
          r.title,
          d.Organisation,
          d.Relationship,
          d["Contact information"],
          note,
        ]),
      );
    else if (["Training", "Qualification", "Course"].includes(kind))
      education.push(join([r.title, d.Institution, d["Field of study"], note]));
    else if (["Certification", "Certificate"].includes(kind))
      certs.push(join([r.title, d.Issuer, d["Credential URL"], note]));
    else if (["Award", "Achievement"].includes(kind)) {
      awards.push(join([r.title, d.Issuer, note]));
      highlights.push(join([r.title, note], " — "));
    } else {
      const text = join(
        [
          note,
          ...[
            "Problem",
            "Role",
            "Solution",
            "Technologies",
            "Results",
            "Links",
          ].map((k) => (d[k] ? k + " — " + d[k] : "")),
        ],
        "\n",
      );
      projects.push({ title: r.title, text, images });
      highlights.push(join([r.title, d.Results || d.Solution || note], " — "));
      skills.push(...split(d.Technologies));
    }
  }
  const skillLine = unique(skills).join(", ");
  const summary = unique(summaries).join("\n");
  const intro = join([headline || profile.headline, summary], "\n");
  const jobLabel = role || "the advertised position";
  const focus = role ? "Target role · " + role : "";
  const facts = unique([
    ...highlights,
    ...(highlights.length ? [] : experience),
    ...education,
    ...certs,
  ]);
  const evidenceText = facts
    .slice(0, 3)
    .map((t) => "• " + t)
    .join("\n");
  const projectText = projects
    .map((p) => join([p.title, p.text], "\n"))
    .join("\n\n");
  const narrative = join(
    [
      intro,
      skillLine ? "My skills include " + skillLine + "." : "",
      evidenceText ? "Selected work and qualifications\n" + evidenceText : "",
      !evidenceText ? projectText : "",
    ],
    "\n\n",
  );
  if (format === "Cover letter") {
    const application =
      "I am applying for " +
      (role ? "the " + role + " position" : jobLabel) +
      (company ? " at " + company : "") +
      ".";
    add(
      "",
      join(
        [
          "Dear " + (target.recipient.trim() || "Hiring Manager") + ",",
          join([application, target.motivation.trim()], " "),
          intro,
          skillLine
            ? "I would bring skills in " + skillLine + " to this role."
            : "",
          evidenceText
            ? "Here are examples from my background that I would bring to the position.\n" +
              evidenceText
            : projectText,
          "I would welcome the chance to discuss how I could contribute" +
            (company ? " to " + company : " to your team") +
            ". Thank you for considering my application.",
          "Sincerely,\n" + name,
        ],
        "\n\n",
      ),
    );
  } else if (format === "Professional bio") {
    add(
      "",
      join(
        [
          intro,
          skillLine ? "My areas of focus include " + skillLine + "." : "",
          facts.length
            ? "My background includes " +
              facts.slice(0, 3).join("; ").replace(/[.]+$/, "") +
              "."
            : projectText,
          role ? "I am interested in opportunities in " + role + "." : "",
        ],
        "\n\n",
      ),
    );
  } else if (format === "LinkedIn profile") {
    add(
      "Headline",
      join(
        [
          headline || profile.headline,
          unique(skills).slice(0, 4).join(" • "),
          role ? "Interested in " + role : "",
        ],
        " | ",
      ),
    );
    add("About", narrative);
    add("Experience", experience.join("\n\n"));
    add("Featured", projectText);
    add("Skills", skillLine);
  } else {
    add("Professional summary", join([focus, intro], "\n"));
    add("Skills", skillLine);
    if (format === "Portfolio")
      for (const p of projects)
        add(p.title, p.text || (!p.images.length ? p.title : ""), p.images);
    add("Experience", experience.join("\n\n"));
    if (format === "CV") add("Projects", projectText);
    add("Education", education.join("\n"));
    add("Certifications", certs.join("\n"));
    add("Awards and achievements", awards.join("\n"));
    add("References", refs.join("\n"));
  }
  return {
    format,
    role,
    company,
    contact,
    name,
    template: "Classic",
    series: crypto.randomUUID(),
    saved: new Date().toISOString(),
    sections: sections.length
      ? sections
      : [{ heading: "", text: "", images: [] }],
  };
}
