# POC 1: Basic LangChain Chain

This POC mirrors the guide's first example: a prompt template + LLM chain to translate text to French.

## Setup

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
export OPENAI_API_KEY="sk-..."
```

Note: `langchain` 1.2+ requires Python 3.10+. If you're on Python 3.9, the requirements file will install the latest compatible 0.x versions instead.

## Run

```bash
.venv/bin/python run.py --text "I love programming."
```

## Options

- `--model`: override the OpenAI model (default: `gpt-5-nano`)
- `--temperature`: sampling temperature (default: `0`)
