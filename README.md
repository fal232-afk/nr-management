# NR Management

Booking, calendar, money and song-list app for NR Management, with an office side and a singer side.
The spec lives in the claude.ai project ("NR Core Spec v1"); the database in plain words is in `docs/DATA_MODEL.md`.

## Where it stands (step 1 of 7)
- ✅ Database schema + access rules (`supabase/migrations/0001_core.sql`), tested locally
- ✅ App shell, running on **sample data** stored on the phone (no database yet):
  sign-in (demo), office Home (search, who's free, to-do counters, next 7 days),
  New inquiry in 4 steps (+ "just a call"), gig page, To-do (holds / calls / song lists),
  Calendar (all singers, month + list), singer My Gigs and gig view
- ⏭ Next: connect Supabase (real logins + data), then music, payments, song-list link

## Run it on a computer
```
npm install
npm run dev
```
Open the link it prints. On a phone: use the same Wi-Fi and the "Network" link.

## Put it online (GitHub Pages)
```
npm run build
```
Then publish the `dist` folder (a GitHub Action can do this automatically — set up in the next step).

## Connect the database (next step)
1. supabase.com → project `nr-management` → SQL Editor → paste `supabase/migrations/0001_core.sql` → Run.
2. Project Settings → API → copy the Project URL and the **anon** key into a `.env` file (never the service key):
```
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
```
