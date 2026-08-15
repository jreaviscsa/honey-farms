# How this business actually works — research notes

Everything below is from published sources (linked at the bottom) plus what they
imply for Honey Farms specifically. Where I'm inferring rather than citing, I say so.

---

## 1. The season is brutally short, and that's the whole problem

The main shipping window for pumpkins runs **late September to Halloween** — a few
weeks. Retailers set displays in that window and demand collapses on November 1st.
Everything about how this business should be run follows from that one fact:

- There is no time to fix a bad process mid-season. Whatever the system is on
  September 15th is the system until November.
- A missed receiving window isn't a rescheduled delivery, it's a lost sale — the
  store's floor space is already committed to something else by the next morning.
- Mistakes compound. One truck sent to the wrong dock at 6am cascades through
  every stop behind it.

**Implication:** the highest-value automation isn't clever, it's *boring reliability*.
Get the order right, get to the dock on time, prove it happened. That's the product.

## 2. Pumpkins are heavy, perishable, and sold by the bin

Published wholesale benchmarks for 2025:

| Type | Typical wholesale |
|---|---|
| Carving bins | ~$157–185 / bin |
| Pie / sugar pumpkin bins | ~$212–320 / bin |
| Heirloom & specialty bins | ~$235–350 / bin |

Pack conventions that matter operationally:

- Bins sit on a standard **40″ × 48″ pallet**. Jack-o-lantern bins are **36″ tall**;
  pie and specialty bins are **24″**.
- Counts run roughly 25–35 XL, 35–45 large, 50–60 medium per 36″ bin; ~300 pie
  pumpkins per 24″ bin; 800–1,000 minis per bin.
- Storage life is about **90 days post-harvest** at 50–60°F with ventilation.
  Field-drying after harvest materially reduces decay.

**The number that bites first is weight, not volume.** A 26 ft box truck runs out of
*pounds* long before it runs out of floor. That's why the route planner in this
project checks both, and says which limit it hit — I got that wrong in the first
version and the warning was useless.

## 3. What a grocery buyer actually requires

From the extension-service and buyer-facing guides:

- **Liability insurance**, typically $1M+, with the retailer named as *additionally
  insured*. Some ask for a waiver of subrogation.
- **GAP/GHP certification** — increasingly required by chains and distributors,
  usually *not* by independents, restaurants or farm stands. Ask each buyer rather
  than certifying speculatively; audits cost real money.
- **UPC/PLU** — mid-size and large chains generally require it; independents and
  co-ops often won't for loose produce.
- **Payment on a 15–30 day cycle.**
- A **one-page sell sheet**: product, pack format, wholesale price, shelf life,
  volume capacity, lead time, local story, contact.

Common failure modes they call out — worth reading as a checklist of what *not*
to do: inconsistent quality between batches, packaging that doesn't survive
transit, overpromising volume you can't sustain, and poor follow-up after the
first conversation.

**Implication:** most of this is paperwork Honey Farms either has or can get. The
sell sheet in `web/print/sell-sheet.html` covers the buyer-facing half.

## 4. Merchandising is where the money actually is

This is the most useful thing I found, and it's what the family is already good at.
From produce-industry merchandising guidance:

- Build **big and outdoors** where possible — hay bales, corn stalks, expanded variety.
- **Multiple locations beat one big pile.** Not just the produce department: under
  cases, on top of cases, in wide aisles, a satellite display by the Halloween
  candy, and **minis at the registers**.
- Stock a **spread of colour** — orange, white, tan, blue — plus warty and heirloom
  varieties (Peanut, Jarrahdale, Fairytale, Knucklehead).
- **Bundle adjacencies**: cider, caramel dip, mums, carving kits, autumn florals.
- **Sign the varieties.** Provide variety charts, PLU communication for staff, and
  recipes. Clarify culinary vs decorative — shoppers genuinely don't know.
- Events pull traffic: guess-the-weight, paint-a-pumpkin, costume days.

**The strategic read:** Honey Farms already builds attractive displays and treats it
as a courtesy. The research says the display *is* the sales driver. Turning it into
five named, priced, photographed kits does four things at once —

1. gives a buyer something concrete to say yes to over the phone,
2. makes the load list deterministic (a kit = a fixed bill of materials),
3. lets a new seasonal helper build one without supervision,
4. justifies a price premium that pure product can't.

That's why display kits are the centre of the prototype rather than an add-on.

## 5. Direct Store Delivery is a solved problem — at enterprise scale

DSD software (the category Honey Farms is in) converges on the same feature set:
route planning and scheduling, real-time order and vehicle tracking, **electronic
proof of delivery**, shipping notifications, analytics.

