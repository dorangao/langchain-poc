# POC 4: LangChain JS + WebDriverIO (In-Process)

This POC runs a LangChain agent in Node.js/TypeScript and calls WebDriverIO
directly in-process (no MCP bridge, no custom HTTP server).

## Setup

```bash
npm install
export OPENAI_API_KEY="sk-..."
```

## Run

```bash
npm run start -- --scenario "Start a browser, navigate to https://example.com, and verify the page contains 'Example Domain'."
```

## Options

- `--scenario`: scenario text to execute
- `--model`: override the OpenAI model (default: `gpt-5-nano`)
- `--temperature`: sampling temperature (default: model default; `gpt-5-nano` does not accept `0`)
- `--headless`: run Chrome headless (`true` or `false`, default: `true`)
