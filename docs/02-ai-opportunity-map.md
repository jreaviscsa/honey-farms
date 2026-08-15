# Where AI actually helps — and where it doesn't

The brief asked for "the best ways to use AI." The honest answer is that **most of the
wins in this business are automation, not intelligence** — and it's worth being clear
about which is which, because they have very different costs and failure modes.

A useful test: *if this gets the answer wrong, who finds out and when?* Anything where
a wrong answer reaches a customer unsupervised needs to be deterministic. Anything
where a human reviews the output before it matters is safe for a model.

---

## The ranking

Ordered by (value ÷ effort). The first four are the ones I'd do.

| # | What | Is it AI? | Effort | Why it's worth it |
|---|---|---|---|---|
| 1 | **Re-order QR on the display** | No | Hours | Converts "I should call them" into a 30-second scan. Cheapest win here by a distance. |
| 2 | **Named display kits** | No | Days | Fixed bill of materials → deterministic load list, trainable crew, premium pricing. |
| 3 | **Route optimisation** | Algorithm | Built | Real miles and minutes saved every single delivery day. |
| 4 | **Photo proof of delivery** | No | Hours | Kills disputes, proves the build, becomes marketing and next year's catalogue. |
| 5 | **Demand nudges** ("you're running low") | Light ML / simple stats | Days | Proactive re-order beats reactive. Start with arithmetic, not a model. |
| 6 | **Customer assistant / chatbot** | Yes | Days | Handles after-hours FAQ. Modest value, real risk if it invents a price. |
| 7 | **Photo → display quality check** | Yes (vision) | Weeks | Genuinely novel, but a solution looking for a problem in year one. |
| 8 | **Yield / harvest forecasting** | Yes | Months | Needs years of data Honey Farms doesn't have yet. Not now. |

---

## 1–4: build these first, and none of them need a model

These are in the prototype already. Worth stating plainly: **the four highest-value
things in this project contain no AI at all.** Route optimisation is a 1960s heuristic.
QR codes are 1994. Proof-of-delivery photos are a camera and a text message.

That's not a disappointing answer, it's a cheap one. They work offline, cost nothing
per use, never hallucinate, and don't need anyone to review their output.

## 5. Demand nudges — start with arithmetic

The valuable message is *"your display is going to be thin by Friday — want a top-up
on Thursday's run?"*

You do **not** need machine learning for this in year one. You need:

```
days_of_cover = pieces_delivered / average_pieces_sold_per_day
```

...and `average_pieces_sold_per_day` can start as a per-account constant that the
family adjusts by feel. That captures most of the value. After two or three seasons
of delivery history, a real model can improve on it — published work puts AI
forecasting error reduction around 50% vs conventional methods, but that's *relative*
to having a forecast at all.

**Recommendation:** ship the arithmetic version this season. Log the data properly so a
model is possible in 2028.

## 6. The chatbot — useful, but constrain it hard

`web/assets/js/chat.js` is currently **not** a language model. It's an intent matcher
over the same catalogue the rest of the site uses. That's deliberate:

- It cannot invent a price, a variety, or a delivery date.
- It costs nothing per message and works with no internet.
- Every answer traces to a line in `data.js`.

A produce buyer asking "what's a bin of pie pumpkins?" at 9pm needs the *right*
number. A confidently wrong one is worse than no answer at all.

**The upgrade path, when they want it:** keep the widget, hand the question to Claude,
and give the model the catalogue in its prompt plus these lookups as *tools* —
`get_price(sku)`, `get_kit(id)`, `get_order_status(id)`, `request_callback(phone)`.
The model phrases freely; the numbers still come from `data.js`. Rough shape:

```js
// Server-side. The API key must never reach the browser.
const res = await anthropic.messages.create({
  model: "claude-sonnet-5",
  max_tokens: 512,
  system: `You are the Honey Farms wholesale assistant. Honey Farms sells pumpkins,
heirlooms and fall ornamentals to grocery produce departments, and builds the
in-store display on delivery.

Rules you must not break:
- Never state a price, pack size or delivery date that did not come from a tool result.
- If a tool has no answer, say you don't know and offer the farm's phone number.
- Never promise a delivery slot. Only the family confirms slots.
- Keep replies under 80 words. These people are standing in a store.`,
  tools: [getPrice, getKit, getOrderStatus, requestCallback],
  messages
});
```

Cost is negligible at this volume — a few dollars a season. See the `claude-api`
reference for current model IDs and pricing before wiring it up.

**What the chatbot should never do:** confirm a delivery slot, quote a custom price,
or promise availability. Those are commitments, and commitments need a human.

## 7. Photo → display quality check

Once there are a few hundred proof-of-delivery photos, a vision model could flag
"this display looks thin" or "no vertical element." Genuinely interesting, and the
data collection starts for free with #4.

**But**: in year one, the person who took the photo was standing in front of the
display. They already know. Revisit in 2028 when nobody remembers what a good
Harvest Wall looks like and there are twelve seasonal helpers.

## 8. Yield forecasting — not yet

Requires multi-season yield, weather and variety data Honey Farms doesn't have in
structured form. The prerequisite is logging harvest data by field and variety, which
the bin/lot tags in the QR toolkit start doing. Ask again in three years.

---

## Two AI uses that are quietly valuable right now

Neither is a feature in the app; both are the family using a chat assistant directly.

**Writing the buyer outreach.** The research is blunt that most farms lose accounts on
follow-up, not on product. Drafting a first-approach email, a seasonal check-in, and a
"here's what we're planting next year, what do you want?" note is a genuinely good use
of a model — a human reads every one before it sends.

**Reading the season back.** At the end of November, feeding the season's order history
in and asking "which accounts grew, which shrank, and what should we ask them about?"
is the kind of analysis that otherwise never happens because everyone's exhausted.

---

## What I'd tell the family in one sentence

Do the four boring things first — the QR card, the named kits, the route plan and the
delivery photo — because they pay for themselves this season and none of them can be
wrong in an interesting way; treat the chatbot as a nice-to-have that must never be
allowed to quote a price it made up.
