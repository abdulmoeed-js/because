import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-server";
import { checkUnsubToken } from "@/lib/reminder-mail";

/**
 * /api/unsubscribe?u=<user id>&t=<signed token>
 * GET shows a confirm button (mail scanners open links, so GET changes nothing).
 * POST turns reminder emails off: one-click from the mail app (RFC 8058) or the button.
 */
const page = (title: string, body: string) =>
  new NextResponse(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · Because</title></head>
<body style="margin:0;min-height:100dvh;display:grid;place-items:center;background:#F6F5F9;font-family:Inter,Segoe UI,Arial,sans-serif;color:#141414">
<main style="max-width:440px;margin:24px;background:#fff;border-radius:24px;padding:32px">
<p style="font-weight:900;text-transform:uppercase;letter-spacing:-0.02em;color:#4B2A9C;font-size:22px;margin:0 0 20px">Because</p>
<h1 style="font-size:24px;line-height:30px;margin:0 0 12px">${title}</h1>${body}</main></body></html>`,
    { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } },
  );

function params(request: NextRequest) {
  const url = new URL(request.url);
  return { u: url.searchParams.get("u") ?? "", t: url.searchParams.get("t") ?? "" };
}

export async function GET(request: NextRequest) {
  const { u, t } = params(request);
  if (!checkUnsubToken(u, t)) return page("This link has expired", `<p style="color:#4A4A4A;line-height:24px">You can turn reminder emails off any time in Settings.</p>`);
  const action = `/api/unsubscribe?u=${encodeURIComponent(u)}&t=${encodeURIComponent(t)}`;
  return page(
    "Turn off reminder emails?",
    `<p style="color:#4A4A4A;line-height:24px;margin:0 0 24px">You'll stop getting the weekly review email. Your log stays as it is.</p>
<form method="post" action="${action}"><button style="border:0;background:#C7B5FF;color:#22104A;font:600 16px Inter,Arial,sans-serif;border-radius:999px;padding:14px 24px;cursor:pointer">Turn off emails</button></form>`,
  );
}

export async function POST(request: NextRequest) {
  const { u, t } = params(request);
  if (!checkUnsubToken(u, t)) return NextResponse.json({ error: "Invalid link" }, { status: 400 });
  const oneClick = (await request.text().catch(() => "")).includes("List-Unsubscribe=One-Click");
  const admin = supabaseAdmin();
  if (!admin) return NextResponse.json({ error: "Not set up" }, { status: 503 });
  await admin.from("reminder_prefs").update({ enabled: false }).eq("user_id", u).eq("channel", "email");
  // Also switch it off in the backup, so the person's devices don't turn it back on at the next sync.
  const { data } = await admin.from("vaults").select("data").eq("user_id", u).maybeSingle();
  const vault = data?.data as { keys?: Record<string, unknown>; touched?: Record<string, string> } | undefined;
  const reminder = vault?.keys?.["because.reminder.v1"] as Record<string, unknown> | undefined;
  if (vault?.keys && reminder) {
    vault.keys["because.reminder.v1"] = { ...reminder, email: false };
    vault.touched = { ...vault.touched, "because.reminder.v1": new Date().toISOString() };
    await admin.from("vaults").update({ data: vault }).eq("user_id", u);
  }
  console.log(JSON.stringify({ evt: "reminder_unsubscribed" }));
  if (!oneClick) {
    return page("Reminder emails are off", `<p style="color:#4A4A4A;line-height:24px">You can turn them back on any time in Settings.</p>`);
  }
  return NextResponse.json({ ok: true });
}
