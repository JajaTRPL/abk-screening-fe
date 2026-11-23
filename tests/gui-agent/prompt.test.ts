import { describe, expect, it } from "vitest";
import { AgentActionSchema, describeAction, renderTurn, validateAction, type AgentAction } from "./prompt";
import { screenKey, type PageSnapshot } from "./snapshot";

const snapshot: PageSnapshot = {
  url: "/",
  headings: ["Kelola Sekolah"],
  dialog: "Tambah Sekolah Baru",
  text: "Tambah Sekolah Baru Nama Sekolah Email Admin Sekolah",
  elements: [
    { id: 1, kind: "input", label: "Nama Sekolah", inputType: "text", value: "" },
    { id: 2, kind: "input", label: "Password", inputType: "password", value: "••••" },
    { id: 3, kind: "select", label: "Filter status", value: "Semua Status", options: ["Semua Status", "Aktif", "Nonaktif"] },
    { id: 4, kind: "switch", label: "Status Sekolah", checked: true },
    { id: 5, kind: "button", label: "Simpan Sekolah" },
    { id: 6, kind: "button", label: "Hapus", disabled: true },
  ],
};

const action = (patch: Partial<AgentAction>): AgentAction => ({
  functionality: "Tambah sekolah",
  reasoning: "",
  action: "click",
  target_id: 5,
  value: null,
  suspected_bug: null,
  ...patch,
});

describe("renderTurn", () => {
  it("memuat memori, hasil sebelumnya, dialog, dan daftar elemen bernomor", () => {
    const text = renderTurn(snapshot, "MEMORI", 'click "Tambah Sekolah" → berhasil diklik');
    expect(text).toContain("## Memori eksplorasi\nMEMORI");
    expect(text).toContain('click "Tambah Sekolah" → berhasil diklik');
    expect(text).toContain("Dialog terbuka: Tambah Sekolah Baru");
    expect(text).toContain('[1] input "Nama Sekolah"');
    expect(text).toContain('[2] input (password) "Password" nilai="••••"');
    expect(text).toContain("opsi: Semua Status | Aktif | Nonaktif");
    expect(text).toContain('[4] switch "Status Sekolah" aktif');
    expect(text).toContain('[6] button "Hapus" (nonaktif)');
  });

  it("melewati bagian hasil sebelumnya pada langkah pertama", () => {
    expect(renderTurn(snapshot, "M", null)).not.toContain("Hasil aksi sebelumnya");
  });
});

describe("validateAction", () => {
  it("menerima aksi yang sesuai dengan elemen", () => {
    expect(validateAction(action({}), snapshot)).toBeNull();
    expect(validateAction(action({ action: "fill", target_id: 1, value: "SDN 1" }), snapshot)).toBeNull();
    expect(validateAction(action({ action: "select", target_id: 3, value: "Aktif" }), snapshot)).toBeNull();
    expect(validateAction(action({ action: "scroll", target_id: null }), snapshot)).toBeNull();
  });

  it("menolak elemen yang tidak ada atau nonaktif", () => {
    expect(validateAction(action({ target_id: 99 }), snapshot)).toMatch(/tidak ada/);
    expect(validateAction(action({ target_id: 6 }), snapshot)).toMatch(/nonaktif/);
  });

  it("menolak jenis aksi yang tidak cocok dengan elemen", () => {
    expect(validateAction(action({ action: "fill", target_id: 5, value: "x" }), snapshot)).toMatch(/bukan kolom isian/);
    expect(validateAction(action({ action: "fill", target_id: 1, value: null }), snapshot)).toMatch(/membutuhkan value/);
    expect(validateAction(action({ action: "select", target_id: 1, value: "x" }), snapshot)).toMatch(/bukan dropdown/);
    expect(validateAction(action({ action: "select", target_id: 3, value: "Arsip" }), snapshot)).toMatch(/tidak ada di dropdown/);
  });
});

describe("describeAction", () => {
  it("menyebut label elemen dan nilai yang diisi", () => {
    expect(describeAction(action({}), snapshot)).toBe('click "Simpan Sekolah"');
    expect(describeAction(action({ action: "fill", target_id: 1, value: "SDN 1" }), snapshot)).toBe(
      'fill "Nama Sekolah" = "SDN 1"',
    );
    expect(describeAction(action({ action: "restart", target_id: null }), snapshot)).toBe("restart");
  });
});

describe("AgentActionSchema", () => {
  it("menolak aksi di luar daftar", () => {
    expect(AgentActionSchema.safeParse({ ...action({}), action: "hover" }).success).toBe(false);
  });
});

describe("screenKey", () => {
  it("menggabungkan judul halaman dan dialog", () => {
    expect(screenKey(snapshot)).toBe("Kelola Sekolah › Tambah Sekolah Baru");
    expect(screenKey({ headings: [], dialog: null })).toBe("(tanpa judul)");
  });
});
