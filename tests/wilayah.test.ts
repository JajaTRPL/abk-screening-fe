import { describe, expect, it } from "vitest";
import { gabungAlamat, pecahAlamat, ringkasAlamat } from "../src/lib/wilayah";

describe("wilayah", () => {
  const parts = { jalan: "Jl. Kenanga No. 12, RT 03", kecamatan: "Gondokusuman", kota: "Kota Yogyakarta", provinsi: "DI Yogyakarta" };

  it("menggabung lalu memecah alamat kembali utuh, termasuk koma di nama jalan", () => {
    const s = gabungAlamat(parts);
    expect(s).toBe("Jl. Kenanga No. 12, RT 03, Kec. Gondokusuman, Kota Yogyakarta, DI Yogyakarta");
    expect(pecahAlamat(s)).toEqual(parts);
  });

  it("alamat lama tanpa format masuk utuh ke kolom jalan", () => {
    expect(pecahAlamat("Jl. Contoh No. 1")).toEqual({ jalan: "Jl. Contoh No. 1", kecamatan: "", kota: "", provinsi: "" });
    expect(pecahAlamat(null).jalan).toBe("");
  });

  it("meringkas alamat untuk tabel", () => {
    expect(ringkasAlamat(gabungAlamat(parts))).toBe("Gondokusuman, Yogyakarta");
    expect(ringkasAlamat(gabungAlamat({ ...parts, kecamatan: "Depok", kota: "Kabupaten Sleman" }))).toBe("Depok, Sleman");
    expect(ringkasAlamat("Jl. Contoh No. 1")).toBe("Jl. Contoh No. 1");
    expect(ringkasAlamat(null)).toBe("–");
  });
});
