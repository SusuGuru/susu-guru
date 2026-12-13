"use client";
import { useState, useRef, useEffect } from "react";
import { useForm } from "react-hook-form";
import { X, LockKeyhole } from "lucide-react";
import { Button } from "./ui/button";
import {
  areas,
  blank,
  kinds,
  extra,
  categories,
  stages,
  track,
  weekdays,
  type Row,
  type Data,
} from "@/lib/model";
export type Commit = (
  data: Record<string, unknown>,
  files?: FormDataEntryValue[],
) => Promise<boolean>;
export type Draft = {
  area: string;
  kind: string;
  date: string;
  parentId?: string;
  pillarId?: string;
  row?: Row;
};
export function Brand() {
  return (
    <div className="brand">
      <img src="/icon-192.png" alt="" width="39" height="39" />
      SUSUGURU
    </div>
  );
}
export function Modal({
  close,
  children,
}: {
  close: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog ref={ref} onCancel={close} aria-label="Workspace panel">
      <button className="close icon" aria-label="Close" onClick={close}>
        <X />
      </button>
      {children}
    </dialog>
  );
}
export function Login({ commit }: { commit: Commit }) {
  const [signup, set] = useState(false);
  const { register, handleSubmit } = useForm<{
    email: string;
    password: string;
    code: string;
  }>();
  return (
    <div className="gate">
      <section className="scene">
        <Brand />
        <div>
          <small>KNOW YOURSELF. BUILD YOURSELF. BECOME YOURSELF.</small>
          <h1>
            Becoming <i>Her.</i>
          </h1>
        </div>
      </section>
      <section className="entry">
        <form
          onSubmit={handleSubmit((v) =>
            commit({ ...v, action: signup ? "register" : "login" }),
          )}
        >
          <small>
            <LockKeyhole size={15} /> YOUR PRIVATE SPACE
          </small>
          <h2>{signup ? "Make it yours" : "Welcome back"}</h2>
          <p>
            {signup
              ? "Use your invitation to create a private account."
              : "Sign in to continue your journey."}
          </p>
          <label>
            Email address
            <input
              type="email"
              required
              autoComplete="email"
              {...register("email")}
            />
          </label>
          <label>
            Password
            <input
              type="password"
              required
              minLength={12}
              maxLength={160}
              autoComplete={signup ? "new-password" : "current-password"}
              placeholder={signup ? "At least 12 characters" : ""}
              {...register("password")}
            />
          </label>
          {signup && (
            <label>
              Invitation code
              <input required type="password" {...register("code")} />
            </label>
          )}
          <Button>{signup ? "Create account" : "Sign in"}</Button>
          <Button type="button" variant="ghost" onClick={() => set(!signup)}>
            {signup ? "Back to sign in" : "I have an invitation"}
          </Button>
        </form>
      </section>
    </div>
  );
}
export const fileUrl = (id: string) => "/api?file=" + id;
export function Settings({ data, commit }: { data: Data; commit: Commit }) {
  const p = data.profile || blank;
  return (
    <div className="settings">
      <form
        className="card"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const v = Object.fromEntries(f);
          delete v.file;
          commit({ ...v, action: "profile" }, f.getAll("file"));
        }}
      >
        {!data.profile && (
          <>
            <Brand />
            <h1>Welcome to SusuGuru</h1>
            <p>
              Start with your name. You can return to the rest whenever you’re
              ready.
            </p>
          </>
        )}
        <div className="pair">
          <label>
            Full name
            <input
              name="name"
              required
              defaultValue={p.name}
              autoComplete="name"
            />
          </label>
          <label>
            Preferred name
            <input name="preferred" defaultValue={p.preferred} />
          </label>
        </div>
        <label>
          Profile photograph
          <input
            type="file"
            name="file"
            accept="image/png,image/jpeg,image/webp"
          />
        </label>
        {data.photo && (
          <label className="check">
            <input type="checkbox" name="removePhoto" />
            Remove current photo
          </label>
        )}
        <label>
          Personal introduction
          <textarea name="introduction" defaultValue={p.introduction} />
        </label>
        <label>
          Professional headline
          <input name="headline" defaultValue={p.headline} />
        </label>
        <label>
          Personal aspirations
          <textarea name="aspirations" defaultValue={p.aspirations} />
        </label>
        <div className="pair">
          <label>
            Currency
            <select name="currency" defaultValue={p.currency}>
              {Intl.supportedValuesOf("currency").map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Time zone
            <input list="zones" required name="zone" defaultValue={p.zone} />
            <datalist id="zones">
              {Intl.supportedValuesOf("timeZone").map((z) => (
                <option key={z}>{z}</option>
              ))}
            </datalist>
          </label>
          <label>
            Transformation start
            <input required type="date" name="start" defaultValue={p.start} />
          </label>
          <label>
            Transformation end
            <input required type="date" name="end" defaultValue={p.end} />
          </label>
        </div>
        <Button>{data.profile ? "Save profile" : "Begin my journey"}</Button>
      </form>
      {data.profile && (
        <section className="card">
          <h3>Account & privacy</h3>
          <p>
            Exports include all your private entries and attachments. Store them
            securely.
          </p>
          <div className="actions">
            <Button asChild variant="outline">
              <a href="/api?export=1" download>
                Export data
              </a>
            </Button>
            <Button
              variant="outline"
              onClick={() => commit({ action: "logout" })}
            >
              Sign out
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                const password = prompt(
                  "Permanently delete your account and all data? Enter your password to confirm.",
                );
                if (password) commit({ action: "erase", password });
              }}
            >
              Delete account
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}
export function payload(r: Row) {
  return {
    ...r,
    action: "save",
    days: r.habit?.weekdays,
    files: undefined,
    history: undefined,
    habit: undefined,
  };
}
export function Editor({
  draft,
  data,
  commit,
}: {
  draft: Draft;
  data: Data;
  commit: Commit;
}) {
  const r = draft.row;
  const [area, setArea] = useState(draft.area),
    [k, setKind] = useState(draft.kind);
  const [days, setDays] = useState(r?.habit?.weekdays || [0, 1, 2, 3, 4, 5, 6]);
  const [body, setBody] = useState(r?.body || "");
  const [importMessage, setImportMessage] = useState("");
  const f = r?.finance,
    fin = area === areas[8],
    habit = k === "Habit",
    tracked = track(area, k) && !habit;
  const fields = extra(area, k);
  const parents = data.rows.filter(
    (x) =>
      x.id !== r?.id && (k !== "Contribution" || x.kind === "Savings goal"),
  );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget),
          v = (s: string) => String(form.get(s) || "");
        commit(
          {
            action: "save",
            id: r?.id,
            area,
            kind: k,
            title: v("title"),
            body,
            tags: v("tags"),
            date: v("date"),
            time: v("time"),
            deadline: v("deadline"),
            status: v("status") || "To do",
            progress: Number(v("progress")),
            priority: v("priority") || "Normal",
            parentId: v("parentId") || null,
            pillarId: v("pillarId") || null,
            details: Object.fromEntries(fields.map((key) => [key, v(key)])),
            days,
            finance: fin
              ? {
                  amount: v("amount"),
                  price: v("price") || null,
                  quantity: v("quantity") || null,
                  method: v("method"),
                  category: v("category"),
                }
              : null,
          },
          form.getAll("file"),
        );
      }}
    >
      <small>{r ? "EDIT" : "QUICK ADD"}</small>
      <h2>{k}</h2>
      {!r && (
        <div className="pair">
          <label>
            Workspace
            <select
              value={area}
              onChange={(e) => {
                setArea(e.target.value);
                setKind(kinds[areas.indexOf(e.target.value)][0]);
              }}
            >
              {areas.slice(0, -1).map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
          <label>
            Type
            <select value={k} onChange={(e) => setKind(e.target.value)}>
              {kinds[areas.indexOf(area)].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
        </div>
      )}
      <label>
        {k === "Investment"
          ? "Asset name"
          : k === "CV"
            ? "Version name"
            : "Title"}
        <input name="title" required maxLength={240} defaultValue={r?.title} />
      </label>
      {area === "Career" && !r && (
        <div className="importBox">
          <label>Import text from PDF, DOCX or TXT
            <input type="file" accept=".pdf,.docx,.txt" onChange={async e=>{
              const file=e.target.files?.[0], form=e.target.form
              if(!file||!form)return
              setImportMessage("Reading on this device…")
              try{
                const {readText,parseCV}=await import("@/lib/career-files")
                const text=await readText(file)
                const title=form.elements.namedItem("title") as HTMLInputElement
                if(!title.value)title.value=file.name.replace(/\.[^.]+$/,"")
                setBody(old=>old?[old,text].join("\n\n"):text)
                if(k==="Existing CV"||k==="CV"){
                  const parsed=parseCV(text)
                  for(const [key,value] of Object.entries(parsed)){
                    const input=form.elements.namedItem(key)
                    if(input instanceof HTMLTextAreaElement&&!input.value)input.value=value
                  }
                  setImportMessage("Review the detected sections below. Move unmatched text into the right fields before saving. The full import stays in your notes.")
                }else setImportMessage("Imported into notes. Review the text and fill in the relevant fields. Notes are optional when generating.")
              }catch(err){setImportMessage(err instanceof Error?err.message:"Import failed. Paste the text instead.")}
            }}/>
          </label>
          <p role="status">{importMessage||"Only the extracted text is saved. Attach the original PDF below if you want to keep it."}</p>
        </div>
      )}
      <label>
        {area === areas[10]
          ? "Journal entry · Markdown"
          : "Description & notes"}
        <textarea
          name="body"
          className={area === areas[10] ? "writing" : ""}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={40000}
        />
      </label>
      <div className="pair">
        <label>
          {k === "Application" ? "Application date" : habit ? "Starts" : "Date"}
          <input
            type="date"
            required
            name="date"
            defaultValue={r?.date || draft.date}
          />
        </label>
        <label>
          Time
          <input type="time" name="time" defaultValue={r?.time} />
        </label>
        <label>
          {habit ? "Ends" : "Deadline"}
          <input type="date" name="deadline" defaultValue={r?.deadline} />
        </label>
        <label>
          Priority
          <select name="priority" defaultValue={r?.priority}>
            {["Normal", "High", "Low"].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        {(tracked || k === "Application") && (
          <label>
            Status
            <select key={k} name="status" defaultValue={r?.status}>
              {stages(k).map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
        )}
        {tracked && (
          <label>
            Progress (%)
            <input
              type="number"
              min="0"
              max="100"
              name="progress"
              defaultValue={r?.progress || 0}
            />
          </label>
        )}
      </div>
      {habit && (
        <fieldset>
          <legend>Repeat on selected days</legend>
          <div className="actions">
            {weekdays.map((d, i) => (
              <button
                type="button"
                key={d}
                aria-pressed={days.includes(i)}
                className="chip"
                onClick={() =>
                  setDays(
                    days.includes(i)
                      ? days.filter((n) => n !== i)
                      : [...days, i],
                  )
                }
              >
                {d}
              </button>
            ))}
          </div>
          <p>Select all for daily or one for weekly.</p>
        </fieldset>
      )}
      {fin && (
        <div className="pair">
          <label>
            {k === "Investment"
              ? "Estimated current value"
              : k === "Savings goal"
                ? "Target"
                : "Amount"}{" "}
            ({f?.currency || data.profile?.currency})
            <input
              required
              type="text"
              inputMode="decimal"
              name="amount"
              defaultValue={f?.amount}
            />
          </label>
          <label>
            Category
            <input name="category" defaultValue={f?.category} />
          </label>
          <label>
            Payment method
            <input name="method" defaultValue={f?.method} />
          </label>
          {k === "Investment" && (
            <>
              <label>
                Quantity
                <input
                  inputMode="decimal"
                  required
                  name="quantity"
                  defaultValue={f?.quantity || ""}
                />
              </label>
              <label>
                Purchase price
                <input
                  inputMode="decimal"
                  required
                  name="price"
                  defaultValue={f?.price || ""}
                />
              </label>
            </>
          )}
        </div>
      )}
      {fields.map((key) => (
        <label key={key}>
          {key}
          {key === "Category" && k === "Goal" ? (
            <select name={key} defaultValue={r?.details[key]}>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          ) : key === "End date" ? (
            <input type="date" name={key} defaultValue={r?.details[key]} />
          ) : (
            <textarea rows={2} name={key} defaultValue={r?.details[key]} />
          )}
        </label>
      ))}
      <label>
        Tags
        <input
          name="tags"
          placeholder="Separate with commas"
          defaultValue={r?.tags}
        />
      </label>
      <label>
        {k === "Contribution" ? "Savings goal" : "Link to a parent record"}
        <select
          required={k === "Contribution"}
          name="parentId"
          defaultValue={r?.parentId || draft.parentId || ""}
        >
          <option value="">None</option>
          {parents.map((x) => (
            <option key={x.id} value={x.id}>
              {x.kind} · {x.title}
            </option>
          ))}
        </select>
      </label>
      <label>
        Transformation pillar
        <select
          required={k === "Pillar vision"}
          name="pillarId"
          defaultValue={r?.pillarId || draft.pillarId || ""}
        >
          <option value="">None</option>
          {data.pillars.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Attachments · PDF, JPG, PNG, WebP · 3.5 MB total
        <input
          type="file"
          name="file"
          multiple
          accept=".pdf,.jpg,.jpeg,.png,.webp"
        />
      </label>
      <Button>Save {k.toLowerCase()}</Button>
    </form>
  );
}
