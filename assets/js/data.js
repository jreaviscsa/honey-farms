/* data.js — catalogue, accounts, stores and display kits for Honey Farms.
 *
 * REAL: the farm stand, the loading origins, Haggen store locations, the wider
 * store list, and the photographs.
 *
 * ⚠ STILL PLACEHOLDER: every price (anchored to published 2025 wholesale ranges,
 * see docs/01), and every receiving window, contact name, phone number and unload
 * time on the accounts below. Those drive the arrival times the route planner
 * shows, so replace them before planning a real morning around them.
 */
window.HF = window.HF || {};

HF.meta = {
  business: 'Honey Farms',
  season: 2026,
  currency: 'USD',
  sampleData: true,

  /* Default loading origin. See HF.origins — this business has more than one,
     and which one a truck leaves from is worth 80–100 miles on a southern run. */
  homeBase: { name: 'Sumas — stand & specialty patch', lat: 48.99993, lng: -122.26087 },

  /* The stand, the main owner's home, and the specialty patch — all one address.
     Public site shows it so walk-ups can find it; stand inventory and retail
     pricing stay out of the ops tools. */
  farmStand: {
    address: '520 Garfield St',
    city: 'Sumas, WA 98295',
    lat: 48.99993, lng: -122.26087,
    hours: '',                      // ← still needed: opening days/hours for the season
    note: 'Heirloom and specialty pumpkins, squash and gourds, straight off the farm.'
  },

  social: {
    instagram: 'honey_farms_wa',
    instagramUrl: 'https://www.instagram.com/honey_farms_wa/',
    bio: 'Local heirloom and specialty pumpkins, squash and gourds, supplied with care 🧡🎃'
  }
};

/* ---------------------------------------------------------------------------
 * CATALOGUE
 * `unit` is what one line of an order buys. `pieces` is the approximate piece
 * count so the crew can sanity-check a display build against what is on the truck.
 * ------------------------------------------------------------------------- */
HF.products = [
  { sku: 'BIN-JACK-XL',  name: 'Jack-o-lantern — XL',      cat: 'carving',   unit: '36" bin', price: 185, pieces: 30,  weight: 1100, blurb: 'Showstoppers for the front of the display. 25–35 per bin.' },
  { sku: 'BIN-JACK-LG',  name: 'Jack-o-lantern — Large',   cat: 'carving',   unit: '36" bin', price: 175, pieces: 40,  weight: 1050, blurb: 'The workhorse carving pumpkin. Basketball-plus, ~16 lb each.' },
  { sku: 'BIN-JACK-MD',  name: 'Jack-o-lantern — Medium',  cat: 'carving',   unit: '36" bin', price: 165, pieces: 55,  weight: 950,  blurb: 'Best value per piece. About basketball size, ~12.5 lb.' },
  { sku: 'BIN-PIE',      name: 'Pie / sugar pumpkins',     cat: 'culinary',  unit: '24" bin', price: 320, pieces: 300, weight: 900,  blurb: 'Softball size, ~3 lb. Sells all the way to Thanksgiving.' },
  { sku: 'BIN-SPECIALTY',name: 'Specialty & heirloom mix', cat: 'specialty', unit: '24" bin', price: 235, pieces: 32,  weight: 700,  blurb: 'Cinderella, Jarrahdale, Fairytale, Knucklehead, white & warty.' },
  { sku: 'BIN-WHITE',    name: 'White pumpkins (Lumina)',  cat: 'specialty', unit: '24" bin', price: 240, pieces: 35,  weight: 680,  blurb: 'The single best-performing "premium" line — pairs with everything.' },
  { sku: 'BIN-JUMBO',    name: 'Jumbo bright orange',      cat: 'carving',   unit: '24" bin', price: 95,  pieces: 5,   weight: 550,  blurb: 'Giants for the entrance. Limited — allocate early.' },
  { sku: 'BU-MINI',      name: 'Mini pumpkins (Jack-Be-Little)', cat: 'mini', unit: '½ bushel', price: 24, pieces: 70, weight: 25,   blurb: 'Orange or white. Register impulse buy — never let these run out.' },
  { sku: 'BU-GOURD',     name: 'Assorted small gourds',    cat: 'mini',      unit: '½ bushel', price: 18, pieces: 60,  weight: 22,   blurb: 'Colour and texture filler. Cheap way to make a display look full.' },
  { sku: 'CS-STALK',     name: 'Corn stalks',              cat: 'trim',      unit: 'bundle',   price: 7,  pieces: 10,  weight: 18,   blurb: 'Bundles of ~10, tied twice. The vertical element in every display.' },
  { sku: 'ST-STRAW',     name: 'Straw bales',              cat: 'trim',      unit: 'bale',     price: 7,  pieces: 1,   weight: 40,   blurb: 'Bright, full-size squares. $6/bale at 100+.' },
  { sku: 'MUM-9',        name: 'Hardy mums — 9" pot',      cat: 'trim',      unit: 'each',     price: 6,  pieces: 1,   weight: 8,    blurb: 'Colour that keeps the display alive after the first sell-through.' },
  { sku: 'IC-INDIAN',    name: 'Indian corn — 3-ear ties', cat: 'trim',      unit: 'dozen',    price: 22, pieces: 12,  weight: 14,   blurb: 'Classic. Works on the wall, on bales, and at the register.' }
];

