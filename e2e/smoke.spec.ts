import { readFile } from "node:fs/promises";
import type { Download, Page } from "@playwright/test";
import { day, did, expect, fillStorage, freeStorage, openForm, openWith, overflow, saved, saveWin, soThat, test, type Seed } from "./helpers";

const text = async (d: Download) => readFile((await d.path())!, "utf8");
const phoneOnly = (name: string) => test.skip(test.info().project.name !== "phone", name);
const clipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());

const THREE: Seed[] = [
  { did: "Rebuilt the intake form", result: "sales launched two weeks early" },
  { did: "Closed the audit list", hour: 8 },
  { did: "Secret merger work", result: "the deal stayed on track", hour: 7, confidential: true },
];

test.describe("Open and move around", () => {
  const pages = ["/", "/hours", "/history", "/review", "/review?period=week", "/review-pack", "/settings", "/signin", "/welcome", "/privacy", "/terms"];
  for (const [name, wins] of [["empty", []], ["with wins", THREE]] as [string, Seed[]][]) {
    test(`SM-01 every page opens and fits the screen (${name})`, async ({ page }) => {
      await openWith(page, "/", wins);
      for (const path of pages) {
        const res = await page.goto(path);
        expect(res?.status(), path).toBe(200);
        await expect(page.getByRole("heading").first(), path).toBeVisible();
        expect(await overflow(page), `${path} runs off the side`).toBeLessThanOrEqual(0);
      }
    });
  }

  test("SM-02 old links still work and a wrong link gets a friendly page", async ({ page }) => {
    await page.goto("/recap");
    await expect(page).toHaveURL(/\/review\?period=week$/);
    await page.goto("/inbox");
    await expect(page).toHaveURL(/\/review\?period=week$/);
    await page.goto("/you");
    await expect(page).toHaveURL(/\/settings$/);
    expect((await page.goto("/no-such-page"))?.status()).toBe(404);
    await page.getByRole("link", { name: "Back to my log" }).click();
    await expect(page.getByRole("heading", { name: "Today", level: 1 })).toBeVisible();
  });

  test("SM-03 the dock and the You icon move between screens", async ({ page }) => {
    await page.goto("/");
    const dock = page.getByRole("navigation", { name: "Main" });
    for (const name of ["Record", "Review", "Today"]) {
      await dock.getByRole("link", { name }).click();
      await expect(page.getByRole("heading", { name, level: 1 })).toBeVisible();
      await expect(dock.getByRole("link", { name })).toHaveAttribute("aria-current", "page");
    }
    await page.getByRole("link", { name: "You", exact: true }).click();
    await expect(page.getByRole("heading", { name: "You", level: 1 })).toBeVisible();
  });

  test("SM-04 the welcome steps save a role and a first win", async ({ page }) => {
    await page.goto("/welcome");
    await page.getByRole("group", { name: "Your work" }).getByRole("button").first().click();
    await page.getByRole("button", { name: "Next" }).click();
    await did(page).fill("Set up the new tracker");
    await page.getByRole("button", { name: "Save my first win" }).click();
    await expect(page.getByText("I set up the new tracker.")).toBeVisible();
    await page.getByRole("button", { name: "No thanks" }).click();
    await expect(page.getByRole("button", { name: "Open: Set up the new tracker" })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("because.role.v1") ?? localStorage.getItem("because.roles.v1"))).toBeTruthy();
  });
});

