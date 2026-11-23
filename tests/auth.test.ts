import { describe, expect, it } from "vitest";
import { API_URL, fetchMe, login, toRole } from "../src/lib/auth";

function fakeFetch(status: number, body: unknown, calls: Array<{ url: string; init?: RequestInit }> = []) {
  return (async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
  }) as unknown as typeof fetch;
}

describe("toRole", () => {
  it("memetakan role backend ke role aplikasi", () => {
    expect(toRole("SUPER_ADMIN")).toBe("superadmin");
    expect(toRole("SEKOLAH")).toBe("school");
    expect(toRole("LAINNYA")).toBeNull();
  });
});

describe("login", () => {
  it("mengirim identifier + password dan mengembalikan sesi", async () => {
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const f = fakeFetch(
      200,
      {
        success: true,
        data: { token: "jwt", role: "SEKOLAH", user: { id: 1, nama: "SD Demo", email: "sekolah@demo.test" } },
      },
      calls,
    );
    const s = await login("sd_demo", "12345678", f);
    expect(s).toEqual({ token: "jwt", role: "school", user: { id: 1, nama: "SD Demo", email: "sekolah@demo.test" } });
    expect(calls[0].url).toBe(`${API_URL}/auth/login`);
    expect(calls[0].init?.method).toBe("POST");
    expect(JSON.parse(String(calls[0].init?.body))).toEqual({ identifier: "sd_demo", password: "12345678" });
  });

  it("401 menjadi pesan kredensial salah", async () => {
    const f = fakeFetch(401, { success: false, message: "Kredensial tidak valid." });
    await expect(login("x", "y", f)).rejects.toThrow("Email/username atau password salah.");
  });

  it("403 memakai pesan dari server", async () => {
    const f = fakeFetch(403, { success: false, message: "Akun sekolah dinonaktifkan." });
    await expect(login("x", "y", f)).rejects.toThrow("Akun sekolah dinonaktifkan.");
  });

  it("server mati menjadi pesan koneksi", async () => {
    const f = (async () => {
      throw new TypeError("Failed to fetch");
    }) as unknown as typeof fetch;
    await expect(login("x", "y", f)).rejects.toThrow(/Tidak dapat terhubung ke server/);
  });
});

describe("fetchMe", () => {
  it("mengirim token sebagai Bearer", async () => {
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const f = fakeFetch(
      200,
      { success: true, data: { role: "SUPER_ADMIN", user: { id: 1, nama: "Super Admin Demo", email: "superadmin@demo.test" } } },
      calls,
    );
    const s = await fetchMe("jwt", f);
    expect(s.role).toBe("superadmin");
    expect((calls[0].init?.headers as Record<string, string>).Authorization).toBe("Bearer jwt");
  });
});
