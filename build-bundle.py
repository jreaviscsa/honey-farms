#!/usr/bin/env python3
"""Bundle the multi-page Honey Farms prototype into one self-contained page.

Artifacts are a single HTML file behind a strict CSP: no external CSS, JS or
images. So we inline everything and replace file-to-file navigation with a hash
router. Each page keeps its own <style> and its own init function; the router
injects one page's markup + styles at a time and runs its script.
"""
import base64, json, mimetypes, os, re, sys

WEB = '/Users/jamesreavis/Projects/honey-farms/web'
OUT = '/private/tmp/claude-501/-Users-jamesreavis-Projects-honey-farms/791f2132-fb22-4f43-acaf-4f9f3a49c4a1/scratchpad/honey-farms-app.html'

PAGES = [
    ('index',        'index.html',              'Home'),
    ('catalog',      'catalog.html',            'Catalogue'),
    ('displays',     'displays.html',           'Displays'),
    ('order',        'order.html',              'Order'),
    ('dispatch',     'dispatch.html',           'Dispatch'),
    ('stores',       'stores.html',             'Stores'),
    ('route',        'route.html',              'Route'),
    ('driver',       'driver.html',             'Driver'),
    ('qr',           'qr.html',                 'QR toolkit'),
    ('sell-sheet',   'print/sell-sheet.html',   'Sell sheet'),
    ('display-cards','print/display-cards.html','Display cards'),
]
PAGE_IDS = [p[0] for p in PAGES]

def read(p):
    with open(os.path.join(WEB, p), encoding='utf-8') as f:
        return f.read()

# ---------------------------------------------------------------- assets
def data_uri(path):
    mime, _ = mimetypes.guess_type(path)
    mime = mime or 'application/octet-stream'
    with open(path, 'rb') as f:
        return 'data:%s;base64,%s' % (mime, base64.b64encode(f.read()).decode())

IMG_DIR = os.path.join(WEB, 'assets/img/farm')
images = {}
for fn in sorted(os.listdir(IMG_DIR)):
    if fn.lower().endswith(('.jpg', '.jpeg', '.png')):
        images['assets/img/farm/' + fn] = data_uri(os.path.join(IMG_DIR, fn))
images['favicon.svg'] = data_uri(os.path.join(WEB, 'favicon.svg'))

app_css = read('assets/css/app.css')
libs = '\n'.join(read('assets/js/' + f) for f in
                 ['qr.js', 'data.js', 'store.js', 'route.js', 'chat.js'])

# ---------------------------------------------------------------- link rewriting
PAGE_FILE_TO_ID = {f: pid for pid, f, _ in PAGES}
# also map bare filenames used from inside print/ (e.g. ../displays.html)
for pid, f, _ in PAGES:
    PAGE_FILE_TO_ID[os.path.basename(f)] = pid

def to_hash(target):
    """order.html?kit=x -> #/order?kit=x ; print/sell-sheet.html -> #/sell-sheet"""
    target = target.lstrip('./')
    if target.startswith('../'):
        target = target[3:]
    m = re.match(r'^([\w\-/]+\.html)(\?[^#]*)?(#.*)?$', target)
    if not m:
        return None
    fname, query, frag = m.group(1), m.group(2) or '', m.group(3) or ''
    pid = PAGE_FILE_TO_ID.get(fname) or PAGE_FILE_TO_ID.get(os.path.basename(fname))
    if not pid:
        return None
    return '#/' + pid + query + frag

def rewrite_links(text):
    # href="order.html?x=1"  /  href='../displays.html#kit'
    def href_sub(m):
        quote, target = m.group(1), m.group(2)
        h = to_hash(target)
        return 'href=%s%s%s' % (quote, h, quote) if h else m.group(0)
    text = re.sub(r'href=(["\'])([^"\']*?\.html(?:\?[^"\']*)?(?:#[^"\']*)?)\1', href_sub, text)

    # JS string literals: 'driver.html?date=' + day  → '#/driver?date='
    def js_sub(m):
        quote, target = m.group(1), m.group(2)
        h = to_hash(target)
        return '%s%s%s' % (quote, h, quote) if h else m.group(0)
    text = re.sub(r'(["\'])((?:\.\./)?(?:print/)?[\w\-]+\.html(?:\?[^"\']*)?)\1', js_sub, text)

    # asset paths -> data URIs
    for rel, uri in images.items():
        base = os.path.basename(rel)
        text = text.replace('assets/img/farm/' + base, uri)
        text = text.replace('../assets/img/farm/' + base, uri)
    return text

