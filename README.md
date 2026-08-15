# Honey Farms — first pass

A working prototype of a phone-first ordering, delivery and marketing system for a
seasonal wholesale pumpkin business, plus the research behind it.

Built to be reviewed, argued with, and mostly thrown away. The parts worth keeping are
marked.

---

## Three ways to show someone

**1. The artifact links** — private to your account until you turn on sharing.
Open one on a machine where you're signed in, use the **Share** control on the page,
then send the resulting link. Without that step other devices get "page not found".

| | |
|---|---|
| **Prototype** | https://claude.ai/code/artifact/d2a35034-108f-4710-b0c0-b2fb422abb54 |
| **Review doc** | https://claude.ai/code/artifact/71c5e0fb-675a-46dc-8788-0a82e7d01a69 |

**2. Two self-contained files in this folder** — AirDrop, email or message them.
They open in any browser with no account, no wifi and no setup. This is the path to
hand to family who don't use Claude.

| File | Size | |
|---|---|---|
| `HoneyFarms-Prototype.html` | 3.2 MB | the clickable site |
| `HoneyFarms-Review.html` | 25 KB | the reading material |

**3. Locally** — `cd web && python3 -m http.server 8080`, then open
`http://<your-ip>:8080/` from any phone on the same wifi.

The prototype is the whole multi-page site bundled into one self-contained page
(hash routing, every asset inlined). Rebuild it after any change with:

```bash
python3 build-bundle.py     # writes dist-single-page.html
```

Then re-publish that file to the same artifact URL.

---

## Start here

```bash
cd web
python3 -m http.server 8080
```

Then open **http://localhost:8080/** on a laptop, or on a phone using the laptop's
local IP — most of this is designed for a phone and looks better on one.

> It also works by just double-clicking `web/index.html`, though a couple of QR
> payloads read better when served over http.

### A five-minute tour

| Open | To see |
|---|---|
| `index.html` | The customer-facing pitch. Tap the 💬 button bottom-right. |
| `displays.html` | **The important idea** — display kits as a priced product. |
| `order.html?src=card&store=A-101&kit=harvest-wall&q=BIN-JACK-LG:7,BU-MINI:3` | What a produce manager sees after scanning a re-order card. |
| `dispatch.html` | The office view of a delivery day. |
| `stores.html` | **The store list** — 30 stores, searchable, tap to call or map. |
| `route.html` | The optimiser. Switch **Load at** between Sumas and Skagit — on a southern run it finds 91 miles. Note the **crew day** card. |
| `driver.html` | The driver's day. Open a stop, mark it delivered. |
| `qr.html` | Generates every code — re-order cards, bin tags, stop codes. |
| `print/sell-sheet.html` | One-page buyer sell sheet. Print preview it. |
| `print/display-cards.html` | Cut-out cards for the display. |

Everything saves to your browser. To wipe it, run `HF.store.reset()` in the console.

---

## The argument, in three sentences

1. **The display is the product.** Honey Farms already builds beautiful displays and
   treats it as a favour; the merchandising research says it's the actual sales
   driver. Naming, pricing and photographing five kits turns a courtesy into a
   sellable service and makes the load list deterministic.
2. **The season is four weeks long**, so the valuable automation is boring
   reliability — right order, right dock, on time, proven — not cleverness.
3. **Most of the wins aren't AI**, and that's good news, because the ones that matter
   work offline and cost nothing per use.

The full reasoning is in `docs/`.

---

## What's here

```
docs/
  00-review-summary.html     the one-page review doc (open in a browser)
  01-business-research.md    industry research + sources
  02-ai-opportunity-map.md   where AI helps, ranked; where it doesn't
  03-season-playbook.md      week-by-week operating calendar
  04-tech-stack-and-costs.md going live, costs, what must change
  05-roadmap.md              phased plan + honest risks
web/
  index / catalog / displays        customer-facing
  stores                            the store list (Stores tab)
  order                             wholesale ordering, QR-prefillable
  dispatch / route / driver / qr    internal ops
  print/                            sell sheet + cut-out cards
  assets/js/data.js                 ⚠ ALL SAMPLE DATA — edit here
  assets/js/qr.js                   QR encoder, written from scratch
  assets/js/route.js                delivery optimiser
  assets/js/store.js                the only file that touches storage
test/
  qr-verify.js       node test/qr-verify.js
  route-stress.js    node test/route-stress.js
  route-scenario.js  node test/route-scenario.js
```

---

## Read this before quoting anything

Updated 2026-08-15 with real geography. What is now **real**:

- **Origins.** Sumas (520 Garfield St — the stand, the owner's home, the specialty
  patch), the Skagit contract fields, and Ferndale where the crew lives.
- **Accounts.** Actual Haggen store locations across Western Washington, geocoded
  from Haggen's own store locator.

What is still **invented**, and must be replaced before anyone acts on it:

- **Every price.** Anchored to published 2025 wholesale benchmarks, not Honey Farms'
  costs or margins.
- **Every receiving window, contact, phone number, unload time and order volume.**
  I have no way to know Haggen's real dock hours or produce leads. These drive every
  ETA the route planner produces.
- **The Skagit origin** is Mount Vernon town centre standing in for the real fields.
- **Photos** are real now — 21 of the family's own Instagram shots, in
  `web/assets/img/farm/` (originals in `originals/`). They're screenshots at
  ~568px, which is fine on screen but soft for print; the Meta export would give
  full-resolution versions of the same pictures.

Nothing here should reach a customer until those are replaced.

---

## The two non-trivial pieces

Both written from scratch so the tools work with no internet, no API key and no
dependency that can rot.

**`assets/js/qr.js`** — QR encoder (ISO/IEC 18004, versions 1–10, EC levels L/M).
Verified byte-for-byte against two independent implementations across all versions,
and every code decoded with ZXing at four print scales, plus decoded straight off the
rendered pages. `node test/qr-verify.js`

**`assets/js/route.js`** — vehicle routing with time windows and dual capacity
limits. It reports the door-to-door day including the drive from Ferndale to the
loading point, and compares loading at Sumas vs Skagit — that comparison is the
part worth having, and on a southern run it's worth ~90 miles. It does not warn or
editorialise about day length; the family has run this for years. Time-oriented nearest-neighbour construction, then 2-opt and Or-opt
improvement scored on drive time plus a heavy lateness penalty. Stress-tested over
300 randomised scenarios for stop conservation, capacity and time-order.
`node test/route-stress.js`

---

## Known limitations

- **Data is per-browser.** The driver's phone and the office laptop don't share
  orders. This is the first thing to fix — see `docs/04`.
- **Photos stay in the browser.** Proof-of-delivery images aren't uploaded anywhere.
- **No authentication.** Anyone with the link can see the dispatch board.
- **No live traffic.** Route times are a plan, not a promise.
- **No winter squash in the catalogue.** Their own Instagram bio leads with
  "pumpkins, squash and gourds" and the catalogue has thirteen SKUs, none of them
  squash. A real gap, not a styling choice.
- **The assistant is not a language model.** It's an intent matcher over the
  catalogue, so it can't invent a price. `docs/02` has the upgrade path.

---

## If you only do one thing

Name and price the display kits, photograph them, and print the re-order cards.
That's `docs/05` Phase 1, it needs none of this software, and it's where the money is.
