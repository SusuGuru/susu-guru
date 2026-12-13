"use client";
import { useState, useEffect, useRef } from "react";
import {
  House,
  UserRound,
  Sparkles,
  BookHeart,
  Sprout,
  Target,
  GraduationCap,
  BriefcaseBusiness,
  Wallet,
  HeartPulse,
  BookOpen,
  FolderKanban,
  Images,
  CalendarDays,
  Settings2,
  Bell,
  Search,
  PanelLeft,
  Plus,
  Menu,
  X,
  ChevronLeft,
  LogOut,
} from "lucide-react";
import { areas, kinds, todayIn, type Data, type Row } from "@/lib/model";
import {
  Brand,
  Login,
  Modal,
  Settings,
  Editor,
  fileUrl,
  type Draft,
  type Commit,
} from "@/components/forms";
import {
  Overview,
  List,
  Detail,
  Board,
  Calendar,
  Finances,
  Transformation,
  reminders,
  type Context,
} from "@/components/views";
import { Button } from "@/components/ui/button";
import { Vault, Studio } from "@/components/career";
import { eligible } from "@/lib/career";
const icons = [
  House,
  UserRound,
  Sparkles,
  BookHeart,
  Sprout,
  Target,
  GraduationCap,
  BriefcaseBusiness,
  Wallet,
  HeartPulse,
  BookOpen,
  FolderKanban,
  Images,
  CalendarDays,
  Settings2,
];
const matches = (r: Row, q: string) =>
  [
    r.title,
    r.body,
    r.tags,
    r.kind,
    r.area,
    r.date,
    r.deadline,
    r.status,
    ...Object.values(r.details),
    r.finance?.category,
  ]
    .join(" ")
    .toLowerCase()
    .includes(q.trim().toLowerCase());