The commercial products are built for beverage and snack distributors with dozens of
trucks. At Honey Farms' scale the *practices* transfer even though the software
doesn't — which is what this prototype implements directly.

## 6. What's worth stealing from Amazon

Their delivery model, stripped to what applies here:

- **Route density.** Amazon's routing (and its CONDOR system) optimises which stops
  group together *before* anything leaves the building. The equivalent here: don't
  let a customer pick an arbitrary delivery day. Steer each account toward the day
  the truck is already in their part of town. One clustered day beats three scattered ones.
- **Photo on delivery.** Amazon photographs 70–80% of deliveries. It kills disputes
  and it's proof of work. For Honey Farms the photo is *better than proof* — it's the
  display itself, which doubles as marketing, a build record, and next year's catalogue.
- **One device, one flow.** Drivers use a single app ("Rabbit") that tells them the
  stop order and confirms the load. Not a clipboard plus a phone plus a text thread.
- **Re-sequencing is normal.** The route is re-evaluated against traffic and
  conditions rather than fixed the week before.

What *doesn't* transfer: Amazon's scale economics, gig-driver pools, and its tolerance
for a missed delivery. A grocery receiving window is harder than a front porch.

## 7. Ordering and re-ordering

- SMS gets ~98% open rates vs 15–25% for email, and B2B re-order-by-text is an
  established pattern. It requires **explicit opt-in** (TCPA) — get it in writing on
  the first order.
- The strongest re-order mechanic in the research is proactive: *tell the customer
  they're running low* rather than waiting to be asked.
- Retail-side, seasonal inventory "arrives early, ramps fast, peaks sharply, then
  either sells through or becomes a markdown problem." A supplier who helps a buyer
  avoid the markdown end of that curve is a supplier they keep.

**Implication:** the re-order QR card on the display is the single cheapest
automation here. It converts "I should call Honey Farms sometime" into a 30-second
scan at the moment the buyer is standing in front of a thinning display.

---

## Sources

- [How to Sell to Grocery Stores: A Farmer's Complete Guide — Local Line](https://www.localline.co/blog/how-to-sell-farm-products-to-grocery-stores-and-supermarkets)
- [Tips for Selling to Grocery Stores — ATTRA / NCAT](https://attra.ncat.org/publication/tips-for-selling-to-grocery-stores/)
- [Good Agricultural Practices audit program — National Sustainable Agriculture Coalition](https://sustainableagriculture.net/publications/grassrootsguide/food-safety/good-agricultural-practices-and-good-handling-practices-audit-verification-program/)
- [Tips to Boost Fall Sales with Pumpkin and Ornamentals Merchandising — Four Seasons Produce](https://www.fsproduce.com/tips-to-boost-fall-sales-with-pumpkin-and-ornamentals-merchandising/)
- [Carving Out a Living: America's Pumpkin Market — American Farm Bureau Federation](https://www.fb.org/market-intel/carving-out-a-living-celebrating-americas-pumpkin-market)
- [Cotton Hills Farm 2025 wholesale pumpkin price list (PDF)](https://www.cottonhillsfarm.com/uploads/1/4/2/1/14213464/2025_pumpkin_price_list_.pdf)
- [Pumpkin logistics and shipping — DTS](https://www.dtsone.com/pumpkin-logistics-how-to-ship-pumpkins/)
- [Small Biz Strategies with Direct Store Delivery Software — Track-POD](https://www.track-pod.com/blog/direct-store-delivery-software/)
- [How Amazon Manages its Delivery Routes — Manufacturing & Logistics IT](https://www.logisticsit.com/articles/2020/12/29/how-amazon-manages-its-delivery-routes-(and-how-to-copy-them))
- [The science behind grouping package deliveries — Amazon Science](https://www.amazon.science/latest-news/the-science-behind-grouping-amazon-package-deliveries)
- [Amazon "Photo on Delivery" program — Industrial Distribution](https://www.inddist.com/logistics/blog/13775646/amazon-adds-photo-on-delivery-program)
- [Harvest bin tagging for traceability — Croptracker](https://www.croptracker.com/blog/harvest-bin-tagging-for-traceability.html)
- [Seasonal inventory management — PICS](https://picsinv.com/seasonal-inventory-management/)
- [B2B SMS marketing best practices — Kixie](https://www.kixie.com/sales-blog/b2b-sms-marketing-campaign-best-practices/)
- [How many pallets fit in a 53-foot trailer — ATS](https://www.atsinc.com/blog/how-many-pallets-fit-in-trailer-explained)