# ---------------------------------------------------------------- page extraction
BODY_RE   = re.compile(r'<body[^>]*>(.*)</body>', re.S)
STYLE_RE  = re.compile(r'<style>(.*?)</style>', re.S)
SCRIPT_SRC_RE = re.compile(r'<script src="[^"]*"></script>\s*', re.S)
INLINE_SCRIPT_RE = re.compile(r'<script>(.*?)</script>', re.S)

pages = []
for pid, path, label in PAGES:
    raw = read(path)
    style = '\n'.join(STYLE_RE.findall(raw))
    body = BODY_RE.search(raw).group(1)
    body = SCRIPT_SRC_RE.sub('', body)
    scripts = INLINE_SCRIPT_RE.findall(body)
    body = INLINE_SCRIPT_RE.sub('', body)
    body = re.sub(r'<header class="appbar"[^>]*></header>\s*', '', body)

    body = rewrite_links(body)
    script = rewrite_links('\n'.join(scripts))

    # Bare in-page anchors (href="#carving") would look like a route to the
    # router. Qualify them with the page id: href="#/catalog#carving".
    body = re.sub(r'href="#(?!/)([\w\-]+)"', r'href="#/%s#\1"' % pid, body)
    script = re.sub(r'href="#(?!/)([\w\-]+)"', r'href="#/%s#\1"' % pid, script)

    # Page code that reads location.hash means "the fragment", not the route.
    script = script.replace('location.hash', 'HF.ui.hashFrag()')

    pages.append({'id': pid, 'label': label, 'style': style,
                  'body': body.strip(), 'script': script.strip()})

# ---------------------------------------------------------------- shell
img_map = {os.path.basename(k): v for k, v in images.items()}