async function load() {
  const response = await fetch("/api", { cache: "no-store" });
  if (response.status === 401) return null;
  if (!response.ok)
    throw Error(
      "Unable to open your space. Check your connection and try again.",
    );
  return (await response.json()) as Data;
}
export default function Home() {
  const [data, setData] = useState<Data | null>(),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false);
  const [page, setPage] = useState(0),
    [menu, setMenu] = useState(false),
    [collapsed, collapse] = useState(false),
    [panel, setPanel] = useState(""),
    [draft, setDraft] = useState<Draft>(),
    [q, query] = useState(""),
    [filter, setFilter] = useState(""),
    [board, toggle] = useState(false),
    [pillar, select] = useState(""),
    [search, setSearch] = useState("");
  const lock = useRef(false);
  useEffect(() => {
    load()
      .then(setData)
      .catch((e) => setError(e.message));
    if ("serviceWorker" in navigator)
      navigator.serviceWorker
        .register("/sw.js")
        .catch(() => setNotice("Offline page unavailable."));
  }, []);
  function close() {
    setPanel("");
    setDraft(undefined);
    setSearch("");
    setError("");
  }
  function go(n: number) {
    close();
    setPage(n);
    setMenu(false);
    setFilter("");
    query("");
    select("");
    toggle(false);
    window.scrollTo(0, 0);
  }
  const commit: Commit = async (value, files = []) => {
    if (lock.current) return false;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.set("data", JSON.stringify(value));
      let bytes = 0;
      for (const f of files)
        if (f instanceof File && f.size) {
          bytes += f.size;
          form.append("file", f);
        }
      if (bytes > 3500000)
        throw Error("Please keep attachments under 3.5 MB per save.");
      const res = await fetch("/api", { method: "POST", body: form });
      if (res.status === 401) {
        setData(null);
        go(0);
      }
      if (!res.ok) throw Error((await res.json()).error || "Save failed.");
      if (["logout", "erase"].includes(String(value.action))) {
        setData(null);
        go(0);
        return true;
      }
      const updated = await load();
      setData(updated);
      if (value.action === "profile" && !data?.profile) window.scrollTo(0, 0);
      if (!["log", "seen", "removeFile"].includes(String(value.action)))
        close();
      setNotice(value.action === "delete" ? "Entry deleted" : "Saved");
      setTimeout(() => setNotice(""), 2200);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please retry.");
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  const alert = (
    <>
      {error ? (
        <button
          role="alert"
          className="toast error"
          onClick={() =>
            data === undefined ? location.reload() : setError("")
          }
        >
          {error} {data === undefined ? "Retry" : "×"}
        </button>
      ) : (
        (busy || notice) && (
          <div className="toast" role="status">
            {busy ? "Working…" : notice}
          </div>
        )
      )}
    </>
  );
  if (data === undefined)
    return (
      <main>
        <Brand />
        {alert}
      </main>
    );
  if (!data)
    return (
      <>
        <Login commit={commit} />
        {alert}
      </>
    );
  if (!data.profile)
    return (
      <main>
        <Settings data={data} commit={commit} />
        <Button variant="ghost" onClick={() => commit({ action: "logout" })}>
          Sign out
        </Button>
        {alert}
      </main>
    );
  const p = data.profile,
    today = todayIn(p.zone),
    current = areas[page],
    active = data.pillars.find((x) => x.id === pillar),
    selected = data.rows.find((x) => x.id === panel);
  const rows = data.rows.filter(
    (r) =>
      (pillar ? r.pillarId === pillar : r.area === current) &&
      (page !== 7 || !!filter || !!q || (!eligible(r) && r.kind !== "Career document")) &&
      (!filter || r.kind === filter) &&
      matches(r, q),
  );
  const notifications = reminders(data.rows, today);
  function edit(d: Draft) {
    setDraft(d);
    setPanel("edit");
  }
  const c: Context = {
    data,
    today,
    open: (r) => setPanel(r.id),
    edit,
    commit,
    go,
  };
  function add(
    kind = filter && kinds[page]?.includes(filter)
      ? filter
      : kinds[page]?.[0] || "Focus",
  ) {
    edit({
      area: page === 14 ? areas[0] : current,
      kind,
      date: today,
      pillarId: pillar,
    });
  }
  const avatar = data.photo ? (
    <img src={fileUrl(data.photo.id)} alt="" />
  ) : (
    p.name[0]
  );
  const caption =
    page === 12
      ? "The story of my becoming"
      : page === 2
        ? "My transformation"
        : page === 1
          ? "Know yourself"
          : page === 10
            ? "A space to reflect"
            : "Becoming Her";
  return (
    <div
      className={
        "shell " + (collapsed ? "collapsed " : "") + (menu ? "expanded" : "")
      }
    >
      {menu && (
        <button
          aria-label="Close menu"
          className="veil"
          onClick={() => setMenu(false)}
        />
      )}
      <aside>
        <div className="spread">
          <Brand />
          <button
            className="mobile icon"
            aria-label="Dismiss navigation"
            onClick={() => setMenu(false)}
          >
            <X />
          </button>
        </div>
        <nav>
          {areas.map((a, i) => {
            const Icon = icons[i];
            return (
              <button
                title={a}
                aria-current={page === i ? "page" : undefined}
                key={a}
                onClick={() => go(i)}
              >
                <Icon size={19} />
                <span>{a}</span>
              </button>
            );
          })}
        </nav>
      </aside>
      <div className="content">
        <header>
          <button
            className="icon desktop"
            aria-label="Toggle sidebar"
            onClick={() => collapse(!collapsed)}
          >
            <PanelLeft />
          </button>
          <button
            aria-label="Open menu"
            className="icon mobile"
            onClick={() => setMenu(true)}
          >
            <Menu />
          </button>
          <span className="mobile wordmark">SUSUGURU</span>
          <button
            className="find"
            aria-label="Search"
            onClick={() => setPanel("search")}
          >
            <Search size={19} />
            <span>Search my space</span>
          </button>
          <Button
            className="quick"
            aria-label="Quick add"
            onClick={() => setPanel("quick")}
          >
            <Plus size={18} />
            <span>Quick add</span>
          </Button>
          <button
            className="icon"
            aria-label="Notifications"
            onClick={() => setPanel("notifications")}
          >
            <Bell />
            {notifications.length > 0 && <b />}
          </button>
          <button
            className="avatar"
            aria-label="Profile"
            onClick={() => setPanel("profile")}
          >
            {avatar}
          </button>
        </header>
        <main>
          {page === 0 ? (
            <Overview c={c} />
          ) : (
            <>
              <div className="welcome">
                <div>
                  <small>{caption}</small>
                  <h1>{active?.name || current}</h1>
                </div>
                {page !== 14 && (
                  <Button onClick={() => add()}>
                    <Plus size={17} />
                    New entry
                  </Button>
                )}
              </div>
              {page === 14 ? (
                <Settings data={data} commit={commit} />
              ) : page === 13 ? (
                <Calendar c={c} />
              ) : (
                <>
                  {page===7 && <Vault c={c} launch={()=>setPanel("studio")}/>}
                  {page === 1 && (
                    <button
                      className="banner"
                      onClick={() => {
                        const r = data.rows.find(
                          (x) => x.kind === "The woman I am becoming",
                        );
                        if (r) c.open(r);
                        else add("The woman I am becoming");
                      }}
                    >
                      The woman I am becoming <Sparkles />
                    </button>
                  )}
                  {page === 2 &&
                    (active ? (
                      <button
                        className="link"
                        onClick={() => {
                          select("");
                          setFilter("");
                          query("");
                        }}
                      >
                        <ChevronLeft /> All pillars
                      </button>
                    ) : (
                      <section className="card">
                        <Transformation c={c} />
                        <div className="pillars">
                          {data.pillars.map((x, i) => (
                            <button
                              key={x.id}
                              onClick={() => {
                                select(x.id);
                                query("");
                                setFilter("");
                              }}
                            >
                              <small>{String(i + 1).padStart(2, "0")}</small>
                              {x.name}
                              <em>
                                {
                                  data.rows.filter((r) => r.pillarId === x.id)
                                    .length
                                }{" "}
                                entries
                              </em>
                            </button>
                          ))}
                        </div>
                      </section>
                    ))}
                  {page === 8 && <Finances c={c} />}
                  {page===7 && <h3 className="mt-8">Applications &amp; career activity</h3>}
                  <div className="filters">
                    <input
                      value={q}
                      aria-label="Filter records"
                      placeholder="Search titles, notes, tags or dates"
                      onChange={(e) => query(e.target.value)}
                    />
                    <select
                      aria-label="Filter type"
                      value={filter}
                      onChange={(e) => setFilter(e.target.value)}
                    >
                      <option value="">All types</option>
                      {Array.from(
                        new Set([
                          ...kinds[page],
                          ...(page===7?["Career document"]:[]),
                          ...data.rows
                            .filter((r) => pillar && r.pillarId === pillar)
                            .map((r) => r.kind),
                        ]),
                      ).map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                    {page === 11 && (
                      <Button variant="outline" onClick={() => toggle(!board)}>
                        {board ? "List" : "Kanban"}
                      </Button>
                    )}
                  </div>
                  {board ? (
                    <Board rows={rows} c={c} />
                  ) : (
                    <section
                      className={"card " + (page === 12 ? "timeline" : "")}
                    >
                      {rows.length ? (
                        <List c={c} rows={rows} />
                      ) : (
                        <div className="empty">
                          <h3>
                            {q
                              ? "No matching entries"
                              : "Where would you like to begin?"}
                          </h3>
                          <div className="actions">
                            {(page===7&&!filter ? ["Application","Interview","Follow-up","Contact"] : kinds[page])
                              .filter((t) => !filter || filter === t)
                              .map((t) => (
                                <button
                                  className="chip"
                                  key={t}
                                  onClick={() => add(t)}
                                >
                                  + {t}
                                </button>
                              ))}
                          </div>
                        </div>
                      )}
                    </section>
                  )}
                </>
              )}
            </>
          )}
        </main>
      </div>
      {panel ? (
        <Modal key={panel} close={close}>
          {panel === "profile" && (
            <>
              <h2>{p.name}</h2>
              <p>{p.headline}</p>
              <p>{p.introduction}</p>
              <div className="actions">
                <Button onClick={() => go(14)}>Settings</Button>
                <Button
                  variant="outline"
                  onClick={() => commit({ action: "logout" })}
                >
                  <LogOut size={16} />
                  Sign out
                </Button>
              </div>
            </>
          )}
          {panel === "quick" && (
            <>
              <h2>Quick add</h2>
              <div className="pillars">
                {[
                  [0, "Focus"],
                  [0, "Priority"],
                  [5, "Goal"],
                  [5, "Habit"],
                  [13, "Task"],
                  [13, "Event"],
                  [8, "Expense"],
                  [10, "Daily journal"],
                  [9, "Daily check-in"],
                  [3, "Prayer journal"],
                ].map(([n, k]) => (
                  <button
                    key={k}
                    onClick={() =>
                      edit({
                        area: areas[Number(n)],
                        kind: String(k),
                        date: today,
                      })
                    }
                  >
                    <Plus size={16} />
                    {k}
                  </button>
                ))}
              </div>
            </>
          )}
          {panel === "search" && (
            <>
              <h2>Search my space</h2>
              <input
                aria-label="Global search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Type to search"
              />
              {search && (
                <List
                  c={c}
                  rows={data.rows.filter((r) => matches(r, search))}
                />
              )}
            </>
          )}
          {panel === "notifications" && (
            <>
              <h2>Notifications</h2>
              <p>Overdue and coming up in the next seven days</p>
              {!notifications.length && <p>You’re all caught up.</p>}
              {notifications.map((r) => (
                <div key={r.id}>
                  <List c={c} rows={[r]} />
                  <button
                    className="link"
                    onClick={() => commit({ action: "seen", id: r.id })}
                  >
                    Dismiss
                  </button>
                </div>
              ))}
            </>
          )}
          {draft && <Editor draft={draft} data={data} commit={commit} />}
          {panel==="studio" || selected?.kind==="Career document"
            ? <Studio c={c} row={selected}/>
            : selected && <Detail c={c} r={selected} />}
          {alert}
        </Modal>
      ) : (
        alert
      )}
    </div>
  );
}
