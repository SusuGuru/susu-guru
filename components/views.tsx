"use client";
import { useState } from "react";
import {
  format,
  parseISO,
  addDays,
  startOfWeek,
  addMonths,
  differenceInCalendarDays,
} from "date-fns";
import { DayPicker } from "react-day-picker";
import {
  AreaChart,
  Area,
  XAxis,
  Tooltip,
  ResponsiveContainer,
  YAxis,
} from "recharts";
import Markdown from "react-markdown";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Plus,
  Check,
  Trash2,
  Pencil,
  FileText,
  Printer,
} from "lucide-react";
import {
  areas,
  kinds,
  iso,
  progress,
  percent,
  due,
  logged,
  stats,
  total,
  cents,
  money,
  track,
  stages,
  type Row,
  type Data,
} from "@/lib/model";
import { type Commit, type Draft, fileUrl, payload } from "./forms";
import { Button } from "./ui/button";
export type Context = {
  data: Data;
  today: string;
  open: (r: Row) => void;
  edit: (d: Draft) => void;
  commit: Commit;
  go: (n: number) => void;
};
const fmt = (d: string, pattern = "MMM d, yyyy") =>
  format(parseISO(d), pattern);
const byTime = (a: Row, b: Row) =>
  (a.time || "99").localeCompare(b.time || "99");
const when = (r: Row) => r.deadline || r.date;
export const reminders = (rows: Row[], today: string) =>
  rows
    .filter(
      (r) =>
        r.notification &&
        !r.notification.seen &&
        r.status !== "Done" &&
        when(r) <= iso(addDays(parseISO(today), 7)) &&
        (!r.habit || due(r, today)),
    )
    .sort((a, b) => when(a).localeCompare(when(b)));
