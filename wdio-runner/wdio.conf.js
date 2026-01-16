const chromedriverPort = Number(process.env.CHROMEDRIVER_PORT || 9515);

exports.config = {
  runner: "local",
  specs: [
    "specs/**/*.test.js",
  ],
  maxInstances: 1,
  capabilities: [
    {
      browserName: "chrome",
      "goog:chromeOptions": {
        args: ["--disable-gpu"],
      },
    },
  ],
  logLevel: "info",
  bail: 0,
  baseUrl: "",
  hostname: "localhost",
  port: chromedriverPort,
  path: "/",
  waitforTimeout: 10000,
  connectionRetryTimeout: 120000,
  connectionRetryCount: 1,
  services: [],
  framework: "mocha",
  reporters: ["spec"],
  mochaOpts: {
    ui: "bdd",
    timeout: 60000,
  },
};
