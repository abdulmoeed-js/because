import Link from "next/link";
import { Wordmark } from "@/components/shell/app-shell";

/** Calm, centred layout for sign-in and the first-run welcome. No dock until you're in. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-dvh">
      <header className="mx-auto flex h-16 w-full max-w-[560px] items-center px-4 tablet:px-6">
        <Link href="/" aria-label="Because, home" className="rounded-full"><Wordmark /></Link>
      </header>
      <main id="main" className="mx-auto w-full max-w-[560px] px-4 pb-16 pt-4 tablet:px-6 tablet:pt-10">{children}</main>
    </div>
  );
}
