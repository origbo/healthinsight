// HealthInsight - Live backend helpers
// Requires: js/api.js loaded first

const DEMO_USERS = [
  { name: "Adaeze Okonkwo", email: "adaeze@demo.com", password: "demo123", role: "user", goal: "Weight Management", avatar: "AO", avatarColor: "#e07b54" },
  { name: "Emeka Nwachukwu", email: "emeka@demo.com", password: "demo123", role: "user", goal: "Cardiovascular Fitness", avatar: "EN", avatarColor: "#4a9eda" },
  { name: "Chisom Eze", email: "chisom@demo.com", password: "demo123", role: "user", goal: "Stress Reduction", avatar: "CE", avatarColor: "#7c5cbf" },
  { name: "Babatunde Fashola", email: "babatunde@demo.com", password: "demo123", role: "user", goal: "Weight Loss", avatar: "BF", avatarColor: "#2d8a6e" },
  { name: "Ngozi Adeleke", email: "ngozi@demo.com", password: "demo123", role: "user", goal: "Better Sleep", avatar: "NA", avatarColor: "#d4763a" },
  { name: "HealthInsight Admin", email: "admin@healthinsight.demo", password: "admin123", role: "admin", goal: "System Administration", avatar: "AD", avatarColor: "#111827" }
];

function isAdminUser(user) {
  return !!user && (user.role === "admin" || user.role === "superadmin");
}

// Cache last-known user for fast paint; backend is source of truth
function _setCachedUser(user) {
  if (!user) localStorage.removeItem("healthinsight_user_cache");
  else localStorage.setItem("healthinsight_user_cache", JSON.stringify(user));
}
function getCachedUser() {
  const s = localStorage.getItem("healthinsight_user_cache");
  return s ? JSON.parse(s) : null;
}

async function loginUser(email, password) {
  const out = await apiLogin(email, password);
  if (out?.user) _setCachedUser(out.user);
  return out?.user || null;
}

async function signupUser(payload) {
  await apiSignup(payload);
  // Auto-login after signup for UX
  const u = await loginUser(payload.email, payload.password);
  return u;
}

async function getCurrentUser() {
  try {
    const out = await apiMe();
    _setCachedUser(out.user);
    return out.user;
  } catch (e) {
    _setCachedUser(null);
    return null;
  }
}

async function logoutUser() {
  try { await apiLogout(); } catch { /* ignore */ }
  _setCachedUser(null);
}

async function requireAuth(redirectTo = "login.html") {
  const user = await getCurrentUser();
  if (!user) {
    window.location.href = redirectTo;
    return null;
  }
  return user;
}

async function requireAdmin(redirectTo = "dashboard.html") {
  const user = await requireAuth("login.html");
  if (!user) return null;
  if (!isAdminUser(user)) {
    window.location.href = redirectTo;
    return null;
  }
  return user;
}

function getAllDemoUsers() {
  return DEMO_USERS.slice();
}

function getDayLabels() {
  return ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
}