HF.priceBreaks = [
  { minBins: 10, discount: .03, label: '10+ bins — 3% off' },
  { minBins: 20, discount: .05, label: '20+ bins — 5% off' },
  { minBins: 40, discount: .08, label: '40+ bins — 8% off, priority delivery window' }
];

/* ---------------------------------------------------------------------------
 * DISPLAY KITS — the strategic product.
 * Honey Farms already builds beautiful displays by hand. Naming, photographing
 * and pricing them turns a free favour into a sellable, repeatable service and
 * gives the buyer something concrete to say yes to.
 * ------------------------------------------------------------------------- */
HF.kits = [
  {
    id: 'front-porch',
    name: 'The Front Porch',
    footprint: '8 ft × 4 ft, outdoor entry',
    setup: 35,
    blurb: 'The classic welcome moment. Stacked bales, stalks at the corners, a wall of orange with white and heirloom accents at eye level.',
    lines: [ ['BIN-JACK-LG',2], ['BIN-JACK-MD',1], ['BIN-WHITE',1], ['BU-MINI',2], ['CS-STALK',6], ['ST-STRAW',8], ['MUM-9',6] ],
    notes: 'Anchor with the two tallest stalk bundles at the back corners. Never let the orange mass touch the ground line — always a bale or crate under it.'
  },
  {
    id: 'harvest-wall',
    name: 'The Harvest Wall',
    footprint: '12 ft run along a produce end-cap',
    setup: 45,
    blurb: 'A graduated wall that reads from 40 feet away. Big pieces low and centre, minis and gourds spilling toward the aisle.',
    lines: [ ['BIN-JACK-XL',1], ['BIN-JACK-LG',3], ['BIN-SPECIALTY',1], ['BU-GOURD',3], ['BU-MINI',2], ['ST-STRAW',10], ['CS-STALK',8], ['IC-INDIAN',2] ],
    notes: 'Three heights minimum. Repeat colour in a Z across the run so the eye travels the whole 12 feet.'
  },
  {
    id: 'cinderella-corner',
    name: 'Cinderella Corner',
    footprint: '5 ft × 5 ft, premium/floral adjacency',
    setup: 30,
    blurb: 'The photograph magnet. All heirloom, all texture — Cinderella, Jarrahdale, Fairytale and Knucklehead against white and cream.',
    lines: [ ['BIN-SPECIALTY',2], ['BIN-WHITE',1], ['BU-GOURD',2], ['MUM-9',8], ['ST-STRAW',4] ],
    notes: 'Put this next to floral or the cider set, never next to the carving mass — it needs contrast to read as premium.'
  },
  {
    id: 'register-run',
    name: 'Register Run',
    footprint: 'Counter baskets, 3–6 lanes',
    setup: 15,
    blurb: 'Pure impulse. Minis and gourds in shallow baskets where hands are already reaching for a wallet.',
    lines: [ ['BU-MINI',4], ['BU-GOURD',2] ],
    notes: 'Refill daily. An empty basket at the register is the most expensive empty space in the store.'
  },
  {
    id: 'pie-and-bake',
    name: 'Pie & Bake Set',
    footprint: '4 ft table near baking or dairy',
    setup: 20,
    blurb: 'The November revenue line. Sugar pumpkins merchandised as food, not decor — with a recipe card and a QR to the how-to.',
    lines: [ ['BIN-PIE',1], ['BU-MINI',1], ['ST-STRAW',2], ['IC-INDIAN',1] ],
    notes: 'This is the display that keeps earning after Halloween. Pitch it as a second season, not an add-on.'
  }
];

