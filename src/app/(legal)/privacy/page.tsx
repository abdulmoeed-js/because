import type { Metadata } from "next";
import { SITE } from "@/lib/site";
import { features } from "@/lib/features";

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
          <li>Without an account, your entries stay in this browser on this device and we don&apos;t have a copy. If you sign in, we keep a private backup so you don&apos;t lose it.</li>
          <li>We don&apos;t sell your data, show ads, or use your entries to train AI.</li>
          <li>AI is only used when you tap &quot;Fix my English&quot;. Then your two lines go to Anthropic (the maker of Claude) to be rewritten, and nothing else does.</li>
          <li>You can download or delete everything at any time.</li>
        </ul>
      </div>

      <h2>What Because is</h2>
      <p>Because is a private work log. You write what you did and what changed because of it, add proof, and turn it into a recap or an update you choose to share. It is a personal tool. It is not a timesheet and not employee monitoring.</p>

      <h2>What we collect</h2>
      <h3>Your entries and settings</h3>
      <p>Entries, results, proof (links, quotes, counts, screenshots), counters, recaps, reminder choices, saved views and your role are stored in your browser&apos;s local storage and IndexedDB on your device. If you don&apos;t sign in, they are not sent to our servers, and clearing your browser data or using &quot;Delete everything on this device&quot; removes them for good.</p>
      <p><strong>Other people in your record.</strong> Quotes keep only the speaker&apos;s role (for example &quot;Manager&quot; or &quot;Client&quot;). There is no field for their name, and we ask you not to type names into the quote. Confidential mode keeps only your one-line summary, counts and context.</p>
      <p><strong>Screenshots</strong> stay on the device where you added them. They are never uploaded, backed up or sent to the AI. Crop or blur client names and private details before you add one.</p>

      <h3 id="ai">When you use &quot;Fix my English&quot; (AI)</h3>
      <p>&quot;Fix my English&quot; is the only AI feature in Because, and it only runs when you tap it. When you do, the two lines you wrote (&quot;I did&quot; and &quot;So that&quot;) and your chosen role are sent to our server and then to Anthropic&apos;s Claude API to rewrite them. Nothing else is sent: no proof, quotes, screenshots, names or account details. The suggestion is labelled as written by AI, and it is only saved if you tap &quot;Use this&quot;.</p>
      <ul>
        <li>We don&apos;t store the text. We log only the number of tokens used, to keep costs in check.</li>
        <li>Anthropic processes the text as our service provider. Under its commercial terms it does not use API inputs or outputs to train its models.</li>
        <li>Anthropic deletes API inputs and outputs within 30 days, unless it must keep them longer by law or to enforce its usage policy.</li>
        <li>The AI never scores you, ranks you or makes decisions about you.</li>
      </ul>
      <p>If you don&apos;t tap the button, nothing you write leaves your device (unless you turn on backup, below).</p>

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

      <h2>If you create an account</h2>
      <p>Signing in is optional. If you do:</p>
      <ul>
        <li><strong>Sign-in details.</strong> We keep your email address.{features.googleSignIn && " If you use Google, we receive your email address and basic profile from Google and nothing else. We don\u2019t see your Google password."}</li>
        <li><strong>Backup.</strong> Your entries, proof text, counters, recaps, saved views and settings are copied to a private backup in your account, so you can restore them or use another device. Screenshots are not uploaded; they stay on the device where you added them. Only you can read your backup: every row is locked to your account.</li>
        <li><strong>Reminder settings.</strong> We keep your recap day, time and time zone so we can email you at the right moment. The reminder email never contains anything you wrote; it only says how many things you logged this week. Every reminder has a one-tap unsubscribe, and you can switch it off in Settings.</li>
      </ul>
      <p>Why we can do this: to provide the service you asked for (sign-in, backup and the reminders you turned on). We don&apos;t use your account for marketing.</p>

      <h3>Service providers</h3>
      <ul>
        <li><strong>Supabase</strong> (database and sign-in) stores accounts and backups in the EU (Frankfurt, Germany).</li>
        <li><strong>Vercel</strong> (hosting and cookie-free analytics) runs the app and keeps short-lived technical logs.</li>
        <li><strong>Our email provider</strong> (today Google&apos;s Gmail service; this list will say if it changes) sends sign-in codes and reminder emails. Reminders never contain what you wrote.</li>
        <li><strong>Anthropic</strong> (AI) rewrites your two lines only when you tap &quot;Fix my English&quot;. Not used for training; deleted within 30 days.</li>
        {features.googleSignIn && <li><strong>Google</strong> signs you in only if you choose &quot;Continue with Google&quot;.</li>}
      </ul>
      <p>They process data on our instructions, under data processing terms. Some of them may process data outside your country; where that happens, they use standard safeguards such as the EU Standard Contractual Clauses.</p>

      <h3>How long we keep it</h3>
      <p>We keep your account and backup until you delete your account. When you do, your account, backup and reminder settings are deleted straight away from the live database; copies in our provider&apos;s routine backups expire within their normal cycle (usually within 7 days). The copy on your device stays until you delete it.</p>

      <h2>Your choices and rights</h2>
      <ul>
        <li><strong>Access and portability:</strong> Settings → Your data → Download all my data.</li>
        <li><strong>Deletion:</strong> Settings → Your data → Delete everything on this device. If you have an account, Settings → Your account → Delete account removes it and your backup.</li>
        <li><strong>Reminders:</strong> turn them off in Settings, or use the unsubscribe link in any reminder.</li>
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
