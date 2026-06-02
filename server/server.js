const path = require("path");
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const rateLimit = require("express-rate-limit");
const bcrypt = require("bcryptjs");
const { nanoid } = require("nanoid");

const store = require("./store");

const app = express();
const PORT = process.env.PORT || 59000;
const SITE_ORIGIN = process.env.SITE_ORIGIN || `http://localhost:${PORT}`;

function addDaysISO(iso, days) {
  const d = new Date(iso);
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

function publicUserRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    age: row.age,
    gender: row.gender,
    height: row.height_cm,
    weight: row.weight_kg,
    goal: row.goal,
    avatar: row.avatar,
    avatarColor: row.avatar_color,
    joined: row.created_at?.slice(0, 10)
  };
}

// Boot + seed users in JSON store
function ensureUser(data, user) {
  const exists = store.getUserByEmail(data, user.email);
  if (exists) return exists.id;
  const id = nanoid();
  const passwordHash = bcrypt.hashSync(user.password, 12);
  const avatar = store.pickAvatar(user.name);
  const avatarColor = store.seededColor(user.email);
  store.upsertUser(data, {
    id,
    name: user.name,
    email: user.email.toLowerCase(),
    password_hash: passwordHash,
    role: user.role || "user",
    age: user.age ?? null,
    gender: user.gender ?? null,
    height_cm: user.height_cm ?? null,
    weight_kg: user.weight_kg ?? null,
    goal: user.goal ?? null,
    avatar,
    avatar_color: avatarColor,
    created_at: store.isoNow()
  });
  store.seedInitialWeek(data, { nanoid, userId: id, base: user.base || {} });
  return id;
}

function bootstrap() {
  const data = store.load();
  ensureUser(data, { name: "HealthInsight Admin", email: "admin@healthinsight.demo", password: "admin123", role: "admin", goal: "System Administration", base: { steps: 9500, sleep: 7.0, hr: 66, cal: 2200, water: 2.4, stress: 4 } });
  const demos = [
    { name: "Adaeze Okonkwo", email: "adaeze@demo.com", password: "demo123", goal: "Weight Management", gender: "Female", age: 28, height_cm: 165, weight_kg: 62, base: { steps: 8200, sleep: 7.1, hr: 70, cal: 1950, water: 2.0, stress: 5 } },
    { name: "Emeka Nwachukwu", email: "emeka@demo.com", password: "demo123", goal: "Cardiovascular Fitness", gender: "Male", age: 34, height_cm: 178, weight_kg: 84, base: { steps: 13800, sleep: 6.4, hr: 60, cal: 2650, water: 2.8, stress: 4 } },
    { name: "Chisom Eze", email: "chisom@demo.com", password: "demo123", goal: "Stress Reduction", gender: "Female", age: 22, height_cm: 158, weight_kg: 54, base: { steps: 5200, sleep: 8.2, hr: 79, cal: 1680, water: 1.6, stress: 7 } },
    { name: "Babatunde Fashola", email: "babatunde@demo.com", password: "demo123", goal: "Weight Loss", gender: "Male", age: 45, height_cm: 182, weight_kg: 96, base: { steps: 6400, sleep: 7.0, hr: 80, cal: 2500, water: 1.8, stress: 5 } },
    { name: "Ngozi Adeleke", email: "ngozi@demo.com", password: "demo123", goal: "Better Sleep", gender: "Female", age: 31, height_cm: 170, weight_kg: 68, base: { steps: 7400, sleep: 5.8, hr: 72, cal: 1980, water: 2.1, stress: 6 } }
  ];
  demos.forEach(u => ensureUser(data, u));
  store.deleteExpiredSessions(data);
  store.save(data);
}

bootstrap();

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: SITE_ORIGIN, credentials: true }));
app.use(express.json({ limit: "200kb" }));
app.use(cookieParser());

app.use(
  "/api/",
  rateLimit({
    windowMs: 60 * 1000,
    limit: 120,
    standardHeaders: true,
    legacyHeaders: false
  })
);

function getSessionFromRequest(req) {
  const token = req.cookies?.healthinsight_session;
  if (!token) return null;
  const data = store.load();
  const s = store.getSession(data, token);
  if (!s) {
    store.deleteSession(data, token);
    store.save(data);
    return null;
  }
  return s;
}