/* ---------------------------------------------------------------------------
 * ACCOUNTS — REAL Haggen store locations in Western Washington.
 *
 * Store names, street addresses and coordinates are real and public (geocoded
 * from Haggen's own store locator). Everything else on each row —
 * contact name, phone, receiving window, unload time, kit, tier, notes — is
 * INVENTED. I have no way to know Haggen's actual dock hours or produce leads.
 * Replace those before anyone plans a real morning around them.
 *
 * `window` is the receiving dock window. `unloadMin` is how long the stop
 * actually takes including the display build, which is what makes routing honest.
 * ------------------------------------------------------------------------- */
HF.accounts = [
  // --- Whatcom County: the home cluster. Four Bellingham stores inside 5 miles
  //     is the best route density on the whole list.
  { id:'A-101', store:'Haggen — Barkley, Bellingham',   address:'2900 Woburn St, Bellingham',      contact:'—', phone:'555-0142', lat:48.76906, lng:-122.44458, window:['06:00','11:00'], unloadMin:45, dock:'Rear dock', kit:'harvest-wall',      tier:'anchor', notes:'Haggen was founded in Bellingham — the home-town stores are the ones to get right.' },
  { id:'A-102', store:'Haggen — Meridian, Bellingham',  address:'2814 Meridian St, Bellingham',    contact:'—', phone:'555-0163', lat:48.76767, lng:-122.48435, window:['05:30','10:00'], unloadMin:40, dock:'Rear', kit:'front-porch',       tier:'anchor', notes:'Two miles from Barkley. Schedule them back to back.' },
  { id:'A-103', store:'Haggen — Fairhaven, Bellingham', address:'1401 12th St, Bellingham',        contact:'—', phone:'555-0198', lat:48.71908, lng:-122.50142, window:['07:00','12:00'], unloadMin:35, dock:'Front, tight lot', kit:'cinderella-corner', tier:'growth', notes:'Fairhaven shoppers skew toward the heirlooms. Best candidate for a premium set.' },
  { id:'A-104', store:'Haggen — Sehome, Bellingham',    address:'210 36th St, Bellingham',         contact:'—', phone:'555-0117', lat:48.73272, lng:-122.47186, window:['06:00','09:30'], unloadMin:40, dock:'Dock 2', kit:'harvest-wall',      tier:'anchor', notes:'Placeholder cut-off at 09:30 — confirm the real one.' },
  { id:'A-105', store:'Haggen — Ferndale',              address:'1815 Main St, Ferndale',          contact:'—', phone:'555-0155', lat:48.84312, lng:-122.58062, window:['06:00','11:00'], unloadMin:35, dock:'Rear', kit:'front-porch',       tier:'anchor', notes:'The crew lives here. First or last stop costs almost nothing.' },

  // --- Skagit County: next to the contract fields.
  { id:'A-106', store:'Haggen — Burlington',            address:'757 Haggen Dr, Burlington',       contact:'—', phone:'555-0176', lat:48.46926, lng:-122.33895, window:['06:30','11:30'], unloadMin:40, dock:'Rear dock', kit:'harvest-wall',      tier:'anchor', notes:'Five miles from the Skagit fields. Cheapest stop to serve on the whole list.' },
  { id:'A-107', store:'Haggen — Mount Vernon',          address:'2601 E Division St, Mount Vernon',contact:'—', phone:'555-0121', lat:48.42229, lng:-122.30765, window:['07:00','11:00'], unloadMin:35, dock:'Rear', kit:'pie-and-bake',      tier:'growth', notes:'Pair with Burlington — under four miles apart.' },

  // --- Island & north Snohomish: reachable, but only on a Skagit-loaded run.
  { id:'A-108', store:'Haggen — Oak Harbor',            address:'31565 State Route 20, Oak Harbor',contact:'—', phone:'555-0189', lat:48.28927, lng:-122.65939, window:['07:00','12:00'], unloadMin:35, dock:'Rear', kit:'front-porch',       tier:'growth', notes:'Whidbey Island — the Deception Pass crossing makes this longer than the miles suggest.' },
  { id:'A-109', store:'Haggen — Stanwood',              address:'26603 72nd Ave NW, Stanwood',     contact:'—', phone:'555-0134', lat:48.23770, lng:-122.32882, window:['06:00','10:00'], unloadMin:35, dock:'Dock 1', kit:'cinderella-corner', tier:'growth', notes:'Natural pairing with Marysville and Lake Stevens on one southern run.' },
  { id:'A-110', store:'Haggen — Marysville',            address:'3711 88th St NE, Marysville',     contact:'—', phone:'555-0167', lat:48.07682, lng:-122.18053, window:['07:30','12:00'], unloadMin:35, dock:'Rear', kit:'harvest-wall',      tier:'growth', notes:'Roughly the southern edge of a comfortable single-morning run.' },
  { id:'A-111', store:'Haggen — Lake Stevens',          address:'8915 Market Place NE, Lake Stevens',contact:'—', phone:'555-0148', lat:47.99784, lng:-122.10466, window:['07:00','11:30'], unloadMin:35, dock:'Rear', kit:'front-porch',       tier:'growth', notes:'Street-level geocode — verify the exact dock before relying on the ETA.' },
  { id:'A-112', store:'Haggen — Snohomish',             address:'1301 Avenue D, Snohomish',        contact:'—', phone:'555-0159', lat:47.92776, lng:-122.09652, window:['07:00','11:00'], unloadMin:35, dock:'Rear', kit:'register-run',      tier:'growth', notes:'Furthest south worth a morning delivery.' }

  /* Haggen also has stores in Woodinville, Auburn and Olympia. All three are a
     200+ mile round trip from Sumas — the chain relationship reaches further
     than a morning delivery does. Worth a conversation about whether those go
     through Haggen's own distribution instead. */
];

