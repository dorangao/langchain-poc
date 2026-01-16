# POC 3: LangChain + MCP + WebDriverIO

This POC uses the official WebDriverIO MCP server (`@wdio/mcp`) and loads
its tool catalog directly into a LangChain agent (no custom HTTP server).

## Setup

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
export OPENAI_API_KEY="sk-..."
```

You'll also need Node.js available so `npx` can launch the MCP server.

## Run

```bash
.venv/bin/python run.py --scenario "Start a browser, navigate to https://example.com, and verify the page contains 'Example Domain'."
```

## Options

- `--model`: override the OpenAI model (default: `gpt-5-nano`)
- `--temperature`: sampling temperature (default: `0`)
- `--verbose`: print tool calls and agent reasoning
- `--list-tools`: show MCP tool names/descriptions and exit
- `--timeout`: max seconds to wait for the run (default: `180`)

## Environment variables

- `OPENAI_MODEL`: override the model (default: `gpt-5-nano`)
- `WDIO_MCP_COMMAND`: command to launch the MCP server (default: `npx`)
- `WDIO_MCP_ARGS`: args for the MCP server (default: `-y @wdio/mcp`)
