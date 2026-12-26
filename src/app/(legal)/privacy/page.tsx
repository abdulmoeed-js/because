import type { Metadata } from "next";
import { SITE } from "@/lib/site";
import { PROVIDERS } from "@/lib/legal";
import { Contents, Section } from "@/components/legal/legal-parts";

export const metadata: Metadata = { title: "Privacy policy · Because", description: "How Because handles your data. Short version: it's yours, and we never share it with your employer." };

const TOC = [
  { id: "about", title: "Who we are and what this covers" },
  { id: "collect", title: "What we collect" },
  { id: "ai", title: "AI and your writing" },
  { id: "use", title: "How we use it, and why we're allowed to" },
  { id: "share", title: "Who we share it with" },
  { id: "cookies", title: "Cookies and analytics" },
  { id: "keep", title: "How long we keep it" },
  { id: "security", title: "How we protect it" },
  { id: "transfers", title: "Where it's stored" },
  { id: "rights", title: "Your choices and rights" },
  { id: "children", title: "Age limit" },
  { id: "changes", title: "Changes to this policy" },
  { id: "contact", title: "Contact us" },
];

export default function Page() {
  return (
    <article>
      <h1>Privacy policy</h1>
      <p className="meta">Effective {SITE.effective}</p>

      <div className="tldr">
        <p><strong>The short version</strong></p>
        <ul>
          <li>Your record is yours. We never share it with your employer, and we never contact them.</li>
          <li>Without an account, your entries stay in this browser on this device and we don&apos;t have a copy.</li>
          <li>If you sign in, we keep a private, free backup so you can use another device. Other users can&apos;t open it, and we don&apos;t share it.</li>
          <li>We don&apos;t sell your data, show ads, or use what you write to train AI.</li>
          <li>AI only runs when you tap &quot;Fix my English&quot; or &quot;Make it clearer&quot;. Then the text you asked it to rewrite goes to Anthropic, and the rest of your record does not.</li>
          <li>You can download or delete everything at any time.</li>
        </ul>
      </div>

      <Contents items={TOC} />

      <Section n={1} id="about" title="Who we are and what this covers" short="This policy explains how the Because app handles personal data, in plain words.">
        <p>Because is a private work log. You write what you did and what changed because of it, add proof, and turn it into a review or an update that you choose to share. It is a personal tool for the person doing the work. It is not a timesheet, and it is not employee monitoring.</p>
        <p>In this policy, &quot;Because&quot;, &quot;we&quot; and &quot;us&quot; mean the team that runs the Because app{SITE.url ? <> at <a href={SITE.url}>{SITE.url.replace(/^https?:\/\//, "")}</a></> : null}. &quot;You&quot; means the person using it. This policy covers the app, its website and the emails it sends. It sits alongside our <a href="/terms">terms of use</a>.</p>
        <p>For the data in your account, we decide how and why it is processed, which makes us the &quot;controller&quot; under laws like the GDPR. The companies that help us run Because act only on our instructions (see <a href="#share">section 5</a>).</p>
      </Section>

      <Section n={2} id="collect" title="What we collect" short="Only what you write, a few account details if you sign in, and anonymous counts of how the app is used.">
        <h3>What you give us</h3>
        <ul>
          <li><strong>Your record.</strong> Entries (&quot;I did&quot; and &quot;So that&quot;), results, proof (links, quotes, short notes), counters, weekly reviews, messages and review answers you edit, the wins you pick for a review pack, saved views, reminder choices and your role. Without an account these are stored only in your browser&apos;s storage on your device. With an account, a copy is also kept in your private backup.</li>
          <li><strong>Account details.</strong> If you sign in, your email address. We send a one-time code or link to it, so there is no password for us to store.</li>
          <li><strong>Reminder settings.</strong> Your review day, time and time zone, if you turn reminders on.</li>
          <li><strong>Messages to us.</strong> Anything you send when you contact us.</li>
        </ul>
        <p><strong>Other people in your record.</strong> Your work involves other people, so we designed Because to keep them out of it. Quotes keep only the speaker&apos;s role (for example &quot;Manager&quot; or &quot;Client&quot;), and there is no field for their name. Please don&apos;t type names or private details about others. Confidential mode keeps only your one-line summary, counts and context.</p>

        <h3>What we collect automatically</h3>
        <ul>
          <li><strong>Anonymous usage events</strong>, such as &quot;entry saved&quot;, &quot;review done&quot; or &quot;export&quot;, with simple counts and yes/no flags. These never include what you wrote. See <a href="#cookies">section 6</a>.</li>
          <li><strong>Technical logs</strong> kept by our host for a short time, such as IP address, browser type and the page requested, to run and protect the service.</li>
          <li><strong>AI usage counts.</strong> Your device counts how many AI fixes you used this week, for the Free plan&apos;s limit. Our server logs only how many tokens each fix used, to keep costs in check, never the text.</li>
        </ul>

        <h3>What we don&apos;t collect</h3>
        <p>We don&apos;t collect your contacts, location, device files, calendar, or anything from your employer&apos;s systems. Because doesn&apos;t connect to your work tools.</p>
      </Section>

      <Section n={3} id="ai" title="AI and your writing" short="AI only helps you write, only when you ask, and never judges you.">
        <p>Because has two AI features, and each one only runs when you tap it. Both send text to our server and then to Anthropic&apos;s Claude API to suggest clearer wording.</p>
        <ul>
          <li><strong>&quot;Fix my English&quot;</strong> sends the two lines you wrote (&quot;I did&quot; and &quot;So that&quot;) and your role.</li>
          <li><strong>&quot;Make it clearer&quot;</strong>, in your review draft, sends that one question and the answer shown on your screen. We never add confidential wins to a draft for you.</li>
        </ul>
        <p>Nothing else is sent: we don&apos;t add your proof, quotes or account details. Review drafts themselves are put together on your device without AI.</p>
        <ul>
          <li>The suggestion is labelled as written by AI, and it is only saved if you tap &quot;Use this&quot;.</li>
          <li>We don&apos;t store the text you sent. We log only how many tokens were used.</li>
          <li>Anthropic processes the text as our service provider. Under its commercial terms it does not train its models on API inputs or outputs, and it deletes them within 30 days unless it must keep them longer by law or to enforce its usage policy.</li>
          <li>The AI never scores you, ranks you, or makes any decision about you. Nothing in Because does.</li>
        </ul>
        <p>The Free plan includes 10 AI fixes a week. After that, or if the AI is unavailable, a simple tidy-up runs on your device instead and nothing is sent.</p>
      </Section>

      <Section n={4} id="use" title="How we use it, and why we're allowed to" short="To run the features you chose. Never for ads, profiling or selling.">
        <div className="table-wrap">
          <table className="stack">
            <thead><tr><th scope="col">What we do</th><th scope="col">Why we&apos;re allowed to (legal basis)</th></tr></thead>
            <tbody>
              <tr><td data-label="What we do">Sign you in and keep your private backup in sync across devices</td><td data-label="Why (legal basis)">To provide the service you asked for (contract)</td></tr>
              <tr><td data-label="What we do">Send the reminder emails you turned on</td><td data-label="Why (legal basis)">Your choice, which you can undo any time (consent)</td></tr>
              <tr><td data-label="What we do">Rewrite your two lines when you tap &quot;Fix my English&quot;</td><td data-label="Why (legal basis)">To provide the feature you asked for (contract)</td></tr>
              <tr><td data-label="What we do">Count anonymous usage to see which features help, and fix problems</td><td data-label="Why (legal basis)">To improve Because in a way that doesn&apos;t identify you (legitimate interest)</td></tr>
              <tr><td data-label="What we do">Keep the service secure, stop abuse and enforce the AI limit</td><td data-label="Why (legal basis)">To protect you and the service (legitimate interest)</td></tr>
              <tr><td data-label="What we do">Answer your messages and keep records the law requires</td><td data-label="Why (legal basis)">Legitimate interest and legal obligation</td></tr>
            </tbody>
          </table>
        </div>
        <h3>What we never do</h3>
        <ul>
          <li>No employer accounts, dashboards or monitoring.</li>
          <li>No selling or renting of personal data, and no advertising or ad tracking.</li>
          <li>No training of AI models on what you write.</li>
          <li>No automated scoring, profiling or decisions about you.</li>
          <li>No marketing emails unless you separately ask for them.</li>
        </ul>
      </Section>

      <Section n={5} id="share" title="Who we share it with" short="Only the few companies that help us run Because, and only what each one needs.">
        <p>We use these service providers. They process data on our instructions, under data processing terms, and may not use it for their own purposes.</p>
        <div className="table-wrap">
          <table className="stack">
            <thead><tr><th scope="col">Provider</th><th scope="col">What it does</th><th scope="col">What it gets</th><th scope="col">When</th></tr></thead>
            <tbody>
              {PROVIDERS.map((p) => (
                <tr key={p.name}><td><strong>{p.name}</strong><br /><span className="sub">{p.where}</span></td><td data-label="What it does">{p.does}</td><td data-label="What it gets">{p.data}</td><td data-label="When">{p.when}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>We will only share data otherwise if you ask us to, if the law requires it (for example a valid court order, which we will push back on where we can and tell you about unless we are not allowed to), or to protect someone&apos;s safety. If Because is ever sold or merged, your data would move only under this policy, and we would tell you first.</p>
        <p>We never share anything with your employer. Because has no way for an employer to see your record. Anything you share, such as a copied message or an exported PDF, is shared by you.</p>
        <p><strong>On a work laptop or phone,</strong> your employer may be able to see your screen, browser or network, and we can&apos;t prevent that. If that worries you, use Because on your own device.</p>
      </Section>

      <Section n={6} id="cookies" title="Cookies and analytics" short="No ad or tracking cookies. Signing in uses one cookie that keeps you signed in.">
        <ul>
          <li><strong>Sign-in cookie.</strong> If you sign in, we set a cookie that keeps you signed in. It is strictly necessary, so it doesn&apos;t need a banner.</li>
          <li><strong>Your browser&apos;s storage.</strong> Your record and settings are kept in your browser&apos;s local storage and IndexedDB so the app works offline. This stays on your device.</li>
          <li><strong>Analytics.</strong> We use Vercel Web Analytics, which does not use cookies and does not identify you across sites. You can block it in your browser and the app works the same.</li>
        </ul>
      </Section>

      <Section n={7} id="keep" title="How long we keep it" short="As long as you keep your account. Delete it and it's gone.">
        <ul>
          <li><strong>On your device:</strong> until you clear it (Settings → Your data → Delete everything on this device) or clear your browser data.</li>
          <li><strong>Account and backup:</strong> until you delete your account. Deletion removes your account, backup and reminder settings from our live database straight away. Copies in our provider&apos;s routine backups expire on their normal cycle, usually within 7 days.</li>
          <li><strong>Text sent to the AI:</strong> not stored by us. Anthropic deletes it within 30 days, as described in <a href="#ai">section 3</a>.</li>
          <li><strong>Technical logs:</strong> kept by our host for a short time, then deleted.</li>
          <li><strong>Anonymous usage counts:</strong> kept in aggregate, because they can&apos;t be linked to you.</li>
        </ul>
      </Section>

      <Section n={8} id="security" title="How we protect it" short="Encrypted in transit, locked to your account, and kept to a minimum.">
        <ul>
          <li>All traffic uses HTTPS encryption, and our database provider encrypts data at rest.</li>
          <li>Every row in your backup is locked to your account by database rules, so other users can&apos;t read it.</li>
          <li>There is no password to leak: you sign in with a one-time code or link.</li>
          <li>We collect as little as possible. The safest data is the data we never hold.</li>
        </ul>
        <p>No service can promise perfect security. If a breach affects your personal data, we will tell you and the relevant authorities as the law requires.</p>
      </Section>

      <Section n={9} id="transfers" title="Where it's stored" short="Your backup lives in the EU. Some providers may handle data in other countries, with safeguards.">
        <p>Account data and backups are stored in the EU (Frankfurt, Germany). Some providers, such as our host and Anthropic, may process data in other countries, including the US. Where that happens, they use recognised safeguards such as the EU Standard Contractual Clauses.</p>
      </Section>

      <Section n={10} id="rights" title="Your choices and rights" short="See it, take it, fix it, or delete it. Most of it in one tap.">
        <ul>
          <li><strong>See and take a copy:</strong> Settings → Your data → Download all my data.</li>
          <li><strong>Correct:</strong> edit any entry in the app.</li>
          <li><strong>Delete:</strong> Settings → Your data → Delete everything on this device. If you have an account, Settings → Your account → Delete account removes it and your backup.</li>
          <li><strong>Stop reminders:</strong> turn them off in Settings, or use the one-tap unsubscribe in any reminder.</li>
          <li><strong>Object to analytics:</strong> block analytics in your browser. Nothing breaks.</li>
        </ul>
        <p>Depending on where you live (for example the EU, UK, California or Pakistan), you may have further rights under laws such as the GDPR, UK GDPR or CCPA. These include the right to restrict or object to processing, to withdraw consent, and to complain to your data protection authority. We don&apos;t sell or &quot;share&quot; personal data as the CCPA defines it. To use any right we haven&apos;t built a button for, contact us (see <a href="#contact">section 13</a>). We reply within one month.</p>
      </Section>

      <Section n={11} id="children" title="Age limit" short="Because is for people aged 16 and over.">
        <p>Because is for people of working age and is not meant for anyone under 16. If you think someone under 16 has given us personal data, contact us and we will delete it.</p>
      </Section>

      <Section n={12} id="changes" title="Changes to this policy" short="If something important changes, we tell you in the app first.">
        <p>We will update the date at the top whenever this policy changes. If a change affects how your data is used, we will tell you in the app before it takes effect.</p>
      </Section>

      <Section n={13} id="contact" title="Contact us">
        <p>{SITE.contactEmail ? <>Questions, requests or complaints: <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>.</> : "Questions, requests or complaints: use the contact details on our website."}</p>
      </Section>
    </article>
  );
}
