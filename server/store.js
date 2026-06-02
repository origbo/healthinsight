const fs = require("fs");
const path = require("path");

const DATA_PATH = process.env.DATA_PATH || path.join(__dirname, "data.json");

function isoNow() {
  return new Date().toISOString();
}

function readJsonSafe(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, "utf8");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeJsonAtomic(filePath, data) {
  const tmp = filePath + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), "utf8");
  fs.renameSync(tmp, filePath);
}

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function pickAvatar(name) {
  const parts = String(name || "U").trim().split(/\s+/).filter(Boolean);
  const initials = (parts[0]?.[0] || "U") + (parts[1]?.[0] || "");
  return initials.toUpperCase().slice(0, 2);
}

function seededColor(email) {
  const str = String(email || "x");
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  const palette = ["#3b9eff", "#e07b54", "#4ade80", "#a78bfa", "#f87171", "#fbbf24", "#2d8a6e", "#4a9eda"];
  return palette[h % palette.length];
}

function createEmpty() {
  return { users: [], sessions: [], dailyMetrics: [] };
}

function load() {
  const data = readJsonSafe(DATA_PATH);
  return data && typeof data === "object" ? { ...createEmpty(), ...data } : createEmpty();
}

function save(data) {
  writeJsonAtomic(DATA_PATH, data);
}

function getUserByEmail(data, email) {
  const e = String(email || "").trim().toLowerCase();
  return data.users.find(u => u.email === e) || null;
}

function getUserById(data, id) {
  return data.users.find(u => u.id === id) || null;
}

function upsertUser(data, user) {
  const idx = data.users.findIndex(u => u.id === user.id);
  if (idx >= 0) data.users[idx] = user;
  else data.users.push(user);
}

function createSession(data, { token, userId, expiresAt }) {
  data.sessions = data.sessions.filter(s => s.token !== token);
  data.sessions.push({ token, userId, createdAt: isoNow(), expiresAt });
}

function getSession(data, token) {
  const s = data.sessions.find(x => x.token === token);
  if (!s) return null;
  if (new Date(s.expiresAt).getTime() < Date.now()) return null;
  return s;
}

function deleteSession(data, token) {
  data.sessions = data.sessions.filter(s => s.token !== token);
}

function deleteExpiredSessions(data) {
  const now = Date.now();
  data.sessions = data.sessions.filter(s => new Date(s.expiresAt).getTime() >= now);
}

function seedInitialWeek(data, { nanoid, userId, base = {} }) {
  const today = new Date();
  const baseSteps = base.steps ?? 8000;
  const baseSleep = base.sleep ?? 7.2;
  const baseHR = base.hr ?? 70;
  const baseCal = base.cal ?? 2000;
  const baseWater = base.water ?? 2.0;
  const baseStress = base.stress ?? 5;

  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const day = d.toISOString().slice(0, 10);

    const steps = clamp(Math.round(baseSteps + (Math.random() - 0.5) * 3500), 1200, 20000);
    const sleep = clamp(Number((baseSleep + (Math.random() - 0.5) * 1.8).toFixed(1)), 3.5, 9.5);
    const hr = clamp(Math.round(baseHR + (Math.random() - 0.5) * 12), 52, 98);
    const calories = clamp(Math.round(baseCal + (Math.random() - 0.5) * 650), 1200, 3500);
    const water = clamp(Number((baseWater + (Math.random() - 0.5) * 0.9).toFixed(1)), 0.8, 3.8);
    const stress = clamp(Math.round(baseStress + (Math.random() - 0.5) * 4), 1, 10);

    upsertDailyMetric(data, {
      id: nanoid(),
      userId,
      day,
      steps,
      sleepHrs: sleep,
      heartRate: hr,
      calories,
      waterL: water,
      stress,
      note: "",
      createdAt: isoNow()
    });
  }
}

function upsertDailyMetric(data, metric) {
  const idx = data.dailyMetrics.findIndex(m => m.userId === metric.userId && m.day === metric.day);
  if (idx >= 0) data.dailyMetrics[idx] = { ...data.dailyMetrics[idx], ...metric };
  else data.dailyMetrics.push(metric);
}

function getLast7DaysForUser(data, userId) {
  const rows = data.dailyMetrics
    .filter(m => m.userId === userId)
    .sort((a, b) => a.day.localeCompare(b.day))
    .slice(-7);

  return rows.map(r => ({
    day: r.day,
    steps: r.steps,
    sleep_hrs: r.sleepHrs,
    heart_rate: r.heartRate,
    calories: r.calories,
    water_l: r.waterL,
    stress: r.stress
  }));
}

module.exports = {
  DATA_PATH,
  isoNow,
  pickAvatar,
  seededColor,
  load,
  save,
  getUserByEmail,
  getUserById,
  upsertUser,
  createSession,
  getSession,
  deleteSession,
  deleteExpiredSessions,
  seedInitialWeek,
  upsertDailyMetric,
  getLast7DaysForUser
};

