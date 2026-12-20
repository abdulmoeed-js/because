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
- [ ] S1 Sign-up and onboarding ... S10 Launch readiness
