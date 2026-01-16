const express = require("express");
const { remote } = require("webdriverio");
const chromedriver = require("chromedriver");
const fs = require("node:fs");
const path = require("node:path");

const app = express();
app.use(express.json({ limit: "1mb" }));

const PORT = Number(process.env.PORT || 3000);
const CHROMEDRIVER_PORT = Number(process.env.CHROMEDRIVER_PORT || 9515);
const HEADLESS = isTruthy(process.env.HEADLESS);
const RECORD_RUN = isTruthy(process.env.RECORD_RUN);
const RECORDINGS_DIR = process.env.RECORDINGS_DIR || path.join(__dirname, "recordings");

let browser = null;
let driverRunning = false;
let recording = {
  active: false,
  dir: null,
  index: 0,
  startedAt: null,
};

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTruthy(value) {
  if (!value) return false;
  return ["1", "true", "yes", "on"].includes(String(value).toLowerCase());
}

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function sanitizeName(value) {
  return String(value).replace(/[^a-z0-9-_]+/gi, "_").toLowerCase();
}

function getChromeArgs() {
  const args = ["--disable-gpu", "--window-size=1280,800"];
  if (HEADLESS) {
    args.unshift("--headless=new");
  }
  return args;
}

async function ensureDriver() {
  if (driverRunning) return;
  chromedriver.start([`--port=${CHROMEDRIVER_PORT}`]);
  await sleep(300);
  driverRunning = true;
}

async function ensureBrowser() {
  if (browser) return;
  await ensureDriver();
  browser = await remote({
    logLevel: "error",
    path: "/",
    port: CHROMEDRIVER_PORT,
    capabilities: {
      browserName: "chrome",
      "goog:chromeOptions": {
        args: getChromeArgs(),
      },
    },
  });
  if (RECORD_RUN) {
    startRecording("auto");
  }
}

async function getElement(selector, timeoutMs) {
  const element = await browser.$(selector);
  await element.waitForExist({ timeout: timeoutMs });
  return element;
}

function ok(res, message, extra = {}) {
  res.json({ ok: true, message, ...extra });
}

function fail(res, err, status = 500) {
  res.status(status).json({ ok: false, error: String(err) });
}

function startRecording(label = "run") {
  ensureDir(RECORDINGS_DIR);
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const dirName = `${stamp}_${sanitizeName(label)}`;
  const dirPath = path.join(RECORDINGS_DIR, dirName);
  ensureDir(dirPath);
  recording = {
    active: true,
    dir: dirPath,
    index: 0,
    startedAt: new Date().toISOString(),
  };
  return recording;
}

function stopRecording() {
  const snapshot = { ...recording };
  recording.active = false;
  return snapshot;
}

async function recordStep(label) {
  if (!recording.active || !browser) return;
  const safeLabel = sanitizeName(label);
  const filename = `${String(recording.index).padStart(4, "0")}_${safeLabel}.png`;
  const filePath = path.join(recording.dir, filename);
  recording.index += 1;
  try {
    await browser.saveScreenshot(filePath);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn(`Recording failed for ${label}:`, err);
  }
}

app.get("/health", (_req, res) => {
  res.json({ ok: true, message: "ok" });
});

app.post("/open", async (_req, res) => {
  try {
    await ensureBrowser();
    await recordStep("open");
    ok(res, "Browser opened");
  } catch (err) {
    fail(res, err);
  }
});

app.post("/navigate", async (req, res) => {
  const { url } = req.body || {};
  if (!url) return fail(res, "Missing 'url'", 400);
  try {
    await ensureBrowser();
    await browser.url(url);
    await recordStep(`navigate_${url}`);
    ok(res, `Navigated to ${url}`);
  } catch (err) {
    fail(res, err);
  }
});

app.post("/click", async (req, res) => {
  const { selector, timeoutMs = 5000 } = req.body || {};
  if (!selector) return fail(res, "Missing 'selector'", 400);
  try {
    await ensureBrowser();
    const element = await getElement(selector, timeoutMs);
    await element.click();
    await recordStep(`click_${selector}`);
    ok(res, `Clicked ${selector}`);
  } catch (err) {
    fail(res, err);
  }
});

app.post("/set-value", async (req, res) => {
  const { selector, value, timeoutMs = 5000 } = req.body || {};
  if (!selector) return fail(res, "Missing 'selector'", 400);
  if (value === undefined) return fail(res, "Missing 'value'", 400);
  try {
    await ensureBrowser();
    const element = await getElement(selector, timeoutMs);
    await element.setValue(String(value));
    await recordStep(`set_value_${selector}`);
    ok(res, `Set value for ${selector}`);
  } catch (err) {
    fail(res, err);
  }
});

app.post("/get-page-source", async (_req, res) => {
  try {
    await ensureBrowser();
    const html = await browser.getPageSource();
    await recordStep("get_page_source");
    ok(res, html);
  } catch (err) {
    fail(res, err);
  }
});

app.post("/get-text", async (req, res) => {
  const { selector, timeoutMs = 5000 } = req.body || {};
  if (!selector) return fail(res, "Missing 'selector'", 400);
  try {
    await ensureBrowser();
    const element = await getElement(selector, timeoutMs);
    const text = await element.getText();
    await recordStep(`get_text_${selector}`);
    ok(res, text);
  } catch (err) {
    fail(res, err);
  }
});

app.post("/element-exists", async (req, res) => {
  const { selector, timeoutMs = 2000 } = req.body || {};
  if (!selector) return fail(res, "Missing 'selector'", 400);
  try {
    await ensureBrowser();
    const element = await browser.$(selector);
    try {
      await element.waitForExist({ timeout: timeoutMs });
      await recordStep(`element_exists_${selector}`);
      ok(res, `Element exists: ${selector}`, { exists: true });
    } catch (_err) {
      await recordStep(`element_missing_${selector}`);
      ok(res, `Element not found: ${selector}`, { exists: false });
    }
  } catch (err) {
    fail(res, err);
  }
});

app.post("/recording/start", (req, res) => {
  const { label } = req.body || {};
  const info = startRecording(label || "run");
  ok(res, "Recording started", info);
});

app.post("/recording/stop", (_req, res) => {
  const info = stopRecording();
  ok(res, "Recording stopped", info);
});

app.get("/recording/status", (_req, res) => {
  ok(res, "Recording status", recording);
});

app.post("/close", async (_req, res) => {
  try {
    if (browser) {
      await browser.deleteSession();
      browser = null;
    }
    if (driverRunning) {
      chromedriver.stop();
      driverRunning = false;
    }
    stopRecording();
    ok(res, "Browser closed");
  } catch (err) {
    fail(res, err);
  }
});

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`WebDriverIO server listening on http://localhost:${PORT}`);
});
