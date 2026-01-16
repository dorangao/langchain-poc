# POC 2: AI Testing Automation Agent

This POC mirrors the guide's advanced section:
- A Node.js WebDriverIO server to control a browser.
- A Python LangChain agent that interprets test scenarios and calls the server tools.

## 1) Start the browser server

```bash
cd server
npm install
node server.js
```

## 2) Run the agent

```bash
cd ../python
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
export OPENAI_API_KEY="sk-..."
python agent.py --file test_scenarios.csv --verbose
```

Note: `langchain` 1.2+ requires Python 3.10+. If you're on Python 3.9, the requirements file will install the latest compatible 0.x versions instead.

## Example scenarios

The sample file `python/test_scenarios.csv` contains basic scenarios against `https://example.com`.

## Optional: generate scripts

```bash
python agent.py --file test_scenarios.csv --generate-scripts
```

Generated scripts are saved to `wdio-runner/specs/` by default.

## Model note

Use a tool-calling capable model such as `gpt-5-nano` (default), `gpt-5.2`.
