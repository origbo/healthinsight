// start.app() — HealthInsight boot helper
// Usage (in any page script):
//   const { user } = await start.app({ requireAuth: true, redirectTo: 'index.html' });

(function initStartApp() {
  window.start = window.start || {};

  /**
   * Bootstraps a page with a consistent auth/session check.
   *
   * @param {object} opts
   * @param {boolean} [opts.requireAuth=false] If true, redirects when not signed in
   * @param {string} [opts.redirectTo='login.html'] Where to redirect if requireAuth and signed out
   * @param {boolean} [opts.requireAdmin=false] If true, redirects when not admin
   * @param {string} [opts.adminRedirectTo='dashboard.html'] Where to redirect if requireAdmin and not admin
   * @returns {Promise<{user: any|null}>}
   */
  window.start.app = async function startApp(opts = {}) {
    const {
      requireAuth: mustAuth = false,
      redirectTo = "login.html",
      requireAdmin: mustAdmin = false,
      adminRedirectTo = "dashboard.html"
    } = opts;

    // `getCurrentUser()` is provided by `js/users.js` (backed by /api/auth/me)
    const user = await (typeof getCurrentUser === "function" ? getCurrentUser() : Promise.resolve(null));

    if (mustAuth && !user) {
      window.location.href = redirectTo;
      return { user: null };
    }

    if (mustAdmin && !(typeof isAdminUser === "function" ? isAdminUser(user) : false)) {
      window.location.href = adminRedirectTo;
      return { user: user || null };
    }

    // If the sidebar has an admin link, toggle it automatically
    try {
      const adminLink = document.getElementById("nav-admin");
      if (adminLink) adminLink.style.display = user && isAdminUser(user) ? "" : "none";
    } catch {
      // ignore DOM issues
    }

    return { user: user || null };
  };
})();

