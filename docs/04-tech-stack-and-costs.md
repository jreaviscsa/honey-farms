# Going live — stack, costs, and what to change

## What the prototype is right now

Plain HTML, CSS and JavaScript. No build step, no framework, no dependencies, no
server. Every page works by opening the file or serving the folder statically.

That's a deliberate choice, not a shortcut:

- **It works offline.** A driver at a loading dock with one bar of signal still has
  the run sheet, the pick list and the build notes.
- **It can't rot.** There's no npm tree to go stale, no framework major version to
  chase. This still runs in five years.
- **Anyone can host it.** Drag the `web/` folder onto any static host.
- **Anyone can change a price.** `assets/js/data.js` is a readable list. No deploy
  pipeline, no database migration.

The two non-trivial pieces are written from scratch for the same reason:

- `assets/js/qr.js` — a QR encoder (ISO/IEC 18004, versions 1–10, EC levels L/M).
  Verified against two independent implementations and decoded with ZXing at four
  print scales. No CDN, so codes generate with no internet.
- `assets/js/route.js` — the delivery optimiser. Time-oriented nearest-neighbour
  construction, then 2-opt and Or-opt improvement, with time windows and dual
  capacity limits (bins *and* pounds).

Run `node test/qr-verify.js` and `node test/route-stress.js` to re-check both.

## The one thing that must change before real use

**Data lives in `localStorage`** — the browser's own storage. That means it's
per-device and per-browser. The driver's phone and the office laptop do **not** see
the same orders.

That is fine for review and for a single-person trial. It is not fine for a season.

Everything that touches storage goes through `assets/js/store.js` on purpose. It is
the only file that has to change.

---

## Recommended path to a real backend

### Option A — Airtable (what I'd pick)

**Why:** the family gets a spreadsheet-like interface they can edit directly on a
phone, plus a real API. Non-technical people can fix a wrong order without calling
anyone. Forms, views and automations come free.

- Cost: free tier is genuinely usable (1,000 records/base); Team is ~$20/user/month.
- Work: rewrite `store.js` against the Airtable REST API — roughly a day.
- Tables: `Accounts`, `Products`, `Kits`, `Orders`, `OrderLines`, `Deliveries`.

**Caveat:** an API key can't live in client-side JavaScript. You need a thin proxy —
a Cloudflare Worker or Netlify Function, ~30 lines — to hold the key.

### Option B — Supabase

Postgres with a REST API and row-level security. More capable, more setup, and it
gives you real auth if you ever want customer logins. Free tier is generous.
Pick this if the ambition is a genuine multi-user product.

### Option C — Google Sheets

Cheapest and most familiar. Workable via Apps Script. Gets slow and fragile past a
few thousand rows. Fine for one season as a stopgap; don't build on it long-term.

---

## Hosting

| Host | Cost | Notes |
|---|---|---|
| **Cloudflare Pages** | Free | Fast, free SSL, and Workers for the API proxy. My pick. |
| Netlify | Free tier | Easiest drag-and-drop; Functions for the proxy. |
| GitHub Pages | Free | Fine for the static site; no serverless functions. |

Domain: ~$12–15/year.

## Realistic annual running cost

| Item | Cost |
|---|---|
| Domain | $15/yr |
| Hosting | $0 |
| Airtable | $0–240/yr |
| SMS (Twilio, ~2,000 msgs) | ~$20/season |
| Claude API, if the chatbot is upgraded | a few dollars/season |
| **Total** | **roughly $35–300/year** |

For comparison, commercial DSD platforms start in the hundreds of dollars *per month*
and are built for fleets of dozens of trucks.

---

## Things to fix before a real season

Ordered by how much they'd hurt.

1. **Shared data** (above). Without it, two people can't use the system at once.
2. **Real receiving windows and contacts.** Store *locations* are now real (Haggen,
   geocoded). Dock hours, produce leads, phone numbers and unload times are still
   invented, and they drive every ETA the planner produces. Get these from the buyer.
   Also replace the Skagit origin with the actual field coordinates.
3. **Real prices.** Everything in `data.js` is anchored to published 2025 benchmarks,
   not Honey Farms' costs. Nobody should quote from it as-is.
4. **Photo upload.** Proof-of-delivery photos currently stay in the browser. They need
   to upload and attach to the order — Cloudflare R2 or Supabase Storage.
5. **The SMS bridge.** "Truck has left" and "here's your display" texts are the
   highest-value integration. Twilio, triggered from the driver flow. Get written
   opt-in first (TCPA).
6. **Set the QR base URL.** Codes printed against a placeholder domain won't work.
   Set it once on the QR toolkit page.
7. **Authentication.** Right now anyone with the link sees the dispatch board. A
   shared password or a simple magic-link is enough at this scale.

## Things deliberately left out

- **A real map with tiles.** Needs an API key and a billing account. The inline SVG
  map answers the only question anyone asks at 5am — "does this order look sane?" —
  and the "Open in Maps" button hands off to Google for actual turn-by-turn.
- **Live traffic routing.** The optimiser uses straight-line distance × 1.25 and a
  32 mph average.

  **This assumption is weaker here than I first thought.** The real territory runs
  ~120 miles from Sumas to Snohomish, and two stops break the straight-line model
  outright: **Oak Harbor** is on Whidbey Island (the drive goes the long way round
  via Deception Pass, or waits for a ferry), and the I-5 corridor moves nothing like
  32 mph through Everett at 8am. Comparative answers — *is Skagit cheaper than Sumas
  for this run?* — stay reliable, because both options carry the same error. Absolute
  ETAs will drift.

  Swapping in a real distance matrix is one function, `makeMatrix` in `route.js`.
  Given the island and the freeway, I'd now do this in Phase 2 rather than "if the
  territory ever spreads out." A free OSRM instance or the Google Distance Matrix
  API both work; the shape of the code doesn't change.
- **Accounting integration.** QuickBooks/Xero sync is a real need eventually, but it's
  a distraction until the delivery side is solid.
- **Customer logins.** The QR-prefilled order form does the same job with none of the
  password-reset support burden.
