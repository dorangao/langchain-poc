import argparse
import os
import sys
from pathlib import Path
from typing import Iterable, Tuple

import pandas as pd
from langchain_openai import ChatOpenAI

try:
    from langchain.prompts import PromptTemplate
except ImportError:
    from langchain_core.prompts import PromptTemplate

from tools import BROWSER_TOOLS, close_browser

REPO_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_SCRIPTS_DIR = REPO_ROOT / "wdio-runner" / "specs"

SYSTEM_INSTRUCTIONS = (
    "You are a QA Test Automation Agent. Follow these test steps exactly and report "
    "the result.\n"
    "Use the tools to interact with the application as needed. If a verification step "
    "is mentioned, confirm it from the page using tools like element_exists, get_text, "
    "or get_page_source. Provide a final result as Pass or Fail, and include any error "
    "encountered."
)

SCENARIO_PROMPT = PromptTemplate.from_template(
    f"{SYSTEM_INSTRUCTIONS}\n\n{{scenario}}"
)

SCRIPT_PROMPT_TEMPLATE = (
    "Generate a WebDriverIO (JavaScript) test script for the scenario below.\n"
    "- Use async/await\n"
    "- Use describe/it blocks\n"
    "- Add brief comments for each step\n"
    "- Only output code (no explanations)\n"
    "- Do not wrap the code in Markdown fences or backticks\n\n"
    "- Use robust selectors; prefer data-testid or ids if mentioned\n"
    "- Always wait for elements to exist or be clickable before interacting\n"
    "- Do not prefix link text selectors with a tag (avoid a= or a*=)\n"
    "- If the scenario specifies link text in quotes, use that exact text (no rewording)\n"
    "- For link clicks, implement a small fallback: try exact link text selector (=Text),\n"
    "  then partial (*=Text), then XPath contains if needed\n\n"
    "Scenario:\n{scenario}\n"
)


def build_agent(model: str, temperature: float, verbose: bool):
    llm = ChatOpenAI(model=model, temperature=temperature)
    try:
        from langchain.agents import AgentType, initialize_agent

        agent_type = (
            AgentType.OPENAI_TOOLS
            if hasattr(AgentType, "OPENAI_TOOLS")
            else AgentType.OPENAI_FUNCTIONS
        )
        agent = initialize_agent(
            tools=BROWSER_TOOLS,
            llm=llm,
            agent=agent_type,
            verbose=verbose,
        )
        return agent, llm, "legacy"
    except ImportError:
        from langchain.agents import create_agent

        agent = create_agent(
            llm,
            tools=BROWSER_TOOLS,
            system_prompt=SYSTEM_INSTRUCTIONS,
            debug=verbose,
            name="qa-test-agent",
        )
        return agent, llm, "graph"


def read_scenarios(path: Path) -> Iterable[Tuple[str, str]]:
    if path.suffix.lower() in {".xlsx", ".xls"}:
        df = pd.read_excel(path)
    else:
        df = pd.read_csv(path)

    if "Scenario" not in df.columns:
        raise ValueError("Scenario column not found. Expected a 'Scenario' column.")

    if "TestID" not in df.columns:
        df["TestID"] = [f"TEST-{i + 1:03d}" for i in range(len(df))]

    for _, row in df.iterrows():
        scenario = str(row.get("Scenario", "")).strip()
        test_id = str(row.get("TestID", "")).strip()
        if scenario:
            yield test_id, scenario


def _extract_output_text(response: dict) -> str:
    if isinstance(response, dict):
        if "output" in response:
            return response.get("output", "")
        messages = response.get("messages", [])
        for message in reversed(messages):
            content = getattr(message, "content", None)
            if content:
                return content
            if isinstance(message, dict) and message.get("content"):
                return message["content"]
    return str(response)


def run_scenario(agent, scenario: str, mode: str) -> str:
    if mode == "legacy":
        prompt = SCENARIO_PROMPT.format(scenario=scenario)
        response = agent.invoke({"input": prompt})
        return _extract_output_text(response)

    response = agent.invoke({"messages": [{"role": "user", "content": scenario}]})
    return _extract_output_text(response)


def generate_wdio_script(llm, scenario: str) -> str:
    prompt = SCRIPT_PROMPT_TEMPLATE.format(scenario=scenario)
    response = llm.invoke(prompt)
    content = getattr(response, "content", str(response))
    return _strip_code_fences(content)


def _strip_code_fences(text: str) -> str:
    stripped = text.strip()
    if stripped.startswith("```"):
        lines = stripped.splitlines()
        if lines and lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].startswith("```"):
            lines = lines[:-1]
        stripped = "\n".join(lines).strip()
    return stripped


 


def main() -> int:
    parser = argparse.ArgumentParser(
        description="POC2: LangChain agent that drives a WebDriverIO browser server"
    )
    parser.add_argument(
        "--scenario",
        help="Single scenario text to run (skips file loading)",
    )
    parser.add_argument(
        "--file",
        default="test_scenarios.csv",
        help="CSV/XLSX file with TestID and Scenario columns",
    )
    parser.add_argument(
        "--model",
        default=os.getenv("OPENAI_MODEL", "gpt-5-nano"),
        help="OpenAI chat model to use",
    )
    parser.add_argument(
        "--temperature",
        type=float,
        default=0.0,
        help="Sampling temperature",
    )
    parser.add_argument(
        "--verbose",
        action="store_true",
        help="Print agent reasoning and tool calls",
    )
    parser.add_argument(
        "--generate-scripts",
        action="store_true",
        help="Generate WebDriverIO scripts after each scenario",
    )
    parser.add_argument(
        "--scripts-dir",
        default=str(DEFAULT_SCRIPTS_DIR),
        help="Directory to write generated scripts",
    )

    args = parser.parse_args()

    if not os.getenv("OPENAI_API_KEY"):
        print("OPENAI_API_KEY is not set.", file=sys.stderr)
        return 1

    agent, llm, mode = build_agent(
        args.model, args.temperature, args.verbose
    )

    if args.scenario:
        scenarios = [("SCENARIO-1", args.scenario)]
    else:
        path = Path(args.file)
        if not path.exists():
            print(f"Scenario file not found: {path}", file=sys.stderr)
            return 1
        try:
            scenarios = list(read_scenarios(path))
        except Exception as exc:
            print(f"Failed to read scenarios: {exc}", file=sys.stderr)
            return 1

    scripts_dir = Path(args.scripts_dir)
    if args.generate_scripts:
        scripts_dir.mkdir(parents=True, exist_ok=True)

    for test_id, scenario in scenarios:
        print(f"\n===== Running {test_id} =====")
        print(scenario)
        try:
            outcome = run_scenario(agent, scenario, mode)
            print(f"Outcome: {outcome}")

            if args.generate_scripts:
                script_code = generate_wdio_script(llm, scenario)
                script_path = scripts_dir / f"{test_id}.test.js"
                script_path.write_text(script_code.strip() + "\n")
                print(f"Generated script: {script_path}")
        finally:
            close_result = close_browser.invoke("")
            print(f"Closed browser: {close_result}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
