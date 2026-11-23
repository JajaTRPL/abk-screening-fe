/**
 * Memori eksplorasi yang sadar fungsionalitas (functionality-aware memory) ala
 * GPTDroid: mencatat layar yang dikunjungi, fitur yang sudah diuji, dan aksi
 * yang sudah dicoba per layar, lalu diringkas ke dalam prompt setiap langkah
 * agar LLM tidak mengulang hal yang sama dan mencari fitur yang belum disentuh.
 */
export interface StepRecord {
  step: number;
  screen: string;
  functionality: string;
  action: string;
  result: string;
}

const RECENT_STEPS = 8;
const MAX_TRIED_LISTED = 25;

export class ExplorationMemory {
  readonly screenVisits = new Map<string, number>();
  readonly functionalityCounts = new Map<string, number>();
  private readonly tried = new Map<string, Set<string>>();
  readonly steps: StepRecord[] = [];

  visit(screen: string) {
    this.screenVisits.set(screen, (this.screenVisits.get(screen) ?? 0) + 1);
  }

  record(rec: StepRecord) {
    this.steps.push(rec);
    const fn = rec.functionality.trim() || "(tanpa nama)";
    this.functionalityCounts.set(fn, (this.functionalityCounts.get(fn) ?? 0) + 1);
    const set = this.tried.get(rec.screen) ?? new Set<string>();
    set.add(rec.action);
    this.tried.set(rec.screen, set);
  }

  triedOn(screen: string): string[] {
    return [...(this.tried.get(screen) ?? [])];
  }

  /** Berapa langkah terakhir berturut-turut yang terjadi di layar yang sama. */
  stuckCount(screen: string): number {
    let n = 0;
    for (let i = this.steps.length - 1; i >= 0 && this.steps[i].screen === screen; i--) n++;
    return n;
  }

  summarize(currentScreen: string): string {
    const screens = [...this.screenVisits].map(([s, n]) => `- ${s} (${n}x)`).join("\n") || "- (belum ada)";
    const fns = [...this.functionalityCounts].map(([f, n]) => `- ${f} (${n} langkah)`).join("\n") || "- (belum ada)";
    const tried = this.triedOn(currentScreen).slice(-MAX_TRIED_LISTED);
    const recent = this.steps
      .slice(-RECENT_STEPS)
      .map((s) => `${s.step}. [${s.screen}] ${s.action} → ${s.result}`)
      .join("\n");

    const parts = [
      `Layar yang sudah dikunjungi:\n${screens}`,
      `Fungsionalitas yang sudah diuji:\n${fns}`,
      `Aksi yang sudah dicoba di layar ini:\n${tried.length ? tried.map((t) => `- ${t}`).join("\n") : "- (belum ada)"}`,
    ];
    if (recent) parts.push(`Langkah terakhir:\n${recent}`);

    const stuck = this.stuckCount(currentScreen);
    if (stuck >= 5) {
      parts.push(
        `Peringatan: ${stuck} langkah terakhir terjadi di layar yang sama. Pindah ke fitur lain, tutup dialog, atau gunakan "restart".`,
      );
    }
    return parts.join("\n\n");
  }
}
