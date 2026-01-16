# LangChain POCs

This repo contains two proof-of-concept implementations based on the provided guide:

- `poc1_basic_chain`: a minimal LangChain chain using a prompt template and an OpenAI chat model.
- `poc2_test_automation`: an AI testing automation agent that calls a WebDriverIO-backed browser server.
- `poc3_mcp_wdio`: a LangChain agent that uses the WebDriverIO MCP server for browser tools.
- `poc4_langchain_js_wdio`: a LangChain JS/TS agent that calls WebDriverIO in-process.

## Quick start

1) Set your OpenAI API key:

```bash
export OPENAI_API_KEY="sk-..."
```

2) Run the first POC:

```bash
cd poc1_basic_chain
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python run.py --text "I love programming."
```

3) Run the second POC (browser automation agent):

```bash
cd poc2_test_automation/server
npm install
node server.js
```

In another terminal:

```bash
cd poc2_test_automation/python
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python agent.py --file test_scenarios.csv
```

See each POC's README for details and options.

## Run generated WDIO specs

The generated test specs can be executed using the included WDIO runner:

```bash
cd wdio-runner
npm install
npm test
```

Generated specs default to `wdio-runner/specs/`.

## License

MIT License © 2026 Doran Gao. See `LICENSE`.
