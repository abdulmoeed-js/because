import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-server";
import { localNow, reminderDue, reminderEmail, unsubToken } from "@/lib/reminder-mail";

/**
 * GET /api/cron/reminders  (Authorization: Bearer CRON_SECRET)
 * Sends the weekly recap email to everyone whose reminder time has passed in their own time zone,
 * at most once a week, and never when this week's recap is already done or skipped.
 * Safe to call as often as you like: hourly gives on-time emails, daily still works.
 */
type Prefs = { recap_weekday: number; recap_time: string; timezone: string; last_reminded_week: string | null; id: string };
type VaultData = { keys?: Record<string, unknown> };

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const admin = supabaseAdmin();
  const resendKey = process.env.RESEND_API_KEY;
  const from = process.env.REMINDER_FROM;
  if (!admin || !resendKey || !from) return NextResponse.json({ skipped: "not configured" });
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
      const entries = (keys["because.entries.v1"] as { loggedAt: string }[] | undefined) ?? [];
      const weekCount = entries.filter((e) => e.loggedAt >= now.monday).length;

      const { data: user } = await admin.auth.admin.getUserById(p.id);
      const to = user.user?.email;
      if (!to) continue;

      const unsubscribeUrl = `${site}/api/unsubscribe?u=${p.id}&t=${unsubToken(p.id)}`;
      const mail = reminderEmail({ site, unsubscribeUrl, weekCount });
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json", "Idempotency-Key": `recap-${p.id}-${now.monday}` },
        body: JSON.stringify({
          from,
          to,
          subject: mail.subject,
          html: mail.html,
          text: mail.text,
          headers: { "List-Unsubscribe": `<${unsubscribeUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
        }),
      });
      if (res.ok) {
        sent++;
        await admin.from("profiles").update({ last_reminded_week: now.monday }).eq("id", p.id);
      } else {
        failed++;
        console.error(JSON.stringify({ evt: "reminder_failed", status: res.status }));
      }
    }
  }
  console.log(JSON.stringify({ evt: "reminders_run", checked: ids.length, sent, failed }));
  return NextResponse.json({ checked: ids.length, sent, failed });
}
