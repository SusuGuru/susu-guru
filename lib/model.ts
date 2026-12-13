import { addDays, format, parseISO, startOfWeek } from "date-fns";
export const split = (s: string) => (s ? s.split("|") : []);
export const areas = split(
  "Overview|My Identity|Becoming Her|Spiritual Life|Personal Growth|Goals & Habits|Education|Career|Finances|Wellbeing|Journal|Projects|Life Archive|Calendar|Settings",
);
export const pillars = split(
  "Spiritual development|Personal identity|Intellectual development|Education|Career and professional growth|Financial independence|Health and wellbeing|Emotional maturity|Discipline and consistency|Purpose and legacy",
);
export const kinds = [
  "Focus|Priority",
  "Biography|Personal history|Core values|Principles|Strengths|Weaknesses|Interests|Passions|Personal mission|Vision statement|Personal boundaries|Areas for improvement|Future aspirations|The woman I am becoming",
  "Pillar vision|Goal|Habit|Milestone|Task|Reflection|Weekly review|Monthly review|Quarterly review|Annual reflection",
  "Prayer journal|Bible study|Scripture|Sermon notes|Prayer request|Gratitude|Spiritual goal|Church activity|Answered prayer|Reflection",
  "Skill|Book|Course|Personal challenge|Communication|Confidence|Leadership|Emotional intelligence|Discipline|Knowledge|Experience|Milestone",
  "Goal|Habit|Milestone|Task",
  "Course|Module|Lesson|Qualification|Institution|Certification|Training|Study session|Assignment|Study notes|Skill|Certificate",
  "Application|Professional profile|Work experience|Internship|Volunteering|Technical skill|Soft skill|Award|Achievement|Reference|Existing CV|Work sample|Interview|Follow-up|CV|Portfolio project|Contact",
  "Expense|Income|Budget|Savings goal|Contribution|Investment|Debt|Obligation|Financial goal",
  "Daily check-in|Mood|Sleep|Energy|Exercise|Movement|Nutrition|Self-care|Daily routine|Wellness goal",
  "Daily journal|Weekly reflection|Monthly reflection|Gratitude|Lessons learned|Personal victory|Difficult experience|Letter to myself|Future-self letter",
  "Personal project|Business idea|Entrepreneurial venture|Creative project|Research|Side project|Task|Milestone|Resource|Note",
  "Memory|Photograph|Certificate|Achievement|Experience|Milestone|Important document|Letter|Personal reflection",
  "Event|Appointment|Task|Deadline|Study session|Interview|Reminder|Habit",
].map(split);
export const fields: Record<string, string> = {
  "The woman I am becoming":
    "Spiritually|Intellectually|Professionally|Financially|Emotionally|Personally",
  "Pillar vision": "Vision|Current state|Desired state",
  Goal: "Category|Starting point|Target outcome",
  Application:
    "Company|Position|Source|Salary or stipend|Interviews|Follow-ups|Contacts",
  "Professional profile": "Headline|Contact information|Biography|Skills|Expertise|Interests",
  Internship: "Organisation|Job title|Responsibilities|Achievements|End date",
  Volunteering: "Organisation|Role|Responsibilities|Achievements|End date",
  "Technical skill":"Proficiency|Evidence",
  "Soft skill":"Evidence",
  Reference:"Organisation|Relationship|Contact information",
  Award:"Issuer",
  "Work sample":"Role|Technologies|Results|Links",
  "Existing CV":"Contact information|Professional summary|Work experience|Education|Certifications|Skills|Projects",
  "Work experience":
    "Organisation|Job title|Responsibilities|Achievements|End date",
  CV: "Name|Contact information|Professional summary|Work experience|Education|Certifications|Skills|Projects",
  "Portfolio project": "Problem|Solution|Role|Technologies|Results|Links",
  "Daily check-in":
    "Mood|Hours of sleep|Energy|Exercise|Movement|Nutrition|Self-care|Daily routines",
  Course: "Institution|Instructor|Schedule",
  Qualification: "Institution|Field of study",
  Certification: "Issuer|Credential URL",
  Resource: "URL",
  Interview: "Company|Location|Contact",
  "Study session": "Location",
  Scripture: "Reference",
  Investment: "Asset type",
  Book: "Author",
};
export const extra = (area: string, kind: string) => [
  ...split(fields[kind] || ""),
  ...(area === areas[4] ? split("Category|Starting point|Target outcome") : []),
];
export const categories = split(
  "Spiritual|Personal|Educational|Career|Financial|Health|Lifestyle|Relationships|Entrepreneurship",
);
export const stages = (k: string) =>
  split(
    k === "Application"
      ? "Interested|Preparing|Applied|Assessment|Interview|Offer|Rejected|Withdrawn"
      : "To do|In progress|Done",
  );
