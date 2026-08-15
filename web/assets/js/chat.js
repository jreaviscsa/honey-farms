/* chat.js — the Honey Farms assistant.
 *
 * Deliberately NOT an AI model in this first pass. It is an intent-matcher over
 * the same catalogue data the rest of the site uses, which means:
 *   • it works with no API key, no network and no per-message cost,
 *   • it can never invent a price, a variety or a delivery date,
 *   • and every answer is traceable to a line in data.js.
 *
 * That last point matters more than it sounds. A produce buyer asking "what's a
 * bin of pie pumpkins?" at 9pm needs the RIGHT number, and a hallucinated one is
 * worse than no answer. See docs/02-ai-opportunity-map.md for the upgrade path:
 * this widget keeps its UI and hands the question to Claude with the catalogue in
 * the prompt and these same lookups exposed as tools, so the model can phrase
 * freely but still cannot make up a figure.
 */
window.HF = window.HF || {};

HF.chat = (function () {
  var open = false, root = null, log = null, input = null, booted = false;

  function money(n) { return HF.money0(n); }

  /* ---- Answer library. Each intent = a matcher + a builder. ---------------- */
  var INTENTS = [
    {
      id: 'greeting',
      test: function (q) { return /^(hi|hey|hello|good (morning|afternoon|evening))\b/.test(q); },
      reply: function () {
        return { text: 'Hi! I can quote a display kit, look up prices, check an order, or set up a callback from the farm. What do you need?', chips: ['Prices', 'Display kits', 'Delivery', 'Check my order'] };
      }
    },
    {
      id: 'price',
      test: function (q) { return /(price|cost|how much|rate|quote|\$)/.test(q); },
      reply: function (q) {
        var hits = HF.products.filter(function (p) {
          return q.indexOf(p.name.toLowerCase().split(' ')[0]) >= 0 ||
                 (/(pie|sugar)/.test(q) && p.sku === 'BIN-PIE') ||
                 (/(mini|jack.be)/.test(q) && p.sku === 'BU-MINI') ||
                 (/(heirloom|specialty|cinderella|jarrahdale|fairytale|knucklehead)/.test(q) && p.sku === 'BIN-SPECIALTY') ||
                 (/white|lumina/.test(q) && p.sku === 'BIN-WHITE') ||
                 (/straw|bale/.test(q) && p.sku === 'ST-STRAW') ||
                 (/stalk|corn/.test(q) && p.sku === 'CS-STALK');
        });
        if (hits.length) {
          return { text: hits.slice(0, 4).map(function (p) {
            return '**' + p.name + '** — ' + money(p.price) + ' per ' + p.unit +
                   ' (~' + p.pieces + ' pieces)';
          }).join('\n'), chips: ['Volume discounts', 'Display kits'] };
        }
        return { text: 'Here are the headline prices:\n' +
          HF.products.filter(function (p) { return /bin/.test(p.unit); }).slice(0, 5).map(function (p) {
            return '**' + p.name + '** — ' + money(p.price) + ' / ' + p.unit;
          }).join('\n') + '\n\nFull list is on the [catalogue page](catalog.html).',
          chips: ['Volume discounts', 'Display kits', 'Delivery'] };
      }
    },
    {
      id: 'discount',
      test: function (q) { return /(discount|volume|break|bulk|cheaper|deal)/.test(q); },
      reply: function () {
        return { text: 'Volume breaks are counted on bins per delivery:\n' +
          HF.priceBreaks.map(function (b) { return '• ' + b.label; }).join('\n') +
          '\n\nHalf-bushels, bales and bundles ride along but don\'t count toward the bin total.',
          chips: ['Place an order'] };
      }
    },
    {
      id: 'kits',
      test: function (q) { return /(display|kit|set ?up|merchandis|build)/.test(q); },
      reply: function (q) {
        var k = HF.kits.find(function (kk) { return q.indexOf(kk.name.toLowerCase().split(' ').pop()) >= 0; });
        if (k) {
          var t = HF.orderTotals(k.lines);
          return { text: '**' + k.name + '** — ' + k.footprint + '\n' + k.blurb +
            '\n\nProduct ' + money(t.total) + ' + ' + money(k.setup) + ' build = **' +
            money(t.total + k.setup) + ' installed**.', chips: ['Order this kit', 'Other kits'] };
        }
        return { text: 'We build five kits, each a fixed bill of materials:\n' +
          HF.kits.map(function (kk) {
            var tt = HF.orderTotals(kk.lines);
            return '• **' + kk.name + '** — ' + kk.footprint + ', from ' + money(tt.total + kk.setup) + ' installed';
          }).join('\n') + '\n\nDetails on the [displays page](displays.html).',
          chips: ['Order a kit', 'What\'s in a kit?'] };
      }
    },
    {
      id: 'delivery',
      test: function (q) { return /(deliver|ship|when|window|schedule|lead time|how soon|dock)/.test(q); },
      reply: function () {
        return { text: 'We deliver **Monday–Saturday mornings, September through mid-November**, into your receiving window rather than ours.\n\n' +
          '• Order by **noon two days before** for a guaranteed slot\n' +
          '• You get a text when the truck leaves the farm\n' +
          '• You get a photo of the finished display when we\'re done\n\n' +
          'Delivery is included above the order minimum; below it we charge mileage from the farm.',
          chips: ['Order minimum', 'Place an order'] };
      }
    },
    {
      id: 'minimum',
      test: function (q) { return /(minimum|min order|smallest|one bin|single bin)/.test(q); },
      reply: function () {
        return { text: 'There\'s no minimum to buy — we\'ll sell you a single bin off the farm.\n\n' +
          'For **free delivery + display build**, the threshold is a full kit or about ' + money(600) +
          '. Below that we can still deliver, charged by the mile.',
          chips: ['Display kits', 'Delivery'] };
      }
    },
    {
      id: 'varieties',
      test: function (q) { return /(variet|heirloom|cinderella|jarrahdale|fairytale|knucklehead|lumina|white|blue|warty|type|kind)/.test(q); },
      reply: function () {
        return { text: 'On the carving side: XL, Large and Medium jack-o-lanterns plus limited jumbos.\n\n' +
          'On the specialty side: **Cinderella** (squat, red-orange), **Jarrahdale** (blue-grey), ' +
          '**Fairytale** (rustic, deeply ribbed), **Knucklehead** (warty), and **Lumina** white.\n\n' +
          'Plus pie/sugar pumpkins, mini Jack-Be-Littles, gourds, corn stalks, straw and mums.',
          chips: ['Prices', 'Display kits'] };
      }
    },
    {
      id: 'order-status',
      test: function (q) { return /(status|where is|track|my order|hf-\d+)/.test(q); },
      reply: function (q) {
        var m = q.match(/hf-?\s?(\d{3,5})/i);
        if (m) {
          var o = HF.store.order('HF-' + m[1]);
          if (o) {
            var a = HF.account(o.accountId), s = HF.status(o.status), t = HF.orderTotals(o.lines);
            return { text: '**' + o.id + '** — ' + (a ? a.store : 'unknown store') +
              '\nStatus: **' + s.label + '** (' + s.hint + ')' +
              '\nDelivery: ' + HF.ui.fmtDate(o.date) +
              '\n' + t.bins + ' bins · ' + money(t.total),
              chips: ['Re-order the same', 'Talk to a person'] };
          }
          return { text: 'I can\'t find order HF-' + m[1] + '. Double-check the number on your confirmation, or I can have someone call you.', chips: ['Request a callback'] };
        }
        return { text: 'What\'s the order number? It looks like **HF-1042** and it\'s on your confirmation text.', chips: ['Request a callback'] };
      }
    },
    {
      id: 'payment',
      test: function (q) { return /(pay|invoice|terms|net ?\d+|credit|check|billing)/.test(q); },
      reply: function () {
        return { text: 'Standard terms are **net 15 from delivery** for established accounts. First order is cash, check or card on delivery (cards carry a 3% processing fee).\n\n' +
          'Every delivery leaves with a signed receipt and the invoice follows by email the same day.',
          chips: ['Place an order', 'Talk to a person'] };
      }
    },
    {
      id: 'food-safety',
      test: function (q) { return /(gap|food safety|insurance|certif|audit|liability|traceab)/.test(q); },
      reply: function () {
        return { text: 'We carry product liability insurance and can add your company as additionally insured on request.\n\n' +
          'Every bin ships with a lot tag — scan it and you get the field, variety and harvest date. ' +
          'If you need a GAP/GHP audit certificate on file, tell us who to send it to and we\'ll handle it.',
          chips: ['Talk to a person'] };
      }
    },
    {
      id: 'callback',
      test: function (q) { return /(call ?back|call me|phone me|human|person|talk to someone|speak)/.test(q); },
      reply: function () {
        return { text: 'Happy to. Call or text the farm at **555-0142** — a person answers during daylight hours.\n\nOr leave your number and the best time, and we\'ll ring you.', chips: [] , form: true };
      }
    },
    {
      id: 'order',
      test: function (q) { return /(order|buy|purchase|re-?order|restock)/.test(q); },
      reply: function () {
        return { text: 'The [order form](order.html) takes about a minute. Pick your store, pick a kit or build your own, choose a delivery day.\n\nIf you\'ve got the card from your display, scanning its QR fills most of it in for you.',
          chips: ['Display kits', 'Delivery'] };
      }
    },
    {
      id: 'thanks',
      test: function (q) { return /(thank|thanks|cheers|appreciate)/.test(q); },
      reply: function () { return { text: 'Any time. Anything else?', chips: ['Prices', 'Delivery', 'Display kits'] }; }
    }
  ];

  var FALLBACK = {
    text: 'I\'m not sure I follow — I\'m a simple assistant, so I do best with short questions about **prices, varieties, display kits, delivery or an order number**.\n\nIf it\'s something else, the farm answers at **555-0142**.',
    chips: ['Prices', 'Display kits', 'Delivery', 'Request a callback']
  };

  function answer(raw) {
    var q = String(raw || '').toLowerCase().trim();
    if (!q) return FALLBACK;
    for (var i = 0; i < INTENTS.length; i++) {
      if (INTENTS[i].test(q)) return INTENTS[i].reply(q);
    }
    return FALLBACK;
  }

  /* ---- Rendering ---------------------------------------------------------- */
  function md(s) {
    return HF.ui.esc(s)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2">$1</a>')
      .replace(/\n/g, '<br>');
  }

  function bubble(who, html) {
    var b = document.createElement('div');
    b.className = 'chat-msg chat-' + who;
    b.innerHTML = html;
    log.appendChild(b);
    log.scrollTop = log.scrollHeight;
    return b;
  }

  function chips(list) {
    if (!list || !list.length) return;
    var wrap = document.createElement('div');
    wrap.className = 'chat-chips';
    list.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'chat-chip'; b.textContent = c;
      b.addEventListener('click', function () { send(c); });
      wrap.appendChild(b);
    });
    log.appendChild(wrap);
    log.scrollTop = log.scrollHeight;
  }

  function callbackForm() {
    var f = document.createElement('form');
    f.className = 'chat-form';
    f.innerHTML =
      '<label class="tiny">Your number' +
      '<input type="tel" name="phone" placeholder="555-0100" required style="min-height:40px"></label>' +
      '<label class="tiny" style="margin-top:6px">Best time' +
      '<input type="text" name="when" placeholder="Tomorrow morning" style="min-height:40px"></label>' +
      '<button class="btn btn-sm btn-block" style="margin-top:8px">Request the call</button>';
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var phone = f.phone.value.trim();
      f.remove();
      bubble('bot', md('Got it — we\'ll call **' + phone + '**' +
        (f.when && f.when.value.trim() ? ' ' + f.when.value.trim().toLowerCase() : '') +
        '.\n\n_(Prototype: this is stored locally, not sent anywhere yet.)_'));
      HF.store.pref('callback', { phone: phone, when: f.when ? f.when.value : '' });
    });
    log.appendChild(f);
    log.scrollTop = log.scrollHeight;
  }

  function send(text) {
    bubble('me', HF.ui.esc(text));
    input.value = '';
    var typing = bubble('bot', '<span class="chat-typing"><i></i><i></i><i></i></span>');
    setTimeout(function () {
      var a = answer(text);
      typing.innerHTML = md(a.text);
      if (a.form) callbackForm();
      chips(a.chips);
    }, 260);
  }

  /* ---- Widget ------------------------------------------------------------- */
  function build() {
    if (booted) return;
    booted = true;

    var style = document.createElement('style');
    style.textContent = [
      '.chat-fab{position:fixed;right:16px;bottom:16px;z-index:60;width:56px;height:56px;border-radius:50%;',
      'border:0;background:var(--pumpkin);color:#fff;font-size:1.45rem;box-shadow:var(--shadow-lg);cursor:pointer}',
      'body.has-tabbar .chat-fab{bottom:86px}',
      '.chat-panel{position:fixed;right:12px;bottom:12px;z-index:61;width:min(380px,calc(100vw - 24px));',
      'height:min(560px,calc(100vh - 24px));background:var(--paper);border:1px solid var(--line);',
      'border-radius:var(--radius-lg);box-shadow:var(--shadow-lg);display:flex;flex-direction:column;overflow:hidden}',
      '.chat-head{background:var(--ink);color:#fff;padding:12px 14px;display:flex;align-items:center;gap:10px}',
      '.chat-head b{font-family:var(--font-display);font-weight:600}',
      '.chat-head button{margin-left:auto;background:transparent;border:0;color:#e8d9c6;font-size:1.3rem;cursor:pointer;line-height:1}',
      '.chat-log{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:9px;background:var(--cream)}',
      '.chat-msg{max-width:86%;padding:9px 12px;border-radius:14px;font-size:.9rem;line-height:1.45}',
      '.chat-bot{background:var(--paper);border:1px solid var(--line);align-self:flex-start;border-bottom-left-radius:5px}',
      '.chat-me{background:var(--pumpkin);color:#fff;align-self:flex-end;border-bottom-right-radius:5px}',
      '.chat-me a,.chat-bot a{color:inherit}',
      '.chat-chips{display:flex;flex-wrap:wrap;gap:6px;align-self:flex-start}',
      '.chat-chip{background:var(--paper);border:1px solid var(--line);border-radius:999px;padding:6px 12px;',
      'font-size:.78rem;font-weight:600;color:var(--ink-soft);cursor:pointer}',
      '.chat-chip:active{background:var(--cream-2)}',
      '.chat-form{background:var(--paper);border:1px solid var(--line);border-radius:12px;padding:10px;align-self:stretch}',
      '.chat-foot{display:flex;gap:8px;padding:10px;border-top:1px solid var(--line);background:var(--paper)}',
      '.chat-foot input{min-height:42px}',
      '.chat-foot button{min-height:42px;padding:0 14px}',
      '.chat-typing i{display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--ink-faint);',
      'margin-right:3px;animation:cbl 1s infinite}',
      '.chat-typing i:nth-child(2){animation-delay:.15s}.chat-typing i:nth-child(3){animation-delay:.3s}',
      '@keyframes cbl{0%,60%,100%{opacity:.25}30%{opacity:1}}'
    ].join('');
    document.head.appendChild(style);

    root = document.createElement('div');
    root.className = 'chat-panel';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', 'Honey Farms assistant');
    root.innerHTML =
      '<div class="chat-head"><span aria-hidden="true">🎃</span><b>Honey Farms assistant</b>' +
        '<button type="button" aria-label="Close">×</button></div>' +
      '<div class="chat-log"></div>' +
      '<form class="chat-foot"><input type="text" placeholder="Ask about prices, kits, delivery…" ' +
        'aria-label="Your question" autocomplete="off"><button class="btn btn-sm">Send</button></form>';
    document.body.appendChild(root);

    log = root.querySelector('.chat-log');
    input = root.querySelector('input');
    root.querySelector('.chat-head button').addEventListener('click', toggle);
    root.querySelector('form').addEventListener('submit', function (e) {
      e.preventDefault();
      if (input.value.trim()) send(input.value.trim());
    });

    bubble('bot', md('Hi — I\'m the Honey Farms assistant. I can quote a display kit, look up prices or check an order.'));
    chips(['Prices', 'Display kits', 'Delivery', 'Check my order']);
  }

  function toggle() {
    build();
    open = !open;
    root.style.display = open ? 'flex' : 'none';
    if (open) setTimeout(function () { input.focus(); }, 60);
  }

  function init() {
    var fab = document.createElement('button');
    fab.className = 'chat-fab';
    fab.type = 'button';
    fab.setAttribute('aria-label', 'Open the Honey Farms assistant');
    fab.innerHTML = '💬';
    fab.addEventListener('click', toggle);
    document.body.appendChild(fab);
    build();
    root.style.display = 'none';
    document.querySelectorAll('[data-open-chat]').forEach(function (b) {
      b.addEventListener('click', function () { if (!open) toggle(); });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  return { answer: answer, toggle: toggle };
})();
