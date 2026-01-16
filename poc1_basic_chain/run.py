import argparse
import os
import sys

from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate
from langchain_openai import ChatOpenAI


def build_chain(model: str, temperature: float):
    llm = ChatOpenAI(model=model, temperature=temperature)
    prompt = ChatPromptTemplate.from_messages(
        [("system", "Translate the following into French."), ("human", "{text}")]
    )
    return prompt | llm | StrOutputParser()


def main() -> int:
    parser = argparse.ArgumentParser(description="POC1: Basic LangChain LLM chain")
    parser.add_argument(
        "--text",
        default="I love programming.",
        help="English text to translate to French",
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
    args = parser.parse_args()

    if not os.getenv("OPENAI_API_KEY"):
        print("OPENAI_API_KEY is not set.", file=sys.stderr)
        return 1

    chain = build_chain(model=args.model, temperature=args.temperature)
    result = chain.invoke({"text": args.text})
    print(result)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
