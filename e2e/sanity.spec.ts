import type { Page } from "@playwright/test";
import { did, expect, fillStorage, freeStorage, openForm, openWith, overflow, saved, saveWin, test } from "./helpers";

/**
 * Sanity tests: a close look at the four bugs fixed on Dec 27 and at what sits around each fix.
 * The size of the screen is set inside the tests, so one project is enough: `npm run test:sanity`.
 */
const FULL = "Not saved. This browser has no room left for Because.";
const BAD_LINK = "That doesn't look like a link. Fix it, or remove it.";
const LONG = "https://acme.atlassian.net/browse/PROJ-1234?focusedCommentId=998877&page=com.atlassian.jira";
const fullMessage = (page: Page) => expect(page.getByText(FULL)).toBeVisible();
const open = (page: Page, name: string) => page.getByRole("button", { name: `Open: ${name}` }).click();
const edit = async (page: Page, name: string) => {
  await open(page, name);
  await page.getByRole("button", { name: `Edit: ${name}` }).click();
};
const save = (page: Page) => page.getByRole("button", { name: "Save", exact: true }).click();

test.describe("Fix 1: long web addresses", () => {
  const win = { did: `Wrote ${LONG}`, result: `people could read ${LONG}`, proofs: [{ id: "q", kind: "quote" as const, text: LONG }, { id: "l", kind: "link" as const, url: LONG }] };
  for (const width of [320, 360, 390, 820, 1440]) {
    test(`SA-01 every place that shows the words fits a ${width} px screen`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      const fits = async (where: string) => {
        await page.waitForTimeout(600); // let the opening motion finish
        expect(await overflow(page), where).toBeLessThanOrEqual(0);
      };
      await openWith(page, "/", [win, { did: LONG, hour: 8 }]);
      for (const path of ["/", "/hours", "/history", "/review", "/review?period=week", "/review-pack"]) {
        await page.goto(path);
        await fits(path);
      }
      await page.getByRole("button", { name: "2. Preview" }).click();
      await fits("pack preview");
      await page.goto("/history");
      await open(page, win.did);
      await fits("opened win");
      await page.getByRole("button", { name: `Edit: ${win.did}` }).click();
      await fits("editing");
      await page.goto("/");
      await openForm(page);
      await did(page).fill(`${LONG}; ${LONG}2`);
      await fits("add form");
    });
  }

  test("SA-02 ordinary words are not cut in the middle, in English or Urdu", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await openWith(page, "/", [{ did: "Reorganised the international onboarding documentation", result: "newcomers understood responsibilities immediately" }, { did: "میں نے نئی درخواست کا فارم دوبارہ بنایا", hour: 8 }]);
    const cut = await page.evaluate(() => {
      const bad: string[] = [];
      for (const el of document.querySelectorAll('main [dir="auto"]')) {
        const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        for (let n = walk.nextNode(); n; n = walk.nextNode())
          for (const m of n.textContent!.matchAll(/\S+/g)) {
            const r = document.createRange();
            r.setStart(n, m.index);
            r.setEnd(n, m.index + m[0].length);
            if (new Set([...r.getClientRects()].map((b) => Math.round(b.top))).size > 1) bad.push(m[0]);
          }
      }
      return bad;
    });
    expect(cut).toEqual([]);
  });
});

