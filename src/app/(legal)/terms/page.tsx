import type { Metadata } from "next";
import { SITE } from "@/lib/site";
import { Contents, Section } from "@/components/legal/legal-parts";

export const metadata: Metadata = { title: "Terms of use · Because", description: "The simple rules for using Because." };

const TOC = [
  { id: "agreement", title: "Agreeing to these terms" },
  { id: "eligibility", title: "Who can use Because" },
  { id: "account", title: "Your account" },
  { id: "content", title: "Your content" },
  { id: "employer", title: "Your employer's information" },
  { id: "acceptable-use", title: "Acceptable use" },
  { id: "ai", title: "AI writing help" },
  { id: "plans", title: "Free and Pro plans" },
  { id: "data", title: "Your data and backups" },
  { id: "ours", title: "Our app and name" },
  { id: "ending", title: "Ending or suspending use" },
  { id: "warranty", title: "No warranty" },
  { id: "liability", title: "Limits on liability" },
  { id: "changes", title: "Changes to these terms" },
  { id: "contact", title: "Contact us" },
];

export default function Page() {
  return (
    <article>
      <h1>Terms of use</h1>
      <p className="meta">Effective {SITE.effective}</p>

      <div className="tldr">
        <p><strong>The short version</strong></p>
        <ul>
          <li>You must be 16 or older.</li>
          <li>What you write is yours. We only use it to run Because for you.</li>
          <li>Don&apos;t store things you&apos;re not allowed to keep, like your employer&apos;s secrets or other people&apos;s private details.</li>
          <li>AI suggestions can be wrong. Check them before you use them.</li>
          <li>Because is free today. Nothing is ever charged without you agreeing to a price first.</li>
          <li>You can leave at any time and take your data with you.</li>
        </ul>
      </div>

      <Contents items={TOC} />

      <Section n={1} id="agreement" title="Agreeing to these terms" short="Using Because means you accept these terms.">
        <p>These terms are an agreement between you and the team that runs Because (&quot;we&quot;, &quot;us&quot;). By using the app or creating an account you agree to them and to our <a href="/privacy">privacy policy</a>. If you don&apos;t agree, please don&apos;t use Because.</p>
      </Section>

      <Section n={2} id="eligibility" title="Who can use Because" short="People aged 16 and over, for their own work.">
        <p><strong>You must be 16 or older to use Because.</strong> Because is a personal tool for keeping a record of your own work. It is not built for employers to track staff, and you may not use it that way.</p>
      </Section>

      <Section n={3} id="account" title="Your account" short="An account is optional. If you make one, keep your email safe.">
        <p>You can use Because without an account. If you create one, you sign in with a one-time code or link sent to your email. Keep access to that email secure, because anyone who can read it can sign in as you. Tell us if you think someone else has accessed your account.</p>
      </Section>

      <Section n={4} id="content" title="Your content" short="It's yours. You give us only the permission we need to run the app for you.">
        <p>Everything you write or add in Because (your &quot;content&quot;) stays yours. You give us a limited permission to store, copy, back up and display your content, and to send the text you ask us to rewrite to our AI provider when you tap &quot;Fix my English&quot; or &quot;Make it clearer&quot;, only so we can provide Because to you. This permission ends when you delete the content or your account, apart from routine backups that expire as the privacy policy describes.</p>
        <p>We don&apos;t read your record, sell it, or use it to train AI. You are responsible for your content and for making sure you have the right to keep it.</p>
      </Section>

      <Section n={5} id="employer" title="Your employer's information" short="Write about your work, not your employer's secrets.">
        <p>Your job may come with rules about confidential information. Because helps you follow them, but it is up to you:</p>
        <ul>
          <li>Don&apos;t store trade secrets, client data, passwords or anything your employer doesn&apos;t allow you to keep.</li>
          <li>When you quote someone, record their role, not their name, and leave out other people&apos;s private details.</li>
          <li>Use confidential mode when in doubt. It keeps only your one line, counts and where it happened.</li>
          <li>You decide what to share, with whom, and when. Check your employer&apos;s policies before sharing an update or export.</li>
        </ul>
      </Section>

      <Section n={6} id="acceptable-use" title="Acceptable use" short="Use Because fairly and lawfully.">
        <p>You agree not to:</p>
        <ul>
          <li>break the law, or infringe anyone&apos;s rights;</li>
          <li>harass anyone, or use Because to monitor, score or report on other people;</li>
          <li>try to access other people&apos;s data or accounts;</li>
          <li>break, overload, probe or reverse-engineer the service, or use bots to scrape it;</li>
          <li>get around limits such as the weekly AI allowance, or use the AI to make harmful or misleading content.</li>
        </ul>
      </Section>

      <Section n={7} id="ai" title="AI writing help" short="The AI suggests wording. You decide what to keep.">
        <p>&quot;Fix my English&quot; and &quot;Make it clearer&quot; use AI (Claude, by Anthropic) to suggest clearer wording for your entries and review answers. AI can make mistakes, change your meaning, or get facts wrong, so check every suggestion before you use it. A suggestion is only saved if you tap &quot;Use this&quot;, and once saved it is your content. The AI never scores or judges you. See <a href="/privacy#ai">the privacy policy</a> for what is sent and how long it is kept.</p>
      </Section>

      <Section n={8} id="plans" title="Free and Pro plans" short="Free today. Pro is planned, and you'll see the price before paying anything.">
        <p>Because is free to use today. The Free plan includes logging, proof, counters, private backup across devices, reviews, exports, email reminders, and a weekly allowance of AI fixes.</p>
        <p>A paid Pro plan is planned. A one-time review pack is planned too. Tapping &quot;Tell us you want Pro&quot; or &quot;Tell us you want this&quot; only counts your interest and doesn&apos;t charge you. Before you can buy anything, we will show you the price, what you get, how billing and cancellation work, and any refund rights you have, and ask you to agree.</p>
        <p>We may change or stop free features over time. If we remove something you rely on, we will give you notice and a way to export your data.</p>
      </Section>

      <Section n={9} id="data" title="Your data and backups" short="Without an account, your record lives only in this browser.">
        <p>Without an account, your record exists only in your browser on this device, and clearing browser data deletes it. Sign in to keep a free private backup, and download a copy from Settings → Your data from time to time. We work hard to keep backups safe, but please keep your own copy of anything important.</p>
      </Section>

      <Section n={10} id="ours" title="Our app and name" short="You own your content. We own the app.">
        <p>The Because app, name, logo, design and code belong to us. These terms give you a personal, non-exclusive right to use Because. They don&apos;t give you any other rights in it. If you send us feedback or ideas, we may use them without owing you anything.</p>
      </Section>

      <Section n={11} id="ending" title="Ending or suspending use" short="You can leave any time. We only suspend accounts for good reason.">
        <p>You can stop using Because at any time, and delete your account in Settings. We may suspend or end access if you seriously or repeatedly break these terms, if the law requires it, or to protect other users or the service. Where it is reasonable, we will tell you first and give you a chance to export your data. If we ever shut Because down, we will give you reasonable notice so you can export your data.</p>
      </Section>

      <Section n={12} id="warranty" title="No warranty" short="We work hard on Because, but can't promise it will be perfect.">
        <p>Because is provided &quot;as is&quot; and &quot;as available&quot;. To the extent the law allows, we don&apos;t promise that it will always be available, error-free or fit for a particular purpose, or that it will help with any job outcome such as a review, raise or promotion.</p>
      </Section>

      <Section n={13} id="liability" title="Limits on liability" short="Our responsibility is limited, but your legal rights as a consumer stay.">
        <p>To the extent the law allows, we are not liable for indirect or consequential losses, lost profits or opportunities, or data loss that a backup or export would have prevented. While Because is free, our total liability for any claim is limited to the amount you paid us in the 12 months before the claim (which may be zero).</p>
        <p>Nothing in these terms limits liability that can&apos;t be limited by law, such as for fraud, or for death or personal injury caused by negligence, and nothing takes away rights you have as a consumer under the law where you live.</p>
      </Section>

      <Section n={14} id="changes" title="Changes to these terms" short="If we change the rules in a way that matters, we tell you first.">
        <p>We may update these terms as Because grows. We will change the date at the top, and if a change matters, we will tell you in the app before it takes effect. If you keep using Because after that, the new terms apply. If you don&apos;t agree, you can export your data and stop using it.</p>
      </Section>

      <Section n={15} id="contact" title="Contact us">
        <p>{SITE.contactEmail ? <>Questions about these terms: <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>.</> : "Questions about these terms: use the contact details on our website."}</p>
      </Section>
    </article>
  );
}
