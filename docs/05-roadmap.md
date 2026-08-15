# Roadmap

Four phases. Phase 1 is worth doing even if the family never touches the software.

---

## Phase 0 — this prototype (done)

What exists now, working end to end:

- Marketing site, catalogue, and five named display kits
- Mobile order form with QR pre-fill from a scanned card
- Dispatch board with day view, status flow and season roll-up
- Route optimiser with receiving windows and truck capacity
- Driver run sheet with pick list, build notes and photo proof of delivery
- QR toolkit for re-order cards, bin/lot tags, stop codes and shopper cards
- Printable one-page sell sheet and cut-out display cards
- Rule-based customer assistant

**What it's for:** deciding what's worth building for real. It is not a season-ready
system — see `04-tech-stack-and-costs.md` for the gap.

---

## Phase 1 — the paper version (do this regardless)

**Timeline: a few weeks. Cost: printing.**

None of this needs software to work, and all of it pays off immediately:

1. **Name and price the display kits.** Photograph each one this season. This is the
   highest-leverage change in the whole plan and it's a conversation, not a codebase.
2. **Print the sell sheet.** One page, on a desk, at every prospect.
3. **Print re-order cards** and leave one on every display.
4. **Photograph every build**, even on a phone, even into a shared album.
5. **Ask every account which delivery day suits them**, then cluster by geography.

If the family did only Phase 1 and ignored the rest, they'd still be ahead.

---

## Phase 2 — make it real software

**Timeline: 2–3 weeks of work. Target: live before September.**

1. Replace `store.js` with an Airtable-backed version (~1 day).
2. Load real accounts, addresses, coordinates and prices.
3. Deploy to Cloudflare Pages on the real domain.
4. Add a password or magic-link gate on the ops pages.
5. Wire photo upload so proof of delivery leaves the phone.
6. Set the QR base URL and print the real cards.
7. **Do one practice delivery** with the whole flow before the season starts.

**Success test:** one full delivery day run entirely from the phone, with no paper and
no phone calls to the office.

---

## Phase 3 — the automations that need real data

**Timeline: during and after the first real season.**

1. **SMS notifications** — "truck has left" and "your display is built, here's the
   photo." Highest customer-visible value of anything here. Needs written opt-in.
2. **Low-stock nudges** — start with `pieces ÷ daily rate`, not a model.
3. **Season debrief reporting** — which accounts grew, which kits sold, where time went.
4. **Bin/lot traceability** — the QR tags already encode it; make the scan resolve to a
   real record.

---

## Phase 4 — only if the business grows into it

Everything here is speculative and should be re-justified before starting.

- Demand forecasting from three seasons of history
- Vision check on display photos
- Claude-backed assistant with tool access to the catalogue
- Multi-truck, multi-driver dispatch
- Customer-facing order portal with logins
- Accounting integration

---

## The constraint that outranks everything else

The family does the deliveries themselves, around full-time jobs, driving from
Ferndale. That makes **family hours the scarce resource**, not truck capacity or
even money. Measured door to door from Ferndale:

| Run | Crew day |
|---|---|
| Whatcom only | ~2h50 |
| Whatcom + Skagit | ~5h30 |
| Skagit + Everett | ~6h45 |
| Seattle, 5 stops | **10h30–11h35** |

Two things follow:

1. **Seattle is a whole Saturday, not a delivery.** It is only worth it dense — five
   good stops, not two. The Ballard/Shoreline/Queen Anne cluster is what makes it
   pay; a single Seattle account almost certainly does not.
2. **Whatcom and Skagit runs are cheap and repeatable.** Build density there first.
   Four Bellingham stores plus two co-ops is a three-hour morning.

Weekend delivery is the right instinct, but it needs confirming from the other side:
**do these stores take produce deliveries on Saturday or Sunday, and into what
window?** Some independents and co-ops will; some chains will not. That single
question decides whether the weekend plan works at all, and it costs one phone call
per account to find out.

## Honest risks

| Risk | Why it matters | What to do |
|---|---|---|
| **Nobody uses it in October** | The season is too busy to learn new software. | Practice in September. If it isn't faster than the current way by week one, stop using it. |
| **Data lives on one phone** | Two people can't work at once. | Phase 2, before anything else. |
| **Display kits reduce flexibility** | Part of the current charm is that every display is bespoke. | Kits are a starting point, not a cage. Keep "build my own." |
| **QR codes go unscanned** | Buyers may just keep calling. | That's fine — the phone still works. The card costs pennies. |
| **The prices here are wrong** | They're published benchmarks, not Honey Farms' costs. | Replace before anyone quotes from them. |
| **Route times drift from reality** | No live traffic. | They're a plan, not a promise. Compare to actuals after week one and adjust the average speed. |

---

## The one-paragraph version

Name and price the display kits, print the sell sheet and the re-order cards, and
photograph every build — that's Phase 1 and it needs no software. Then spend two or
three weeks before September putting real data behind this prototype and deploying it,
so the family runs one delivery day entirely from a phone. Everything after that —
texts, nudges, forecasting, AI — should wait until there's a season of real data to
justify it.
