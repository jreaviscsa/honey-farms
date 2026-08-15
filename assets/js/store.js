/* store.js — tiny persistence + shared UI helpers.
 *
 * The prototype keeps everything in localStorage so the whole system is
 * clickable with no server, no login and no internet. Every read/write goes
 * through this one file on purpose: when Honey Farms is ready to put real data
 * behind it, this is the ONLY file that has to change (see docs/04 for the
 * Airtable / Supabase swap). Nothing else in the app touches storage directly.
 */
window.HF = window.HF || {};

HF.store = (function () {
  var KEY = 'honeyfarms.v1';
  var mem = null;

  function fresh() {
    return {
      orders: JSON.parse(JSON.stringify(HF.seedOrders)),
      runs: {},              // date -> { truckId, stopOrder:[orderId], startedAt }
      pod: {},               // orderId -> { at, photoNote, signedBy, issues }
      counters: { order: 1046 },
      prefs: {}
    };
  }

  function load() {
    if (mem) return mem;
    try {
      var raw = localStorage.getItem(KEY);
      mem = raw ? JSON.parse(raw) : fresh();
    } catch (e) {
      mem = fresh();
    }
    // Forward-compatibility: make sure new keys exist on old saved state.
    var base = fresh();
    Object.keys(base).forEach(function (k) { if (mem[k] === undefined) mem[k] = base[k]; });
    return mem;
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(load())); }
    catch (e) { /* private browsing / quota — the app still works for this session */ }
    document.dispatchEvent(new CustomEvent('hf:changed'));
  }

  return {
    all: load,
    save: save,
    reset: function () { mem = fresh(); save(); },

    orders: function () { return load().orders; },
    order: function (id) { return load().orders.find(function (o) { return o.id === id; }); },

    nextOrderId: function () {
      var s = load();
      s.counters.order += 1;
      return 'HF-' + s.counters.order;
    },

    upsertOrder: function (order) {
      var s = load();
      var i = s.orders.findIndex(function (o) { return o.id === order.id; });
      if (i >= 0) s.orders[i] = order; else s.orders.push(order);
      save();
      return order;
    },

    setStatus: function (id, status) {
      var o = this.order(id);
      if (!o) return null;
      o.status = status;
      save();
      return o;
    },

    ordersFor: function (date) {
      return load().orders.filter(function (o) { return o.date === date; });
    },

    run: function (date) { return load().runs[date] || null; },
    setRun: function (date, run) { load().runs[date] = run; save(); },

    pod: function (orderId) { return load().pod[orderId] || null; },
    setPod: function (orderId, data) { load().pod[orderId] = data; save(); },

    pref: function (k, v) {
      var s = load();
      if (v === undefined) return s.prefs[k];
      s.prefs[k] = v; save(); return v;
    }
  };
})();

/* --------------------------------------------------------------------------
 * Shared UI helpers
 * ------------------------------------------------------------------------ */
HF.ui = (function () {
  var toastEl = null, toastTimer = null;

  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2400);
  }

  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'class') n.className = attrs[k];
      else if (k === 'html') n.innerHTML = attrs[k];
      else if (k === 'text') n.textContent = attrs[k];
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== null && attrs[k] !== undefined) n.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) {
      if (c === null || c === undefined) return;
      n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return n;
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function param(name, fallback) {
    var v = new URLSearchParams(location.search).get(name);
    return v === null ? (fallback === undefined ? null : fallback) : v;
  }

  /* The app bar + bottom tab bar, injected so every page stays in sync. */
  function chrome(active, opts) {
    opts = opts || {};
    var bar = document.querySelector('[data-appbar]');
    if (bar) {
      bar.innerHTML =
        '<div class="appbar-inner">' +
          '<a class="brand" href="index.html">' +
            '<span class="brand-mark" aria-hidden="true">🎃</span>' +
            '<span class="brand-name">Honey Farms</span>' +
          '</a>' +
          '<span class="spacer"></span>' +
          (opts.right ? '<nav class="appbar-nav">' + opts.right + '</nav>' : '') +
        '</div>';
    }

    if (opts.noTabs) return;
    var tabs = [
      { href: 'dispatch.html', id: 'dispatch', ico: '📋', label: 'Dispatch' },
      { href: 'stores.html',   id: 'stores',   ico: '🏪', label: 'Stores' },
      { href: 'order.html',    id: 'order',    ico: '🧾', label: 'Order' },
      { href: 'route.html',    id: 'route',    ico: '🗺️', label: 'Route' },
      { href: 'driver.html',   id: 'driver',   ico: '🚚', label: 'Driver' },
      { href: 'displays.html', id: 'displays', ico: '✨', label: 'Displays' }
    ];
    var nav = document.createElement('nav');
    nav.className = 'tabbar';
    nav.setAttribute('aria-label', 'Field tools');
    nav.innerHTML = tabs.map(function (t) {
      return '<a href="' + t.href + '"' + (t.id === active ? ' aria-current="page"' : '') + '>' +
             '<span class="ico" aria-hidden="true">' + t.ico + '</span><span>' + t.label + '</span></a>';
    }).join('');
    document.body.appendChild(nav);
    document.body.classList.add('has-tabbar');
  }

  function statusPill(statusId) {
    var s = HF.status(statusId);
    return '<span class="pill ' + s.pill + '">' + esc(s.label) + '</span>';
  }

  /* Multi-stop Google Maps link — works on every phone without an API key.
     Google caps waypoints in a URL, so we degrade to the first N stops. */
  function mapsUrl(points) {
    var pts = points.slice(0, 10);
    var origin = pts[0], dest = pts[pts.length - 1];
    var mid = pts.slice(1, -1);
    var u = 'https://www.google.com/maps/dir/?api=1' +
      '&origin=' + origin.lat + ',' + origin.lng +
      '&destination=' + dest.lat + ',' + dest.lng;
    if (mid.length) u += '&waypoints=' + mid.map(function (p) { return p.lat + ',' + p.lng; }).join('|');
    return u + '&travelmode=driving';
  }

  function today() {
    // The prototype pins "today" to a date inside the sample season so the
    // dispatch board is never empty when the family opens it in the morning.
    return HF.store.pref('today') || '2026-10-12';
  }

  function fmtDate(iso) {
    var d = new Date(iso + 'T12:00:00');
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  }

  function fmtTime(mins) {
    var t = Math.round(mins);
    var h = Math.floor(t / 60), m = t % 60;
    var ap = h % 24 >= 12 ? 'pm' : 'am';
    var hh = h % 12 === 0 ? 12 : h % 12;
    return hh + ':' + String(m).padStart(2, '0') + ap;
  }

  function parseTime(hhmm) {
    var p = hhmm.split(':');
    return Number(p[0]) * 60 + Number(p[1]);
  }

  return { toast: toast, el: el, esc: esc, param: param, chrome: chrome,
           statusPill: statusPill, mapsUrl: mapsUrl, today: today,
           fmtDate: fmtDate, fmtTime: fmtTime, parseTime: parseTime };
})();
