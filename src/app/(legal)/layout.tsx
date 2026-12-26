import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Wordmark } from "@/components/shell/app-shell";

/** Plain reading layout for the privacy policy and terms. */
export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-page">
      <header className="mx-auto flex h-16 w-full max-w-[720px] items-center justify-between px-4 tablet:px-6">
        <Link href="/" aria-label="Because, home" className="rounded-full"><Wordmark /></Link>
        <Link href="/" className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3.5 py-2 text-[15px] font-semibold text-accent-strong hover:bg-accent/60">
          <ArrowLeft className="size-4" aria-hidden /> Back to the app
        </Link>
      </header>
      <main className="legal mx-auto w-full max-w-[720px] px-4 pb-24 pt-6 tablet:px-6">{children}</main>
    </div>
  );
}
