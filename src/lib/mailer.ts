import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

/**
 * Sends email over plain SMTP, so any provider works by changing env vars only:
 * - Today (no domain yet): a Gmail account with an app password (smtp.gmail.com, port 465).
 * - Later (own domain): Brevo, Mailgun, Amazon SES, Resend… just swap host, user and password.
 * Use the same SMTP details in Supabase → Authentication → Emails → SMTP, so sign-in codes
 * and reminders come from the same sender.
 */
let cached: Transporter | null | undefined;

export function mailer(): Transporter | null {
  if (cached !== undefined) return cached;
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) return (cached = null);
  const port = Number(process.env.SMTP_PORT || 465);
  cached = nodemailer.createTransport({ host, port, secure: port === 465, auth: { user, pass }, pool: true, maxConnections: 2 });
  return cached;
}

/** The From line, e.g. `Because <because.reminders@gmail.com>`. Falls back to the SMTP user. */
export const mailFrom = () => process.env.REMINDER_FROM || process.env.SMTP_USER || "";
