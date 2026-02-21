import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { PrismaClient } from "@prisma/client";

dotenv.config();

const prisma = new PrismaClient();
const app = express();

app.use(express.json());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN?.split(",") ?? "*",
  })
);

app.get("/health", (_req, res) => res.json({ ok: true, message: "API Catsitter funcionando 🐱" }));

type JwtPayload = { userId: string };

function authMiddleware(req: any, res: any, next: any) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ message: "Missing token" });

  const [type, token] = header.split(" ");
  if (type !== "Bearer" || !token) return res.status(401).json({ message: "Bad auth header" });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as JwtPayload;
    req.userId = decoded.userId;
    next();
  } catch {
    return res.status(401).json({ message: "Invalid token" });
  }
}

// ---------- AUTH ----------
app.post("/auth/register", async (req, res) => {
  const schema = z.object({
    name: z.string().min(2),
    email: z.string().email(),
    password: z.string().min(6),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json(parsed.error);

  const { name, email, password } = parsed.data;

  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) return res.status(409).json({ message: "Email already in use" });

  const hash = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: { name, email, password: hash },
    select: { id: true, name: true, email: true, createdAt: true },
  });

  res.status(201).json(user);
});

app.post("/auth/login", async (req, res) => {
  const schema = z.object({ email: z.string().email(), password: z.string().min(1) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json(parsed.error);

  const { email, password } = parsed.data;

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return res.status(401).json({ message: "Invalid credentials" });

  const ok = await bcrypt.compare(password, user.password);
  if (!ok) return res.status(401).json({ message: "Invalid credentials" });

  const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET!, { expiresIn: "7d" });

  res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
});

// ---------- PUBLIC: Lead ----------
app.post("/public/leads", async (req, res) => {
  const schema = z.object({
    name: z.string().min(2),
    phone: z.string().optional(),
    email: z.string().email().optional(),
    city: z.string().optional(),
    message: z.string().optional(),
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json(parsed.error);

  const lead = await prisma.lead.create({
    data: {
      name: parsed.data.name,
      phone: parsed.data.phone,
      email: parsed.data.email,
      city: parsed.data.city,
      message: parsed.data.message,
      startDate: parsed.data.startDate ? new Date(parsed.data.startDate) : undefined,
      endDate: parsed.data.endDate ? new Date(parsed.data.endDate) : undefined,
    },
  });

  res.status(201).json({ ok: true, leadId: lead.id });
});

// ---------- ADMIN: Leads ----------
app.get("/admin/leads", authMiddleware, async (_req, res) => {
  const leads = await prisma.lead.findMany({ orderBy: { createdAt: "desc" } });
  res.json(leads);
});

app.put("/admin/leads/:id", authMiddleware, async (req, res) => {
  const schema = z.object({ status: z.string().optional() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json(parsed.error);

  try {
    const updated = await prisma.lead.update({ where: { id: req.params.id }, data: parsed.data });
    res.json(updated);
  } catch {
    res.status(404).json({ message: "Lead not found" });
  }
});

// ---------- ADMIN: Owners ----------
app.get("/admin/owners", authMiddleware, async (_req, res) => {
  const owners = await prisma.owner.findMany({ orderBy: { createdAt: "desc" } });
  res.json(owners);
});

app.post("/admin/owners", authMiddleware, async (req, res) => {
  const schema = z.object({
    name: z.string().min(2),
    phone: z.string().optional(),
    address: z.string().optional(),
    notes: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json(parsed.error);

  const owner = await prisma.owner.create({ data: parsed.data });
  res.status(201).json(owner);
});

// ---------- ADMIN: Pets ----------
app.get("/admin/owners/:ownerId/pets", authMiddleware, async (req, res) => {
  const pets = await prisma.pet.findMany({
    where: { ownerId: req.params.ownerId },
    orderBy: { createdAt: "desc" },
  });
  res.json(pets);
});

app.post("/admin/owners/:ownerId/pets", authMiddleware, async (req, res) => {
  const schema = z.object({
    name: z.string().min(1),
    gender: z.string().optional(),
    ageYears: z.number().int().optional(),
    temperament: z.string().optional(),
    feeding: z.string().optional(),
    litter: z.string().optional(),
    meds: z.string().optional(),
    notes: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json(parsed.error);

  const pet = await prisma.pet.create({
    data: { ownerId: req.params.ownerId, ...parsed.data },
  });

  res.status(201).json(pet);
});

function eachDayInclusive(start: Date, end: Date) {
  const days: Date[] = [];
  const cur = new Date(start);
  cur.setHours(0, 0, 0, 0);

  const last = new Date(end);
  last.setHours(0, 0, 0, 0);

  while (cur <= last) {
    days.push(new Date(cur));
    cur.setDate(cur.getDate() + 1);
  }
  return days;
}

function buildVisitTimes(day: Date, visitsPerDay: number) {
  const times = visitsPerDay === 2 ? ["10:00", "18:00"] : ["16:00"];
  return times.map((t) => {
    const [hh, mm] = t.split(":").map(Number);
    const d = new Date(day);
    d.setHours(hh, mm, 0, 0);
    return d;
  });
}

// ---------- ADMIN: Bookings ----------
app.get("/admin/bookings", authMiddleware, async (_req, res) => {
  const bookings = await prisma.booking.findMany({
    orderBy: { startDate: "desc" },
    include: {
      owner: true,
      pets: { include: { pet: true } },
      visits: true,
    },
  });
  res.json(bookings);
});

app.post("/admin/bookings", authMiddleware, async (req, res) => {
  const schema = z.object({
    ownerId: z.string().min(1),
    petIds: z.array(z.string().min(1)).min(1),
    startDate: z.string().datetime(),
    endDate: z.string().datetime(),
    visitsPerDay: z.number().int().min(1).max(2).default(1),
    serviceType: z.string().default("Visita"),
    notes: z.string().optional(),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json(parsed.error);

  const start = new Date(parsed.data.startDate);
  const end = new Date(parsed.data.endDate);
  if (end < start) return res.status(400).json({ message: "endDate must be >= startDate" });

  const booking = await prisma.booking.create({
    data: {
      ownerId: parsed.data.ownerId,
      startDate: start,
      endDate: end,
      visitsPerDay: parsed.data.visitsPerDay,
      serviceType: parsed.data.serviceType,
      notes: parsed.data.notes,
      pets: { createMany: { data: parsed.data.petIds.map((petId) => ({ petId })) } },
    },
  });

  const days = eachDayInclusive(start, end);
  const scheduled = days.flatMap((d) => buildVisitTimes(d, parsed.data.visitsPerDay));

  await prisma.visit.createMany({
    data: scheduled.map((dt) => ({ bookingId: booking.id, scheduledAt: dt })),
  });

  const full = await prisma.booking.findUnique({
    where: { id: booking.id },
    include: { owner: true, pets: { include: { pet: true } }, visits: true },
  });

  res.status(201).json(full);
});

// ---------- ADMIN: Visits ----------
app.get("/admin/bookings/:bookingId/visits", authMiddleware, async (req, res) => {
  const visits = await prisma.visit.findMany({
    where: { bookingId: req.params.bookingId },
    orderBy: { scheduledAt: "asc" },
  });
  res.json(visits);
});

app.put("/admin/visits/:id", authMiddleware, async (req, res) => {
  const schema = z.object({
    fed: z.boolean().optional(),
    water: z.boolean().optional(),
    litterBox: z.boolean().optional(),
    play: z.boolean().optional(),
    notes: z.string().optional(),
    photoUrls: z.string().optional(),
    status: z.string().optional(),
    doneAt: z.string().datetime().optional(),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json(parsed.error);

  try {
    const updated = await prisma.visit.update({
      where: { id: req.params.id },
      data: { ...parsed.data, doneAt: parsed.data.doneAt ? new Date(parsed.data.doneAt) : undefined },
    });
    res.json(updated);
  } catch {
    res.status(404).json({ message: "Visit not found" });
  }
});

app.get("/admin/visits/:id/report", authMiddleware, async (req, res) => {
  const visit = await prisma.visit.findUnique({
    where: { id: req.params.id },
    include: {
      booking: {
        include: {
          owner: true,
          pets: { include: { pet: true } },
        },
      },
    },
  });

  if (!visit) return res.status(404).json({ message: "Visit not found" });

  const pets = visit.booking.pets.map((p) => p.pet.name).join(", ");
  const date = new Date(visit.scheduledAt).toLocaleString("pt-BR");

  const lines = [
    `🐾 Relatório da visita (${date})`,
    `Tutor(a): ${visit.booking.owner.name}`,
    `Gatos: ${pets}`,
    ``,
    `✅ Ração: ${visit.fed ? "ok" : "não"}`,
    `✅ Água: ${visit.water ? "ok" : "não"}`,
    `✅ Caixa de areia: ${visit.litterBox ? "ok" : "não"}`,
    `✅ Brincadeiras/atenção: ${visit.play ? "ok" : "não"}`,
    ``,
    visit.notes ? `Observações: ${visit.notes}` : `Observações: (sem observações)`,
    visit.photoUrls ? `Fotos: ${visit.photoUrls}` : `Fotos: (não enviadas aqui)`,
  ];

  res.json({ text: lines.join("\n") });
});

const port = Number(process.env.PORT || 3333);
app.listen(port, () => console.log(`Servidor rodando em http://localhost:${port}`));