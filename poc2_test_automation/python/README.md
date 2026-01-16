# POC 2 (Python): Agent Runner

This folder contains the LangChain agent that consumes browser tools and executes test scenarios.

## Setup

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
export OPENAI_API_KEY="sk-..."
```

Note: `langchain` 1.2+ requires Python 3.10+. 

## Run

Run scenarios from the sample CSV:

```bash
python agent.py --file test_scenarios.csv --verbose
```

Run a single scenario:

```bash
python agent.py --scenario "Open the browser. Navigate to https://example.com. Verify the text 'Example Domain' is present on the page."
```

## Options

- `--model`: override the OpenAI model (default: `gpt-5-nano`)
- `--generate-scripts`: also produce WebDriverIO scripts
- `--scripts-dir`: output directory for scripts (default: `wdio-runner/specs`)

## Environment variables

- `WDIO_SERVER_URL`: base URL for the browser server (default: `http://localhost:3000`)
- `WDIO_TIMEOUT`: request timeout in seconds (default: `20`)
- `OPENAI_MODEL`: override the model (default: `gpt-5-nano`)
