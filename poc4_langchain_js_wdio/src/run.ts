import { ChatOpenAI } from "@langchain/openai";
import { tool } from "@langchain/core/tools";
import { ChatPromptTemplate, MessagesPlaceholder } from "@langchain/core/prompts";
import { AgentExecutor, createOpenAIToolsAgent } from "langchain/agents";
import { z } from "zod";
import { remote } from "webdriverio";

const DEFAULT_SCENARIO =
  "Start a browser, navigate to https://example.com, and verify the page contains 'Example Domain'.";

const SYSTEM_PROMPT =
  "You are a QA Test Automation Agent. Use the provided WebDriverIO tools to execute " +
  "the user's scenario. Always open a browser before navigating. Verify assertions " +
  "using get_element_text or element_exists. Close the browser when finished. " +
  "When calling start_browser, always include headless, windowWidth, and windowHeight.";

type BrowserRef = Awaited<ReturnType<typeof remote>> | null;
let browser: BrowserRef = null;

const startBrowser = tool(
  async ({
    headless,
    windowWidth,
    windowHeight,
  }: {
    headless: boolean;
    windowWidth: number;
    windowHeight: number;
  }) => {
    if (browser) {
      return "Browser already started.";
    }
    const resolvedHeadless = typeof headless === "boolean" ? headless : true;
    const resolvedWidth = Number.isFinite(windowWidth) ? windowWidth : 1200;
    const resolvedHeight = Number.isFinite(windowHeight) ? windowHeight : 800;
    const args = [
      `--window-size=${resolvedWidth},${resolvedHeight}`,
      "--no-sandbox",
      "--disable-dev-shm-usage",
    ];
    if (resolvedHeadless) {
      args.push("--headless=new");
    }
    browser = await remote({
      logLevel: "error",
      capabilities: {
        browserName: "chrome",
        "goog:chromeOptions": {
          args,
        },
      },
    });
    return `Browser started (${resolvedHeadless ? "headless" : "headed"})`;
  },
  {
    name: "start_browser",
    description: "Start a Chrome browser session.",
    schema: z.object({
      headless: z.boolean(),
      windowWidth: z.number(),
      windowHeight: z.number(),
    }),
  }
);

const navigate = tool(
  async ({ url }: { url: string }) => {
    if (!browser) {
      throw new Error("No active browser session.");
    }
    await browser.url(url);
    return `Navigated to ${url}`;
  },
  {
    name: "navigate",
    description: "Navigate the current browser to a URL.",
    schema: z.object({
      url: z.string().url(),
    }),
  }
);

const getElementText = tool(
  async ({ selector }: { selector: string }) => {
    if (!browser) {
      throw new Error("No active browser session.");
    }
    const element = await browser.$(selector);
    await element.waitForExist({ timeout: 5000 });
    return element.getText();
  },
  {
    name: "get_element_text",
    description: "Get visible text content of an element by CSS selector.",
    schema: z.object({
      selector: z.string().min(1),
    }),
  }
);

const elementExists = tool(
  async ({ selector }: { selector: string }) => {
    if (!browser) {
      throw new Error("No active browser session.");
    }
    const element = await browser.$(selector);
    const exists = await element.isExisting();
    return exists ? "true" : "false";
  },
  {
    name: "element_exists",
    description: "Check if an element exists by CSS selector.",
    schema: z.object({
      selector: z.string().min(1),
    }),
  }
);

const closeBrowser = tool(
  async () => {
    if (!browser) {
      return "No active browser session.";
    }
    await browser.deleteSession();
    browser = null;
    return "Browser session closed.";
  },
  {
    name: "close_browser",
    description: "Close the current browser session.",
    schema: z.object({}),
  }
);

const tools = [startBrowser, navigate, getElementText, elementExists, closeBrowser];

function getArgValue(flag: string, defaultValue?: string): string | undefined {
  const index = process.argv.indexOf(flag);
  if (index === -1) return defaultValue;
  return process.argv[index + 1] ?? defaultValue;
}

async function main() {
  const scenario = getArgValue("--scenario", DEFAULT_SCENARIO) ?? DEFAULT_SCENARIO;
  const model = getArgValue("--model", process.env.OPENAI_MODEL ?? "gpt-5-nano");
  const temperatureArg = getArgValue("--temperature");
  const headless = (getArgValue("--headless", "true") ?? "true") === "true";

  if (!process.env.OPENAI_API_KEY) {
    console.error("OPENAI_API_KEY is not set.");
    process.exit(1);
  }

  const temperature =
    temperatureArg !== undefined ? Number(temperatureArg) : undefined;
  const modelName = model ?? "gpt-5-nano";
  const resolvedTemperature =
    modelName.startsWith("gpt-5") && temperature === 0
      ? undefined
      : temperature;
  if (temperature === 0 && resolvedTemperature === undefined) {
    console.warn(
      "Temperature 0 is not supported for this model; using the default."
    );
  }

  const llm = new ChatOpenAI({
    model: modelName,
    temperature: resolvedTemperature,
  }) as any;

  const prompt = ChatPromptTemplate.fromMessages([
    ["system", SYSTEM_PROMPT + ` (Default headless=${headless})`],
    ["human", "{input}"],
    new MessagesPlaceholder("agent_scratchpad"),
  ]);

  const agent = await createOpenAIToolsAgent({
    llm,
    tools,
    prompt,
  });
  const executor = new AgentExecutor({
    agent,
    tools,
    verbose: true,
  });

  try {
    const result = await executor.invoke({ input: scenario });
    const output = typeof result === "string" ? result : result.output;
    console.log(output);
  } finally {
    await closeBrowser.invoke({});
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