test.describe("Fix 2: the browser is full", () => {
  const WIN = { did: "Closed the audit list" };

  test("SA-03 an edit is not lost, and saves once there is room", async ({ page }) => {
    await openWith(page, "/", [WIN]);
    await edit(page, WIN.did);
    await fillStorage(page);
    const box = page.getByLabel("I did", { exact: true });
    const words = `Closed the audit list ${"and more ".repeat(20)}`.trim();
    await box.fill(words);
    await save(page);
    await fullMessage(page);
    await expect(box).toHaveValue(words);
    expect((await saved(page))[0].did).toBe(WIN.did);
    await freeStorage(page);
    await save(page);
    await expect.poll(async () => (await saved(page))[0].did).toBe(words);
  });

  test("SA-04 the what changed helper does not cheer for something it could not save", async ({ page }) => {
    await openWith(page, "/", [WIN]);
    await open(page, WIN.did);
    await page.getByRole("button", { name: "What changed?" }).click();
    await fillStorage(page);
    for (const q of ["Who did this help?", "What changed for them?", "How big was it?"]) await page.getByRole("group", { name: q }).getByRole("button").first().click();
    await fullMessage(page);
    await expect(page.getByRole("dialog")).toBeVisible();
    expect((await saved(page))[0].result).toBe("");
    await freeStorage(page);
    await page.getByRole("group", { name: "How big was it?" }).getByRole("button").first().click();
    await expect.poll(async () => (await saved(page))[0].result).not.toBe("");
  });

  test("SA-05 a quote added to a saved win stays in its box", async ({ page }) => {
    await openWith(page, "/", [WIN]);
    await open(page, WIN.did);
    await page.getByRole("button", { name: "Add a quote" }).click();
    await page.getByLabel("What they said").fill("This saved us a week");
    await fillStorage(page);
    await page.getByRole("button", { name: "Save quote" }).click();
    await fullMessage(page);
    await expect(page.getByLabel("What they said")).toHaveValue("This saved us a week");
    expect((await saved(page))[0].proofs ?? []).toHaveLength(0);
  });

  test("SA-06 a pasted list keeps what did not fit, with nothing lost or doubled", async ({ page }) => {
    await page.goto("/");
    await openForm(page);
    await did(page).fill("Fixed the login page; Trained two new starters; Closed the audit list");
    await fillStorage(page);
    // Leave room for one win but not for three.
    await page.evaluate(() => {
      const k = Object.keys(localStorage).find((x) => x.startsWith("fill-") && localStorage.getItem(x)!.length > 1000)!;
      localStorage.setItem(k, localStorage.getItem(k)!.slice(420));
    });
    await page.getByRole("button", { name: "Add 3 wins" }).click();
    await fullMessage(page);
    const some = (await saved(page)).map((e) => e.did);
    expect(some.length).toBeGreaterThan(0);
    expect(some.length).toBeLessThan(3);
    await freeStorage(page);
    await page.waitForTimeout(600); // the first list folds away
    const left = page.getByRole("button", { name: /^Add \d wins$/ });
    if (await left.isVisible()) await left.click();
    else await saveWin(page);
    await expect.poll(async () => (await saved(page)).map((e) => e.did).sort()).toEqual(["Closed the audit list", "Fixed the login page", "Trained two new starters"]);
  });

  test("SA-07 Welcome keeps the first win on screen and nobody gets stuck", async ({ page }) => {
    await page.goto("/welcome");
    await page.getByRole("button", { name: "Skip" }).click();
    await did(page).fill("Set up the new tracker");
    await fillStorage(page);
    await page.getByRole("button", { name: "Save my first win" }).click();
    await fullMessage(page);
    await expect(did(page)).toHaveValue("Set up the new tracker");
    await page.getByRole("button", { name: "Later" }).click();
    await page.getByRole("button", { name: "No thanks" }).click();
    await expect(page.getByRole("heading", { name: "Today", level: 1 })).toBeVisible();
  });

  test("SA-08 deleting a win still works and makes room, and Undo works", async ({ page }) => {
    await openWith(page, "/", [{ did: `Long win ${"x ".repeat(400)}`.trim() }, { ...WIN, hour: 8 }]);
    await fillStorage(page);
    await page.getByRole("button", { name: /^Open: Long win/ }).click();
    await page.getByRole("button", { name: /^Delete: Long win/ }).click();
    await expect.poll(async () => (await saved(page)).length).toBe(1);
    await openForm(page);
    await did(page).fill("Fits now");
    await saveWin(page);
    await expect.poll(async () => (await saved(page)).length).toBe(2);
  });

  test("SA-09 other things that save show the message too, and do not break the page", async ({ page }) => {
    await openWith(page, "/", [WIN], { "because.showcounters.v1": true });
    await fillStorage(page);
    await page.getByLabel("New counter name").fill("Invoices sent this quarter");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await fullMessage(page);
    await expect(page.getByRole("button", { name: "Add one to Invoices sent this quarter" })).toHaveCount(0);
  });
});