test.describe("Add a win", () => {
  test("SM-05 a win is saved and is still there after a reload", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "What did you get done?" })).toBeVisible();
    await openForm(page);
    await did(page).fill("Rebuilt the intake form");
    await did(page).press("Enter");
    await expect(soThat(page)).toBeFocused();
    await soThat(page).fill("sales launched two weeks early");
    await soThat(page).press("Enter");
    await expect(page.getByRole("dialog", { name: "Add a win" })).toBeHidden();
    await expect(page.locator("[data-sonner-toast]").first()).toBeVisible();
    await page.reload();
    const row = page.getByRole("button", { name: "Open: Rebuilt the intake form" });
    await expect(row).toContainText("So that sales launched two weeks early");
    const [win] = await saved(page);
    expect(win.slot?.date).toBe(await day(page));
  });

  test("SM-06 an empty win is not saved", async ({ page }) => {
    await page.goto("/");
    const form = await openForm(page);
    await did(page).fill("   ");
    await saveWin(page);
    await expect(page.getByText("Write what you did first. One line is enough.")).toBeVisible();
    await expect(form).toBeVisible();
    expect(await saved(page)).toHaveLength(0);
  });

  test("SM-07 the helper adds what changed in three taps", async ({ page }) => {
    await page.goto("/");
    await openForm(page);
    await did(page).fill("Fixed the invoice bug");
    await saveWin(page);
    await page.getByRole("button", { name: "Say what changed" }).click();
    for (const q of ["Who did this help?", "What changed for them?", "How big was it?"]) {
      await page.getByRole("group", { name: q }).getByRole("button").first().click();
    }
    await expect(page.getByRole("dialog")).toBeHidden();
    expect((await saved(page))[0].result).not.toBe("");
  });

  test("SM-08 closing the form by accident keeps the words", async ({ page }) => {
    await page.goto("/");
    const form = await openForm(page);
    await did(page).fill("Half a thought");
    await page.keyboard.press("Escape");
    await expect(form).toBeHidden();
    await openForm(page);
    await expect(did(page)).toHaveValue("Half a thought");
  });

  test("SM-09 a pasted list becomes separate wins", async ({ page }) => {
    await page.goto("/");
    await openForm(page);
    await page.evaluate(() => navigator.clipboard.writeText("Fixed the login page\nTrained two new starters\nClosed the audit list"));
    await did(page).press("ControlOrMeta+V");
    await page.getByRole("button", { name: "Add 3 wins" }).click();
    await expect.poll(async () => (await saved(page)).length).toBe(3);
  });

  test("SM-10 a pasted link is kept as proof", async ({ page }) => {
    await page.goto("/");
    await openForm(page);
    await page.evaluate(() => navigator.clipboard.writeText("https://example.com/ticket/42"));
    await did(page).press("ControlOrMeta+V");
    await expect(page.getByText("Link added as proof. Now say what you did.")).toBeVisible();
    await did(page).fill("Closed ticket 42");
    await saveWin(page);
    await page.getByRole("button", { name: "Open: Closed ticket 42" }).click();
    await expect(page.getByRole("link", { name: "example.com" })).toHaveAttribute("href", "https://example.com/ticket/42");
  });

  test("SM-11 confidential wins do not keep links", async ({ page }) => {
    await page.goto("/");
    const form = await openForm(page);
    await did(page).fill("Handled a private case");
    await form.getByRole("button", { name: "Add proof" }).click();
    await form.getByRole("button", { name: "+ Link" }).click();
    await form.getByLabel("Link", { exact: true }).fill("https://example.com/private");
    await form.getByText("Keep it confidential").click();
    await saveWin(page);
    await expect(form).toBeHidden();
    const raw = JSON.stringify(await saved(page));
    expect(raw).toContain('"confidential":true');
    expect(raw).not.toContain("example.com/private");
  });
});

