import { NextResponse } from "next/server";
import { supabaseAdmin, supabaseServer } from "@/lib/supabase-server";

/**
 * POST /api/account/delete
 * Deletes the signed-in person's account. Every table cascades from auth.users,
 * so the backup, profile and reminder settings go with it. The copy on the device is left to the person.
 */
export async function POST() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return NextResponse.json({ error: "Accounts aren't switched on" }, { status: 503 });
  }
  const sb = await supabaseServer();
  const { data } = await sb.auth.getUser();
  if (!data.user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const admin = supabaseAdmin();
  if (!admin) return NextResponse.json({ error: "Account delete isn't set up yet" }, { status: 503 });
  const { error } = await admin.auth.admin.deleteUser(data.user.id);
  if (error) return NextResponse.json({ error: "Couldn't delete the account" }, { status: 500 });
  await sb.auth.signOut();
  console.log(JSON.stringify({ evt: "account_deleted" }));
  return NextResponse.json({ ok: true });
}
