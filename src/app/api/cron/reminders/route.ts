import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-server";
import { localNow, reminderDue, reminderEmail, unsubToken } from "@/lib/reminder-mail";
import { mailer, mailFrom } from "@/lib/mailer";

/**
 * GET /api/cron/reminders  (Authorization: Bearer CRON_SECRET)
 * Sends the weekly recap email to everyone whose reminder time has passed in their own time zone,
 * at most once a week, and never when this week's recap is already done or skipped.
 * vercel.json calls it every hour: 24 once-a-day jobs, because Vercel's free plan refuses an hourly one.
 * Safe to call as often as you like.
 */
type Prefs = { recap_weekday: number; recap_time: string; timezone: string; last_reminded_week: string | null; id: string };
type VaultData = { keys?: Record<string, unknown> };

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const admin = supabaseAdmin();
  const smtp = mailer();
  const from = mailFrom();
  if (!admin || !smtp || !from) return NextResponse.json({ skipped: "not configured" });
  const site = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;

  const { data: prefs, error } = await admin.from("reminder_prefs").select("user_id").eq("channel", "email").eq("enabled", true).limit(5000);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const ids = (prefs ?? []).map((p) => p.user_id as string);

  let sent = 0;
  let failed = 0;
  for (let i = 0; i < ids.length; i += 200) {
    const batch = ids.slice(i, i + 200);
    const { data: profiles } = await admin.from("profiles").select("id, recap_weekday, recap_time, timezone, last_reminded_week").in("id", batch);
    for (const p of (profiles ?? []) as Prefs[]) {
      const now = localNow(p.timezone);
      if (p.last_reminded_week === now.monday) continue;
      if (!reminderDue(now.weekday, now.minutes, p.recap_weekday, p.recap_time.slice(0, 5))) continue;

      const { data: vault } = await admin.from("vaults").select("data").eq("user_id", p.id).maybeSingle();
      const keys = (vault?.data as VaultData | undefined)?.keys ?? {};
      const recap = (keys["because.recaps.v1"] as Record<string, { doneAt?: string; skipped?: boolean }> | undefined)?.[now.monday];
      if (recap?.doneAt || recap?.skipped) continue;
      const entries = (keys["because.entries.v1"] as { loggedAt: string; slot?: { date: string } }[] | undefined) ?? [];
      const weekCount = entries.filter((e) => (e.slot?.date ?? e.loggedAt) >= now.monday).length;

      const { data: user } = await admin.auth.admin.getUserById(p.id);
      const to = user.user?.email;
      if (!to) continue;

      const unsubscribeUrl = `${site}/api/unsubscribe?u=${p.id}&t=${unsubToken(p.id)}`;
      const mail = reminderEmail({ site, unsubscribeUrl, weekCount });
      const ok = await smtp
        .sendMail({
          from,
          to,
          subject: mail.subject,
          html: mail.html,
          text: mail.text,
          headers: { "List-Unsubscribe": `<${unsubscribeUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
        })
        .then(() => true)
        .catch((err: { responseCode?: number; code?: string }) => {
          console.error(JSON.stringify({ evt: "reminder_failed", status: err.responseCode ?? err.code ?? "unknown" }));
          return false;
        });
      if (ok) {
        sent++;
        await admin.from("profiles").update({ last_reminded_week: now.monday }).eq("id", p.id);
      } else {
        failed++;
      }
    }
  }
  console.log(JSON.stringify({ evt: "reminders_run", checked: ids.length, sent, failed }));
  return NextResponse.json({ checked: ids.length, sent, failed });
}
