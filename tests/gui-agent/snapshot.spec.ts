import { expect, test } from "@playwright/test";
import { loadEnv } from "vite";
import { captureSnapshot, screenKey } from "./snapshot";

// Panel akun demo tidak lagi tampil di halaman login, jadi kredensial diisi langsung.
const DEMO_PASSWORD = loadEnv("development", process.cwd(), "VITE_").VITE_DEMO_PASSWORD ?? "";

// Memeriksa "mata dan tangan" agen di aplikasi asli tanpa memanggil LLM.

test("snapshot landing page memuat judul dan tombol Mulai Skrining", async ({ page }) => {
  await page.goto("/");
  const snap = await captureSnapshot(page);

  expect(screenKey(snap)).toBe("Kenali Potensi Belajar Anak");
  const start = snap.elements.find((e) => e.label === "Mulai Skrining");
  expect(start?.kind).toBe("button");

  // Aksi dieksekusi lewat nomor elemen, persis seperti yang dipilih LLM.
  await page.locator(`[data-agent-id="${start!.id}"]`).click();
  const next = await captureSnapshot(page);
  expect(screenKey(next)).not.toBe(screenKey(snap));
  expect(next.elements.some((e) => e.kind === "input")).toBe(true);
});

test("snapshot hanya memuat elemen dialog saat modal terbuka", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Mulai Skrining" }).first().click();
  await page.getByLabel("Email atau Username").fill("superadmin@demo.test");
  await page.getByLabel("Password", { exact: true }).fill(DEMO_PASSWORD);
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await page.getByRole("button", { name: "Kelola Sekolah" }).first().click();
  await page.getByRole("button", { name: "Tambah Sekolah" }).click();

  const snap = await captureSnapshot(page);
  expect(snap.dialog).toBe("Tambah Sekolah Baru");
  expect(screenKey(snap)).toBe("Kelola Sekolah › Tambah Sekolah Baru");
  expect(snap.elements.map((e) => e.label)).toContain("Simpan Sekolah");
  // Navigasi sidebar di belakang modal tidak ikut ditawarkan ke agen.
  expect(snap.elements.map((e) => e.label)).not.toContain("Dashboard");
  // Isi password tidak pernah dikirim apa adanya.
  expect(snap.elements.find((e) => e.inputType === "password")?.value ?? "").not.toMatch(/[a-z0-9]/i);
});
