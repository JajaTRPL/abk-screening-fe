import { describe, expect, it } from "vitest";
import { ExplorationMemory } from "./memory";

const rec = (step: number, screen: string, action: string, functionality = "Login") => ({
  step,
  screen,
  functionality,
  action,
  result: "berhasil diklik",
});

describe("ExplorationMemory", () => {
  it("menghitung kunjungan layar dan fungsionalitas", () => {
    const m = new ExplorationMemory();
    m.visit("Masuk");
    m.visit("Masuk");
    m.visit("Dashboard");
    m.record(rec(1, "Masuk", 'click "Super Admin"'));
    m.record(rec(2, "Dashboard", 'click "Kelola Sekolah"', "Navigasi"));

    expect(m.screenVisits.get("Masuk")).toBe(2);
    expect(m.screenVisits.get("Dashboard")).toBe(1);
    expect(Object.fromEntries(m.functionalityCounts)).toEqual({ Login: 1, Navigasi: 1 });
  });

  it("menyimpan aksi per layar tanpa duplikat", () => {
    const m = new ExplorationMemory();
    m.record(rec(1, "Masuk", 'click "Super Admin"'));
    m.record(rec(2, "Masuk", 'click "Super Admin"'));
    m.record(rec(3, "Masuk", 'fill "Email" = "x"'));
    expect(m.triedOn("Masuk")).toEqual(['click "Super Admin"', 'fill "Email" = "x"']);
    expect(m.triedOn("Dashboard")).toEqual([]);
  });

  it("menghitung langkah beruntun di layar yang sama", () => {
    const m = new ExplorationMemory();
    m.record(rec(1, "A", "a"));
    m.record(rec(2, "B", "b"));
    m.record(rec(3, "B", "c"));
    expect(m.stuckCount("B")).toBe(2);
    expect(m.stuckCount("A")).toBe(0);
  });

  it("ringkasan memuat memori dan memberi peringatan saat agen buntu", () => {
    const m = new ExplorationMemory();
    m.visit("Kelola Sekolah");
    for (let i = 1; i <= 5; i++) m.record(rec(i, "Kelola Sekolah", `click "Edit" #${i}`, "Edit sekolah"));

    const summary = m.summarize("Kelola Sekolah");
    expect(summary).toContain("Kelola Sekolah (1x)");
    expect(summary).toContain("Edit sekolah (5 langkah)");
    expect(summary).toContain('click "Edit" #5');
    expect(summary).toContain("Peringatan: 5 langkah terakhir");
  });

  it("ringkasan memori kosong tetap terbaca", () => {
    const summary = new ExplorationMemory().summarize("Masuk");
    expect(summary).toContain("(belum ada)");
    expect(summary).not.toContain("Peringatan");
  });
});
