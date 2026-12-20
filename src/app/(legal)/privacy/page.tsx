import type { Metadata } from "next";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy policy · Because", description: "How Because handles your data. Short version: it's yours, and your employer can't see it." };

export default function Page() {
  return (
    <article>
      <h1>Privacy policy</h1>
      <p className="meta">Effective {SITE.effective}</p>

      <div className="tldr">
        <p><strong>The short version</strong></p>
        <ul>
          <li>Your record is yours. Your employer can&apos;t see it, and we never contact them.</li>
          <li>Right now your entries stay in this browser on this device. We don&apos;t have a copy.</li>
          <li>We don&apos;t sell your data, show ads, or use your entries to train AI.</li>
          <li>You can download or delete everything at any time.</li>
        </ul>
      </div>

      <h2>What Because is</h2>
      <p>Because is a private work log. You write what you did and what changed because of it, add proof, and turn it into a recap or an update you choose to share. It is a personal tool. It is not a timesheet and not employee monitoring.</p>

      <h2>What we collect</h2>
      <h3>Your entries and settings</h3>
      <p>Entries, results, proof (links, quotes, counts, screenshots), counters, recaps, reminder choices, saved views and your role are stored in your browser&apos;s local storage and IndexedDB on your device. They are not sent to our servers. If you clear your browser data or use &quot;Delete everything on this device&quot;, they are gone.</p>
      <p>Quotes keep the speaker&apos;s role only (for example &quot;Manager&quot;), never their name. Confidential mode keeps only your one-line summary.</p>

      <h3>When you use &quot;Fix my English&quot;</h3>
      <p>When you tap it, the two lines you wrote (&quot;I did&quot; and &quot;So that&quot;) and your chosen role are sent to our server and then to Anthropic&apos;s Claude API to rewrite them. Nothing else is sent. We don&apos;t store the text. We log only the number of tokens used, to keep costs in check. Anthropic processes the text as our service provider and, under its commercial terms, does not use API data to train its models. If you don&apos;t tap the button, nothing leaves your device.</p>

      <h3>Usage analytics</h3>
      <p>We use Vercel Web Analytics, which does not use cookies and does not identify you. We record page views and a small set of events, such as &quot;entry saved&quot;, &quot;recap done&quot; or &quot;export&quot;, with simple counts and yes/no flags. We never record what you wrote.</p>

      <h3>Hosting logs</h3>
      <p>Our host, Vercel, keeps short-lived technical logs (such as IP address and browser type) to run and protect the service.</p>

      <h2>What we don&apos;t do</h2>
      <ul>
        <li>No employer accounts, dashboards or monitoring.</li>
        <li>No selling or renting of personal data, and no advertising.</li>
        <li>No training of AI models on your entries.</li>
        <li>No automated scoring or decisions about you.</li>
      </ul>

      <h2>Accounts (coming soon)</h2>
      <p>When sign-in launches, we will store your email (and phone number only if you choose SMS or WhatsApp on Pro) to sign you in and send the reminders you turn on, and we will sync your record so you can use it on more than one device. Every reminder will have a one-tap unsubscribe. We will update this policy before that happens.</p>

      <h2>Your choices and rights</h2>
      <ul>
        <li><strong>Access and portability:</strong> History → Your data → Download all my data.</li>
        <li><strong>Deletion:</strong> History → Your data → Delete everything on this device.</li>
        <li><strong>Objection to analytics:</strong> block analytics in your browser; the app works the same.</li>
      </ul>
      <p>Depending on where you live (for example the EU, UK or Pakistan), you may have further rights under laws such as the GDPR or Pakistan&apos;s data protection rules, including the right to complain to your data protection authority.</p>

      <h2>Children</h2>
      <p>Because is for people of working age and is not meant for anyone under 16.</p>

      <h2>Changes</h2>
      <p>If we change this policy, we will update the date above and tell you in the app when the change matters.</p>

      <h2>Contact</h2>
      <p>{SITE.contactEmail ? <>Questions or requests: <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>.</> : "Questions or requests: use the contact details on our website."}</p>
    </article>
  );
}
