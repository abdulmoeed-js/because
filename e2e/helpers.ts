import { expect, test as base, type Page } from "@playwright/test";
import type { Entry } from "../src/lib/types";

/**
 * Every test gets a fresh browser with an empty record. Anything the page posts outside /api is answered here,
 * so runs against the live site never reach its usage numbers. `errors` holds script errors the page threw.
 */
export const test = base.extend<{ errors: string[] }>({
  errors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.route("**/*", (route) => {
        const r = route.request();
        const ours = new URL(r.url()).pathname.startsWith("/api/");
        return r.method() === "POST" && !ours ? route.fulfill({ status: 200, body: "" }) : route.fallback();
      });
      await use(errors);
      expect(errors, "script errors on the page").toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };

const pad = (n: number) => String(n).padStart(2, "0");

/** YYYY-MM-DD in the browser's own time zone, `back` days ago. */
export const day = (page: Page, back = 0) =>
  page.evaluate((b) => {
    const d = new Date();
    d.setDate(d.getDate() - b);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }, back);

export type Seed = Partial<Entry> & { did: string; back?: number; hour?: number };

/** Put wins on the device before the app reads them, then open a page. */
export async function openWith(page: Page, path: string, wins: Seed[], extra: Record<string, unknown> = {}) {
  await page.goto("/terms");
  const rows: Entry[] = [];
  for (const [i, { back = 0, hour = 9, ...w }] of wins.entries()) {
    const date = await day(page, back);
    rows.push({ id: `seed-${i}`, result: "", proofHints: [], loggedAt: new Date(Date.now() - back * 86_400_000).toISOString(), slot: { date, start: `${pad(hour)}:00`, mins: 60 }, ...w });
  }
  await page.evaluate(([entries, more]) => {
    localStorage.setItem("because.entries.v1", JSON.stringify(entries));
    for (const [k, v] of Object.entries(more)) localStorage.setItem(k, JSON.stringify(v));
  }, [rows, extra] as const);
  await page.goto(path);
}

export const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("because.entries.v1") ?? "[]") as Entry[]);

/** Open the add form from the dock. */
export async function openForm(page: Page) {
  await page.getByRole("navigation", { name: "Main" }).getByRole("button", { name: "Add win" }).click();
  const form = page.getByRole("dialog", { name: "Add a win" });
  await expect(form).toBeVisible();
  return form;
}

export const did = (page: Page) => page.getByLabel("I did", { exact: true });
export const soThat = (page: Page) => page.getByLabel("So that (optional)");
export const saveWin = (page: Page) => page.getByRole("button", { name: "Save win" }).click();

/** How far the page runs off the side of the screen, in px. */
export const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/** Use up all the room the browser gives this address, to the last few characters. */
export const fillStorage = (page: Page) =>
  page.evaluate(() => {
    let size = 1_000_000;
    for (let i = 0; size > 0; i++) {
      try {
        localStorage.setItem(`fill-${i}`, "x".repeat(size));
      } catch {
        size = Math.floor(size / 2);
      }
    }
  });
export const freeStorage = (page: Page) =>
  page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("fill-")).forEach((k) => localStorage.removeItem(k)));