test.describe("Fix 3: links", () => {
  const cases: [string, string | null][] = [
    ["https://example.com/a?b=1#c", "https://example.com/a?b=1#c"],
    ["example.com/a", "https://example.com/a"],
    ["  www.example.com  ", "https://www.example.com"],
    ["http://wiki/page", "http://wiki/page"],
    ["https://example.com/a%20b", "https://example.com/a%20b"],
    ["ticket 42 in jira", null],
    ["ticket", null],
    ["https://ticket 42", null],
    ["javascript:alert(1)", null],
    ["me@example", null],
  ];
  for (const [typed, stored] of cases)
    test(`SA-10 "${typed}" is ${stored ? "saved as a link" : "refused with a message"}`, async ({ page }) => {
      await page.goto("/");
      const form = await openForm(page);
      await did(page).fill("Closed ticket 42");
      await form.getByRole("button", { name: "Add proof" }).click();
      await form.getByRole("button", { name: "+ Link" }).click();
      const link = form.getByLabel("Link", { exact: true });
      await link.pressSequentially(typed);
      await saveWin(page);
      if (stored) {
        await expect(form).toBeHidden();
        expect((await saved(page))[0].proofs?.[0].url).toBe(stored);
        return;
      }
      await expect(page.getByText(BAD_LINK)).toBeVisible();
      expect(await saved(page)).toHaveLength(0);
      await form.getByRole("button", { name: "Remove link" }).click();
      await saveWin(page);
      await expect.poll(async () => (await saved(page)).length, "saves once the link is removed").toBe(1);
    });

  test("SA-11 a broken link saved before the fix is pointed out when the win is edited", async ({ page }) => {
    await openWith(page, "/", [{ did: "Closed ticket 42", proofs: [{ id: "l", kind: "link", url: "https://ticket 42 in jira" }] }]);
    await edit(page, "Closed ticket 42");
    await expect(page.getByText("That doesn't look like a link. Try pasting the full address.")).toBeVisible();
    await save(page);
    await expect(page.getByText(BAD_LINK)).toBeVisible();
    await page.getByLabel("Link", { exact: true }).fill("jira.example.com/42");
    await save(page);
    await expect.poll(async () => (await saved(page))[0].proofs?.[0].url).toBe("https://jira.example.com/42");
  });

  test("SA-12 a confidential win still saves, without its link", async ({ page }) => {
    await page.goto("/");
    const form = await openForm(page);
    await did(page).fill("Handled a private case");
    await form.getByRole("button", { name: "Add proof" }).click();
    await form.getByRole("button", { name: "+ Link" }).click();
    await form.getByLabel("Link", { exact: true }).fill("ticket 42");
    await form.getByText("Keep it confidential").click();
    await saveWin(page);
    await expect(form).toBeHidden();
    expect(JSON.stringify(await saved(page))).not.toContain("ticket 42");
  });

  test("SA-13 an empty link box does not stop a save", async ({ page }) => {
    await page.goto("/");
    const form = await openForm(page);
    await did(page).fill("Closed ticket 42");
    await form.getByRole("button", { name: "Add proof" }).click();
    await form.getByRole("button", { name: "+ Link" }).click();
    await saveWin(page);
    await expect(form).toBeHidden();
    expect((await saved(page))[0].proofs ?? []).toEqual([]);
  });

  test("SA-14 the quick Add a link box refuses words and completes a short address", async ({ page }) => {
    await openWith(page, "/", [{ did: "Closed ticket 42" }]);
    await open(page, "Closed ticket 42");
    await page.getByRole("button", { name: "Add a link" }).click();
    const box = page.getByLabel("Link", { exact: true });
    await box.fill("ticket 42 in jira");
    await page.getByRole("button", { name: "Save link" }).click();
    await expect(box).toHaveAttribute("aria-invalid", "true");
    await box.fill("example.com/42");
    await page.getByRole("button", { name: "Save link" }).click();
    await expect.poll(async () => (await saved(page))[0].proofs?.[0]?.url).toBe("https://example.com/42");
  });
});

test.describe("Fix 4: the review pack on small screens", () => {
  for (const width of [320, 344, 360, 390, 600, 820, 1440])
    test(`SA-15 both steps fit a ${width} px screen, and the buttons can be read and tapped`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await openWith(page, "/review-pack", [{ did: "Rebuilt the intake form", result: "sales launched two weeks early" }]);
      for (const name of ["1. Pick wins", "2. Preview"]) {
        const b = page.getByRole("button", { name });
        await b.click();
        await page.waitForTimeout(400);
        expect(await overflow(page), name).toBeLessThanOrEqual(0);
        const box = (await b.boundingBox())!;
        expect(box.x + box.width, name).toBeLessThanOrEqual(width);
        expect(box.height, name).toBeGreaterThanOrEqual(44);
        expect(await b.evaluate((e) => e.scrollWidth - e.clientWidth), `${name} is cut off`).toBeLessThanOrEqual(1);
      }
    });
});