export function Meter({ value }: { value: number }) {
  return (
    <div className="meter">
      <progress value={value} max={100} />
      <span>{value}%</span>
    </div>
  );
}
export function Item({
  r,
  c,
  day,
  compact = false,
}: {
  r: Row;
  c: Context;
  day?: string;
  compact?: boolean;
}) {
  const d = day || c.today,
    h = r.habit,
    done = h ? logged(r, d) : r.status === "Done";
  const can = h
    ? due(r, d) && d <= c.today
    : [
        "Focus",
        "Priority",
        "Task",
        "Milestone",
        "Lesson",
        "Assignment",
        "Reminder",
      ].includes(r.kind);
  const img = r.files.find((f) => f.mime.startsWith("image"));
  return (
    <div className="item">
      {can && (
        <button
          className="tick"
          aria-label={(done ? "Undo " : "Complete ") + r.title}
          aria-pressed={done}
          onClick={() =>
            c.commit(
              h
                ? { action: "log", id: r.id, day: d, checked: !done }
                : {
                    ...payload(r),
                    status: done ? "To do" : "Done",
                    progress: done ? 0 : 100,
                  },
            )
          }
        >
          {done && <Check size={16} />}
        </button>
      )}
      <button className="itemText" onClick={() => c.open(r)}>
        {img && !compact && (
          <img className="thumb" src={fileUrl(img.id)} alt="" />
        )}
        <span className={can && done ? "line-through opacity-60" : ""}>
          {r.title}
        </span>
        <em>
          {r.kind} {r.time && " · " + r.time}
          {!h && " · " + fmt(when(r))}
          {r.priority === "High" ? " · High priority" : ""}
          {r.kind === "Application" && " · " + r.status}
          {r.tags && " · " + r.tags}
        </em>
        {!compact && h && <HabitStats r={r} today={c.today} />}
        {r.finance && (
          <strong>{money(cents(r.finance.amount), r.finance.currency)}</strong>
        )}
        {!h &&
          (track(r.area, r.kind) || r.kind === "Savings goal") &&
          !["Focus", "Priority", "Task", "Lesson", "Milestone"].includes(
            r.kind,
          ) && <Meter value={progress(r, c.data.rows)} />}
      </button>
    </div>
  );
}
function HabitStats({ r, today }: { r: Row; today: string }) {
  const s = stats(r, today);
  return (
    <em>
      {s.streak} in a row · {s.week}% this week · {s.month}% this month ·{" "}
      {s.missed} missed
    </em>
  );
}
export function List({
  rows,
  c,
  day,
  compact,
}: {
  rows: Row[];
  c: Context;
  day?: string;
  compact?: boolean;
}) {
  return rows.length ? (
    rows.map((r) => <Item key={r.id} r={r} c={c} day={day} compact={compact} />)
  ) : (
    <p className="quiet">No entries yet.</p>
  );
}
function Trend({ c }: { c: Context }) {
  const points = Array.from({ length: 7 }, (_, i) => {
    const date = iso(addDays(parseISO(c.today), i - 6)),
      scheduled = c.data.rows.filter((r) => due(r, date));
    return {
      day: fmt(date, "EEE"),
      Completed: scheduled.filter((r) => logged(r, date)).length,
      Scheduled: scheduled.length,
    };
  });
  return (
    <div className="chart">
      <ResponsiveContainer width="100%" height={152} minWidth={0}>
        <AreaChart data={points} margin={{ left: 12, right: 16, top: 10 }}>
          <XAxis
            dataKey="day"
            tickLine={false}
            axisLine={false}
            fontSize={12}
          />
          <YAxis
            hide
            allowDecimals={false}
            domain={[0, (max: number) => Math.max(1, max)]}
          />
          <Tooltip />
          <Area
            dataKey="Scheduled"
            isAnimationActive={false}
            stroke="#afa696"
            strokeDasharray="4 4"
            fill="#f5f2ea"
          />
          <Area
            dataKey="Completed"
            isAnimationActive={false}
            stroke="#92703d"
            strokeWidth={2}
            fill="#e8d7b6"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
export function Transformation({ c }: { c: Context }) {
  const { start, end } = c.data.profile!;
  const elapsed = Math.max(
    0,
    differenceInCalendarDays(parseISO(c.today), parseISO(start)),
  );
  return (
    <>
      <div className="spread">
        <p>
          {fmt(start)} – {fmt(end)}
        </p>
        <em>Time elapsed</em>
      </div>
      <Meter
        value={percent(
          elapsed,
          differenceInCalendarDays(parseISO(end), parseISO(start)) + 1,
        )}
      />
    </>
  );
}
export function Overview({ c }: { c: Context }) {
  const {
    data: { rows, profile: p },
    today,
  } = c;
  const habits = rows.filter((r) => due(r, today)),
    focus = rows.filter((r) => r.date === today && r.kind === "Focus");
  const goals = rows.filter(
    (r) => r.kind === "Goal" && progress(r, rows) < 100,
  );
  const panels: [string, number, string, Row[]][] = [
    [
      "Today's priorities",
      0,
      "Priority",
      rows.filter(
        (r) =>
          !r.habit &&
          (r.date === today || r.deadline === today) &&
          (r.kind === "Priority" || r.priority === "High" || r.kind === "Task"),
      ),
    ],
    ["Active goals", 5, "Goal", goals],
    ["Learning", 6, "Course", rows.filter((r) => r.kind === "Course")],
    ["Career", 7, "Application", rows.filter((r) => r.area === areas[7])],
    [
      "Savings",
      8,
      "Savings goal",
      rows.filter((r) => r.kind === "Savings goal"),
    ],
    [
      "Upcoming",
      13,
      "Event",
      rows
        .filter((r) => !r.habit && r.date >= today && r.notification)
        .sort((a, b) => a.date.localeCompare(b.date)),
    ],
    [
      "Deadlines",
      13,
      "Deadline",
      rows
        .filter(
          (r) => r.status !== "Done" && (r.deadline || r.kind === "Deadline"),
        )
        .sort((a, b) => when(a).localeCompare(when(b))),
    ],
    [
      "Achievements",
      12,
      "Achievement",
      rows.filter((r) => r.kind === "Achievement" || r.status === "Done"),
    ],
    [
      "Recent writing",
      10,
      "Daily journal",
      rows.filter((r) => r.area === areas[10]),
    ],
  ];
  const add = (n: number, kind: string) =>
    c.edit({ area: areas[n], kind, date: today });
  return (
    <>
      <div className="welcome">
        <div>
          <small>{fmt(today, "EEEE, MMMM d, yyyy")}</small>
          <h1>
            Welcome, <i>{p!.preferred || p!.name.split(" ")[0]}.</i>
          </h1>
        </div>
        <Button variant="outline" onClick={() => add(10, "Daily journal")}>
          <Pencil size={16} />
          Write in journal
        </Button>
      </div>
      <div className="gridHome">
        <section className="hero">
          <small>BECOMING HER</small>
          <h2>WHO AM I BECOMING TODAY?</h2>
          <button onClick={() => c.go(2)}>
            My transformation <ArrowUpRight size={17} />
          </button>
        </section>
        <section className="card">
          <div className="spread">
            <h3>Daily focus</h3>
            <em>{focus.filter((r) => r.status === "Done").length} / 3</em>
          </div>
          {focus.map((r) => (
            <Item key={r.id} c={c} r={r} compact />
          ))}
          {Array.from({ length: 3 - focus.length }, (_, i) => (
            <button key={i} className="addLine" onClick={() => add(0, "Focus")}>
              <Plus size={17} />
              Add a focus
            </button>
          ))}
        </section>
        <section className="card">
          <div className="spread">
            <h3>Habit rhythm</h3>
            <button
              className="icon"
              aria-label="Add habit"
              onClick={() => add(5, "Habit")}
            >
              <Plus />
            </button>
          </div>
          <p>
            {habits.filter((r) => logged(r, today)).length} of {habits.length}{" "}
            complete today
          </p>
          <Trend c={c} />
          {!rows.some((r) => r.habit) && (
            <button className="link" onClick={() => add(5, "Habit")}>
              Set up a habit
            </button>
          )}
          {habits.map((r) => (
            <Item key={r.id} c={c} r={r} compact />
          ))}
        </section>
        <section className="card">
          <h3>Becoming Her</h3>
          <Transformation c={c} />
          <p>
            {rows.filter((r) => r.pillarId).length} entries across{" "}
            {new Set(rows.map((r) => r.pillarId).filter(Boolean)).size} pillars
          </p>
          <button className="addLine" onClick={() => add(2, "Weekly review")}>
            <Plus size={17} />
            Weekly review
          </button>
        </section>
        {panels.map(([label, n, kind, list]) => (
          <section key={label} className="card">
            <div className="spread">
              <h3>{label}</h3>
              <button
                className="icon"
                aria-label={"Add " + kind}
                onClick={() => add(n, kind)}
              >
                <Plus />
              </button>
            </div>
            {list.length ? (
              <List
                c={c}
                rows={list.slice(0, n === 0 ? undefined : 4)}
                compact
              />
            ) : (
              <button className="addLine" onClick={() => add(n, kind)}>
                Add {kind.toLowerCase()}
              </button>
            )}
            {n !== 0 && list.length > 4 && (
              <button className="link" onClick={() => c.go(n)}>
                View all
              </button>
            )}
          </section>
        ))}
      </div>
    </>
  );
}
export function Calendar({ c }: { c: Context }) {
  const [mode, setMode] = useState("Month"),
    [day, setDay] = useState(parseISO(c.today));
  const scheduled = (d: string) =>
    c.data.rows
      .filter((r) => (r.habit ? due(r, d) : r.date === d || r.deadline === d))
      .sort(byTime);
  const move = (n: number) =>
    setDay(
      mode === "Month"
        ? addMonths(day, n)
        : addDays(day, n * (mode === "Week" ? 7 : 1)),
    );
  return (
    <>
      <div className="spread">
        <div className="actions">
          {["Day", "Week", "Month"].map((m) => (
            <button
              className="chip"
              key={m}
              aria-pressed={m === mode}
              onClick={() => setMode(m)}
            >
              {m}
            </button>
          ))}
        </div>
        <button className="link" onClick={() => setDay(parseISO(c.today))}>
          Today
        </button>
      </div>
      <div className="calendar">
        <section className="card">
          <div className="spread">
            <button
              className="icon"
              aria-label="Previous"
              onClick={() => move(-1)}
            >
              <ChevronLeft />
            </button>
            <h3>{format(day, "MMMM yyyy")}</h3>
            <button className="icon" aria-label="Next" onClick={() => move(1)}>
              <ChevronRight />
            </button>
          </div>
          {mode === "Month" ? (
            <DayPicker
              mode="single"
              weekStartsOn={1}
              hideNavigation
              month={day}
              selected={day}
              today={parseISO(c.today)}
              onSelect={(d) => d && setDay(d)}
              modifiers={{ busy: (d) => scheduled(iso(d)).length > 0 }}
              modifiersClassNames={{ busy: "busy" }}
            />
          ) : mode === "Week" ? (
            Array.from({ length: 7 }, (_, i) => {
              const d = addDays(startOfWeek(day, { weekStartsOn: 1 }), i),
                items = scheduled(iso(d));
              return (
                <button
                  className="weekrow"
                  key={i}
                  aria-pressed={iso(d) === iso(day)}
                  onClick={() => setDay(d)}
                >
                  <b>{format(d, "EEE d")}</b>
                  <span>{items.map((x) => x.title).join(", ") || "—"}</span>
                </button>
              );
            })
          ) : (
            <label>
              Agenda date
              <input
                type="date"
                value={iso(day)}
                onChange={(e) =>
                  e.target.value && setDay(parseISO(e.target.value))
                }
              />
            </label>
          )}
        </section>
        <section className="card">
          <div className="spread">
            <h3>{format(day, "EEE, MMM d")}</h3>
            <button
              className="icon"
              aria-label="Add event"
              onClick={() =>
                c.edit({ area: areas[13], kind: "Event", date: iso(day) })
              }
            >
              <Plus />
            </button>
          </div>
          <List c={c} rows={scheduled(iso(day))} day={iso(day)} />
        </section>
      </div>
    </>
  );
}
export function Finances({ c }: { c: Context }) {
  const cur = c.data.profile!.currency,
    month = c.today.slice(0, 7),
    rows = c.data.rows.filter((r) => r.date.startsWith(month));
  const income = total(rows, "Income", cur),
    cost = total(rows, "Expense", cur);
  return (
    <section className="card">
      <small>
        {fmt(c.today, "MMMM yyyy")} · {cur}
      </small>
      <div className="totals">
        {[
          ["Income", income],
          ["Expenses", cost],
          ["Net", income - cost],
        ].map(([k, v]) => (
          <div key={String(k)}>
            <em>{String(k)}</em>
            <h3>{money(v as bigint, cur)}</h3>
          </div>
        ))}
      </div>
      {rows
        .filter((r) => r.kind === "Budget" && r.finance?.currency === cur)
        .map((r) => {
          const used = total(
            rows.filter(
              (x) =>
                !r.finance!.category ||
                x.finance?.category === r.finance!.category,
            ),
            "Expense",
            cur,
          );
          return (
            <div key={r.id}>
              {r.title} · {money(used, cur)} spent of{" "}
              {money(cents(r.finance!.amount), cur)}
              <Meter
                value={percent(Number(used), Number(cents(r.finance!.amount)))}
              />
            </div>
          );
        })}
    </section>
  );
}
export function Detail({ c, r }: { c: Context; r: Row }) {
  const parent = c.data.rows.find((x) => x.id === r.parentId),
    children = c.data.rows.filter((x) => x.parentId === r.id),
    cv = r.kind === "CV";
  const links =
    r.kind === "Savings goal"
      ? ["Contribution"]
      : r.kind === "Course" && r.area === areas[6]
        ? ["Module", "Lesson", "Certificate"]
        : r.kind === "Module"
          ? ["Lesson"]
          : r.kind === "Application"
            ? ["Interview", "Follow-up"]
            : ["Task", "Milestone"];
  return (
    <>
      <article className={cv ? "resume" : ""}>
        <small>{cv ? "Curriculum vitae" : r.kind + " · " + fmt(r.date)}</small>
        <h2>{cv ? r.details.Name || c.data.profile!.name : r.title}</h2>
        {!cv && (
          <p>
            {r.time} {r.deadline && "Due " + fmt(r.deadline)} · {r.priority}{" "}
            priority {r.tags}
          </p>
        )}
        {r.body && (
          <div className="prose">
            <Markdown>{r.body}</Markdown>
          </div>
        )}
        {Object.entries(r.details).map(
          ([k, v]) =>
            v &&
            !(cv && k === "Name") && (
              <section key={k}>
                <h4>{k}</h4>
                <div className="pre">
                  {/^https?:\/\/\S+$/.test(v) ? (
                    <a href={v} rel="noreferrer" target="_blank">
                      {v}
                    </a>
                  ) : (
                    v
                  )}
                </div>
              </section>
            ),
        )}
      </article>
      {r.finance && (
        <p>
          {money(cents(r.finance.amount), r.finance.currency)} ·{" "}
          {r.finance.category} {r.finance.method}{" "}
          {r.finance.quantity &&
            r.finance.quantity + " units at " + r.finance.price}
        </p>
      )}
      {r.kind === "Savings goal" && (
        <p>
          Saved{" "}
          {money(
            total(children, "Contribution", r.finance!.currency),
            r.finance!.currency,
          )}
        </p>
      )}
      {!r.habit && track(r.area, r.kind) && (
        <>
          <p>
            {r.status} ·{" "}
            {children.some((x) =>
              ["Task", "Lesson", "Module", "Milestone"].includes(x.kind),
            )
              ? "From linked steps"
              : "Progress"}
          </p>
          <Meter value={progress(r, c.data.rows)} />
        </>
      )}
      {r.habit && (
        <>
          <HabitStats r={r} today={c.today} />
          <div className="actions">
            {Array.from({ length: 28 }, (_, i) =>
              iso(addDays(parseISO(c.today), i - 27)),
            )
              .filter((d) => due(r, d))
              .map((d) => (
                <button
                  className="chip"
                  key={d}
                  aria-pressed={logged(r, d)}
                  onClick={() =>
                    c.commit({
                      action: "log",
                      id: r.id,
                      day: d,
                      checked: !logged(r, d),
                    })
                  }
                >
                  {fmt(d, "MMM d")}
                </button>
              ))}
          </div>
        </>
      )}
      {r.files.map((f) => (
        <div key={f.id} className="spread">
          <a href={fileUrl(f.id)} target="_blank" rel="noreferrer">
            {f.mime.startsWith("image/") ? (
              <img src={fileUrl(f.id)} alt={f.name} />
            ) : (
              <FileText />
            )}
            {f.name}
          </a>
          <button
            className="icon"
            aria-label="Remove file"
            onClick={() =>
              confirm("Delete this attachment?") &&
              c.commit({ action: "removeFile", id: f.id })
            }
          >
            <Trash2 />
          </button>
        </div>
      ))}
      {parent && (
        <button className="link" onClick={() => c.open(parent)}>
          Part of {parent.title}
        </button>
      )}
      {children.length > 0 && <List c={c} rows={children} compact />}
      <div className="actions">
        {cv && (
          <Button onClick={() => window.print()}>
            <Printer size={16} />
            Print / Save PDF
          </Button>
        )}
        <Button
          onClick={() =>
            c.edit({ area: r.area, kind: r.kind, row: r, date: r.date })
          }
        >
          <Pencil size={16} />
          Edit
        </Button>
        <Button
          variant="outline"
          onClick={() =>
            confirm(
              "Delete this entry and its files? Linked entries will remain.",
            ) && c.commit({ action: "delete", id: r.id })
          }
        >
          Delete
        </Button>
      </div>
      {!cv && (
        <div className="actions">
          {links.map((k) => (
            <button
              className="chip"
              key={k}
              onClick={() =>
                c.edit({
                  area: kinds[areas.indexOf(r.area)].includes(k)
                    ? r.area
                    : areas[5],
                  kind: k,
                  date: c.today,
                  parentId: r.id,
                  pillarId: r.pillarId || undefined,
                })
              }
            >
              + {k}
            </button>
          ))}
        </div>
      )}
      {(track(r.area, r.kind) || r.kind === "Application") && (
        <details>
          <summary>Progress history</summary>
          {r.history.map((h, i) => (
            <p key={i}>
              {new Date(h.at).toLocaleString("en-GB", {
                timeZone: c.data.profile!.zone,
              })}{" "}
              · {h.status} {r.kind !== "Application" && h.progress + "%"}
            </p>
          ))}
        </details>
      )}
    </>
  );
}
export function Board({ rows, c }: { rows: Row[]; c: Context }) {
  return (
    <div className="board">
      {stages("Task").map((s) => (
        <section className="card" key={s}>
          <h3>{s}</h3>
          {rows
            .filter((r) => r.status === s)
            .map((r) => (
              <div key={r.id}>
                <Item r={r} c={c} />
                <select
                  aria-label={"Move " + r.title}
                  value={s}
                  onChange={(e) =>
                    c.commit({
                      ...payload(r),
                      status: e.target.value,
                      progress:
                        e.target.value === "Done"
                          ? 100
                          : r.progress === 100
                            ? 0
                            : r.progress,
                    })
                  }
                >
                  {stages("Task").map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </div>
            ))}
        </section>
      ))}
    </div>
  );
}
