/**
 * The service providers named in the privacy policy. Keep this list true: when a provider
 * changes (for example the email sender), change it here and bump SITE.effective.
 */
export type Provider = { name: string; does: string; data: string; where: string; when: string };

export const PROVIDERS: Provider[] = [
  { name: "Vercel", does: "Hosts the app and runs cookie-free analytics", data: "Technical request logs (IP address, browser type), anonymous page views and events", where: "Global network, based in the US", when: "Every visit" },
  { name: "Supabase", does: "Database and sign-in", data: "Your email address, your backup and your reminder settings", where: "EU (Frankfurt, Germany)", when: "Only if you create an account" },
  { name: "Google (Gmail)", does: "Sends sign-in codes and the reminders you turn on, from our Gmail sender address", data: "Your email address and the email itself (never what you wrote in Because)", where: "US and other countries where Google runs servers", when: "Only if you sign in or turn on email reminders" },
  { name: "Anthropic", does: "AI that rewrites the text you choose (Claude API)", data: "The two lines you asked it to fix and your role, or the review answer you asked it to rewrite", where: "US", when: "Only when you tap \u201cFix my English\u201d or \u201cMake it clearer\u201d" },
];
