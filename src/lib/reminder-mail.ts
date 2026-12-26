import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/** Signed unsubscribe tokens, so a link can only turn off reminders for its own person. */
const secret = () => process.env.CRON_SECRET ?? "";

export function unsubToken(userId: string) {
  return createHmac("sha256", secret()).update(`unsub:${userId}`).digest("base64url");
}

export function checkUnsubToken(userId: string, token: string) {
  if (!secret() || !userId || !token) return false;
  const a = Buffer.from(unsubToken(userId));
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Local weekday (0 Sunday), minutes since midnight and that week's Monday (YYYY-MM-DD) in a time zone. */
export function localNow(timeZone: string, now = new Date()) {
  let tz = timeZone;
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
  } catch {
    tz = "UTC";
  }
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23", weekday: "short" })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(parts.weekday);
  const minutes = Number(parts.hour) * 60 + Number(parts.minute);
  const day = new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)));
  day.setUTCDate(day.getUTCDate() - ((weekday + 6) % 7));
  const monday = day.toISOString().slice(0, 10);
  return { weekday, minutes, monday };
}

/**
 * The job runs once in every hour, at any minute of it. A Sunday reminder after 22:00 goes out from 22:00,
 * so a run always lands before the week turns over.
 */
const SUNDAY_LATEST = 22 * 60;

/** True once this week's reminder moment has passed in the person's own time zone. */
export function reminderDue(weekday: number, minutes: number, recapDay: number, recapTime: string) {
  const [h, m] = recapTime.split(":").map(Number);
  const dueIndex = (recapDay + 6) % 7; // Monday = 0
  const nowIndex = (weekday + 6) % 7;
  const due = dueIndex === 6 ? Math.min(h * 60 + m, SUNDAY_LATEST) : h * 60 + m;
  return nowIndex > dueIndex || (nowIndex === dueIndex && minutes >= due);
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function reminderEmail({ site, unsubscribeUrl, weekCount }: { site: string; unsubscribeUrl: string; weekCount: number }) {
  const wins = weekCount > 0;
  const subject = wins ? `You saved ${weekCount} ${weekCount === 1 ? "win" : "wins"} this week` : "What did you get done this week?";
  const title = wins ? "Finish your week in 2 minutes" : "Save one win from this week";
  const lead = wins ? "Star your best win. Add what changed where it is missing. That is all." : "Small things count. One line is enough.";
  const action = wins ? "Finish my week" : "Add a win";
  const link = wins ? `${site}/review?period=week` : `${site}/#new`;
  const note = "This email never shows what you wrote, in case someone else sees your inbox.";
  const text = `${title}\n\n${lead}\n${link}\n\n${note}\n\nYou get this because you turned on email reminders in Because.\nTurn off these emails: ${unsubscribeUrl}`;
  const html = `<!doctype html><html><body style="margin:0;background:#F6F5F9;font-family:Inter,Segoe UI,Arial,sans-serif;color:#141414">
<div style="max-width:520px;margin:0 auto;padding:32px 20px">
<p style="font-weight:900;letter-spacing:-0.02em;text-transform:uppercase;color:#4B2A9C;font-size:22px;margin:0 0 24px">Because</p>
<div style="background:#ffffff;border-radius:24px;padding:28px">
<h1 style="font-size:24px;line-height:30px;margin:0 0 12px">${title}</h1>
<p style="font-size:16px;line-height:24px;color:#454745;margin:0 0 24px">${lead}</p>
<a href="${esc(link)}" style="display:block;background:#C7B5FF;color:#22104A;font-weight:600;font-size:16px;text-align:center;text-decoration:none;border-radius:999px;padding:14px 24px">${action}</a>
</div>
<p style="font-size:14px;line-height:21px;color:#454745;margin:20px 4px 12px">${note}</p>
<p style="font-size:14px;line-height:21px;color:#454745;margin:0 4px">You get this because you turned on email reminders in Because. <a href="${esc(unsubscribeUrl)}" style="color:#4B2A9C;font-weight:600">Turn off these emails</a></p>
</div></body></html>`;
  return { subject, text, html };
}
