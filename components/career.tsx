"use client";
import { useState, useRef } from "react";
import {
  FileText,
  Plus,
  Printer,
  Download,
  Copy,
  Check,
  Trash2,
  ChevronUp,
  ChevronDown,
  BriefcaseBusiness,
} from "lucide-react";
import { Button } from "./ui/button";
import type { Context } from "./views";
import { fileUrl } from "./forms";
import type { Row } from "@/lib/model";
import {
  sources,
  eligible,
  snapshot,
  matchJob,
  compose,
  type Target,
} from "@/lib/career";
import {
  formats,
  templates,
  documentSchema,
  type CareerDoc,
  type Format,
  type Section,
} from "@/lib/document-schema";
const toggle = (ids: string[], id: string) =>
  ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
const isImage = (f: Row["files"][number]) => f.mime.startsWith("image/");
const time = (s: string) =>
  new Date(s).toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  });
export function Vault({ c, launch }: { c: Context; launch: () => void }) {
  const [tab, set] = useState("Library"),
    [q, query] = useState("");
  const docs = c.data.rows.filter((r) => r.kind === "Career document");
  const records = c.data.rows.filter(eligible);
  const options = [
    ...sources,
    "Qualification",
    "Certification",
    "Training",
    "Certificate",
  ];
  return (
    <section className="vault card">
      <div className="vaultHead">
        <div>
          <small>
            <BriefcaseBusiness size={17} /> Career Vault
          </small>
          <h2>Build your next application</h2>
          <p>
            Use your saved experience, skills and projects to create a document
            for a specific opportunity.
          </p>
        </div>
        <Button onClick={launch}>
          <FileText size={18} />
          Generate document
        </Button>
      </div>
      <div className="actions">
        {["Library", "Add to vault", "Documents"].map((t) => (
          <button
            key={t}
            className="chip"
            aria-pressed={tab === t}
            onClick={() => {
              set(t);
              query("");
            }}
          >
            {t}
            {t === "Library"
              ? " · " + records.length
              : t === "Documents"
                ? " · " + docs.length
                : ""}
          </button>
        ))}
      </div>
      {tab === "Add to vault" || (tab === "Library" && !records.length) ? (
        <>
          <p>
            Add an entry or import a CV. Education, projects and skills from
            other workspaces appear here automatically.
          </p>
          <div className="vaultTypes">
            {options.map((k) => (
              <button
                key={k}
                onClick={() =>
                  c.edit({
                    area: sources.includes(k) ? "Career" : "Education",
                    kind: k,
                    date: c.today,
                  })
                }
              >
                <Plus size={16} />
                {k}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          {tab === "Documents" && !docs.length ? (
            <p>Generate a draft and save a version to find it here.</p>
          ) : (
            <>
              <input
                aria-label="Search vault"
                type="search"
                value={q}
                onChange={(e) => query(e.target.value)}
                placeholder={
                  tab === "Documents"
                    ? "Find a saved version"
                    : "Find a skill, role or project"
                }
              />
              <div className="vaultScroll">
                {(tab === "Library" ? records : docs)
                  .filter((r) =>
                    [
                      r.title,
                      r.area,
                      r.kind,
                      r.tags,
                      ...Object.values(r.details),
                    ]
                      .join(" ")
                      .toLowerCase()
                      .includes(q.toLowerCase()),
                  )
                  .map((r) => {
                    const doc = snapshot(r);
                    return (
                      <button
                        className="vaultRow"
                        key={r.id}
                        onClick={() => c.open(r)}
                      >
                        <span>
                          {r.title}
                          <em>
                            {doc
                              ? doc.format + " · " + time(doc.saved)
                              : r.area + " · " + r.kind}
                          </em>
                        </span>
                        <FileText size={17} />
                      </button>
                    );
                  })}
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}
function Preview({ doc }: { doc: CareerDoc }) {
  return (
    <article className={"resume careerPaper " + doc.template}>
      <h2>{doc.name}</h2>
      {doc.contact && <div className="pre">{doc.contact}</div>}
      {doc.sections.map((s, i) => (
        <section key={i}>
          {s.heading && <h4>{s.heading}</h4>}
          <div className="pre">{s.text}</div>
          {s.images.map((id) => (
            <img src={fileUrl(id)} key={id} alt={s.heading + " work sample"} />
          ))}
        </section>
      ))}
    </article>
  );
}
const empty: Target = { role: "", company: "", recipient: "", motivation: "" };
export function Studio({ c, row }: { c: Context; row?: Row }) {
  const original = row ? snapshot(row) : undefined;
  const [doc, setDoc] = useState<CareerDoc | undefined>(original);
  const [title, setTitle] = useState(row?.title || "");
  const [edit, setEdit] = useState(false);
  const [format, choose] = useState<Format>(original?.format || "CV");
  const [target, setTarget] = useState<Target>(empty);
  const [job, setJob] = useState(""),
    [custom, setCustom] = useState(""),
    [query, search] = useState("");
  const [chosen, pick] = useState<string[] | null>(null);
  const [notes, note] = useState<string[]>([]),
    [images, include] = useState<string[]>([]);
  const [msg, say] = useState(""),
    [reading, read] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const rows = c.data.rows;
  const available = rows.filter(eligible);
  const { ranked, gaps, requested } = matchJob(
    available,
    target.role,
    job,
    custom,
  );
  const recommended = ranked
    .filter(
      (x) =>
        x.r.kind !== "Reference" &&
        x.r.kind !== "CV" &&
        x.r.kind !== "Existing CV" &&
        (x.score > 0 ||
          x.r.kind === "Professional profile" ||
          (!job && !target.role && !custom)),
    )
    .map((x) => x.r.id);
  const ids = chosen ?? recommended;
  const selected = ranked.filter((x) => ids.includes(x.r.id)).map((x) => x.r);
  const versions = original
    ? rows
        .map((r) => ({ r, d: snapshot(r) }))
        .filter((x) => x.d?.series === original.series)
        .sort((a, b) => b.d!.saved.localeCompare(a.d!.saved))
    : [];
  function resetView() {
    say("");
    requestAnimationFrame(() => top.current?.closest("dialog")?.scrollTo(0, 0));
  }
  function create() {
    const draft = compose(
      format,
      selected,
      c.data.profile!,
      target,
      images,
      notes,
    );
    if (!draft.sections.some((s) => s.text.trim() || s.images.length)) {
      say("Choose a record with relevant fields, or include its notes first.");
      return;
    }
    setTitle(
      [format, target.role, target.company]
        .filter(Boolean)
        .join(" · ")
        .slice(0, 240),
    );
    setDoc(original && original.format===format ? {...draft,series:original.series,template:original.template} : draft);
    setEdit(false);
    resetView();
  }
  function update(s: Partial<CareerDoc>) {
    if (doc) setDoc({ ...doc, ...s });
  }
  function change(i: number, patch: Partial<Section>) {
    if (doc)
      update({
        sections: doc.sections.map((s, index) =>
          i === index ? { ...s, ...patch } : s,
        ),
      });
  }
  function move(i: number, by: number) {
    if (doc) {
      const sections = doc.sections.slice();
      sections.splice(i + by, 0, ...sections.splice(i, 1));
      update({ sections });
    }
  }
  async function save() {
    if (!doc) return;
    const check = documentSchema.safeParse({
      ...doc,
      saved: new Date().toISOString(),
    });
    if (
      !check.success ||
      !title.trim() ||
      !doc.name.trim() ||
      !doc.sections.some((s) => s.text.trim() || s.images.length)
    ) {
      say("Check the version name, author and document content.");
      return;
    }
    const document = JSON.stringify(check.data);
    if (document.length > 40000) {
      say("Shorten this version to under 40,000 characters.");
      return;
    }
    await c.commit({
      action: "save",
      area: "Career",
      kind: "Career document",
      title: title.trim(),
      date: c.today,
      body: "",
      time: "",
      deadline: "",
      tags: doc.format,
      status: "To do",
      priority: "Normal",
      progress: 0,
      details: { document },
      parentId: null,
      pillarId: null,
    });
  }
  if (row && !original)
    return (
      <>
        <p>
          Unable to read this document. Your source records are still available.
        </p>
        <Button
          variant="outline"
          onClick={() =>
            confirm("Delete this unreadable version?") &&
            c.commit({ action: "delete", id: row.id })
          }
        >
          Delete version
        </Button>
      </>
    );
  if (doc)
    return (
      <>
        <div ref={top} className="studioTop">
          <small>
            {doc.format} · {row ? "Saved version" : "Review draft"}
          </small>
          <label>
            Version name
            <input
              value={title}
              maxLength={240}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <div className="actions">
            {templates.map((t) => (
              <button
                className="chip"
                aria-pressed={doc.template === t}
                key={t}
                onClick={() => update({ template: t })}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="actions">
            <Button
              variant="outline"
              onClick={() => {
                setEdit(!edit);
                resetView();
              }}
            >
              {edit ? "Preview" : "Edit draft"}
            </Button>
            <Button onClick={save}>
              {row ? "Save new version" : "Save version"}
            </Button>
            <button
              className="link"
              onClick={() => {
                if (
                  confirm(
                    "Return to source selection? Unsaved edits to this draft will be lost.",
                  )
                ) {
                  setTarget({ ...empty, role: doc.role, company: doc.company });
                  if (!row) setTarget(target);
                  setDoc(undefined);
                  resetView();
                }
              }}
            >
              {row ? "Generate afresh" : "Change sources"}
            </button>
          </div>
        </div>
        {edit ? (
          <div className="studioEdit">
            <label>
              Name
              <input
                value={doc.name}
                onChange={(e) => update({ name: e.target.value })}
              />
            </label>
            <label>
              Contact details
              <textarea
                value={doc.contact}
                onChange={(e) => update({ contact: e.target.value })}
              />
            </label>
            {doc.sections.map((s, i) => (
              <fieldset key={i}>
                <label>
                  Section heading
                  <input
                    value={s.heading}
                    onChange={(e) => change(i, { heading: e.target.value })}
                  />
                </label>
                <label>
                  Section text
                  <textarea
                    rows={Math.min(14, Math.max(4, s.text.length / 55))}
                    value={s.text}
                    onChange={(e) => change(i, { text: e.target.value })}
                  />
                </label>
                {s.images.map((id) => (
                  <button
                    className="chip"
                    key={id}
                    onClick={() =>
                      change(i, { images: s.images.filter((x) => x !== id) })
                    }
                  >
                    <img width="80" src={fileUrl(id)} alt="Work sample" />
                    Remove image
                  </button>
                ))}
                <div className="actions">
                  <button
                    aria-label="Move section up"
                    className="icon"
                    disabled={!i}
                    onClick={() => move(i, -1)}
                  >
                    <ChevronUp />
                  </button>
                  <button
                    aria-label="Move section down"
                    className="icon"
                    disabled={i === doc.sections.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    <ChevronDown />
                  </button>
                  <button
                    className="link"
                    disabled={doc.sections.length === 1}
                    onClick={() =>
                      update({
                        sections: doc.sections.filter((_, j) => j !== i),
                      })
                    }
                  >
                    Remove section
                  </button>
                </div>
              </fieldset>
            ))}
            <button
              className="chip"
              onClick={() =>
                update({
                  sections: [
                    ...doc.sections,
                    { heading: "", text: "", images: [] },
                  ],
                })
              }
            >
              Add section
            </button>
            <Button
              onClick={() => {
                setEdit(false);
                resetView();
              }}
            >
              Preview
            </Button>
          </div>
        ) : (
          <Preview doc={doc} />
        )}
        <div className="studioBottom">
          <p>
            Review names, dates, contact details and claims before sharing. Only
            the document below the version controls is exported.
          </p>
          <div className="actions">
            <Button
              onClick={async () => {
                try {
                  say("Preparing Word document…");
                  const { downloadWord } = await import("@/lib/career-files");
                  await downloadWord(doc, title);
                  say("Word download prepared.");
                } catch {
                  say(
                    "Could not prepare Word. Check your connection and any attached images.",
                  );
                }
              }}
            >
              <Download size={17} />
              Word (.docx)
            </Button>
            <Button
              variant="outline"
              onClick={async () => {
                setEdit(false);
                await new Promise<void>((resolve) =>
                  requestAnimationFrame(() =>
                    requestAnimationFrame(() => resolve()),
                  ),
                );
                try {
                  await Promise.all(
                    Array.from(
                      document.querySelectorAll<HTMLImageElement>(
                        ".careerPaper img",
                      ),
                      (img) => img.decode(),
                    ),
                  );
                  window.print();
                } catch {
                  say("An image is unavailable. Remove it before printing.");
                }
              }}
            >
              <Printer size={17} />
              Print / Save PDF
            </Button>
            <Button
              variant="outline"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(
                    [
                      doc.name,
                      doc.contact,
                      ...doc.sections.map((s) =>
                        [s.heading, s.text].filter(Boolean).join("\n"),
                      ),
                    ]
                      .filter(Boolean)
                      .join("\n\n"),
                  );
                  say("Copied to clipboard.");
                } catch {
                  say("Select the text in Preview to copy it.");
                }
              }}
            >
              <Copy size={17} />
              Copy text
            </Button>
          </div>
          {msg && <p role="status">{msg}</p>}
          {row && (
            <>
              <h3>Version history</h3>
              <p>
                Opening a version replaces any unsaved edits here. Saved
                versions keep their text. Images stay linked to the original
                files.
              </p>
              {versions.map(({ r, d }) => (
                <button
                  key={r.id}
                  className="vaultRow"
                  disabled={r.id === row.id}
                  onClick={() => c.open(r)}
                >
                  <span>
                    {r.title}
                    <em>
                      {time(d!.saved)} · {d!.template}
                    </em>
                  </span>
                  {r.id === row.id && <Check size={16} />}
                </button>
              ))}
              <Button
                variant="ghost"
                onClick={() =>
                  confirm("Delete only this saved version?") &&
                  c.commit({ action: "delete", id: row.id })
                }
              >
                <Trash2 size={16} />
                Delete version
              </Button>
            </>
          )}
        </div>
      </>
    );
  return (
    <div ref={top} className="studio">
      <small>Career Vault</small>
      <h2>Create a document</h2>
      <label>
        Document type
        <select
          value={format}
          onChange={(e) => choose(e.target.value as Format)}
        >
          {formats.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      <div className="pair">
        <label>
          Target job title
          <input
            maxLength={160}
            value={target.role}
            onChange={(e) => setTarget({ ...target, role: e.target.value })}
          />
        </label>
        <label>
          Company
          <input
            maxLength={160}
            value={target.company}
            onChange={(e) => setTarget({ ...target, company: e.target.value })}
          />
        </label>
      </div>
      {format === "Cover letter" && (
        <>
          <label>
            Recipient
            <input
              value={target.recipient}
              onChange={(e) =>
                setTarget({ ...target, recipient: e.target.value })
              }
              placeholder="Hiring Manager"
            />
          </label>
          <label>
            Why this opportunity?
            <textarea
              value={target.motivation}
              placeholder="One or two sentences in your own words"
              onChange={(e) =>
                setTarget({ ...target, motivation: e.target.value })
              }
            />
          </label>
        </>
      )}
      <label>
        Job description
        <textarea
          rows={4}
          maxLength={40000}
          value={job}
          onChange={(e) => setJob(e.target.value)}
          placeholder="Paste a vacancy or select a file below"
        />
      </label>
      <label>
        Read a job description
        <input
          type="file"
          accept=".pdf,.docx,.txt"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            read(true);
            say("");
            try {
              const { readText } = await import("@/lib/career-files");
              setJob(await readText(f));
            } catch (err) {
              say(
                err instanceof Error ? err.message : "Paste the text instead.",
              );
            } finally {
              read(false);
            }
          }}
        />
      </label>
      <em>
        {reading
          ? "Reading on this device…"
          : "PDF, DOCX or TXT up to 3.5 MB. The vacancy is used on this device only."}
      </em>
      <label>
        Other required skills
        <input
          placeholder="Comma-separated skills to check"
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
        />
      </label>
      {(job || custom || target.role) && (
        <div className="advice">
          <h3>Job match</h3>
          <p>
            {ranked.filter((x) => x.score && x.r.kind !== "Reference").length}{" "}
            records share keywords with this opportunity. Select the most
            relevant examples and show their results.
          </p>
          {requested.length > 0 ? (
            <>
              <b>Found in your vault</b>
              <p>
                {requested.filter((k) => !gaps.includes(k)).join(", ") ||
                  "No matching skills yet."}
              </p>
              <b>Not found in your records</b>
              <p>
                {gaps.join(", ") || "All detected terms appear in the vault."}
              </p>
            </>
          ) : (
            <p>Add required skills above to check for missing evidence.</p>
          )}
          <em>
            Keyword suggestions can miss synonyms and context. A missing term is
            not a judgment about your ability. Unverified requirements are never
            added as skills.
          </em>
        </div>
      )}
      <h3>Choose your evidence</h3>
      <p>
        Review the selection before generating. Notes, references, previous CVs
        and portfolio images require your permission. Your profile supplies your
        name and fallback headline.
      </p>
      <div className="actions">
        <button className="chip" onClick={() => pick(null)}>
          Use recommendations
        </button>
        <button className="chip" onClick={() => pick([])}>
          Clear selection
        </button>
      </div>
      <input
        aria-label="Find evidence"
        placeholder="Search your vault"
        value={query}
        onChange={(e) => search(e.target.value)}
      />
      <div className="evidence">
        {ranked
          .filter(({ r }) =>
            (r.title + " " + r.kind)
              .toLowerCase()
              .includes(query.toLowerCase()),
          )
          .map(({ r, hits }) => (
            <div key={r.id}>
              <label className="check">
                <input
                  type="checkbox"
                  checked={ids.includes(r.id)}
                  onChange={() => pick(toggle(ids, r.id))}
                />
                <span>
                  {r.title}
                  <em>
                    {r.kind} · {r.area}
                  </em>
                  {hits.length > 0 && <em>Matches {hits.join(", ")}</em>}
                </span>
              </label>
              {ids.includes(r.id) && (
                <div className="sourceOptions">
                  {r.body && (
                    <>
                      <label className="check">
                        <input
                          type="checkbox"
                          checked={notes.includes(r.id)}
                          onChange={() => note(toggle(notes, r.id))}
                        />
                        Include description and notes
                      </label>
                      <details>
                        <summary>Review notes</summary>
                        <p className="pre">{r.body}</p>
                      </details>
                    </>
                  )}
                  {format === "Portfolio" &&
                    r.files.filter(isImage).map((f) => (
                      <label className="check" key={f.id}>
                        <input
                          type="checkbox"
                          checked={images.includes(f.id)}
                          onChange={() => include(toggle(images, f.id))}
                        />
                        <img width="54" src={fileUrl(f.id)} alt="" />
                        {f.name}
                      </label>
                    ))}
                </div>
              )}
            </div>
          ))}
      </div>
      {!available.length && (
        <p>
          Add skills, experience or an existing CV from the Career Vault first.
        </p>
      )}
      {msg && <p role="alert">{msg}</p>}
      <Button disabled={reading || !selected.length} onClick={create}>
        Generate {format} · {selected.length} selected
      </Button>
    </div>
  );
}
