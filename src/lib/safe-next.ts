/**
 * Where to come back to after a link or Google sign-in. Only same-site paths.
 * Used by the browser and by /auth/callback, so this file must stay free of "use client".
 */
export function safeNext(next: string | null | undefined, fallback = "/") {
  if (!next?.startsWith("/")) return fallback;
  try {
    // Browsers drop tabs and read "\" as "/", so check the address they would really open.
    const site = "https://same.site";
    return new URL(next, site).origin === site ? next : fallback;
  } catch {
    return fallback;
  }
}
