# Because

A private work log that turns everyday work into proof of impact, even without numbers.
Web-first, mobile-responsive. Product decisions live in the project file (PROJECT.md) and slices in SLICES.md.

## Stack
Next.js (App Router, TypeScript) · Tailwind v4 with Because tokens (SadaBill system, purple accent) · Motion · Sonner toasts · Supabase (Postgres + RLS, auth, storage) · Vercel.

## Run
cp .env.example .env.local   # fill in Supabase keys
npm install && npm run dev

## Smoke tests
34 checks of the main journeys on phone, tablet and desktop sizes (Playwright, in `e2e/`). First time only: `npx playwright install chromium`.

npm run build && npm run test:smoke                      # this code
SMOKE_URL=https://because-abdulmoeeeed.vercel.app npm run test:smoke   # the live app

Each run against a copy with an AI key makes one real "Fix my English" call. Known bugs are marked with `test.fail`: when one is
fixed its test reports "expected to fail, but passed", and the marker can be removed. Sign-in and backup aren't covered yet.

## Slice status
- [x] S0 Foundations: tokens, responsive shell (phone tab bar, desktop sidebar), core components, motion + toasts, schema with RLS (supabase/migrations)
- [x] S2 One-line log: entries saved on the device (Supabase later), tap-to-complete suggestions from optional role packs, edit, delete with undo, needs-a-result tag, fixed capture time
- [ ] S3 to S10, with S1 sign-up moved to the end
