# NR Management — the database in plain words

Everything hangs off one record: **the gig**.

| What | Where it lives |
|---|---|
| Who logs in (office or singer) | `profiles` |
| Each singer: NR %, music-commission switch (default OFF), overtime rate, billing cycle, business name for invoices, W-9 | `singers` |
| Everyone else: clients, agents, bands, one-man bands, choirs, musicians, sound, planners | `contacts` (one list, tagged by kind) |
| Halls, homes, overseas venues + hall notes | `venues` |
| Editable lists: event types, communities, regions (area → neighborhood), tags | `lookup_values` |
| The gig: date, Hebrew date, type, status, length, chuppah, client, agent + commission, chosson/kallah + "don't announce", times, booked vs actual end, hold info, song-list link | `gigs` |
| Office-only notes (singers can never read them) | `gig_office_notes` |
| Singers on the gig, each with his own fee, overtime, NR % | `gig_singers` |
| Price lines: + chuppah, + travel, − discount, custom add-ons | `price_lines` |
| Rehearsals (can be another day) | `rehearsals` |
| Music lead, add-ons, choir — each with "booked by" and paid/unpaid | `gig_musicians` |
| Client payments and tips: method, who received it, passed to singer, proof photo | `payments` |
| Expenses: flights, hotel, car — paid by singer or client | `expenses` |
| Files: sheet music, invitation, contract | `attachments` |
| Song list: moments + chuppah slots (song / set / tune), items, "don't play" | `song_slots`, `song_items`, `dont_play` |
| Calls that aren't bookings: who, which dates, which singers, follow-up, outcome | `calls` |
| Invoices (in the singer's / his corp's name) | `invoices` |
| NR fee statements per billing period | `nr_statements` |
| Every change: who, what, when | `activity_log` |

## Who sees what (enforced by the database itself)
- **Office (Nachman, Yehuda):** everything.
- **Singer:** only gigs he's on — every detail of them except office-only notes. He can edit times, musicians, song list, payments/proof and notes. He **cannot** change status, client, agent or commission — the database refuses.
- **Client:** no login. A private link shows and saves only that gig's song list.

Tested: a singer sees only his own gig, can't read office notes, can edit the dress code, and is blocked from changing the status.

## Not yet decided / later
- Hide the singer's NR % from his own view (he sees "owed to NR" only).
- Save function for the client link, calendar feeds, Songlist Pro hand-off.
