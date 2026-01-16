# WDIO Runner

This runner executes the generated WebDriverIO specs from `wdio-runner/specs`.

## Install

```bash
npm install
```

## Run all generated specs

```bash
npm test
```

## Notes

- Generated scripts must use Mocha `describe/it` and WebDriverIO globals (e.g., `browser`).
- This runner starts Chromedriver directly (no `@wdio/chromedriver-service`), which avoids registry 404s.
- If Chrome/Chromedriver mismatch occurs, set the exact driver version before install:

```bash
CHROMEDRIVER_VERSION=143.0.7499.193 npm install
```
