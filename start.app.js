const { spawn } = require("child_process");
const http = require("http");

const PORT = process.env.PORT || 59000;
const url = `http://localhost:${PORT}/`;

function pingServer(port) {
  return new Promise((resolve) => {
    const req = http.request(
      { hostname: "127.0.0.1", port, path: "/api/auth/me", method: "GET", timeout: 700 },
      (res) => {
        res.resume();
        resolve(true);
      }
    );
    req.on("timeout", () => {
      req.destroy();
      resolve(false);
    });
    req.on("error", () => resolve(false));
    req.end();
  });
}

function openBrowser(targetUrl) {
  const platform = process.platform;
  try {
    if (platform === "win32") {
      // `start` is a cmd builtin, so we must run through cmd.exe
      spawn("cmd", ["/c", "start", "", targetUrl], { stdio: "ignore", windowsHide: true });
      return;
    }
    if (platform === "darwin") {
      spawn("open", [targetUrl], { stdio: "ignore" });
      return;
    }
    // linux + others
    spawn("xdg-open", [targetUrl], { stdio: "ignore" });
  } catch {
    // ignore
  }
}

async function main() {
  const alreadyRunning = await pingServer(PORT);
  if (alreadyRunning) {
    console.log(`[start.app] Server already running. Opening ${url}`);
    openBrowser(url);
    return;
  }

  console.log(`[start.app] Starting backend + serving frontend on ${url}`);

  const server = spawn(process.execPath, ["server/server.js"], {
    stdio: "inherit",
    env: { ...process.env, PORT: String(PORT) }
  });

  let opened = false;
  const openTimer = setInterval(() => {
    if (opened) return;
    opened = true;
    openBrowser(url);
    clearInterval(openTimer);
  }, 900);

  server.on("close", (code) => {
    clearInterval(openTimer);
    process.exit(code ?? 0);
  });
}

main();