shell = """<title>Honey Farms Prototype</title>
<style>
%(app_css)s

/* --- bundle-only chrome ------------------------------------------------- */
#hf-app { min-height: 100vh; }
#hf-banner {
  background: #2a1f16; color: #f3e6d5; font-size: .78rem; line-height: 1.45;
  padding: 9px 14px; text-align: center;
}
#hf-banner b { color: #fff; }
#hf-page > .toolbar { position: static !important; }
</style>

<div id="hf-banner">
  <b>Prototype for family review.</b> Photos and the farm address are real —
  every price, contact and store receiving time is placeholder data.
</div>
<header class="appbar" data-appbar></header>
<div id="hf-app"><div id="hf-page"></div></div>
<style id="hf-page-style"></style>

<script>
window.__HF_IMG = %(img_map)s;
</script>

<script>
%(libs)s
</script>

<script>
(function () {
  'use strict';

  var PAGES = %(pages_json)s;
  var byId = {};
  PAGES.forEach(function (p) { byId[p.id] = p; });

  /* ---- hash routing ----------------------------------------------------
     Everything downstream (HF.ui.param, chrome, links) was written for real
     URLs. Rather than touch every page, we make the hash look like one. */
  function parseHash() {
    var h = location.hash.replace(/^#\\/?/, '') || 'index';
    var qi = h.indexOf('?'), frag = '';
    var fi = h.indexOf('#');
    if (fi >= 0) { frag = h.slice(fi + 1); h = h.slice(0, fi); qi = h.indexOf('?'); }
    var id = qi >= 0 ? h.slice(0, qi) : h;
    var query = qi >= 0 ? h.slice(qi + 1) : '';
    if (!byId[id]) id = 'index';
    return { id: id, query: query, frag: frag };
  }

  var route = parseHash();

  // Pages that read location.hash want the in-page fragment, not the route.
  HF.ui.hashFrag = function () { return route.frag ? '#' + route.frag : ''; };

  // Page scripts call HF.ui.param(); point it at the hash query instead.
  HF.ui.param = function (name, fallback) {
    var v = new URLSearchParams(route.query).get(name);
    return v === null ? (fallback === undefined ? null : fallback) : v;
  };

  // chrome() appends a fresh tab bar each render; keep exactly one.
  var realChrome = HF.ui.chrome;
  HF.ui.chrome = function (active, opts) {
    var old = document.querySelector('.tabbar');
    if (old) old.parentNode.removeChild(old);
    document.body.classList.remove('has-tabbar');
    realChrome(active, opts);
  };

  /* dispatch.html does document.addEventListener('hf:changed', renderSeason).
     After navigating away, that handler still fires and writes to elements that
     no longer exist. Record what each page hooks up, and unhook on the way out. */
  var tracked = [];
  var docAdd = document.addEventListener.bind(document);
  var winAdd = window.addEventListener.bind(window);
  var trackingOn = false;
  document.addEventListener = function (type, fn, opts) {
    if (trackingOn) tracked.push([document, type, fn, opts]);
    return docAdd(type, fn, opts);
  };
  window.addEventListener = function (type, fn, opts) {
    if (trackingOn) tracked.push([window, type, fn, opts]);
    return winAdd(type, fn, opts);
  };
  function unhookPage() {
    tracked.forEach(function (t) { t[0].removeEventListener(t[1], t[2], t[3]); });
    tracked = [];
  }

  var pageStyle = document.getElementById('hf-page-style');
  var host = document.getElementById('hf-page');

  /* Image paths are assembled at runtime ('assets/img/farm/' + file), so no
     amount of build-time string replacement catches them. Swap them on the
     element instead, and keep watching because pages re-render their own
     innerHTML after the initial paint. */
  function fixImages(root) {
    var imgs = (root || document).querySelectorAll ?
      (root || document).querySelectorAll('img[src*="assets/img/farm/"]') : [];
    Array.prototype.forEach.call(imgs, function (img) {
      var file = img.getAttribute('src').split('/').pop().split('?')[0];
      var uri = window.__HF_IMG[decodeURIComponent(file)];
      if (uri) img.setAttribute('src', uri);
    });
  }
  new MutationObserver(function (muts) {
    for (var i = 0; i < muts.length; i++) {
      if (muts[i].addedNodes.length) { fixImages(document); break; }
    }
  }).observe(document.body, { childList: true, subtree: true });

  function render() {
    route = parseHash();
    var p = byId[route.id];

    unhookPage();

    // Tear down anything the previous page left on <body>.
    var fab = document.querySelector('.chat-fab');
    if (fab) fab.parentNode.removeChild(fab);
    var panel = document.querySelector('.chat-panel');
    if (panel) panel.parentNode.removeChild(panel);

    pageStyle.textContent = p.style;
    host.innerHTML = p.body;
    window.scrollTo(0, 0);

    fixImages(host);

    try {
      trackingOn = true;
      new Function(p.script)();
      trackingOn = false;
      fixImages(document);
    } catch (e) {
      trackingOn = false;
      host.innerHTML = '<div class="wrap" style="padding:40px 16px">' +
        '<h1>Something broke on this page</h1><p class="muted">' +
        String(e && e.message || e) + '</p>' +
        '<p><a class="btn" href="#/index">Back to the start</a></p></div>';
      if (window.console) console.error(p.id, e);
    }

    if (route.frag) {
      var el = document.getElementById(route.frag) ||
               document.querySelector('#' + route.frag);
      if (el) setTimeout(function () { el.scrollIntoView(); }, 60);
    }
  }

  winAdd('hashchange', render);

  /* Link interception.
     Build-time rewriting can only fix literal hrefs, and a lot of this app builds
     them at render time ('order.html?kit=' + id, '#' + category). So catch every
     click and normalise there — it covers both cases and can't drift. */
  var PAGE_IDS = %(page_ids)s;
  function normalise(href) {
    if (!href) return null;
    if (href.indexOf('#/') === 0) return href;                 // already a route
    if (href.charAt(0) === '#') {                              // bare in-page anchor
      return '#/' + route.id + href;
    }
    var m = href.match(/^(?:\.\.\/)?(?:print\/)?([\w\-]+)\.html(\?[^#]*)?(#.*)?$/);
    if (m && PAGE_IDS.indexOf(m[1]) >= 0) {
      return '#/' + m[1] + (m[2] || '') + (m[3] || '');
    }
    return null;
  }

  docAdd('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    if (a.target === '_blank') return;
    var raw = a.getAttribute('href');
    if (/^(https?:|tel:|mailto:|data:)/.test(raw)) return;
    var next = normalise(raw);
    if (!next) return;
    e.preventDefault();
    if (next === location.hash) render();      // same route: force a re-render
    else location.hash = next;
  }, true);

  render();
})();
</script>
""" % {
    'app_css': app_css,
    'libs': libs,
    'pages_json': json.dumps(pages),
    'img_map': json.dumps(img_map),
    'page_ids': json.dumps(PAGE_IDS),
}

with open(OUT, 'w', encoding='utf-8') as f:
    f.write(shell)

size = os.path.getsize(OUT)
print('wrote %s' % OUT)
print('size: %.2f MB (artifact limit 16 MB)' % (size / 1024 / 1024))
print('pages: %s' % ', '.join(PAGE_IDS))
print('images inlined: %d' % len(images))