/* ---------------------------------------------------------------------------
 * STORES — a reference list, not a recommendation.
 *
 * Real grocery stores across the delivery area with geocoded locations, so the
 * family doesn't have to look up an address or work out what's near what.
 * `type` is factual (co-op / independent / chain), not a judgement about who will
 * buy. `area` groups them by the run they sit on.
 *
 * Add, remove and re-tag freely — this is a phone book, and the family knows the
 * territory better than any list I can assemble.
 * ------------------------------------------------------------------------- */
HF.prospects = [
  // --- Whatcom
  { name:'Community Food Co-op — Cordata',   city:'Bellingham',   lat:48.79152, lng:-122.49236, type:'coop',        area:'whatcom' },
  { name:'Community Food Co-op — Downtown',  city:'Bellingham',   lat:48.74735, lng:-122.47622, type:'coop',        area:'whatcom' },
  { name:'Terra Organica',                   city:'Bellingham',   lat:48.75209, lng:-122.47455, type:'independent', area:'whatcom' },
  { name:'Food Pavilion',                    city:'Lynden',       lat:48.93533, lng:-122.48529, type:'independent', area:'whatcom' },
  { name:'Fred Meyer',                       city:'Bellingham',   lat:48.74357, lng:-122.46447, type:'chain',       area:'whatcom' },

  // --- Skagit
  { name:'Skagit Valley Food Co-op',         city:'Mount Vernon', lat:48.42087, lng:-122.33673, type:'coop',        area:'skagit' },
  { name:'Food Pavilion',                    city:'Anacortes',    lat:48.50893, lng:-122.61187, type:'independent', area:'skagit' },
  { name:'Fred Meyer',                       city:'Burlington',   lat:48.46704, lng:-122.33345, type:'chain',       area:'skagit' },

  // --- Snohomish
  { name:'Sno-Isle Food Co-op',              city:'Everett',      lat:47.98041, lng:-122.21332, type:'coop',        area:'snohomish' },
  { name:'Town & Country Market',            city:'Mill Creek',   lat:47.86225, lng:-122.22040, type:'independent', area:'snohomish' },
  { name:'Fred Meyer',                       city:'Everett',      lat:47.92052, lng:-122.23166, type:'chain',       area:'snohomish' },
  { name:'Fred Meyer',                       city:'Lynnwood',     lat:47.82184, lng:-122.29587, type:'chain',       area:'snohomish' },

  // --- Seattle
  { name:'Town & Country Market',            city:'Shoreline',    lat:47.74267, lng:-122.34986, type:'independent', area:'seattle' },
  { name:'PCC Community Markets',            city:'Bothell',      lat:47.79057, lng:-122.21678, type:'coop',        area:'seattle' },
  { name:'PCC Community Markets',            city:'Ballard',      lat:47.66952, lng:-122.37474, type:'coop',        area:'seattle' },
  { name:'Ballard Market',                   city:'Seattle',      lat:47.66982, lng:-122.37449, type:'independent', area:'seattle' },
  { name:'PCC — Green Lake Village',         city:'Seattle',      lat:47.68037, lng:-122.32352, type:'coop',        area:'seattle' },
  { name:'Metropolitan Market — Queen Anne', city:'Seattle',      lat:47.63622, lng:-122.35676, type:'independent', area:'seattle' }
];