export const track = (a: string, k: string) =>
  [4, 5, 6, 11].includes(areas.indexOf(a)) ||
  [
    "Goal",
    "Task",
    "Milestone",
    "Focus",
    "Priority",
    "Spiritual goal",
    "Wellness goal",
    "Financial goal",
    "Portfolio project",
    "Pillar vision",
    "Assignment",
  ].includes(k);
export const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const iso = (d: Date) => format(d, "yyyy-MM-dd");
export const todayIn = (zone: string) =>
  new Intl.DateTimeFormat("sv-SE", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
export type Profile = {
  name: string;
  preferred: string;
  introduction: string;
  headline: string;
  aspirations: string;
  currency: string;
  zone: string;
  start: string;
  end: string;
};
export type FileInfo = { id: string; mime: string; name: string };
export type Row = {
  id: string;
  area: string;
  kind: string;
  title: string;
  body: string;
  tags: string;
  date: string;
  time: string;
  deadline: string;
  priority: string;
  status: string;
  progress: number;
  details: Record<string, string>;
  parentId: string | null;
  pillarId: string | null;
  habit: null | { weekdays: number[]; logs: { date: string }[] };
  finance: null | {
    amount: string;
    price: string | null;
    quantity: string | null;
    currency: string;
    method: string;
    category: string;
  };
  history: { at: string; progress: number; status: string }[];
  files: FileInfo[];
  notification: null | { seen: boolean };
};
export type Data = {
  profile: Profile | null;
  photo?: FileInfo;
  pillars: { id: string; name: string }[];
  rows: Row[];
};
export const cents = (s: string) => {
  const [a, b = ""] = s.split(".");
  return BigInt(a) * 100n + BigInt(b.padEnd(2, "0"));
};
export function total(rows: Row[], kind: string, currency: string) {
  return rows.reduce(
    (s, r) =>
      s +
      (r.kind === kind && r.finance?.currency === currency
        ? cents(r.finance.amount)
        : 0n),
    0n,
  );
}
export function money(n: bigint, c: string) {
  const v = n < 0n ? -n : n;
  return (
    c +
    " " +
    (n < 0n ? "-" : "") +
    (v / 100n).toLocaleString("en-US") +
    "." +
    String(v % 100n).padStart(2, "0")
  );
}
export const percent = (n: number, d: number) =>
  d ? Math.min(100, Math.round((100 * n) / d)) : 0;
export const due = (r: Row, d: string) =>
  !!r.habit &&
  r.date <= d &&
  (!r.deadline || r.deadline >= d) &&
  r.habit.weekdays.includes(parseISO(d).getDay());
export const logged = (r: Row, d: string) =>
  !!r.habit?.logs.some((l) => l.date === d);
export function stats(r: Row, today: string) {
  const logs = new Set(r.habit?.logs.map((l) => l.date)),
    week = iso(startOfWeek(parseISO(today), { weekStartsOn: 1 }));
  let streak = 0,
    broken = false,
    missed = 0,
    w = 0,
    wd = 0,
    m = 0,
    md = 0;
  for (let day = parseISO(today); iso(day) >= r.date; day = addDays(day, -1)) {
    const d = iso(day);
    if (!due(r, d)) continue;
    const hit = logs.has(d);
    if (d >= week) {
      wd++;
      if (hit) w++;
    }
    if (d.slice(0, 7) === today.slice(0, 7)) {
      md++;
      if (hit) m++;
    }
    if (hit && !broken) streak++;
    if (!hit && d < today) {
      broken = true;
      missed++;
    }
  }
  return { streak, missed, week: percent(w, wd), month: percent(m, md) };
}
export function progress(r: Row, rows: Row[]): number {
  if (r.kind === "Savings goal" && r.finance) {
    const target = cents(r.finance.amount);
    return target
      ? Math.min(
          100,
          Number(
            (total(
              rows.filter((x) => x.parentId === r.id),
              "Contribution",
              r.finance.currency,
            ) *
              100n) /
              target,
          ),
        )
      : 0;
  }
  const children = rows.filter(
    (x) =>
      x.parentId === r.id &&
      ["Milestone", "Task", "Lesson", "Module"].includes(x.kind),
  );
  return children.length
    ? Math.round(
        children.reduce((n, x) => n + progress(x, rows), 0) / children.length,
      )
    : r.progress;
}
export const blank: Profile = {
  name: "",
  preferred: "",
  introduction: "",
  headline: "",
  aspirations: "",
  currency: "GHS",
  zone: "Africa/Accra",
  start: "2026-10-01",
  end: "2027-10-31",
};
