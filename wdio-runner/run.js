const { spawn } = require("node:child_process");
const chromedriver = require("chromedriver");

const port = Number(process.env.CHROMEDRIVER_PORT || 9515);

function startChromedriver() {
  chromedriver.start([`--port=${port}`]);
}

function stopChromedriver() {
  try {
    chromedriver.stop();
  } catch (_err) {
    // ignore
  }
}

function runWdio() {
  const cmd = process.platform === "win32" ? "npx.cmd" : "npx";
  const args = ["wdio", "run", "wdio.conf.js"];
  const child = spawn(cmd, args, {
    stdio: "inherit",
    env: { ...process.env, CHROMEDRIVER_PORT: String(port) },
  });

  child.on("exit", (code) => {
    stopChromedriver();
    process.exit(code ?? 1);
  });

  child.on("error", (err) => {
    console.error("Failed to start WDIO:", err);
    stopChromedriver();
    process.exit(1);
  });
}

startChromedriver();
runWdio();