test.describe("Hour strip", () => {
  test("SM-12 a new win can be put at 9 AM yesterday", async ({ page }) => {
    await page.goto("/");
    const form = await openForm(page);
    await did(page).fill("Ran the morning stand-up");
    await form.getByRole("button", { name: "Just now" }).click();
    await form.getByRole("button", { name: "Yesterday" }).click();
    await form.getByRole("radio", { name: "9 AM, empty" }).click();
    await saveWin(page);
    await expect(form).toBeHidden();
    const [win] = await saved(page);
    expect(win.slot).toEqual({ date: await day(page, 1), start: "09:00", mins: 60 });
  });

  test("SM-13 hours that have not happened yet cannot be picked", async ({ page }) => {
    await page.goto("/");
    const form = await openForm(page);
    await form.getByRole("button", { name: "Just now" }).click();
    await expect(form.getByRole("radio", { name: /^11 PM/ })).toBeDisabled();
    await expect(form.getByRole("radio", { name: /^8 AM/ })).toBeEnabled();
    await form.getByRole("button", { name: "Yesterday" }).click();
    await expect(form.getByRole("radio", { name: /^11 PM/ })).toBeEnabled();
  });

  test("SM-14 a saved win can be moved to another hour, and shows what is there", async ({ page }) => {
    await openWith(page, "/", THREE);
    await page.getByRole("button", { name: "Open: Rebuilt the intake form" }).click();
    await page.getByRole("button", { name: "Edit: Rebuilt the intake form" }).click();
    await page.getByRole("button", { name: /^Today, 9/ }).click();
    const strip = page.getByRole("group", { name: "When you did it" });
    await strip.getByRole("radio", { name: "8 AM, has a win" }).click();
    await expect(strip.getByText(/^Already here: Closed the audit list/)).toBeVisible();
    await strip.getByRole("radio", { name: /^10 AM/ }).click();
    await strip.getByRole("button", { name: "Set exact time" }).click();
    await strip.getByLabel("Exact time").fill("10:45");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect.poll(async () => (await saved(page)).find((e) => e.id === "seed-0")?.slot?.start).toBe("10:45");
  });
});

test.describe("Change a win", () => {
  test("SM-15 the words can be edited", async ({ page }) => {
    await openWith(page, "/", THREE);
    await page.getByRole("button", { name: "Open: Rebuilt the intake form" }).click();
    await page.getByRole("button", { name: "Edit: Rebuilt the intake form" }).click();
    await page.getByLabel("I did", { exact: true }).fill("Rebuilt the sign-up form");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await page.reload();
    await expect(page.getByRole("button", { name: "Open: Rebuilt the sign-up form" })).toBeVisible();
  });

  test("SM-16 a deleted win comes back with Undo", async ({ page }) => {
    await openWith(page, "/", THREE);
    await page.getByRole("button", { name: "Open: Closed the audit list" }).click();
    await page.getByRole("button", { name: "Delete: Closed the audit list" }).click();
    await expect.poll(async () => (await saved(page)).length).toBe(2);
    await page.getByRole("button", { name: "Undo" }).click();
    await expect.poll(async () => (await saved(page)).length).toBe(3);
  });
});

test.describe("Today by hour and counters", () => {
  test("SM-17 the hourly view is remembered and adds a win at that hour", async ({ page }) => {
    await openWith(page, "/", THREE);
    await page.getByRole("button", { name: "See my day by hour" }).click();
    await page.reload();
    await expect(page.getByRole("list", { name: /^Hours for/ })).toBeVisible();
    await page.getByRole("button", { name: "Add a win at 9 AM" }).click();
    await did(page).fill("Answered the client");
    await saveWin(page);
    await expect(page.getByRole("list", { name: "Wins at 9 AM" }).getByRole("listitem")).toHaveCount(2);
  });

  test("SM-18 counters can be switched on and count up", async ({ page }) => {
    await openWith(page, "/settings", THREE);
    await page.getByRole("switch", { name: "Counters on Today" }).click();
    await page.goto("/");
    await page.getByLabel("New counter name").fill("Invoices sent");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    const plus = page.getByRole("button", { name: "Add one to Invoices sent" });
    await plus.click();
    await plus.click();
    await page.reload();
    await expect(page.getByRole("listitem").filter({ hasText: "Invoices sent" })).toContainText("2this week");
  });
});