HF.driveGroups = [
  { id:'whatcom',   label:'Whatcom' },
  { id:'skagit',    label:'Skagit' },
  { id:'snohomish', label:'Snohomish' },
  { id:'seattle',   label:'Seattle' }
];

/* ---------------------------------------------------------------------------
 * ORIGINS — where a truck can load.
 *
 * This is the thing the first version of these tools got wrong. It assumed one
 * depot. Honey Farms has three relevant places, ~50 miles apart:
 *
 *   Sumas    — the stand, the owner's home, and the specialty patch (Whatcom)
 *   Skagit   — contract fields growing the bulk of the crop, ~50 mi south
 *   Ferndale — where the crew lives, between the two
 *
 * Loading a Skagit-grown southern run out of Sumas costs 40–50 miles EACH WAY.
 * On a Bellingham run the answer flips. So the origin is a real decision every
 * delivery morning, and the route planner now compares them instead of assuming.
 *
 * `canLoad` marks the places product actually ships from. Ferndale is a crew
 * staging point, not a loading point — it changes when the day starts, not what
 * is on the truck.
 * ------------------------------------------------------------------------- */
HF.origins = [
  { id:'O-SUMAS', name:'Sumas — stand & specialty patch', short:'Sumas',
    lat:48.99993, lng:-122.26087, canLoad:true,
    note:'520 Garfield St. Specialty and heirloom come from here. Exact to the address.' },
  { id:'O-SKAGIT', name:'Skagit County contract fields', short:'Skagit',
    lat:48.42004, lng:-122.32642, canLoad:true, approximate:true,
    note:'⚠ Mount Vernon town centre standing in for the real fields — needs the actual coordinates.' },
  { id:'O-FERNDALE', name:'Ferndale — crew base', short:'Ferndale',
    lat:48.84666, lng:-122.58972, canLoad:false,
    note:'Where the helping family lives. Staging point, not a loading point.' }
];

HF.origin = function (id) {
  return HF.origins.filter(function (o) { return o.id === id; })[0] || HF.origins[0];
};

HF.trucks = [
  { id:'T-1', name:'Big truck (26 ft box)', binCap: 26, lbCap: 12000 },
  { id:'T-2', name:'Flatbed + trailer',     binCap: 18, lbCap: 9000  },
  { id:'T-3', name:'Pickup (top-ups)',      binCap: 6,  lbCap: 3000  }
];

