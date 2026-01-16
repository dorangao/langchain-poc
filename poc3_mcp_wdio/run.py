import argparse
import asyncio
import os
import sys

from langchain_openai import ChatOpenAI
from langchain.agents import create_agent

from langchain_mcp_adapters.client import MultiServerMCPClient
from langchain_mcp_adapters.tools import load_mcp_tools


DEFAULT_SCENARIO = (
    "Start a browser, navigate to https://example.com, and verify the page "
    "contains 'Example Domain'."
)
SYSTEM_PROMPT = (
    "You are a QA Test Automation Agent. Use the provided WebDriverIO MCP tools "
    "to execute the user's scenario. Always call the appropriate tools to open a "
    "browser, navigate, interact, and verify. If a tool fails, report the error "
    "and stop."
)


def _extract_output_text(response) -> str:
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


async def run_agent(
    scenario: str,
    model: str,
    temperature: float,
    verbose: bool,
    list_tools: bool,
) -> str:
    command = os.getenv("WDIO_MCP_COMMAND", "npx")
    args = os.getenv("WDIO_MCP_ARGS", "-y @wdio/mcp").split()

    client = MultiServerMCPClient(
        {
            "wdio": {
                "transport": "stdio",
                "command": command,
                "args": args,
            }
        }
    )

    async with client.session("wdio") as session:
        tools = await load_mcp_tools(session, server_name="wdio")
        if list_tools:
            tool_lines = [f"- {tool.name}: {tool.description}" for tool in tools]
            return "Available MCP tools:\n" + "\n".join(tool_lines)
        llm = ChatOpenAI(model=model, temperature=temperature)
        agent = create_agent(
            llm,
            tools=tools,
            system_prompt=SYSTEM_PROMPT,
            debug=verbose,
            name="mcp-wdio-agent",
        )
        response = await agent.ainvoke(
            {"messages": [{"role": "user", "content": scenario}]}
        )
        return _extract_output_text(response)


def main() -> int:
    parser = argparse.ArgumentParser(
        description="POC3: LangChain + MCP + WebDriverIO agent"
    )
    parser.add_argument(
        "--scenario",
        default=DEFAULT_SCENARIO,
        help="Scenario to run through the MCP WebDriverIO tools",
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
        "--list-tools",
        action="store_true",
        help="List available MCP tools and exit",
    )
    parser.add_argument(
        "--timeout",
        type=int,
        default=180,
        help="Max seconds to wait for the agent run",
    )
    args = parser.parse_args()

    if not os.getenv("OPENAI_API_KEY"):
        print("OPENAI_API_KEY is not set.", file=sys.stderr)
        return 1

    async def _runner() -> str:
        return await run_agent(
            scenario=args.scenario,
            model=args.model,
            temperature=args.temperature,
            verbose=args.verbose,
            list_tools=args.list_tools,
        )

    try:
        outcome = asyncio.run(asyncio.wait_for(_runner(), timeout=args.timeout))
    except asyncio.TimeoutError:
        print(
            f"Timed out after {args.timeout}s. Try --list-tools or --verbose.",
            file=sys.stderr,
        )
        return 1
    print(outcome)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