test.describe("Record", () => {
  test("SM-19 search finds a win and says so when there is none", async ({ page }) => {
    await openWith(page, "/history", THREE);
    const search = page.getByLabel("Search your wins and quotes");
    await search.fill("audit");
    await expect(page.getByRole("button", { name: /^Open:/ })).toHaveCount(1);
    await search.fill("zzz");
    await expect(page.getByText('No wins match "zzz".')).toBeVisible();
    await page.getByRole("button", { name: "Clear all" }).first().click();
    await expect(page.getByRole("button", { name: /^Open:/ })).toHaveCount(3);
  });

  test("SM-20 the views and a filter work", async ({ page }) => {
    await openWith(page, "/history", THREE);
    const filters = page.getByRole("dialog", { name: "Filters" });
    for (const view of ["Proof", "Calendar"]) {
      await page.getByRole("button", { name: /^Filters/ }).click();
      await filters.getByRole("group", { name: "Show as" }).getByRole("button", { name: view }).click();
      await filters.getByRole("button", { name: "Show 3 wins" }).click();
      await expect(page.getByRole("button", { name: `Remove filter: ${view} view` })).toBeVisible();
    }
    await expect(filters).toBeHidden();
    await page.getByRole("button", { name: "Clear all" }).click();
    await page.getByRole("button", { name: /^Filters/ }).click();
    await filters.getByRole("group", { name: "Only show" }).getByRole("button").first().click();
    await filters.getByRole("button", { name: /^(Show \d+ wins?|No wins match)$/ }).click();
    await expect(page.getByText(/^\d of 3$/)).toBeVisible();
  });

  test("SM-21 CSV, Markdown and PDF exports hold the right wins", async ({ page }) => {
    await page.addInitScript(() => { window.print = () => { document.title = "printed"; }; });
    await openWith(page, "/history", [...THREE, { did: "=2+2 formula", hour: 6 }]);
    const open = async () => {
      await page.getByRole("button", { name: /^Filters/ }).click();
      await page.getByRole("button", { name: "Export all wins" }).click();
    };
    await open();
    let [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /^CSV/ }).click()]);
    const csv = await text(file);
    expect(csv.trim().split("\r\n")).toHaveLength(5);
    expect(csv).toContain('"Rebuilt the intake form","sales launched two weeks early"');
    expect(csv, "formulas are made safe for Excel").toContain(`"'=2+2 formula"`);
    await open();
    [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /^Markdown/ }).click()]);
    expect(await text(file)).toContain("Because I rebuilt the intake form");
    await open();
    await page.getByRole("button", { name: /^PDF/ }).click();
    await expect(page).toHaveTitle("printed");
  });
});