/* Order lifecycle. Kept deliberately short — every extra status is a status
   somebody has to remember to tap. */
HF.statuses = [
  { id:'draft',     label:'Draft',        pill:'',          hint:'Being built. Not committed.' },
  { id:'confirmed', label:'Confirmed',    pill:'pill-info', hint:'Customer said yes. Counts against inventory.' },
  { id:'scheduled', label:'Scheduled',    pill:'pill-info', hint:'On a delivery run with a date.' },
  { id:'loaded',    label:'Loaded',       pill:'pill-honey',hint:'On the truck, verified against the pick list.' },
  { id:'delivered', label:'Delivered',    pill:'pill-ok',   hint:'Dropped and display built. Photo captured.' },
  { id:'invoiced',  label:'Invoiced',     pill:'pill-ok',   hint:'Paperwork out.' },
  { id:'paid',      label:'Paid',         pill:'pill-ok',   hint:'Money in.' }
];

/* Seed orders so the dispatch board and driver sheet have something real to show. */
HF.seedOrders = [
  { id:'HF-1041', accountId:'A-101', date:'2026-10-05', status:'delivered', kit:'harvest-wall',
    lines:[['BIN-JACK-LG',4],['BIN-SPECIALTY',1],['BU-MINI',3],['ST-STRAW',10],['CS-STALK',8]], po:'PM-88213' },
  { id:'HF-1042', accountId:'A-109', date:'2026-10-12', status:'scheduled', kit:'cinderella-corner',
    lines:[['BIN-SPECIALTY',2],['BIN-WHITE',1],['BU-GOURD',2],['MUM-9',8],['ST-STRAW',4]], po:'DL-4417' },
  { id:'HF-1043', accountId:'A-102', date:'2026-10-12', status:'scheduled', kit:'front-porch',
    lines:[['BIN-JACK-LG',2],['BIN-JACK-MD',1],['BIN-WHITE',1],['BU-MINI',2],['CS-STALK',6],['ST-STRAW',8],['MUM-9',6]], po:'BF-2210' },
  { id:'HF-1044', accountId:'A-104', date:'2026-10-12', status:'confirmed', kit:'harvest-wall',
    lines:[['BIN-JACK-XL',1],['BIN-JACK-LG',3],['BIN-SPECIALTY',1],['BU-GOURD',3],['ST-STRAW',10],['CS-STALK',8]], po:'SP-7731' },
  { id:'HF-1045', accountId:'A-107', date:'2026-10-13', status:'confirmed', kit:'pie-and-bake',
    lines:[['BIN-PIE',2],['BU-MINI',1],['ST-STRAW',2],['IC-INDIAN',1]], po:'WG-1902' },
  { id:'HF-1046', accountId:'A-105', date:'2026-10-13', status:'draft', kit:'register-run',
    lines:[['BU-MINI',4],['BU-GOURD',2]], po:'' }
];

/* ---------------------------------------------------------------------------
 * GALLERY — the family's own photographs.
 *
 * A hand-curated manifest rather than a live Instagram feed, on purpose. A live
 * embed needs a third-party script from instagram.com, which means it breaks with
 * no signal, slows every page load, drops Meta tracking onto the farm's site, and
 * shows whatever was posted most recently — including a gap. A curated list loads
 * instantly, works offline, and always shows their best work.
 *
 * Add entries as photos land in assets/img/farm/. Anything listed here appears on
 * the home page; entries whose `kit` matches a kit id also replace that kit's
 * placeholder tile on displays.html.
 * ------------------------------------------------------------------------- */
