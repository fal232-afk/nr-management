# Working on this repo

- Owner is not a coder: explain changes in plain words, keep replies short, give copy-paste text in code blocks.
- Spec: "NR Core Spec v1" (approved by NR, Dec 14 2026). Don't change behavior the spec decides without asking.
- Stack: Vite + React (plain JS), Supabase (Postgres + auth + storage). Phone-first PWA, max width 520px.
- Design: NR colors (Dec 2026 logo): espresso #280F0C, orange #CF6C29, cream #FFEAC0, Oswald titles, Inter text, slim one-line headers (no big greetings), 44px touch targets.
- Data: `src/lib/store.jsx` is the only place that reads/writes data. Today it uses demo data in localStorage; swap its functions to Supabase without changing screens.
- Access rules live in the database (RLS). Singers: only their own gigs; never office notes; never status/money/client/agent fields.
- Hebrew dates use Ashkenazi spelling (Teves, Cheshvan, Nissan…).
- Every money figure: subtotal = fee + overtime − agent commission − singer-paid expenses; NR fee = singer % of subtotal. NR commission on music is a switch, default OFF.
- Before saying something works: run `npm run build` and check the screen at 390px width.
