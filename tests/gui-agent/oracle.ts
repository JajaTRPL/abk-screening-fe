import type { Page } from "@playwright/test";

export type IssueKind = "page-error" | "blank-screen" | "console-error" | "http-error" | "llm-suspected";

export interface Issue {
  kind: IssueKind;
  step: number;
  screen: string;
  message: string;
}

/** Jenis temuan yang membuat tes gagal; sisanya hanya dilaporkan. */
export const FATAL_KINDS: IssueKind[] = ["page-error", "blank-screen"];

/**
 * Pendeteksi bug otomatis: crash JavaScript, layar kosong, console.error,
 * respons HTTP gagal, ditambah dugaan bug yang dilaporkan LLM.
 */
export class BugOracle {
  readonly issues: Issue[] = [];
  step = 0;
  screen = "";

  constructor(private readonly page: Page) {
    page.on("pageerror", (err) => this.add("page-error", err.stack ?? err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") this.add("console-error", msg.text());
    });
    page.on("response", (res) => {
      if (res.status() >= 400 && res.url().startsWith(new URL(page.url() || "http://x").origin))
        this.add("http-error", `${res.status()} ${res.url()}`);
    });
  }

  add(kind: IssueKind, message: string) {
    // Pesan yang sama di layar yang sama cukup dicatat sekali.
    if (this.issues.some((i) => i.kind === kind && i.message === message && i.screen === this.screen)) return;
    this.issues.push({ kind, step: this.step, screen: this.screen, message });
  }

  /** Aplikasi React yang crash biasanya menyisakan halaman kosong. */
  async checkBlankScreen() {
    const text = await this.page.evaluate(() => document.body.innerText.trim().length);
    if (text < 10) this.add("blank-screen", "Halaman kosong setelah aksi (kemungkinan komponen crash).");
  }

  fatal() {
    return this.issues.filter((i) => FATAL_KINDS.includes(i.kind));
  }
}