HF.gallery = [
  { file: 'hero-heirloom-color.jpg', hero: true,
    alt: 'Peach and blue-grey heirloom pumpkins stacked in colour blocks',
    caption: 'Sorted by colour, not by size.' },
  { file: 'kit-harvest-wall.jpg', kit: 'harvest-wall',
    alt: 'A long tiered pumpkin display along a storefront, built on crates',
    caption: 'Three heights, running the length of the entry.' },
  { file: 'kit-front-porch.jpg', kit: 'front-porch',
    alt: 'Pumpkins in wooden crates cascading onto the sidewalk outside a store entrance',
    caption: 'Crates up top, spill onto the ground. It reads from the car park.' },
  { file: 'kit-cinderella-corner.jpg', kit: 'cinderella-corner',
    alt: 'A pile of blue, peach and white heirloom pumpkins beside a store entrance',
    caption: 'All heirloom, no carving stock. This is the one people photograph.' },
  { file: 'display-strawbale.jpg',
    alt: 'White and blue-grey pumpkins stepped up straw bales with corn stalks behind',
    caption: 'Straw bales make the steps; corn stalks make the height.' },
  { file: 'white-pumpkins-haggen.jpg',
    alt: 'A mass of white pumpkins on Haggen locally-grown crates',
    caption: 'The white ones stop people. They always have.' },
  { file: 'farm-stand.jpg',
    alt: 'The roadside farm stand with wooden trays of pumpkins along a picket fence',
    caption: 'The stand on Garfield St.' },
  { file: 'gourds.jpg',
    alt: 'A dense mass of warty green, orange and yellow ornamental gourds',
    caption: 'Gourds. Cheapest way to make a display look full.' },
  { file: 'variety-jarrahdale.jpg',
    alt: 'A hand holding up a blue-grey Jarrahdale pumpkin above a display',
    caption: 'Jarrahdale. Keeps on a porch for months.' },
  { file: 'display-cornstalks.jpg',
    alt: 'Corn stalks tied against a brick pillar above a tiered pumpkin display',
    caption: 'Stalks against the pillar — the vertical the display needs.' },
  { file: 'variety-warty.jpg',
    alt: 'Warty green-and-orange pumpkins stacked on straw bales',
    caption: 'Warty ones. Kids pick these every time.' },
  { file: 'haggen-crates.jpg',
    alt: 'Heirloom pumpkins stacked on stencilled wooden Haggen crates',
    caption: '' }
];

/* The gallery is the real reference library now — what a good build looks like,
   in their own photographs, instead of my description of one. */
HF.heroPhoto = function () {
  return HF.gallery.filter(function (g) { return g.hero; })[0] || HF.gallery[0] || null;
};

HF.galleryFor = function (kitId) {
  return HF.gallery.filter(function (g) { return g.kit === kitId; })[0] || null;
};

/* ---------------------------------------------------------------------------
 * Helpers used across pages.
 * ------------------------------------------------------------------------- */
HF.product = function (sku) { return HF.products.find(function (p) { return p.sku === sku; }); };
HF.account = function (id)  { return HF.accounts.find(function (a) { return a.id === id; }); };
HF.kit     = function (id)  { return HF.kits.find(function (k) { return k.id === id; }); };
HF.status  = function (id)  { return HF.statuses.find(function (s) { return s.id === id; }) || HF.statuses[0]; };

HF.money = function (n) {
  return '$' + (Math.round(n * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};
HF.money0 = function (n) { return '$' + Math.round(n).toLocaleString('en-US'); };

/* Bins are the unit that fills a truck; ½-bushels, bales and bundles are not.
   Counting them separately is what keeps the load plan honest. */
HF.isBin = function (sku) {
  var p = HF.product(sku);
  return !!p && /bin/.test(p.unit);
};

HF.orderTotals = function (lines) {
  var subtotal = 0, bins = 0, weight = 0, pieces = 0;
  (lines || []).forEach(function (l) {
    var p = HF.product(l[0]);
    if (!p) return;
    subtotal += p.price * l[1];
    weight   += p.weight * l[1];
    pieces   += p.pieces * l[1];
    if (HF.isBin(p.sku)) bins += l[1];
  });
  var brk = HF.priceBreaks.filter(function (b) { return bins >= b.minBins; }).pop();
  var discount = brk ? subtotal * brk.discount : 0;
  return { subtotal: subtotal, bins: bins, weight: weight, pieces: pieces,
           discount: discount, brk: brk, total: subtotal - discount };
};

HF.kitLines = function (kitId) {
  var k = HF.kit(kitId);
  return k ? k.lines.map(function (l) { return [l[0], l[1]]; }) : [];
};
