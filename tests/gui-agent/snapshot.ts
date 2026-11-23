import type { Page } from "@playwright/test";

/** Satu elemen yang bisa diinteraksikan, diberi nomor agar bisa dirujuk LLM. */
export interface UiElement {
  id: number;
  kind: "button" | "link" | "input" | "select" | "textarea" | "switch" | "tab" | "checkbox" | "radio";
  label: string;
  inputType?: string;
  value?: string;
  checked?: boolean;
  disabled?: boolean;
  options?: string[];
}

/** Ringkasan teks satu layar, padanan "GUI context" pada GPTDroid. */
export interface PageSnapshot {
  url: string;
  headings: string[];
  /** Judul dialog yang sedang terbuka; hanya elemen di dalam dialog yang dicantumkan. */
  dialog: string | null;
  text: string;
  elements: UiElement[];
}

const TEXT_LIMIT = 1500;

/**
 * Ambil snapshot layar. Setiap elemen diberi atribut `data-agent-id` sehingga
 * aksi dari LLM bisa dieksekusi lewat selector `[data-agent-id="N"]`.
 */
export async function captureSnapshot(page: Page): Promise<PageSnapshot> {
  return page.evaluate((textLimit) => {
    const clean = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();
    const visible = (el: Element) => {
      const r = el.getBoundingClientRect();
      const st = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && st.visibility !== "hidden" && st.display !== "none";
    };

    document.querySelectorAll("[data-agent-id]").forEach((el) => el.removeAttribute("data-agent-id"));

    // Seperti penguji manusia: bila ada dialog terbuka, fokus pada dialog itu saja.
    const dialogs = [...document.querySelectorAll('[role="dialog"]')].filter(visible);
    const dialog = dialogs.at(-1) ?? null;
    const root: ParentNode = dialog ?? document.body;

    const labelOf = (el: HTMLElement) => {
      const aria = el.getAttribute("aria-label");
      if (aria) return clean(aria);
      if (el.id) {
        const lbl = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
        if (lbl) return clean(lbl.textContent);
      }
      const wrapping = el.closest("label");
      if (wrapping && wrapping !== el) return clean(wrapping.textContent);
      const ph = el.getAttribute("placeholder");
      if (ph) return clean(ph);
      return clean(el.textContent).slice(0, 80);
    };

    const selector =
      'button, a[href], input:not([type="hidden"]), select, textarea, [role="switch"], [role="tab"], [role="button"]';
    const elements = [...root.querySelectorAll<HTMLElement>(selector)].filter(visible).map((el, i) => {
      const id = i + 1;
      el.setAttribute("data-agent-id", String(id));
      const tag = el.tagName.toLowerCase();
      const role = el.getAttribute("role");
      const base = { id, label: labelOf(el), disabled: (el as HTMLButtonElement).disabled || undefined };

      if (role === "switch") return { ...base, kind: "switch" as const, checked: el.getAttribute("aria-checked") === "true" };
      if (role === "tab") return { ...base, kind: "tab" as const, checked: el.getAttribute("aria-selected") === "true" };
      if (tag === "a") return { ...base, kind: "link" as const };
      if (tag === "select") {
        const s = el as HTMLSelectElement;
        return {
          ...base,
          kind: "select" as const,
          value: clean(s.selectedOptions[0]?.textContent),
          options: [...s.options].map((o) => clean(o.textContent)),
        };
      }
      if (tag === "textarea") return { ...base, kind: "textarea" as const, value: (el as HTMLTextAreaElement).value.slice(0, 120) };
      if (tag === "input") {
        const inp = el as HTMLInputElement;
        if (inp.type === "checkbox" || inp.type === "radio")
          return { ...base, kind: inp.type as "checkbox" | "radio", checked: inp.checked };
        return {
          ...base,
          kind: "input" as const,
          inputType: inp.type,
          // Isi kolom password tidak perlu dikirim ke LLM.
          value: inp.type === "password" ? (inp.value ? "••••" : "") : inp.value.slice(0, 120),
        };
      }
      return { ...base, kind: "button" as const };
    });

    const headings = [...document.querySelectorAll("h1, h2")]
      .filter(visible)
      .map((h) => clean(h.textContent))
      .filter(Boolean)
      .slice(0, 8);

    return {
      url: location.pathname + location.hash,
      headings,
      dialog: dialog ? clean(dialog.getAttribute("aria-label")) || "Dialog" : null,
      text: clean((root as HTMLElement).innerText ?? document.body.innerText).slice(0, textLimit),
      elements,
    };
  }, TEXT_LIMIT);
}

/** Kunci layar untuk menghitung cakupan (padanan "activity" di aplikasi Android). */
export function screenKey(s: Pick<PageSnapshot, "headings" | "dialog">): string {
  const main = s.headings[0] ?? "(tanpa judul)";
  return s.dialog ? `${main} › ${s.dialog}` : main;
}