function requireAuth(req, res, next) {
  const session = getSessionFromRequest(req);
  if (!session) return res.status(401).json({ error: "not_authenticated" });
  const data = store.load();
  const user = store.getUserById(data, session.userId);
  if (!user) return res.status(401).json({ error: "not_authenticated" });
  req.user = user;
  req.session = session;
  next();
}

function requireAdmin(req, res, next) {
  requireAuth(req, res, () => {
    if (req.user.role !== "admin" && req.user.role !== "superadmin") {
      return res.status(403).json({ error: "forbidden" });
    }
    next();
  });
}

function getLast7DaysForUser(userId) {
  const data = store.load();
  let week = store.getLast7DaysForUser(data, userId);
  if (week.length < 7) {
    store.seedInitialWeek(data, { nanoid, userId, base: {} });
    store.save(data);
    week = store.getLast7DaysForUser(data, userId);
  }
  return week;
}

function computeInsightsFromWeek(week) {
  const avg = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length;
  const avgSteps = Math.round(avg(week.map((r) => r.steps)));
  const avgSleep = Number(avg(week.map((r) => r.sleep_hrs)).toFixed(1));
  const avgHR = Math.round(avg(week.map((r) => r.heart_rate)));
  const avgWater = Number(avg(week.map((r) => r.water_l)).toFixed(1));
  const avgStress = Number(avg(week.map((r) => r.stress)).toFixed(1));

  const insights = [];
  if (avgSleep < 7) insights.push({ type: "warning", icon: "🌙", text: `Average sleep is ${avgSleep} hrs. Aim for 7–9 hrs to improve recovery.` });
  else insights.push({ type: "positive", icon: "🌟", text: `Great sleep consistency: ${avgSleep} hrs on average this week.` });

  if (avgSteps < 8000) insights.push({ type: "info", icon: "👟", text: `Steps average ${avgSteps.toLocaleString()}/day. +2,000 steps/day can noticeably improve cardiovascular score.` });
  else insights.push({ type: "positive", icon: "🏃", text: `You’re averaging ${avgSteps.toLocaleString()} steps/day — on target.` });

  if (avgWater < 2.0) insights.push({ type: "warning", icon: "💧", text: `Hydration averages ${avgWater}L/day. Try setting reminders to hit 2.0L+.` });
  else insights.push({ type: "positive", icon: "💚", text: `Hydration is strong at ${avgWater}L/day average.` });

  if (avgStress > 6.0) insights.push({ type: "warning", icon: "⚠️", text: `Stress is elevated (${avgStress}/10). Consider a 5–10 minute breathing routine on busy days.` });
  else insights.push({ type: "info", icon: "🧘", text: `Stress is manageable (${avgStress}/10). Keep routines consistent.` });

  insights.push({ type: avgHR < 75 ? "positive" : "info", icon: "❤️", text: `Resting heart rate average: ${avgHR} BPM.` });
  return insights.slice(0, 5);
}

// --- Auth ---
app.post("/api/auth/signup", (req, res) => {
  const { name, email, password, age, gender, height, weight, goal } = req.body || {};
  const e = String(email || "").trim().toLowerCase();
  const n = String(name || "").trim();
  const pw = String(password || "");

  if (!n || !e || !pw) return res.status(400).json({ error: "missing_fields" });
  if (pw.length < 6) return res.status(400).json({ error: "password_too_short" });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return res.status(400).json({ error: "invalid_email" });

  const data = store.load();
  const existing = store.getUserByEmail(data, e);
  if (existing) return res.status(409).json({ error: "email_in_use" });

  const id = nanoid();
  const passwordHash = bcrypt.hashSync(pw, 12);
  const avatar = store.pickAvatar(n);
  const avatarColor = store.seededColor(e);
  const createdAt = store.isoNow();

  store.upsertUser(data, {
    id,
    name: n,
    email: e,
    password_hash: passwordHash,
    role: "user",
    age: age ? Number(age) : null,
    gender: gender ? String(gender) : null,
    height_cm: height ? Number(height) : null,
    weight_kg: weight ? Number(weight) : null,
    goal: goal ? String(goal) : null,
    avatar,
    avatar_color: avatarColor,
    created_at: createdAt
  });
  store.seedInitialWeek(data, { nanoid, userId: id, base: {} });
  store.save(data);
  return res.json({ ok: true });
});

