import { PrismaClient, Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { Readable } from "node:stream";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import {
  areas,
  kinds,
  pillars,
  stages,
  due,
  todayIn,
  type Row,
} from "@/lib/model";
export const runtime = "nodejs";
const scope = globalThis as typeof globalThis & { client?: PrismaClient };
const db = (scope.client ??= new PrismaClient());
const secure = process.env.APP_ORIGIN?.startsWith("https:") ?? true;
const cookie = secure ? "__Host-susu" : "susu";
const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");
const derive = (pass: string, salt: string) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(
      pass,
      salt,
      64,
      { N: 131072, r: 8, p: 1, maxmem: 160 * 1024 * 1024 },
      (err, key) => (err ? reject(err) : resolve(key)),
    ),
  );
const token = () => randomBytes(32).toString("hex");
const json = (value: unknown, status = 200) =>
  NextResponse.json(value, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const fail = (error: string, status = 400) => json({ error }, status);
const fileSelect = { id: true, name: true, mime: true };
const str = z.string().trim().max(240);
const note = z.string().max(40000);
const date = z.iso.date().refine((d) => d >= "1900-01-01" && d <= "2200-12-31");
const optionalDate = date.or(z.literal(""));
const id = z.string().cuid();
const money = z.string().regex(/^\d{1,18}(\.\d{1,2})?$/);
const entry = z.object({
  area: str,
  kind: str,
  title: str.min(1),
  body: note,
  tags: str,
  date,
  time: z.iso.time({ precision: -1 }).or(z.literal("")),
  deadline: optionalDate,
  priority: z.enum(["Normal", "High", "Low"]),
  status: str,
  progress: z.number().int().min(0).max(100),
  details: z.record(str, note).refine((o) => Object.keys(o).length <= 24),
  parentId: id.nullable(),
  pillarId: id.nullable(),
});
const profile = z
  .object({
    name: str.min(1),
    preferred: str,
    introduction: note,
    headline: str,
    aspirations: note,
    currency: z.string().regex(/^[A-Z]{3}$/),
    zone: str.refine((s) => {
      try {
        todayIn(s);
        return true;
      } catch {
        return false;
      }
    }),
    start: date,
    end: date,
  })
  .refine((p) => p.end >= p.start);
async function authenticate(req: NextRequest) {
  const digest = hash(req.cookies.get(cookie)?.value || "");
  const session = await db.session.findUnique({ where: { digest } });
  return session && session.expires > new Date() ? session.userId : null;
}
async function read(req: NextRequest) {
  const userId = await authenticate(req);
  if (!userId) return fail("Please sign in.", 401);
  const file = req.nextUrl.searchParams.get("file");
  if (file) {
    const f = await db.uploadedFile.findFirst({ where: { id: file, userId } });
    if (!f) return fail("File unavailable.", 404);
    return new NextResponse(Buffer.from(f.bytes), {
      headers: {
        "Content-Type": f.mime,
        "Content-Disposition":
          (f.mime.startsWith("image/") ? "inline" : "attachment") +
          "; filename*=UTF-8''" +
          encodeURIComponent(f.name),
        "Cache-Control": "private, no-store",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
  }
  const exporting = req.nextUrl.searchParams.has("export");
  const [p, programme, rows, photo] = await Promise.all([
    db.profile.findUnique({ where: { userId } }),
    db.programme.findUnique({
      where: { userId },
      include: { pillars: { orderBy: { id: "asc" } } },
    }),
    db.entry.findMany({
      where: { userId },
      orderBy: [{ date: "desc" }, { updatedAt: "desc" }],
      include: {
        files: { select: fileSelect },
        habit: { include: { logs: true } },
        finance: true,
        notification: true,
        history: { orderBy: { at: "desc" } },
      },
    }),
    db.uploadedFile.findFirst({
      where: { userId, entryId: null },
      select: fileSelect,
    }),
  ]);
  const data = {
    profile: p && { ...p, start: programme?.start, end: programme?.end },
    pillars: programme?.pillars || [],
    rows,
    photo,
  };
  // Stream the original JSON shape. Never buffer the entire attachment library.
  async function* chunks(owner: string) {
    const { rows: entries, ...header } = data;
    yield JSON.stringify(header).slice(0, -1) + ',"rows":[';
    for (const [i, row] of entries.entries())
      yield (i ? "," : "") + JSON.stringify(row);
    if (exporting) {
      yield '],"files":[';
      const ids = await db.uploadedFile.findMany({
        where: { userId: owner }, select: { id: true }, orderBy: { id: "asc" },
      });
      for (const [i, file] of ids.entries()) {
        const f = await db.uploadedFile.findUniqueOrThrow({
          where: { id: file.id, userId: owner },
        });
        const { bytes, ...metadata } = f;
        yield (i ? "," : "") + JSON.stringify(metadata).slice(0, -1) + ',"bytes":"';
        // A multiple of three avoids intermediate base64 padding.
        for (let offset = 0; offset < bytes.length; offset += 49152)
          yield Buffer.from(bytes.subarray(offset, offset + 49152)).toString("base64");
        yield '"}';
      }
    }
    yield "]}";
  }
  const stream = Readable.from(chunks(userId), { objectMode: false });
  return new NextResponse(Readable.toWeb(stream) as ReadableStream<Uint8Array>, {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "private, no-store",
      ...(exporting && { "Content-Disposition": "attachment; filename=susuguru.json" }),
    },
  });
}
async function mutate(req: NextRequest) {
  if (
    !process.env.APP_ORIGIN ||
    req.headers.get("origin") !== process.env.APP_ORIGIN
  )
    return fail("Check the application origin.", 403);
  if (Number(req.headers.get("content-length")) > 4100000)
    return fail("Request too large.", 413);
  const form = await req.formData();
  const input = JSON.parse(String(form.get("data")));
  const action = input.action;
  if (action === "register" || action === "login") {
    const { email, password } = z
      .object({
        email: z.email().max(254).toLowerCase(),
        password: z.string().min(12).max(160),
      })
      .parse(input);
    if (
      action === "register" &&
      (!process.env.INVITE_CODE ||
        !timingSafeEqual(
          Buffer.from(hash(process.env.INVITE_CODE)),
          Buffer.from(hash(String(input.code))),
        ))
    )
      return fail("Check your invitation code.", 403);
    const digest = hash(email);
    await db.attempt.deleteMany({ where: { until: { lt: new Date() } } });
    const attempt = await db.attempt.upsert({
      where: { digest },
      update: { count: { increment: 1 } },
      create: { digest, count: 1, until: new Date(Date.now() + 900000) },
    });
    if (attempt.count > 8) return fail("Try again in 15 minutes.", 429);
    let user = await db.user.findUnique({ where: { email } });
    const salt = user?.password.split(":")[0] || token();
    const key = await derive(password, salt);
    if (action === "register") {
      if (user) return fail("Unable to register. Try signing in.");
      user = await db.user.create({
        data: { email, password: salt + ":" + key.toString("hex") },
      });
    } else if (
      !user ||
      !timingSafeEqual(key, Buffer.from(user.password.split(":")[1], "hex"))
    )
      return fail("Incorrect email or password.", 403);
    const secret = token(),
      expires = new Date(Date.now() + 604800000);
    await db.$transaction([
      db.attempt.deleteMany({ where: { digest } }),
      db.session.deleteMany({ where: { expires: { lt: new Date() } } }),
      db.session.create({
        data: { userId: user.id, digest: hash(secret), expires },
      }),
    ]);
    const res = json({ ok: true });
    res.cookies.set(cookie, secret, {
      secure,
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      expires,
    });
    return res;
  }
  const userId = await authenticate(req);
  if (!userId) return fail("Session expired. Please sign in.", 401);
  if (action === "logout" || action === "erase") {
    if (action === "erase") {
      const u = await db.user.findUniqueOrThrow({ where: { id: userId } });
      const [salt, key] = u.password.split(":");
      if (
        !timingSafeEqual(
          await derive(z.string().max(160).parse(input.password), salt),
          Buffer.from(key, "hex"),
        )
      )
        return fail("Incorrect password.", 403);
      await db.user.delete({ where: { id: userId } });
    } else
      await db.session.deleteMany({
        where: { digest: hash(req.cookies.get(cookie)?.value || "") },
      });
    const res = json({ ok: true });
    res.cookies.set(cookie, "", {
      secure, httpOnly: true, sameSite: "lax", path: "/", maxAge: 0,
    });
    return res;
  }
  const files: {
    userId: string;
    name: string;
    mime: string;
    bytes: Buffer<ArrayBuffer>;
  }[] = [];
  let uploadBytes = 0;
  for (const f of form.getAll("file")) {
    if (!(f instanceof File) || !f.size) continue;
    uploadBytes += f.size;
    if (uploadBytes > 3500000)
      return fail("Please keep attachments under 3.5 MB per save.", 413);
    const bytes = Buffer.from(await f.arrayBuffer());
    const sig = bytes.subarray(0, 12).toString("hex");
    const mime = sig.startsWith("89504e470d0a1a0a")
      ? "image/png"
      : sig.startsWith("ffd8ff")
        ? "image/jpeg"
        : sig.startsWith("52494646") && sig.endsWith("57454250")
          ? "image/webp"
          : sig.startsWith("255044462d") && action !== "profile"
            ? "application/pdf"
            : "";
    if (!mime || bytes.length > 3500000)
      return fail(
        "Choose JPG, PNG, WebP or PDF files under 3.5 MB. Photos must be images.",
      );
    files.push({ name: str.parse(f.name), mime, bytes, userId });
  }
  if (action === "profile") {
    const { start, end, ...values } = profile.parse(input);
    await db.$transaction([
      db.profile.upsert({
        where: { userId },
        create: { userId, ...values },
        update: values,
      }),
      db.programme.upsert({
        where: { userId },
        create: {
          userId,
          start,
          end,
          pillars: { create: pillars.map((name) => ({ name })) },
        },
        update: { start, end },
      }),
      ...(files.length || input.removePhoto
        ? [db.uploadedFile.deleteMany({ where: { userId, entryId: null } })]
        : []),
      ...files.slice(0, 1).map((data) => db.uploadedFile.create({ data })),
    ]);
    return json({ ok: true });
  }
  if (action === "removeFile") {
    await db.uploadedFile.delete({ where: { userId, id: id.parse(input.id) } });
    return json({ ok: true });
  }
  const person = await db.profile.findUniqueOrThrow({ where: { userId } });
  const existing = input.id
    ? await db.entry.findUniqueOrThrow({
        where: { id: id.parse(input.id), userId },
        include: { habit: true, finance: true },
      })
    : null;
  if (action === "delete" && existing) {
    if (
      existing.kind === "Savings goal" &&
      (await db.entry.count({
        where: { parentId: existing.id, kind: "Contribution" },
      }))
    )
      return fail("Move or delete contributions first.");
    await db.entry.delete({ where: { userId, id: existing.id } });
  } else if (action === "seen" && existing) {
    await db.notification.update({
      where: { entryId: existing.id },
      data: { seen: true },
    });
  } else if (action === "log" && existing?.habit) {
    const day = date.parse(input.day);
    if (day > todayIn(person.zone) || !due(existing as unknown as Row, day))
      return fail("Choose a scheduled day up to today.");
    const key = { entryId: existing.id, date: day };
    if (input.checked)
      await db.habitLog.upsert({
        where: { entryId_date: key },
        create: key,
        update: {},
      });
    else await db.habitLog.deleteMany({ where: key });
  } else if (action === "save") {
    const data = entry.parse(input);
    const { area, kind, parentId, pillarId } = data;
    if (
      !(kinds[areas.indexOf(area)]?.includes(kind) || (area === "Career" && kind === "Career document")) ||
      !stages(kind).includes(data.status) ||
      (existing && (existing.kind !== kind || existing.area !== area)) ||
      (data.deadline && data.deadline < data.date)
    )
      return fail("Check the type, status and dates.");
    if (kind === "Career document") {
      if (existing) return fail("Save a new version instead of overwriting this document.");
      const { documentSchema } = await import("@/lib/document-schema");
      const doc = documentSchema.parse(JSON.parse(data.details.document));
      const media = doc.sections.flatMap((s) => s.images);
      if (media.length && await db.uploadedFile.count({where:{userId,id:{in:media},mime:{startsWith:"image/"}}}) !== new Set(media).size)
        return fail("One or more images are unavailable.");
      data.details = {document:JSON.stringify(doc)};
    }
    if (pillarId)
      await db.pillar.findUniqueOrThrow({ where: { userId, id: pillarId } });
    if (kind === "Pillar vision" && !pillarId) return fail("Select a pillar.");
    const habit =
      kind === "Habit"
        ? {
            weekdays: z
              .array(z.number().int().min(0).max(6))
              .min(1)
              .max(7)
              .parse(input.days),
          }
        : null;
    const finance =
      area === areas[8]
        ? z
            .object({
              amount: money.refine((s) => Number(s) > 0),
              category: str,
              method: str,
              quantity: z
                .string()
                .regex(/^\d{1,16}(\.\d{1,8})?$/)
                .nullable(),
              price: money.nullable(),
            })
            .parse(input.finance)
        : null;
    const currency = existing?.finance?.currency || person.currency;
    if (kind === "Contribution" && !parentId)
      return fail("Select a savings goal.");
    if (data.status === "Done") data.progress = 100;
    else if (data.progress === 100 && kind !== "Application")
      data.status = "Done";
    const saved = await db.$transaction(
      async (tx) => {
        let next = parentId,
          depth = 0;
        while (next) {
          if (next === existing?.id || ++depth > 16) throw Error("link");
          const parent: {
            parentId: string | null;
            kind: string;
            finance: { currency: string } | null;
          } = await tx.entry.findUniqueOrThrow({
            where: { id: next, userId },
            include: { finance: true },
          });
          if (
            depth === 1 &&
            kind === "Contribution" &&
            (parent.kind !== "Savings goal" ||
              parent.finance?.currency !== currency)
          )
            throw Error("link");
          next = parent.parentId;
        }
        if (
          kind === "Focus" &&
          (await tx.entry.count({
            where: { userId, kind, date: data.date, id: { not: existing?.id } },
          })) >= 3
        )
          throw Error("focus");
        const row = existing
          ? await tx.entry.update({ where: { id: existing.id, userId }, data })
          : await tx.entry.create({ data: { ...data, userId } });
        const entryId = row.id;
        if (habit)
          await tx.habit.upsert({
            where: { entryId },
            create: { entryId, ...habit },
            update: habit,
          });
        if (finance)
          await tx.finance.upsert({
            where: { entryId },
            create: { entryId, currency, ...finance },
            update: finance,
          });
        if (files.length)
          await tx.uploadedFile.createMany({
            data: files.map((f) => ({ ...f, entryId })),
          });
        if (
          data.progress !== existing?.progress ||
          data.status !== existing?.status
        )
          await tx.revision.create({
            data: { entryId, progress: data.progress, status: data.status },
          });
        if (
          data.deadline ||
          area === areas[13] ||
          ["Interview", "Follow-up", "Study session"].includes(kind)
        )
          await tx.notification.upsert({
            where: { entryId },
            create: { entryId },
            update: { seen: false },
          });
        else await tx.notification.deleteMany({ where: { entryId } });
        return entryId;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
    return json({ id: saved });
  } else return fail("Unknown action.");
  return json({ ok: true });
}
async function handle(req: NextRequest) {
  try {
    return await (req.method === "GET" ? read(req) : mutate(req));
  } catch (e) {
    if (e instanceof z.ZodError)
      return fail(
        "Check " + e.issues[0].path.join(" ") + " — " + e.issues[0].message,
      );
    if (e instanceof SyntaxError) return fail("Invalid request.");
    if (e instanceof Error && e.message === "focus")
      return fail("Choose up to three focus items per day.");
    if (e instanceof Error && e.message === "link")
      return fail("Invalid link. Check the parent and currency.");
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2025")
      return fail("Record unavailable.", 404);
    return fail("Unable to complete this request. Please retry.", 503);
  }
}
export { handle as GET, handle as POST };
