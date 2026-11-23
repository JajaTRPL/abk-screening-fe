import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { Page } from "@playwright/test";
import { ExplorationMemory } from "./memory";
import { BugOracle, type Issue } from "./oracle";
import {
  AgentActionSchema,
  SYSTEM_PROMPT,
  describeAction,
  renderTurn,
  validateAction,
  type AgentAction,
} from "./prompt";
import { captureSnapshot, screenKey, type PageSnapshot } from "./snapshot";

export interface AgentOptions {
  page: Page;
  maxSteps: number;
  model?: string;
  effort?: "low" | "medium" | "high" | "xhigh" | "max";
  log?: (line: string) => void;
}

export interface AgentReport {
  steps: number;
  screensVisited: string[];
  functionalities: Record<string, number>;
  issues: Issue[];
  transcript: { step: number; screen: string; functionality: string; action: string; result: string; reasoning: string }[];
  usage: { input_tokens: number; output_tokens: number; cache_read_input_tokens: number };
}

const SETTLE_MS = 400;
const ACTION_TIMEOUT_MS = 3000;

/** Tanya Claude aksi berikutnya untuk layar saat ini. */
async function decide(client: Anthropic, opts: AgentOptions, turn: string) {
  const response = await client.beta.messages.parse({
    model: opts.model ?? "claude-opus-5-5",
    max_tokens: 16000,
    // Bila model utama menolak, API otomatis mencoba model cadangan sesuai kategori.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: opts.effort ?? "medium", format: betaZodOutputFormat(AgentActionSchema) },
    system: [{ type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content: turn }],
  });
  return response;
}

async function execute(page: Page, action: AgentAction): Promise<string> {
  const target = page.locator(`[data-agent-id="${action.target_id}"]`);
  switch (action.action) {
    case "click":
      await target.click({ timeout: ACTION_TIMEOUT_MS });
      return "berhasil diklik";
    case "fill":
      await target.fill(action.value ?? "", { timeout: ACTION_TIMEOUT_MS });
      return "berhasil diisi";
    case "select":
      await target.selectOption({ label: action.value ?? "" }, { timeout: ACTION_TIMEOUT_MS });
      return "opsi dipilih";
    case "scroll":
      await page.mouse.wheel(0, 700);
      return "halaman di-scroll";
    case "back":
      await page.goBack().catch(() => null);
      return "kembali";
    case "restart":
      await page.goto("/");
      return "kembali ke halaman awal";
    case "finish":
      return "selesai";
  }
}

/** Siklus GPTDroid: layar → LLM → aksi → eksekusi → umpan balik, berulang. */
export async function runGuiAgent(opts: AgentOptions): Promise<AgentReport> {
  const { page, maxSteps } = opts;
  const log = opts.log ?? (() => {});
  const client = new Anthropic();
  const memory = new ExplorationMemory();
  const oracle = new BugOracle(page);
  const transcript: AgentReport["transcript"] = [];
  const usage = { input_tokens: 0, output_tokens: 0, cache_read_input_tokens: 0 };
  let lastResult: string | null = null;

  await page.goto("/");

  for (let step = 1; step <= maxSteps; step++) {
    const snapshot: PageSnapshot = await captureSnapshot(page);
    const screen = screenKey(snapshot);
    oracle.step = step;
    oracle.screen = screen;
    memory.visit(screen);

    const response = await decide(client, opts, renderTurn(snapshot, memory.summarize(screen), lastResult));
    usage.input_tokens += response.usage.input_tokens;
    usage.output_tokens += response.usage.output_tokens;
    usage.cache_read_input_tokens += response.usage.cache_read_input_tokens ?? 0;

    if (response.stop_reason === "refusal" || !response.parsed_output) {
      lastResult = `Tidak ada aksi yang valid (stop_reason: ${response.stop_reason}). Halaman dimuat ulang.`;
      log(`#${step} [${screen}] ${lastResult}`);
      await page.goto("/");
      continue;
    }

    const action = response.parsed_output;
    if (action.suspected_bug) oracle.add("llm-suspected", action.suspected_bug);
    if (action.action === "finish") {
      log(`#${step} agen menyatakan eksplorasi selesai: ${action.reasoning}`);
      break;
    }

    const described = describeAction(action, snapshot);
    const invalid = validateAction(action, snapshot);
    let result: string;
    if (invalid) {
      result = `ditolak: ${invalid}`;
    } else {
      try {
        result = await execute(page, action);
        await page.waitForTimeout(SETTLE_MS);
        await oracle.checkBlankScreen();
      } catch (err) {
        result = `gagal: ${(err as Error).message.split("\n")[0]}`;
      }
    }

    memory.record({ step, screen, functionality: action.functionality, action: described, result });
    transcript.push({ step, screen, functionality: action.functionality, action: described, result, reasoning: action.reasoning });
    lastResult = `${described} → ${result}`;
    log(`#${step} [${screen}] (${action.functionality}) ${lastResult}`);
  }

  return {
    steps: transcript.length,
    screensVisited: [...memory.screenVisits.keys()],
    functionalities: Object.fromEntries(memory.functionalityCounts),
    issues: oracle.issues,
    transcript,
    usage,
  };
}
