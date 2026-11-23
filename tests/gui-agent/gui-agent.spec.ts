import { mkdir, writeFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { runGuiAgent } from "./agent";
import { FATAL_KINDS } from "./oracle";

const MAX_STEPS = Number(process.env.GUI_AGENT_STEPS ?? 40);
const EFFORT = (process.env.GUI_AGENT_EFFORT ?? "medium") as "low" | "medium" | "high";

test("agen LLM menjelajahi aplikasi seperti pengguna tanpa crash", async ({ page }, testInfo) => {
  test.setTimeout(MAX_STEPS * 45_000);

  const report = await runGuiAgent({
    page,
    maxSteps: MAX_STEPS,
    effort: EFFORT,
    log: (line) => console.log(line),
  });

  await mkdir("test-results/gui-agent", { recursive: true });
  await writeFile("test-results/gui-agent/report.json", JSON.stringify(report, null, 2));
  await testInfo.attach("gui-agent-report", { body: JSON.stringify(report, null, 2), contentType: "application/json" });

  console.log(`\nLayar dikunjungi (${report.screensVisited.length}):\n- ${report.screensVisited.join("\n- ")}`);
  console.log(`Fungsionalitas diuji: ${Object.keys(report.functionalities).length}`);
  console.log(`Token: ${JSON.stringify(report.usage)}`);

  // Temuan non-fatal (console error, HTTP, dugaan LLM) dicatat sebagai anotasi untuk ditinjau manusia.
  for (const issue of report.issues.filter((i) => !FATAL_KINDS.includes(i.kind))) {
    testInfo.annotations.push({ type: issue.kind, description: `#${issue.step} [${issue.screen}] ${issue.message}` });
  }

  expect(report.steps, "agen harus benar-benar melakukan aksi").toBeGreaterThan(0);
  expect(report.issues.filter((i) => FATAL_KINDS.includes(i.kind)), "crash atau layar kosong").toEqual([]);
});
