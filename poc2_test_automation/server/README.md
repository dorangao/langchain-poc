# POC 2 (Node): WebDriverIO Browser Server

This server exposes HTTP endpoints that control a Chrome browser via WebDriverIO. The Python agent calls these endpoints as tools.

## Setup

```bash
npm install
node server.js
```

The server listens on `http://localhost:3000` by default.

## Environment variables

- `PORT`: server port (default: `3000`)
- `CHROMEDRIVER_PORT`: port for Chromedriver (default: `9515`)
- `CHROMEDRIVER_VERSION`: override the ChromeDriver version downloaded during `npm install`
- `HEADLESS`: set to `true`/`1` to run Chrome in headless mode
- `RECORD_RUN`: set to `true`/`1` to capture screenshots on each action
- `RECORDINGS_DIR`: directory to store screenshots (default: `server/recordings`)

## Notes

- You need Chrome installed locally.
- The `chromedriver` npm dependency must be compatible with your installed Chrome version. If you see session or driver errors, either align your Chrome version with the installed driver or set `CHROMEDRIVER_VERSION` before reinstalling dependencies, for example:

```bash
CHROMEDRIVER_VERSION=143.0.7499.193 npm install
```

## Recording endpoints

If `RECORD_RUN` is not enabled, you can start/stop recording via HTTP:

- `POST /recording/start` with optional JSON `{ "label": "smoke" }`
- `POST /recording/stop`
- `GET /recording/status`