app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body || {};
  const e = String(email || "").trim().toLowerCase();
  const pw = String(password || "");
  const data = store.load();
  const user = store.getUserByEmail(data, e);
  if (!user) return res.status(401).json({ error: "invalid_credentials" });
  if (!bcrypt.compareSync(pw, user.password_hash)) return res.status(401).json({ error: "invalid_credentials" });

  const token = nanoid();
  const createdAt = store.isoNow();
  const expiresAt = addDaysISO(createdAt, 7);
  store.createSession(data, { token, userId: user.id, expiresAt });
  store.save(data);

  res.cookie("healthinsight_session", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
  return res.json({ ok: true, user: publicUserRow(user) });
});

app.post("/api/auth/logout", (req, res) => {
  const token = req.cookies?.healthinsight_session;
  if (token) {
    const data = store.load();
    store.deleteSession(data, token);
    store.save(data);
  }
  res.clearCookie("healthinsight_session");
  return res.json({ ok: true });
});

app.get("/api/auth/me", requireAuth, (req, res) => {
  return res.json({ user: publicUserRow(req.user) });
});

// --- Data ---
app.get("/api/health/week", requireAuth, (req, res) => {
  const week = getLast7DaysForUser(req.user.id);
  const insights = computeInsightsFromWeek(week);
  return res.json({
    week,
    insights
  });
});

app.post("/api/health/log", requireAuth, (req, res) => {
  const { day, steps, sleep_hrs, heart_rate, calories, water_l, stress, note } = req.body || {};
  const d = String(day || "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return res.status(400).json({ error: "invalid_day" });

  const data = store.load();
  store.upsertDailyMetric(data, {
    id: nanoid(),
    userId: req.user.id,
    day: d,
    steps: Number(steps ?? 0),
    sleepHrs: Number(sleep_hrs ?? 0),
    heartRate: Number(heart_rate ?? 0),
    calories: Number(calories ?? 0),
    waterL: Number(water_l ?? 0),
    stress: Number(stress ?? 5),
    note: note ? String(note) : "",
    createdAt: store.isoNow()
  });
  store.save(data);

  return res.json({ ok: true });
});

// --- Admin ---
app.get("/api/admin/users", requireAdmin, (req, res) => {
  const data = store.load();
  const rows = data.users
    .slice()
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
    .slice(0, 500)
    .map(u => ({ id: u.id, name: u.name, email: u.email, role: u.role, created_at: u.created_at, joined: u.created_at?.slice(0, 10) }));
  return res.json({ users: rows });
});

// --- Real-time: Server-Sent Events (SSE) ---
const sseClients = new Map(); // userId -> Set(res)

function sseSend(res, event, data) {
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

app.get("/api/stream", requireAuth, (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  const userId = req.user.id;
  if (!sseClients.has(userId)) sseClients.set(userId, new Set());
  sseClients.get(userId).add(res);

  sseSend(res, "hello", { ok: true, userId });

  req.on("close", () => {
    const set = sseClients.get(userId);
    if (set) {
      set.delete(res);
      if (set.size === 0) sseClients.delete(userId);
    }
  });
});

// Background tick: gently update today's metrics so dashboards “move”
setInterval(() => {
  const activeUserIds = Array.from(sseClients.keys());
  if (activeUserIds.length === 0) return;

  const today = new Date().toISOString().slice(0, 10);
  const data = store.load();

  for (const userId of activeUserIds) {
    const row = data.dailyMetrics.find(m => m.userId === userId && m.day === today);
    if (!row) {
      store.seedInitialWeek(data, { nanoid, userId, base: {} });
      continue;
    }
    const next = {
      ...row,
      steps: Math.max(0, Number(row.steps) + Math.round(120 + Math.random() * 260)),
      heartRate: Math.max(45, Math.min(120, Number(row.heartRate) + Math.round((Math.random() - 0.5) * 3))),
      waterL: Number((Number(row.waterL) + (Math.random() < 0.25 ? 0.1 : 0)).toFixed(1)),
      calories: Number(row.calories) + (Math.random() < 0.2 ? Math.round(40 + Math.random() * 120) : 0),
      createdAt: store.isoNow()
    };
    store.upsertDailyMetric(data, next);

    const week = getLast7DaysForUser(userId);
    const insights = computeInsightsFromWeek(week);
    const set = sseClients.get(userId);
    if (set) {
      for (const clientRes of set) {
        sseSend(clientRes, "week", { week, insights, tick: store.isoNow() });
      }
    }
  }
  store.save(data);
}, 3500);

// Serve existing static site
app.use(express.static(path.join(__dirname, "..")));

app.listen(PORT, () => {
  console.log(`HealthInsight running at ${SITE_ORIGIN}`);
});