test.describe("Review", () => {
  test("SM-22 the week can be finished with a best win", async ({ page }) => {
    await openWith(page, "/review?period=week", THREE);
    await page.getByRole("button", { name: "Best win: Rebuilt the intake form" }).click();
    await page.getByRole("button", { name: "Finish week" }).click();
    await expect(page.getByRole("heading", { name: "Week finished" })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("heading", { name: "Week finished" })).toBeVisible();
  });

  test("SM-23 the message for a manager copies and leaves out confidential wins", async ({ page }) => {
    await openWith(page, "/review?period=week", THREE);
    await page.getByRole("button", { name: "Copy a message for your manager" }).click();
    await page.getByRole("button", { name: "Copy message" }).click();
    await expect(page.getByText("Copied. Paste it anywhere.")).toBeVisible();
    const message = await clipboard(page);
    expect(message).toContain("Because I rebuilt the intake form");
    expect(message).not.toContain("merger");
  });

  test("SM-24 month answers can be edited, are kept, and leave out confidential wins", async ({ page }) => {
    await openWith(page, "/review", THREE);
    const draft = page.getByRole("region", { name: "Your review draft" });
    await expect(draft).toContainText("intake form");
    await expect(draft).not.toContainText("merger");
    await draft.getByRole("button", { name: /^(Edit|Answer): / }).first().click();
    await draft.getByRole("textbox").fill("My own words");
    await page.reload();
    await expect(draft).toContainText("My own words");
  });

  test("SM-25 the review pack shows three wins and the locked offer, with no way to pay", async ({ page }) => {
    await openWith(page, "/review-pack", [...THREE, ...["Trained two starters", "Wrote the guide", "Fixed the report"].map((did, i) => ({ did, result: "the team saved time", hour: i + 3 }))]);
    await expect(page.getByText("1 confidential win is left out.")).toBeVisible();
    await page.getByRole("button", { name: "See preview" }).click();
    const pack = page.getByRole("article");
    await expect(pack.locator("ol").first().getByRole("listitem")).toHaveCount(3);
    await expect(pack.getByText("paid once")).toBeVisible();
    await expect(pack.getByText("Coming soon", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Save as PDF" })).toHaveCount(0);
  });
});

test.describe("You", () => {
  test("SM-26 the reminder day, role and email choice are kept", async ({ page }) => {
    await page.goto("/settings");
    await expect(page.getByRole("switch", { name: /Email/ }), "email starts off").toHaveAttribute("aria-checked", "false");
    await page.getByRole("button", { name: "Thu", exact: true }).click();
    const role = page.getByRole("combobox", { name: "Your role" });
    const pick = await role.locator("option").nth(1).getAttribute("value");
    await role.selectOption(pick);
    await page.reload();
    await expect(page.getByRole("button", { name: "Thu", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(role).toHaveValue(pick!);
  });

  test("SM-27 all data can be downloaded, then deleted with two taps", async ({ page }) => {
    await openWith(page, "/settings", THREE);
    const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download all my data" }).click()]);
    expect(await text(file)).toContain("Rebuilt the intake form");
    await page.getByRole("button", { name: "Delete everything on this device" }).click();
    expect(await saved(page), "one tap deletes nothing").toHaveLength(3);
    await page.getByRole("button", { name: "Tap again to delete everything" }).click();
    await expect.poll(async () => (await saved(page).catch(() => [1])).length).toBe(0);
  });
});

test.describe("AI, privacy and safety", () => {
  test("SM-28 Fix my English suggests, and changes nothing until you say so", async ({ page }) => {
    phoneOnly("one real AI call per run is enough");
    await page.goto("/");
    await openForm(page);
    await did(page).fill("i have fix the login page bug yesterday");
    await page.getByRole("button", { name: /Fix my English/ }).click();
    await expect(page.getByRole("button", { name: "Use this" })).toBeVisible({ timeout: 30_000 });
    await expect(did(page)).toHaveValue("i have fix the login page bug yesterday");
    await page.getByRole("button", { name: "Use this" }).click();
    await expect(did(page)).not.toHaveValue("i have fix the login page bug yesterday");
    await expect(did(page)).toHaveValue(/login page/i);
  });

  test("SM-29 saving a win sends its words nowhere", async ({ page }) => {
    const sent: string[] = [];
    page.on("request", (r) => sent.push(`${r.url()} ${r.postData() ?? ""}`));
    await page.goto("/");
    await openForm(page);
    await did(page).fill("Zebrawork alpha");
    await soThat(page).fill("zebrawork beta");
    await saveWin(page);
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Record" }).click();
    await expect(page.getByRole("button", { name: "Open: Zebrawork alpha" })).toBeVisible();
    await page.waitForTimeout(1500);
    expect(sent.filter((s) => /zebrawork/i.test(s))).toEqual([]);
  });

  test("SM-30 server addresses refuse bad or unsigned requests", async ({ request }) => {
    phoneOnly("does not depend on the screen");
    expect((await request.get("/api/cron/reminders")).status()).toBe(401);
    expect((await request.get("/api/cron/reminders", { headers: { authorization: "Bearer undefined" } })).status()).toBe(401);
    expect([401, 503]).toContain((await request.post("/api/account/delete")).status());
    expect((await request.post("/api/polish", { data: { did: " " } })).status()).toBe(400);
    expect((await request.post("/api/review", { data: { text: "" } })).status()).toBe(400);
    expect((await request.post("/api/review", { data: { text: "x".repeat(50_000) } })).status()).toBe(413);
    expect((await request.post("/api/unsubscribe?u=1&t=bad")).status()).toBe(400);
    expect(await (await request.get("/api/unsubscribe?u=1&t=bad")).text()).toContain("This link has expired");
  });

  test("SM-31 a used or broken sign-in link lands on the sign-in page", async ({ page }) => {
    expect((await page.goto("/auth/callback?next=https://evil.example"))?.status()).toBe(200);
    await expect(page).toHaveURL(/\/signin\?error=link$/);
  });

  test("SM-32 the review pack fits a very small phone", async ({ page }) => {
    phoneOnly("sets its own size");
    await page.setViewportSize({ width: 320, height: 640 });
    await openWith(page, "/review-pack", THREE);
    await expect(page.getByRole("button", { name: "See preview" })).toBeVisible();
    expect(await overflow(page)).toBeLessThanOrEqual(0);
  });

  test("SM-33 when the device is full, the words are kept and a message appears", async ({ page }) => {
    phoneOnly("does not depend on the screen");
    await page.goto("/");
    await fillStorage(page);
    await openForm(page);
    await did(page).fill("A win with no room left");
    await saveWin(page);
    await expect(page.getByText("Not saved. This browser has no room left for Because.")).toBeVisible();
    await expect(did(page), "the words stay in the form").toHaveValue("A win with no room left");
    expect(await saved(page)).toHaveLength(0);
    await freeStorage(page);
    await saveWin(page);
    await expect.poll(async () => (await saved(page)).length, "saves once there is room").toBe(1);
  });

  test("SM-34 a web address typed into a win does not push any page sideways", async ({ page }) => {
    phoneOnly("wide screens have room");
    const long = "https://acme.atlassian.net/browse/PROJ-1234?focusedCommentId=998877&page=com.atlassian.jira";
    await openWith(page, "/", [{ did: `Wrote ${long}`, result: `people could read ${long}`, proofs: [{ id: "q", kind: "quote", text: long }] }, { did: `Fixed ${long}` }]);
    for (const path of ["/", "/hours", "/history", "/review", "/review?period=week", "/review-pack"]) {
      await page.goto(path);
      await expect(page.getByText("acme.atlassian.net").first(), path).toBeVisible();
      expect(await overflow(page), path).toBeLessThanOrEqual(0);
    }
    await page.goto("/history");
    await page.getByRole("button", { name: /^Open: Wrote/ }).click();
    await expect(page.getByRole("group", { name: /^Win: Wrote/ })).toBeVisible();
    expect(await overflow(page), "opened win").toBeLessThanOrEqual(0);
  });

  test("SM-35 words in the Link box are not saved as a link, and a short address is completed", async ({ page }) => {
    await page.goto("/");
    const form = await openForm(page);
    await did(page).fill("Closed ticket 42");
    await form.getByRole("button", { name: "Add proof" }).click();
    await form.getByRole("button", { name: "+ Link" }).click();
    const link = form.getByLabel("Link", { exact: true });
    await link.fill("ticket 42 in jira");
    await saveWin(page);
    await expect(page.getByText("That doesn't look like a link. Fix it, or remove it.")).toBeVisible();
    await expect(link).toHaveValue("ticket 42 in jira");
    expect(await saved(page)).toHaveLength(0);
    await link.fill("docs.google.com/abc");
    await link.press("Enter");
    await expect(form).toBeHidden();
    expect((await saved(page))[0].proofs?.[0].url).toBe("https://docs.google.com/abc");
  });
});
