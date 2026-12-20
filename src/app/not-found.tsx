import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-page px-6 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-accent text-2xl font-black text-accent-ink">?</span>
      <h1 className="text-[28px] font-bold text-ink">This page isn&apos;t on the record.</h1>
      <p className="max-w-sm text-[15px] text-ink-600">The link may be old or mistyped. Your entries are safe.</p>
      <Link href="/" className="mt-2 inline-flex h-12 items-center rounded-full bg-accent px-6 font-semibold text-accent-ink hover:brightness-95">Back to my log</Link>
    </main>
  );
}
