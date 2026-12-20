# Because

A private work log that turns everyday work into proof of impact, even without numbers.
Web-first, mobile-responsive. Product decisions live in the project file (PROJECT.md) and slices in SLICES.md.

## Stack
Next.js (App Router, TypeScript) · Tailwind v4 with Because tokens (SadaBill system, purple accent) · Motion · Sonner toasts · Supabase (Postgres + RLS, auth, storage) · Vercel.

## Run
cp .env.example .env.local   # fill in Supabase keys
npm install && npm run dev

## Slice status
- [x] S0 Foundations: tokens, responsive shell (phone tab bar, desktop sidebar), core components, motion + toasts, schema with RLS (supabase/migrations)
- [x] S2 One-line log: entries saved on the device (Supabase later), tap-to-complete suggestions from optional role packs, edit, delete with undo, needs-a-result tag, fixed capture time
- [ ] S3 to S10, with S1 sign-up moved to the end
