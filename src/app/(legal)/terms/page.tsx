import type { Metadata } from "next";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Terms of use · Because", description: "The simple rules for using Because." };

export default function Page() {
  return (
    <article>
      <h1>Terms of use</h1>
      <p className="meta">Effective {SITE.effective}</p>

      <h2>Using Because</h2>
      <p>Because helps you keep a private record of your work. By using it you agree to these terms. If you don&apos;t agree, please don&apos;t use it.</p>
      <p><strong>You must be 16 or older to use Because.</strong> It is a tool for people who work.</p>

      <h2>Your content</h2>
      <p>What you write is yours. You are responsible for it, including making sure you are allowed to keep it. Don&apos;t store your employer&apos;s confidential information, other people&apos;s personal data or anything you&apos;re not permitted to keep. Use confidential mode when in doubt, and crop or blur screenshots before you add them. When you quote someone, record their role, not their name.</p>

      <h2>Fair use</h2>
      <ul>
        <li>Don&apos;t use Because to break the law, harass anyone or monitor other people.</li>
        <li>Don&apos;t try to break, overload or reverse-engineer the service, or get around usage limits such as the weekly AI cap.</li>
      </ul>

      <h2>AI suggestions</h2>
      <p>&quot;Fix my English&quot; uses AI (Claude, by Anthropic) to suggest wording. It can make mistakes, so check the suggestion before you use it. Suggestions are never saved unless you tap &quot;Use this&quot;. See the privacy policy for what is sent and how long it is kept.</p>

      <h2>Plans</h2>
      <p>Because is free to use today. A paid Pro plan (Review pack, Job search pack, unlimited AI with a stronger model, and SMS and WhatsApp reminders) is planned. Tapping &quot;I want Pro&quot; only adds you to the waiting list; it does not charge you. We will show prices and terms before you can buy anything.</p>

      <h2>Your data and backups</h2>
      <p>Without an account, your record lives only in your browser, and clearing browser data deletes it. Sign in to keep a private backup, or download a copy from You → Your data regularly. Screenshots are never backed up.</p>

      <h2>No warranty</h2>
      <p>Because is provided &quot;as is&quot;. We work hard to keep it reliable, but we can&apos;t promise it will always be available or error-free. To the extent the law allows, we are not liable for indirect losses or lost data.</p>

      <h2>Changes and ending</h2>
      <p>We may update these terms and will change the date above when we do. You can stop using Because at any time, and we may suspend access if these terms are broken.</p>

      <h2>Contact</h2>
      <p>{SITE.contactEmail ? <>Questions: <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>.</> : "Questions: use the contact details on our website."}</p>
    </article>
  );
}
