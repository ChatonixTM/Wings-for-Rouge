/* world-life790.js - BOARD 790 PART B, LIFE EVERYWHERE (Wings for Rouge). Ship #138, Nov 13 2026. Every number DRAFT (unmeasured on her phone).
   Marth, Nov 13 2026, verbatim: "I want the whole world built at least as nice as the current game looks ... His map look nice like miles morales spider
   man. Can interact with all living things and many inanimate objects. Moving or stationary." / "lock tf in ... I want results tho brother."
   The bar: Yegor Sak's COO (a Toronto pigeon game): "a living city: traffic, pedestrians, flocks, boats, weather, day/night ... rush-hour traffic".

   WHAT ROUGE SEES, wherever the real map has streets (not one city): people on the sidewalks of the real streets, more downtown than in the suburbs,
   most at the rush hours, fewer and fewer through the night (859: never none in the heart of a town); joggers and walkers (some with a dog) on the park paths; people sitting on the grass in the parks, waiting at
   the stops, a busker with a ring of listeners downtown; cars on the real roads by class (motorways full, side streets light), queueing at the
   junctions' lights and braking for the car ahead, keeping to the side of the road the country drives on, headlights and tail lights at night; buses
   that stop; streetcars on the real tram lines (a rail line that runs IN a street is a tram: Toronto's red streetcars are the proof) and trains on the
   rest, both stopping and lit at night; pigeons pecking on the sidewalks and in the squares that LIFT AND SCATTER when she flies low through them, and
   settle again; gulls wheeling over harbours, lakes and rivers that veer off when she cuts through; ducks on park ponds; sailboats, motorboats and a
   ferry on the harbours and lakes, boats on the rivers. In the country: a car now and then on the highway, a walker on a track; the wild animals stay
   world-animals.js's (it already has them by realm).

   REUSED, NOT REWRITTEN (MBAEEMP): world-features.js's listener feed (WFR_FEATURES.onTile: its OpenStreetMap roads with their class and drawn width,
   rail lines, water, landuse, landcover, buildings and shops; OpenFreeMap / OpenMapTiles, ODbL, already credited on screen by that module; this
   module draws no map data, only things moving on it); world-traffic.js's one-program pattern (Lambert + the travel ground's shrink-and-curve per
   instance, the keeper instance that compiles the program at load, the placing in scene.onBeforeRender so a recentre never shows) and its seeds;
   world712-travel.js's drawn ground (st.H) and frame; WFR_WORLD for every lat/lon. NEW (nothing on the shelf at these sizes; procedural, our own
   code, flat-shaded like the house's kit): the figure (one body, posed in the vertex shader: walk, stand, sit, busk), the dog, the car, the bus, the
   streetcar, the train car, three boats, the pigeon, the gull and the duck.

   THE BUDGET (limits set before the first run, measured after): hard caps per mesh (C.CAP), 1,500 agents at most, 16 draws at most (one per kind,
   only when something of it is near), people within 420 m (the full figure within 140 m, a three-box figure beyond), cars within 760 m (full within
   220 m), transit within 1.4 km; the map's tiles read in slices of 2.5 ms; lists refreshed twice a second; far agents placed every other frame.

   READY FOR PART C (interaction): every living thing here is a handle: near(x, z, r, kinds) and get(id) give { id, kind, what, where(), startle(x, z),
   rideable, seat() } (where() in the frame's metres and lat/lon; startle() makes people hurry off, cars brake, birds scatter; seat() is the roof or
   deck of a bus, streetcar, train or boat for a ride). ONE interaction is wired now, the proof: pigeons and gulls scatter when she flies low through.

   THE PAGE HANDS IT NOTHING NEW: world-traffic.js calls WFR_LIFE790.init(ctx) from its own init and tick(dt) from its own tick (ctx = { THREE, scene,
   renderer, S, TR: TRAVEL712, classic }). Standard only: Classic is frozen (board 645), init refuses there and nothing is made. */
window.WFR_LIFE790 = (function () {
  'use strict';
  var C = { LAYER: 7, NEAR: 1.02, REFRESH: 0.5, GRID: 8, ACT_R: 760, DROP_R: 960, P_ON: 480, P_OFF: 600, NEW_CELLS: 4, SPAWNS: 40, INGEST_MS: 2.5, TARGET_EVERY: 15,
    P_R: 420, P_NEAR: 140, C_R: 760, C_NEAR: 220, T_R: 1400, F_R: 300, W_R: 1100, AGENTS: 1500, H_EVERY: 3, H_BUDGET: 1500, STEP: 25, CELL_CAP: { walk: 110, car: 80 },
    CAP: { personN: 240, personF: 420, prop: 12, dog: 48, car: 180, carF: 240, bus: 20, tram: 36, train: 48, sail: 12, motor: 12, ferry: 3, pigeon: 300, gull: 72, duck: 40, cart: 24 },   /* 830: the golf carts */
    SCALE: { pigeon: 1.7, gull: 1.4, duck: 1.4, person: 1.12, personFar: 1.3 },   /* a little larger than life, so a figure reads from her height (DRAFT) */
    SCATTER: { R: 30, AGL: 75, R3: 14, AIR: [9, 14], GULL_R: 26 },
    /* 859: the lights (light859: ONE rule, read by the cars and by the lamps). Of CYCLE s a street has red for RED, then green, then AMBER; the street across is half a cycle on, so there is a
       second of red both ways and never green both ways (RED was 18: green both ways for 2 s, unseen while no lamp was drawn). LINE: a nose waits this far short of the crossing's edge, behind the
       drawn zebra. LAMP: how near her a post is drawn and how many at most, by the phone's detail step (safe853.js: Full, Lighter, Light, Lightest); BACK m behind the line, tried in turn.
       HER: cars mind her (see859 below). SIDE the room beside her on the road, WALK on the sidewalk, GAP how short of her it waits, MIN the least ever, ROUND s before it goes round her, WAIT s before
       it gives up and fades, CREEP and EASY m/s (round her, and by her). All DRAFT, unmeasured on her phone. */
    SIGNAL: { CYCLE: 40, RED: 21, AMBER: 3, LINE: 5.4 }, LAMP: { ON: true, R: [260, 190, 130, 90], CAP: [64, 40, 24, 12], SCALE: 1.2, BACK: [-0.4, 0.8, 2, 3.4, -1.6] },
    HER: { ON: true, SIDE: 1.25, WALK: 0.45, GAP: 4.5, MIN: 1.6, ROUND: 4.5, WAIT: 8, CREEP: 3.4, EASY: 6 },
    /* 859 THE THICK OF THE STREET (weigh859 and what follows it, below). As many cars and people in all as before, or fewer, but their share falls with the distance from HER. CARS: how many times its old share a road
       carries [in the thick of it, far from her, and what a tall heart of a town adds to the first]; WALKERS the same [main street, side street], each [thick, far], for a tall heart (houses over TALL m), any other
       heart, and where people live. LAND: how much of the gathering the land takes (the country none). MAIN, SIDE, WALK, WALKSIDE: the rings, metres from her: the thick is whole within the first and gone at the second
       (a side street's are smaller: houses hide it). It reaches AHEAD s of her flight on (REACH m at most) and thins out as she climbs from AGL[0] to AGL[1] m: from high up a town is seen whole. SIGHT: nearer to her
       eye than this nobody comes or goes where she could see it. STEP: how much of it each detail step of her phone keeps. MOST: cars and walkers in all, by those steps. DRAFT, unmeasured on her phone. */
    GATHER: { ON: true, CARS: { motorway: [1.4, 0.8, 0], trunk: [1.8, 1, 0], primary: [3.4, 1, 0], secondary: [4.3, 1, 0], tertiary: [4, 0.8, 0], minor: [1.4, 0.4, 1], busway: [1, 0.6, 0] },
      WALKERS: { HEART: [[8, 0.9], [2, 0.35]], TOWN: [[6, 0.9], [0.9, 0.4]], HOMES: [[3, 0.8], [1.7, 0.7]] }, TALL: 45, LAND: { core: 1, res: 0.5, ind: 0.5, park: 0.6, none: 0 },
      MAIN: [250, 430], SIDE: [120, 250], WALK: [180, 330], WALKSIDE: [100, 220], AHEAD: 4, REACH: 130, AGL: [150, 420], SIGHT: 190, STEP: [1, 1, 0.6, 0.35], MOST: { car: [360, 360, 260, 190], man: [430, 430, 320, 230] }, OVER: [3, 0.9], LOW: 0.2 } /* LOW, Dec 24: how much of the thick of its cars a town without tall houses keeps: Kingston's junctions could not clear more (a car stood 129 s with a queue behind it). OVER: by day and by night, how many times the hour's own number (evenly spread) there may be in all: at night the caps never bit, and the thick of it was simply more, three times as many at 4 am */,
    /* 859: the light a car lays on the road at night (beam859 below), metres: LONG how far ahead it reaches, WIDE half its width, BACK the red behind it (how far, half its width), UP how far over the road it lies, TOEYE the share
       of the way to her eye it is moved, so a road that is not quite flat never cuts it. K how strong it is on its middle line, RED the tail lights', rolling and braking (or standing), FAR how much stronger both are from FROM metres to FROM + 260 (from high up a street is a string of lights); OVER how much of the paint under it
       it covers (0 only adds light, 1 hides it); HEAD and TAIL their colours on the screen; R how near her a car must be, by her phone's detail step. DRAFT, his eye decides. */
    BEAM: { ON: true, LONG: 9.5, WIDE: 2.5, BACK: [2.6, 1.35], UP: 0.05, TOEYE: 0.002, K: 0.6, RED: [0.42, 0.8], FAR: 0.7, FROM: 140, OVER: 0.5, HEAD: [0.86, 0.75, 0.55], TAIL: [0.78, 0.06, 0.04], R: [760, 760, 520, 360] },
    /* 854: people give way (see854 below). T the look ahead (s); CLEAR the room between two people's middles as they pass (m); LAT the most a walker
       steps aside for someone walking, STILL for someone standing, WALL toward the wall side of its sidewalk (m); SLOW the pace kept while giving way;
       LAT_V how fast it steps aside (m/s); CELL the grid (m); WAIT how long a stand-off lasts before one turns back (s); LEVEL the most two people's heights differ and still meet (m: a figure stands 1.8 m to its
       hair, 2 m at its 1.12 scale; more, and one is on another level, a road above a pool, a bridge). DRAFT, unmeasured on her phone. */
    WAY: { ON: true, T: 3, CLEAR: 0.9, LAT: 0.8, STILL: 1.2, WALL: 0.5, SLOW: 0.25, LAT_V: 0.9, CELL: 4, WAIT: 3, LEVEL: 2 },
    /* 859: where people walk on a sidewalk (walk859 below), metres: KERB from the kerb (clear of the lamps), TREE clear of the trees' line on its house side and TIN on its street side, EDGE short of its far edge,
       WALL their room to a house, LOOK how far ahead they look for one, SLIDE how fast they change lane (m/s); STEP how fast a foot goes up or down a kerb (m/s), UP a sole over what it stands on; CORNER the furthest step onto the next street (m), GLIDE how fast it is walked (m/s), TURN how fast anyone turns (a share a second). DRAFT. */
    FOOT: { ON: true, KERB: 0.78, TREE: 0.42, TIN: 0.36, EDGE: 0.1, WALL: 0.28, LOOK: 1.5, SLIDE: 0.9, STEP: 1.5, UP: 0.02, CORNER: 5, GLIDE: 1.6, TURN: 6 } };
  var D2R = Math.PI / 180;
  var X = null, st = { inited: false, enabled: true, fault: null, why: null, mode: 'off', t: 0, frame: 0, acc: 0, tgAcc: 0, tgtAcc: 0, f: null, ep: 0, tiles: new Map(), queue: [], cells: new Map(), agents: [], flocks: [], loops: [],
    lists: {}, mesh: {}, U: null, ids: 0, byId: new Map(), ms: [], msMax: 0, placeMs: 0, ingestMs: 0, ingestMax: 0, tilesIn: 0, scatters: 0, gullVeers: 0, lastScatter: null, refMax: 0, placeMax: 0, hooked: false, her: null, hour: 10, night: 0, spawned: 0, hBudget: 0, listenFault: null, hookFault: null, lanes: new Map(), lit: [], litNew: false, litEp: -1, litT: 0, vx9: 0, vz9: 0, sp9: 0, vt9: 0, half9: 0, lv9: 0, pv9: -1, pe9: -1, pf9: -9, close9: [], cx9: 0, cz9: 0, ce9: -1, ll9: null, wake9: [], nBus: 0, wantBus: 0, agl: 0 };   /* 859: lit, the posts drawn now */

  /* ---------- seeds (world-animals.js's: the same place gives the same life, on every visit and every phone) ---------- */
  function hash(s) { var h = 2166136261 >>> 0; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; }
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function pick(r, a) { return a[Math.floor(r() * a.length) % a.length]; }
  function hex(h) { return [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]; }

  /* ---------- the place: which side of the road, whose faces, which streetcar (DRAFT tables, Marth's pen) ---------- */
  var LEFT = [[49.8, 60.9, -10.7, 1.8], [24, 46, 122.9, 146], [-44, -10, 112, 154], [-47.5, -34, 166, 179], [6, 35.5, 68, 89], [23.5, 37, 60.8, 77.8], [20.5, 26.7, 88, 92.7], [5.6, 20.5, 97.3, 105.7],
    [-11, 7.4, 95, 141], [22.1, 22.6, 113.8, 114.5], [-35, -17, 15, 36], [-17, -8, 22, 41], [-11.8, 5, 29.3, 42], [17.6, 18.6, -78.5, -76.1], [20.9, 27.3, -80.5, -72.7], [10, 11.4, -62, -60.5], [13, 13.4, -59.7, -59.4], [1.2, 8.6, -61.5, -54], [34.5, 35.8, 32.2, 34.7], [35.8, 36.1, 14.1, 14.6]];
  function inBoxes(B, lat, lon) { for (var i = 0; i < B.length; i++) { var b = B[i]; if (lat >= b[0] && lat <= b[1] && lon >= b[2] && lon <= b[3]) return true; } return false; }
  var SKIN = { dark: [0x2e1a12, 0x3b2219, 0x4a2c1e, 0x5a3624, 0x6b412b, 0x7d4e33], mid: [0x6b412b, 0x8a5a3c, 0x9a6a48, 0xb5835e, 0xc69472], light: [0xb5835e, 0xcf9f7a, 0xe2b996, 0xf0cfb2, 0xf3d6c0], east: [0xc69472, 0xd8aa84, 0xe6bf9a, 0xf0cfb2],
    all: [0x3b2219, 0x5a3624, 0x7d4e33, 0x9a6a48, 0xb5835e, 0xcf9f7a, 0xe2b996, 0xf0cfb2] };
  function skins(lat, lon) {
    if (lat > 9 && lat < 27 && lon > -90 && lon < -59) return SKIN.dark;               // the Caribbean
    if (lat > -35 && lat < 17 && lon > -18 && lon < 52) return SKIN.dark;               // Africa south of the Sahara
    if (lat > 5 && lat < 37 && lon > 60 && lon < 92) return SKIN.mid;                   // South Asia
    if (lat > 18 && lat < 50 && lon > 98 && lon < 146) return SKIN.east;                // East Asia
    if (lat > 35 && lat < 71 && lon > -11 && lon < 45) return SKIN.light;               // Europe
    return SKIN.all;                                                                    // the Americas' cities and the rest: everyone
  }
  var TOPS = [0xf2c94c, 0x2d9cdb, 0xeb5757, 0x27ae60, 0xf7f7f2, 0xf2994a, 0x9b51e0, 0x56ccf2, 0x1d1d1f, 0xff8fab, 0x00a86b, 0x3a3f58, 0x8d6e63, 0xb0bec5, 0x7b1e3a, 0xd9c7a7].map(hex);
  var BOTS = [0x34508a, 0x2a3f6b, 0xc2b280, 0x222225, 0x4b4b50, 0x6b4f3a, 0x37474f, 0x1f2a44, 0x8d8d8d].map(hex);
  var CARS = [0xf4f4f2, 0xf4f4f2, 0x1b1b1d, 0x1b1b1d, 0xa9adb3, 0xa9adb3, 0x6d7278, 0xb3261e, 0x1f4e9a, 0x24452e, 0x7a5c3e, 0xd8c9a3, 0x2f6f8f].map(hex), TAXI = hex(0xf3c316);
  var TRAMS = [[0xd0201b, 0xf2f2ee], [0xf0c419, 0xf2f2ee], [0x1f5fa8, 0xf2f2ee], [0x2e8b57, 0xf2f2ee], [0xf2f2ee, 0xc8261d]].map(function (p) { return [hex(p[0]), hex(p[1])]; });
  var TRAINS = [[0x2f7d4f, 0xf2f2ee], [0xb9bec4, 0x1f4e9a], [0xb9bec4, 0xc8261d], [0x2b4a7a, 0xf0c419]].map(function (p) { return [hex(p[0]), hex(p[1])]; });
  var BUSES = [[0xd0201b, 0xf2f2ee], [0x1f5fa8, 0xf2f2ee], [0x2e8b57, 0xf2f2ee], [0xf2f2ee, 0x1f5fa8], [0xf0c419, 0x222222]].map(function (p) { return [hex(p[0]), hex(p[1])]; });
  var DOGS = [0x8a5a2b, 0x1d1d1d, 0xe8e0d0, 0xc8964f, 0x6b6b6b, 0xd9b77a].map(hex);
  var PIGEONS = [0x8b93a0, 0x7d8592, 0x9aa2ae, 0x6f7480, 0xa59a8c, 0xd8d8d4].map(hex), SHEEN = [0x4f8a6e, 0x6e4f8a, 0x5d7f86].map(hex);
  var SAILS = [0xf7f7f2, 0xf7f7f2, 0xeb5757, 0x2d9cdb, 0xf2c94c].map(hex), HULLS = [0xf4f4f2, 0x1f4e9a, 0xb3261e, 0x24452e, 0xf4f4f2].map(hex), FERRY = [hex(0xf4f4f2), hex(0x1f4e9a)];
  /* ---------- 830: HOW PEOPLE DRESS IN NORTH AFRICA AND THE MIDDLE EAST TODAY (DRAFT shares, Marth's pen; respectful, varied, never a costume).
     The region is WFR_SACRED830.region (world-features.js): rough country boxes, Israel apart (nobody dressed by guess there). Many in everyday
     Western clothes everywhere, most in the big cities; the robes and headwear as each country truly wears them. Persians are not Arabs: Iran has
     its own (the manteau or the chador and a scarf; the men in Western clothes). Elsewhere people stay exactly as they were. ---------- */
  var RC = { white: [0.95, 0.95, 0.93], cream: [0.92, 0.88, 0.78], beige: [0.8, 0.72, 0.58], sand: [0.76, 0.66, 0.5], grey: [0.6, 0.6, 0.62], lgrey: [0.8, 0.8, 0.8], brown: [0.5, 0.38, 0.28], dbrown: [0.34, 0.25, 0.19],
    navy: [0.17, 0.2, 0.33], black: [0.07, 0.07, 0.08], olive: [0.42, 0.42, 0.3], khaki: [0.62, 0.56, 0.42], slate: [0.42, 0.48, 0.56], indigo: [0.16, 0.2, 0.44], shemagh: [0.85, 0.48, 0.48], kufiya: [0.55, 0.55, 0.56] };
  var SCARF = [[0.85, 0.32, 0.42], [0.25, 0.45, 0.7], [0.93, 0.9, 0.85], [0.1, 0.1, 0.11], [0.52, 0.34, 0.6], [0.3, 0.55, 0.45], [0.88, 0.7, 0.38], [0.6, 0.24, 0.26], [0.74, 0.65, 0.56], [0.2, 0.55, 0.6], [0.95, 0.6, 0.55], [0.92, 0.75, 0.8]];
  var BRIGHT = [[0.85, 0.2, 0.45], [0.2, 0.6, 0.55], [0.55, 0.25, 0.65], [0.95, 0.7, 0.2], [0.9, 0.35, 0.2], [0.2, 0.4, 0.75], [0.3, 0.65, 0.3]];
  var COAT = [[0.78, 0.7, 0.58], [0.17, 0.2, 0.33], [0.1, 0.1, 0.11], [0.5, 0.5, 0.52], [0.42, 0.42, 0.3], [0.55, 0.38, 0.32], [0.68, 0.62, 0.66]];
  var SKIN830 = { north: [0xe6c3a0, 0xd8aa84, 0xc69472, 0xb5835e, 0x9a6a48, 0x7d4e33], nile: [0xd8aa84, 0xc69472, 0xb5835e, 0x9a6a48, 0x8a5a3c, 0x6b412b], sahel: [0x7d4e33, 0x6b412b, 0x5a3624, 0x4a2c1e, 0x3b2219, 0x8a5a3c],
    gulf: [0xd8aa84, 0xc69472, 0xb5835e, 0x9a6a48, 0x8a5a3c, 0x6b412b, 0xe6bf9a], east: [0xf0cfb2, 0xe6bf9a, 0xd8aa84, 0xc69472, 0xb5835e, 0x9a6a48] };
  var REGSKIN = { maghreb: 'north', amazigh: 'north', libya: 'north', tuareg: 'sahel', egypt: 'nile', sudan: 'sahel', gulf: 'gulf', gulf_city: 'gulf', levant: 'east', iraq: 'gulf', kurd: 'east', turkey: 'east', iran: 'east' };
  function W4(c, f) { return [c[0], c[1], c[2], f]; }
  function west(r, a) { a.c1 = pick(r, TOPS); a.c2 = pick(r, BOTS); a.c4 = null; }
  function scarfOn(r, a, top, bot, robe) { a.c1 = top; a.c2 = bot; a.c4 = W4(pick(r, SCARF), 2 + (robe ? 1 : 0)); }
  function outfit830(reg, r, a) {   // sets a.c1 (top), a.c2 (legs or robe), a.c4 (headwear rgb + what is worn: 1 robe, 2 headwear, 4 agal)
    var man = r() < 0.52, u = r(), c, h;
    if (reg === 'gulf' || reg === 'gulf_city') { var wst = reg === 'gulf_city' ? 0.55 : 0.2;   /* the UAE and Qatar: most of the people in the street are from abroad */
      if (u < wst) { if (!man && r() < 0.35) scarfOn(r, a, pick(r, TOPS), pick(r, BOTS), false); else west(r, a); return; }
      if (man) { c = r() < 0.8 ? RC.white : pick(r, [RC.cream, RC.lgrey, RC.beige]); h = r(); a.c1 = c; a.c2 = c; a.c4 = h < 0.5 ? W4(RC.white, 1 + 2 + (r() < 0.75 ? 4 : 0)) : h < 0.9 ? W4(RC.shemagh, 1 + 2 + (r() < 0.75 ? 4 : 0)) : W4(c, 1); return; }
      a.c1 = RC.black; a.c2 = RC.black; a.c4 = W4(r() < 0.85 ? RC.black : pick(r, SCARF), 3); return; }
    if (reg === 'egypt' || reg === 'sudan') {
      if (man) { if (u < (reg === 'sudan' ? 0.5 : 0.62)) { west(r, a); return; } c = reg === 'sudan' ? RC.white : pick(r, [RC.grey, RC.beige, RC.slate, RC.white, RC.brown, RC.lgrey]); a.c1 = c; a.c2 = c; a.c4 = (reg === 'sudan' || r() < 0.25) ? W4(RC.white, 3) : W4(c, 1); return; }
      if (reg === 'sudan' && u < 0.7) { c = pick(r, BRIGHT.concat([RC.white])); a.c1 = c; a.c2 = c; a.c4 = W4(c, 3); return; }   /* the toob: one bright cloth, robe and head */
      if (u < 0.72) { scarfOn(r, a, pick(r, COAT.concat(TOPS.slice(0, 6))), pick(r, BOTS.concat([RC.black, RC.navy])), r() < 0.3); return; } if (u < 0.86) { a.c1 = RC.black; a.c2 = RC.black; a.c4 = W4(RC.black, 3); return; } west(r, a); return; }
    if (reg === 'maghreb' || reg === 'amazigh' || reg === 'libya') { var am = reg === 'amazigh';
      if (man) { if (u < (am ? 0.45 : 0.62)) { west(r, a); return; } c = pick(r, [RC.beige, RC.brown, RC.grey, RC.cream, RC.dbrown, RC.white, RC.sand]); a.c1 = c; a.c2 = c; a.c4 = r() < 0.3 ? W4(c, 3) : am && r() < 0.3 ? W4(RC.white, 3) : W4(c, 1); return; }   /* the djellaba, its hood up on some */
      if (am && u < 0.5) { a.c1 = pick(r, BRIGHT); a.c2 = pick(r, BRIGHT); a.c4 = W4(pick(r, BRIGHT.concat([RC.black])), 3); return; }   /* the Amazigh dress, bright, a bright scarf */
      if (u < (reg === 'libya' ? 0.75 : 0.5)) { scarfOn(r, a, pick(r, COAT.concat(TOPS.slice(0, 6))), pick(r, BOTS), false); return; } if (u < 0.65) { c = pick(r, BRIGHT.concat([RC.cream, RC.beige])); a.c1 = c; a.c2 = c; a.c4 = W4(pick(r, SCARF), 3); return; } west(r, a); return; }
    if (reg === 'tuareg') { if (man) { if (u < 0.3) { west(r, a); return; } c = pick(r, [RC.indigo, RC.white, RC.slate, RC.indigo]); a.c1 = c; a.c2 = c; a.c4 = W4(r() < 0.6 ? RC.indigo : RC.white, 3); return; }   /* the tagelmust, indigo or white */
      c = pick(r, BRIGHT.concat([RC.indigo])); a.c1 = c; a.c2 = c; a.c4 = W4(pick(r, BRIGHT.concat([RC.black])), 3); return; }
    if (reg === 'levant' || reg === 'iraq') {
      if (man) { if (u < (reg === 'iraq' ? 0.62 : 0.78)) { west(r, a); if (r() < 0.12) a.c4 = W4(reg === 'levant' && r() < 0.5 ? RC.kufiya : RC.shemagh, 2); return; } c = pick(r, [RC.white, RC.grey, RC.beige, RC.brown, RC.lgrey]); a.c1 = c; a.c2 = c; a.c4 = r() < 0.6 ? W4(r() < 0.6 ? RC.shemagh : RC.kufiya, 1 + 2 + 4) : W4(c, 1); return; }
      if (reg === 'iraq' && u < 0.45) { a.c1 = RC.black; a.c2 = RC.black; a.c4 = W4(RC.black, 3); return; } if (u < 0.6) { scarfOn(r, a, pick(r, COAT.concat(TOPS.slice(0, 6))), pick(r, BOTS), r() < 0.3); return; } west(r, a); return; }
    if (reg === 'kurd') { if (man) { if (u < 0.55) { west(r, a); return; } c = pick(r, [RC.khaki, RC.olive, RC.grey, RC.brown, RC.navy]); a.c1 = c; a.c2 = c; a.c4 = r() < 0.5 ? W4(RC.kufiya, 2) : null; return; }   /* the shal u shapik, a turban on some */
      if (u < 0.5) { c = pick(r, BRIGHT); a.c1 = c; a.c2 = c; a.c4 = W4(pick(r, SCARF.concat(BRIGHT)), 3); return; } if (u < 0.75) { scarfOn(r, a, pick(r, TOPS), pick(r, BOTS), false); return; } west(r, a); return; }
    if (reg === 'turkey') { if (man || u > 0.5) { west(r, a); return; } if (u < 0.45) { c = pick(r, COAT); scarfOn(r, a, c, r() < 0.6 ? c : pick(r, BOTS), r() < 0.6); return; } a.c1 = RC.black; a.c2 = RC.black; a.c4 = W4(RC.black, 3); return; }
    if (reg === 'iran') { if (man) { west(r, a); a.c1 = pick(r, [RC.black, RC.navy, RC.grey, RC.dbrown, RC.white, RC.slate].concat(TOPS.slice(0, 4))); return; }
      if (u < 0.3) { a.c1 = RC.black; a.c2 = RC.black; a.c4 = W4(RC.black, 3); return; } if (u < 0.85) { c = pick(r, COAT); scarfOn(r, a, c, r() < 0.5 ? c : pick(r, BOTS.concat([RC.black])), r() < 0.5); return; } west(r, a); return; }
    west(r, a);
  }
  function dressReg(a, r, T) { a.c3 = hex(pick(r, SKIN830[REGSKIN[T.reg]] || T.skins)); outfit830(T.reg, r, a); if (a.c4 && (a.c4[3] & 1)) a.gait = Math.min(a.gait || 0.5, 0.32); a.reg = T.reg; }
  var POLO = [hex(0xf7f7f2), hex(0x1f2a44), hex(0xa7c7e7), hex(0xf2b8c6), hex(0x2e8b57), hex(0xd0201b), hex(0xf2c94c)], SLACKS = [hex(0xd9c7a7), hex(0x1f2a44), hex(0xf2f2ee), hex(0x4b4b50), hex(0x8d8d8d)];
  function golfDress(a, r, T) { a.c1 = pick(r, POLO); a.c2 = pick(r, SLACKS); a.c3 = hex(pick(r, SKIN.all)); a.c4 = [1, 1, 1, 8]; }   /* 830: golfers dress for golf the world over: a polo, slacks, the club */
  function torontoish(lat, lon) { return lat > 43.55 && lat < 43.86 && lon > -79.65 && lon < -79.1; }

  /* ---------- the hour, from the game's one clock (S.clock in [0, 2700): dawn 0-150, day 150-1800, dusk 1800-2100, night 2100-2700) ---------- */
  function hourOf(c) { c = ((c || 0) % 2700 + 2700) % 2700; if (c < 150) return 5 + 2 * c / 150; if (c < 1800) return 7 + 11 * (c - 150) / 1650; if (c < 2100) return 18 + 3 * (c - 1800) / 300; return (21 + 8 * (c - 2100) / 600) % 24; }
  function band(h, a, b, k) { return h >= a && h < b ? k : 0; }
  /* 859 A CITY DOES NOT GO TO BED (Marth, Dec 15 2026: "i want it to look and play like a bigger gta"). How busy the streets are, by the hour: pairs of an hour and a share of noon, joined by straight lines, so
     nobody leaves all at once (the old numbers were steps: at 18:30 and at 21:00 half the town was gone). The HEART of a town (land use 'core') is busy until about eleven and thins toward four in the morning,
     never to nothing; where people LIVE, in the parks and in the country it goes quiet early, and from one to five it is as still as it always was. The rush, noon and the afternoon keep the old numbers. DRAFT. */
  var CLOCK859 = {
    HEART: { people: [0, 0.58, 1, 0.42, 2, 0.3, 3, 0.21, 4, 0.15, 5, 0.17, 6, 0.42, 7.5, 1.3, 9, 1.3, 10, 1, 15.5, 1, 16.5, 1.35, 18, 1.35, 19.5, 1.15, 21.5, 1.05, 23, 0.8, 24, 0.58],
      cars: [0, 0.78, 1, 0.62, 2, 0.38, 3, 0.28, 4, 0.26, 5, 0.4, 6, 0.75, 7.5, 1.55, 9, 1.55, 10, 1, 15.5, 1, 16.5, 1.6, 18, 1.6, 19.5, 1.25, 21.5, 1.1, 23, 0.95, 24, 0.78] },
    HOMES: { people: [0, 0.16, 1, 0.1, 5, 0.1, 6, 0.35, 7.5, 1.3, 9, 1.3, 10, 1, 15.5, 1, 16.5, 1.35, 18, 1.35, 19.5, 0.75, 21, 0.5, 22.5, 0.28, 24, 0.16],
      cars: [0, 0.25, 1, 0.18, 4.5, 0.18, 6, 0.5, 7.5, 1.55, 9, 1.55, 10, 1, 15.5, 1, 16.5, 1.6, 18, 1.6, 19.5, 0.75, 21, 0.55, 22.5, 0.34, 24, 0.25] },
    JOG: [0, 0.05, 5, 0.05, 6.25, 0.5, 8.5, 0.5, 9.5, 0.2, 16.5, 0.2, 17.5, 0.5, 19.5, 0.5, 21, 0.1, 23, 0.05, 24, 0.05], BUS: [0, 2.5, 1, 1.5, 4, 1, 5.5, 3, 6.5, 5, 22, 5, 24, 2.5], MAIN: [0, 0.8, 1, 1, 5, 1, 6, 0, 21, 0, 24, 0.8] };   /* BUS: of ten squares of the heart, how many have a bus. MAIN: late at night the cars keep to the main roads (0 as by day, 1 hardly one in a side street) */
  function along859(T, h) { for (var i = 2; i < T.length; i += 2) if (h < T[i]) return T[i - 1] + (T[i + 1] - T[i - 1]) * (h - T[i - 2]) / (T[i] - T[i - 2]); return T[T.length - 1]; }
  function peopleK(h, lu) { return along859(CLOCK859[lu === 'core' ? 'HEART' : 'HOMES'].people, h); }
  function carK(h, lu) { return along859(CLOCK859[lu === 'core' ? 'HEART' : 'HOMES'].cars, h); }
  function nightOf(h) { if (h >= 20.5 || h < 5.5) return 1; if (h >= 18.5) return (h - 18.5) / 2; if (h < 7) return 1 - (h - 5.5) / 1.5; return 0; }

  /* ---------- the bodies: boxes with a part (who colours it), a joint (what moves it) and its pivot ---------- */
  function Body() { this.p = []; this.n = []; this.c = []; this.part = []; this.anim = []; this.piv = []; }
  Body.prototype.tri = function (a, b, c, col, part, anim, piv) { var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    for (var i = 0; i < 3; i++) { var q = i === 0 ? a : i === 1 ? b : c; this.p.push(q[0], q[1], q[2]); this.n.push(nx / l, ny / l, nz / l); this.c.push(col[0], col[1], col[2]); this.part.push(part || 0); this.anim.push(anim || 0); this.piv.push(piv || 0); } };
  Body.prototype.quad = function (a, b, c, d, col, part, anim, piv) { this.tri(a, b, c, col, part, anim, piv); this.tri(a, c, d, col, part, anim, piv); };
  Body.prototype.box = function (x0, x1, y0, y1, z0, z1, col, part, anim, piv, noBottom) { var A = [x0, y0, z0], B = [x1, y0, z0], Cc = [x1, y0, z1], D = [x0, y0, z1], E = [x0, y1, z0], F = [x1, y1, z0], G = [x1, y1, z1], H = [x0, y1, z1];
    this.quad(E, H, G, F, col, part, anim, piv); if (!noBottom) this.quad(A, B, Cc, D, col, part, anim, piv); this.quad(D, Cc, G, H, col, part, anim, piv); this.quad(B, A, E, F, col, part, anim, piv); this.quad(Cc, B, F, G, col, part, anim, piv); this.quad(A, D, H, E, col, part, anim, piv); };
  var W1 = [1, 1, 1], GLASS = [0.15, 0.19, 0.25], TYRE = [0.08, 0.08, 0.09], HEAD = [1.0, 0.96, 0.82], TAIL = [0.85, 0.06, 0.05], HAIR = [0.11, 0.08, 0.06], SHOE = [0.13, 0.12, 0.12];
  /* parts: 0 its own colour, 1 the instance's first colour (top, body), 2 its second (legs, stripe), 3 its third (skin), 4 a lamp (lit at night), 5 a window (lit at night). 859: -1 to -3 a traffic light's lenses, -4 light lying on the road (its colour is no colour: how far across, how far along) */
  /* joints: 1/2 legs, 3/4 arms (pivot y), 5/6 wings (pivot y, about the body's line), 7 a head that pecks */
  function personBody() { var b = new Body(), L = 0.88, S = 1.42;
    b.box(0.025, 0.165, 0.08, L, -0.07, 0.07, W1, 2, 1, L); b.box(-0.165, -0.025, 0.08, L, -0.07, 0.07, W1, 2, 2, L);
    b.box(0.02, 0.17, 0, 0.09, -0.08, 0.12, SHOE, 0, 1, L); b.box(-0.17, -0.02, 0, 0.09, -0.08, 0.12, SHOE, 0, 2, L);
    b.box(-0.19, 0.19, 0.8, 0.94, -0.11, 0.11, W1, 2); b.box(-0.2, 0.2, 0.92, 1.47, -0.115, 0.115, W1, 1);
    b.box(0.2, 0.3, 0.9, 1.45, -0.06, 0.06, W1, 1, 3, S); b.box(0.21, 0.29, 0.78, 0.9, -0.05, 0.05, W1, 3, 3, S);
    b.box(-0.3, -0.2, 0.9, 1.45, -0.06, 0.06, W1, 1, 4, S); b.box(-0.29, -0.21, 0.78, 0.9, -0.05, 0.05, W1, 3, 4, S);
    b.box(-0.11, 0.11, 1.5, 1.75, -0.11, 0.12, W1, 3); b.box(-0.06, 0.06, 1.45, 1.52, -0.05, 0.05, W1, 3, 0, 0, true);
    b.box(-0.12, 0.12, 1.69, 1.8, -0.125, 0.1, HAIR, 0, 0, 0, true); b.box(-0.12, 0.12, 1.5, 1.72, -0.135, -0.08, HAIR, 0, 0, 0, true);
    /* 830: what only some wear (folded to a point otherwise): the headwear over the head and down to the shoulders, the robe, the agal, the golf club */
    b.box(-0.135, 0.135, 1.47, 1.84, -0.155, 0.1, W1, 6); b.box(-0.205, 0.205, 1.28, 1.55, -0.165, 0.06, W1, 6); b.box(-0.215, 0.215, 0.07, 0.96, -0.13, 0.15, W1, 7);
    b.box(-0.145, 0.145, 1.75, 1.8, -0.165, 0.11, W1, 8, 0, 0, true); b.box(0.23, 0.27, -0.02, 0.84, 0.0, 0.04, W1, 9, 3, S);
    return b; }
  function personFar() { var b = new Body(); b.box(-0.19, 0.19, 0, 0.9, -0.1, 0.1, W1, 2, 0, 0, true); b.box(-0.22, 0.22, 0.9, 1.48, -0.12, 0.12, W1, 1, 0, 0, true); b.box(-0.11, 0.11, 1.48, 1.76, -0.1, 0.1, W1, 3, 0, 0, true); b.box(-0.13, 0.13, 1.46, 1.8, -0.12, 0.09, W1, 6, 0, 0, true); b.box(-0.24, 0.24, 1.3, 1.5, -0.135, 0.05, W1, 6, 0, 0, true); return b; }   /* 830: the headwear, far */
  function guitarBody() { var b = new Body(), wd = [0.55, 0.3, 0.12], dk = [0.2, 0.12, 0.06]; b.box(-0.2, 0.12, 0.92, 1.28, 0.13, 0.22, wd); b.box(0.1, 0.62, 1.16, 1.22, 0.15, 0.2, dk); b.box(-0.06, 0.04, 1.06, 1.14, 0.219, 0.23, dk); return b; }
  function dogBody() { var b = new Body(), dk = [0.12, 0.1, 0.09], P = 0.34;
    b.box(-0.12, 0.12, 0.3, 0.54, -0.32, 0.3, W1, 1); b.box(-0.1, 0.1, 0.44, 0.66, 0.26, 0.48, W1, 1); b.box(-0.05, 0.05, 0.44, 0.53, 0.47, 0.6, dk);
    b.box(-0.1, -0.05, 0.6, 0.72, 0.28, 0.34, W1, 1); b.box(0.05, 0.1, 0.6, 0.72, 0.28, 0.34, W1, 1); b.box(-0.03, 0.03, 0.46, 0.66, -0.42, -0.3, W1, 1);
    b.box(0.05, 0.11, 0, P, 0.16, 0.24, W1, 1, 1, P); b.box(-0.11, -0.05, 0, P, 0.16, 0.24, W1, 1, 2, P); b.box(0.05, 0.11, 0, P, -0.28, -0.2, W1, 1, 2, P); b.box(-0.11, -0.05, 0, P, -0.28, -0.2, W1, 1, 1, P);
    return b; }
  function wheels(b, x, y, zs, r) { for (var i = 0; i < zs.length; i++) { b.box(x - 0.18, x, 0, y, zs[i] - r, zs[i] + r, TYRE); b.box(-x, -x + 0.18, 0, y, zs[i] - r, zs[i] + r, TYRE); } }
  function carBody() { var b = new Body();
    b.box(-0.9, 0.9, 0.28, 0.95, -2.2, 2.2, W1, 1); b.box(-0.82, 0.82, 0.95, 1.42, -1.1, 1.0, GLASS, 0, 0, 0, true); b.box(-0.8, 0.8, 1.42, 1.49, -1.05, 0.95, W1, 1, 0, 0, true);
    wheels(b, 0.95, 0.58, [1.35, -1.35], 0.31);
    b.box(0.42, 0.82, 0.6, 0.78, 2.19, 2.25, HEAD, 4); b.box(-0.82, -0.42, 0.6, 0.78, 2.19, 2.25, HEAD, 4); b.box(0.5, 0.86, 0.66, 0.82, -2.25, -2.19, TAIL, 4); b.box(-0.86, -0.5, 0.66, 0.82, -2.25, -2.19, TAIL, 4);
    return b; }
  function carFar() { var b = new Body(); b.box(-0.9, 0.9, 0.1, 0.95, -2.2, 2.2, W1, 1, 0, 0, true); b.box(-0.82, 0.82, 0.95, 1.45, -1.1, 1.0, GLASS, 0, 0, 0, true); b.box(-0.8, 0.8, 0.55, 0.8, 2.2, 2.32, HEAD, 4, 0, 0, true); b.box(-0.84, 0.84, 0.62, 0.84, -2.32, -2.2, TAIL, 4, 0, 0, true); return b; }
  function busBody() { var b = new Body(), roof = [0.86, 0.86, 0.84];
    b.box(-1.27, 1.27, 0.35, 3.05, -6, 6, W1, 1); b.box(-1.29, 1.29, 1.55, 2.6, -5.6, 5.4, GLASS, 5, 0, 0, true); b.box(-1.2, 1.2, 1.2, 2.8, 5.99, 6.04, GLASS, 5, 0, 0, true); b.box(-1.29, 1.29, 0.95, 1.2, -6, 6, W1, 2, 0, 0, true);
    b.box(-1.15, 1.15, 3.05, 3.2, -5.6, 5.6, roof, 0, 0, 0, true); wheels(b, 1.3, 0.95, [4.1, -3.6], 0.48);
    b.box(0.7, 1.15, 0.6, 0.85, 6.03, 6.1, HEAD, 4); b.box(-1.15, -0.7, 0.6, 0.85, 6.03, 6.1, HEAD, 4); b.box(0.75, 1.2, 0.7, 1.0, -6.1, -6.03, TAIL, 4); b.box(-1.2, -0.75, 0.7, 1.0, -6.1, -6.03, TAIL, 4);
    return b; }
  function tramBody() { var b = new Body(), roof = [0.5, 0.5, 0.52], dk = [0.1, 0.1, 0.11];
    b.box(-1.27, 1.27, 0.32, 1.45, -7, 7, W1, 1); b.box(-1.29, 1.29, 1.45, 2.55, -6.6, 6.6, GLASS, 5, 0, 0, true); b.box(-1.27, 1.27, 2.55, 3.1, -7, 7, W1, 1, 0, 0, true); b.box(-1.29, 1.29, 1.02, 1.2, -7, 7, W1, 2, 0, 0, true);
    b.box(-1.15, 1.15, 3.1, 3.32, -6.4, 6.4, roof, 0, 0, 0, true); b.box(-1.22, 1.22, 1.5, 2.6, 6.98, 7.04, GLASS, 5, 0, 0, true); b.box(-1.22, 1.22, 1.5, 2.6, -7.04, -6.98, GLASS, 5, 0, 0, true);
    b.box(-0.05, 0.05, 3.32, 4.25, -0.5, -0.4, dk, 0, 0, 0, true); b.box(-0.65, 0.65, 4.2, 4.28, -0.62, -0.3, dk, 0, 0, 0, true);
    b.box(0.75, 1.1, 0.55, 0.8, 7.0, 7.08, HEAD, 4); b.box(-1.1, -0.75, 0.55, 0.8, 7.0, 7.08, HEAD, 4); b.box(0.75, 1.1, 0.55, 0.8, -7.08, -7.0, TAIL, 4); b.box(-1.1, -0.75, 0.55, 0.8, -7.08, -7.0, TAIL, 4);
    return b; }
  function trainBody() { var b = new Body(), roof = [0.42, 0.43, 0.45]; b.box(-1.5, 1.5, 0.75, 3.9, -10.4, 10.4, W1, 1); b.box(-1.52, 1.52, 2.0, 2.95, -9.8, 9.8, GLASS, 5, 0, 0, true); b.box(-1.53, 1.53, 1.3, 1.6, -10.4, 10.4, W1, 2, 0, 0, true);
    b.box(-1.3, 1.3, 3.9, 4.15, -10, 10, roof, 0, 0, 0, true); b.box(-1.3, 1.3, 0.1, 0.75, -8.6, -5.6, TYRE, 0, 0, 0, true); b.box(-1.3, 1.3, 0.1, 0.75, 5.6, 8.6, TYRE, 0, 0, 0, true);
    b.box(-0.9, 0.9, 0.9, 1.15, 10.38, 10.45, HEAD, 4); b.box(-0.9, 0.9, 0.9, 1.15, -10.45, -10.38, TAIL, 4); return b; }
  function cartBody() { var b = new Body(), roof = [0.95, 0.95, 0.93], seat = [0.2, 0.2, 0.22], bag = [0.15, 0.25, 0.45];   /* 830: a golf cart, canopy and bag */
    b.box(-0.62, 0.62, 0.22, 0.75, -1.2, 1.2, W1, 1); b.box(-0.55, 0.55, 0.75, 1.05, -0.5, 0.15, seat); b.box(-0.55, 0.55, 0.75, 1.3, -0.62, -0.5, seat);
    b.box(-0.6, -0.54, 0.75, 1.85, 0.75, 0.81, seat, 0, 0, 0, true); b.box(0.54, 0.6, 0.75, 1.85, 0.75, 0.81, seat, 0, 0, 0, true); b.box(-0.6, -0.54, 0.75, 1.85, -1.0, -0.94, seat, 0, 0, 0, true); b.box(0.54, 0.6, 0.75, 1.85, -1.0, -0.94, seat, 0, 0, 0, true);
    b.box(-0.68, 0.68, 1.85, 1.93, -1.12, 0.95, roof); b.box(-0.6, 0.6, 0.85, 1.25, 0.75, 0.82, GLASS, 0, 0, 0, true); b.box(-0.3, 0.3, 0.6, 1.45, -1.32, -1.0, bag, 0, 0, 0, true);
    wheels(b, 0.66, 0.42, [0.8, -0.8], 0.21); return b; }
  var FOAM = [0.88, 0.94, 0.96];
  function sailBody() { var b = new Body(), dk = [0.3, 0.3, 0.32]; b.box(-1.1, 1.1, 0, 0.85, -3.4, 2.6, W1, 2); b.tri([-1.1, 0.85, 2.6], [0, 0.85, 4.2], [1.1, 0.85, 2.6], W1, 2); b.tri([-1.1, 0, 2.6], [1.1, 0, 2.6], [0, 0.85, 4.2], W1, 2);
    b.box(-0.05, 0.05, 0.85, 9.5, 0.6, 0.7, dk, 0, 0, 0, true); b.tri([0, 1.4, 0.55], [0, 9.3, 0.55], [0, 1.4, -3.0], W1, 1); b.tri([0, 1.4, 0.75], [0, 7.8, 0.75], [0, 1.4, 3.6], W1, 1); return b; }
  function motorBody() { var b = new Body(); b.box(-1.1, 1.1, 0, 1.0, -3.2, 2.4, W1, 2); b.tri([-1.1, 1.0, 2.4], [0, 1.0, 4.0], [1.1, 1.0, 2.4], W1, 2); b.tri([-1.1, 0, 2.4], [1.1, 0, 2.4], [0, 1.0, 4.0], W1, 2);
    b.box(-0.8, 0.8, 1.0, 1.75, -1.2, 1.0, [0.95, 0.95, 0.93], 0, 0, 0, true); b.box(-0.78, 0.78, 1.15, 1.6, 0.98, 1.04, GLASS, 5, 0, 0, true); b.box(-0.5, 0.5, 1.2, 1.4, 2.0, 2.1, HEAD, 4, 0, 0, true);
    b.quad([-1.0, 0.06, -3.2], [1.0, 0.06, -3.2], [3.6, 0.06, -18], [-3.6, 0.06, -18], FOAM); return b; }
  function ferryBody() { var b = new Body(), wh = [0.95, 0.95, 0.93]; b.box(-4.5, 4.5, 0, 2.2, -13, 12, W1, 1); b.tri([-4.5, 2.2, 12], [0, 2.2, 16], [4.5, 2.2, 12], W1, 1); b.tri([-4.5, 0, 12], [4.5, 0, 12], [0, 2.2, 16], W1, 1);
    b.box(-4.2, 4.2, 2.2, 4.6, -11, 10, wh, 0, 0, 0, true); b.box(-4.25, 4.25, 3.0, 4.0, -10.5, 9.5, GLASS, 5, 0, 0, true); b.box(-3.5, 3.5, 4.6, 6.6, -7, 6, wh, 0, 0, 0, true); b.box(-3.55, 3.55, 5.3, 6.1, -6.5, 5.5, GLASS, 5, 0, 0, true);
    b.box(-0.5, 0.5, 6.6, 9.5, -3, -2, W1, 2, 0, 0, true); b.quad([-4.4, 0.06, -13], [4.4, 0.06, -13], [11, 0.06, -60], [-11, 0.06, -60], FOAM); return b; }
  function pigeonBody() { var b = new Body(), beak = [0.25, 0.22, 0.2], P = 0.155, WP = 0.18;
    b.box(-0.07, 0.07, 0.06, 0.2, -0.12, 0.12, W1, 1); b.box(-0.05, 0.05, 0.1, 0.15, -0.24, -0.1, [0.62, 0.62, 0.66], 1, 0, 0, true);
    b.box(-0.055, 0.055, 0.14, 0.23, 0.05, 0.14, W1, 2, 7, P); b.box(-0.045, 0.045, 0.19, 0.29, 0.1, 0.2, [0.8, 0.82, 0.86], 1, 7, P); b.box(-0.012, 0.012, 0.215, 0.235, 0.2, 0.24, beak, 0, 7, P, true);
    b.box(0.065, 0.32, 0.17, 0.19, -0.11, 0.08, [0.86, 0.87, 0.9], 1, 5, WP); b.box(-0.32, -0.065, 0.17, 0.19, -0.11, 0.08, [0.86, 0.87, 0.9], 1, 6, WP);
    b.box(-0.04, 0.04, 0, 0.06, -0.01, 0.04, [0.78, 0.42, 0.42], 0, 0, 0, true); return b; }
  function gullBody() { var b = new Body(), gr = [0.62, 0.65, 0.7], tip = [0.12, 0.12, 0.13], yel = [0.95, 0.75, 0.15], WP = 0.12;
    b.box(-0.08, 0.08, 0.04, 0.18, -0.26, 0.24, [0.97, 0.97, 0.95]); b.box(-0.06, 0.06, 0.1, 0.22, 0.2, 0.34, [0.97, 0.97, 0.95]); b.box(-0.015, 0.015, 0.13, 0.16, 0.33, 0.42, yel, 0, 0, 0, true);
    b.box(0.07, 0.62, 0.11, 0.13, -0.12, 0.1, gr, 0, 5, WP); b.box(0.62, 0.82, 0.11, 0.13, -0.1, 0.05, tip, 0, 5, WP); b.box(-0.62, -0.07, 0.11, 0.13, -0.12, 0.1, gr, 0, 6, WP); b.box(-0.82, -0.62, 0.11, 0.13, -0.1, 0.05, tip, 0, 6, WP);
    b.box(-0.06, 0.06, 0.09, 0.13, -0.38, -0.24, [0.97, 0.97, 0.95], 0, 0, 0, true); return b; }
  function duckBody() { var b = new Body(); b.box(-0.12, 0.12, 0, 0.17, -0.2, 0.18, W1, 1); b.box(-0.06, 0.06, 0.12, 0.3, 0.12, 0.26, W1, 2); b.box(-0.03, 0.03, 0.17, 0.21, 0.26, 0.34, [0.95, 0.68, 0.12], 0, 0, 0, true); b.box(-0.08, 0.08, 0.1, 0.16, -0.27, -0.18, W1, 1, 0, 0, true); return b; }

  function lampBody() { var b = new Body(), post = [0.29, 0.29, 0.31], hood = [0.1, 0.1, 0.11];   /* 859: Shibuya's own lamp (world-interiors.js, 772: its grey post, its dark head, red over green) with an amber between; lit on both faces, for a bird comes from anywhere */
    b.box(-0.07, 0.07, -0.5, 2.8, -0.07, 0.07, post, 0, 0, 0, true); b.box(-0.25, 0.25, 2.74, 4.12, -0.15, 0.15, hood);
    for (var i = 0; i < 3; i++) { var y = 3.74 - i * 0.43; b.box(-0.17, 0.17, y, y + 0.31, -0.21, -0.14, W1, -1 - i, 0, 0, true); b.box(-0.17, 0.17, y, y + 0.31, 0.14, 0.21, W1, -1 - i, 0, 0, true); }
    return b; }

  function beamBody() { var b = new Body(); b.quad([-1, 0, 0], [-1, 0, 1], [1, 0, 1], [1, 0, 0], W1, -4); for (var i = 0; i < b.p.length; i += 3) { b.c[i] = b.p[i]; b.c[i + 1] = b.p[i + 2]; b.c[i + 2] = 0; } return b; }   /* 859: two triangles, one across and one along; its instance lays it on the road and its glow is drawn in the program, point by point */

  /* ---------- the one program: Lambert, the travel ground's shrink-and-curve (world-traffic.js's), the pose in the vertex shader, the lamps at night ---------- */
  function v859(a) { return 'vec3( ' + a.map(function (x) { return x.toFixed(3); }).join(', ') + ' )'; }
  function OBC(sh) {
    var U = st.U, NL = String.fromCharCode(10), R = window.WFR_TRAVEL712 && WFR_TRAVEL712.C ? WFR_TRAVEL712.C.REFR : 1e30;
    sh.uniforms.uEye790 = U.eye; sh.uniforms.uInvK790 = U.invK; sh.uniforms.uT790 = U.t; sh.uniforms.uGlow790 = U.glow;
    sh.vertexShader = ['attribute float aPart790; attribute float aAnim790; attribute float aPiv790; attribute vec4 iA790; attribute vec3 iC1790; attribute vec3 iC2790; attribute vec3 iC3790; attribute vec4 iC4790;',
      'uniform vec3 uEye790; uniform float uInvK790; uniform float uT790; uniform float uGlow790; varying float vGlow790;',
      'vec3 rotX790( vec3 p, float py, float a ) { float c = cos( a ), s = sin( a ), y = p.y - py; return vec3( p.x, py + y * c - p.z * s, y * s + p.z * c ); }',
      'vec3 rotZ790( vec3 p, float py, float a ) { float c = cos( a ), s = sin( a ), y = p.y - py; return vec3( p.x * c - y * s, py + p.x * s + y * c, p.z ); }'].join(NL) + NL + sh.vertexShader
      .replace('#include <color_vertex>', ['#include <color_vertex>', 'vGlow790 = 0.0;', '#ifdef USE_COLOR',
        'if ( aPart790 > 0.5 && aPart790 < 3.5 ) vColor.rgb *= aPart790 < 1.5 ? iC1790 : aPart790 < 2.5 ? iC2790 : iC3790;',
        'if ( aPart790 > 5.5 ) vColor.rgb *= aPart790 < 6.5 ? iC4790.rgb : aPart790 < 7.5 ? iC2790 : aPart790 < 8.5 ? vec3( 0.06 ) : vec3( 0.74, 0.75, 0.77 );',   /* 830: the headwear (its own colour), the robe (the legs' colour), the agal, the club */
        'vGlow790 = aPart790 > 5.5 ? 0.0 : aPart790 > 4.5 ? uGlow790 * 0.85 : aPart790 > 3.5 ? uGlow790 * 1.8 : 0.0;',
        'if ( aPart790 < -3.5 ) { vColor.b = iC1790.y; vGlow790 = - max( 0.0001, iC1790.x * uGlow790 ); }',   /* 859: a pool of light: always under 0, how strong it is; b which lamp's (0 ahead, 1 the red behind) */
        'else if ( aPart790 < -0.5 ) { vColor.rgb *= aPart790 > -1.5 ? iC1790 : aPart790 > -2.5 ? iC2790 : iC3790; vGlow790 = 0.8 + uGlow790 * 0.9; }',   /* 859: a traffic light's lenses (-1 red, -2 amber, -3 green), lit by day, brighter by night; an unlit one is nearly black, so it gives nothing */
        '#endif'].join(NL))
      .replace('#include <begin_vertex>', ['#include <begin_vertex>',
        'if ( aPart790 > 5.5 ) { float nb790 = aPart790 < 6.5 ? 2.0 : aPart790 < 7.5 ? 1.0 : aPart790 < 8.5 ? 4.0 : 8.0; if ( mod( floor( iC4790.w / nb790 + 0.001 ), 2.0 ) < 0.5 ) transformed = vec3( 0.0, 1.6, 0.0 ); }',   /* 830: a part someone does not wear folds to a point */
        'float md790 = iA790.w, tt790 = uT790 * iA790.z + iA790.x, sit790 = ( md790 > 1.5 && md790 < 2.5 ) ? 1.0 : 0.0;',
        'if ( aAnim790 > 0.5 ) {',
        '  if ( aAnim790 < 2.5 ) { float g790 = aAnim790 < 1.5 ? 1.0 : -1.0; float a790 = md790 < 0.5 ? sin( tt790 ) * iA790.y * g790 : 0.0; if ( sit790 > 0.5 ) a790 = -1.45; transformed = rotX790( transformed, aPiv790, a790 ); }',
        '  else if ( aAnim790 < 4.5 && md790 > 6.5 && md790 < 7.5 ) { float sw790 = fract( tt790 * 0.22 ); float a790 = sw790 < 0.45 ? 2.3 * smoothstep( 0.0, 0.45, sw790 ) : sw790 < 0.53 ? mix( 2.3, -2.0, ( sw790 - 0.45 ) / 0.08 ) : sw790 < 0.75 ? -2.0 : -2.0 * ( 1.0 - smoothstep( 0.75, 1.0, sw790 ) ); transformed = rotZ790( transformed, aPiv790, a790 ); }',   /* 830: a golf swing, both arms and the club together */
        '  else if ( aAnim790 < 4.5 ) { float g790 = aAnim790 < 3.5 ? 1.0 : -1.0; float a790 = md790 < 0.5 ? -sin( tt790 ) * iA790.y * 0.8 * g790 : md790 < 1.5 ? sin( uT790 * 0.9 + iA790.x ) * 0.06 : md790 < 2.5 ? -0.35 : ( aAnim790 < 3.5 ? -1.15 : -0.75 + sin( uT790 * 11.0 + iA790.x ) * 0.3 ); transformed = rotX790( transformed, aPiv790, a790 ); }',
        '  else if ( aAnim790 < 6.5 ) { float g790 = aAnim790 < 5.5 ? 1.0 : -1.0; if ( md790 > 5.5 ) { transformed.x = g790 * 0.06 + ( transformed.x - g790 * 0.06 ) * 0.18; } else { float a790 = md790 > 4.5 ? 0.1 + sin( tt790 * 0.3 ) * 0.06 : sin( tt790 ) * 0.85; transformed = rotZ790( transformed, aPiv790, a790 * g790 ); } }',
        '  else if ( aAnim790 < 7.5 ) { float a790 = ( md790 > 5.5 && md790 < 6.5 ) ? max( 0.0, sin( tt790 ) ) * 1.1 : 0.0; transformed = rotX790( transformed, aPiv790, a790 ); }',
        '}',
        'if ( md790 < 0.5 ) transformed.y += abs( cos( tt790 ) ) * 0.05 * iA790.y;',
        'if ( sit790 > 0.5 ) transformed.y -= 0.74;'].join(NL))
      .replace('#include <project_vertex>', ['vec4 wp790 = vec4( transformed, 1.0 );', '#ifdef USE_INSTANCING', 'wp790 = instanceMatrix * wp790;', '#endif', 'wp790 = modelMatrix * wp790;',
        'vec3 r790 = wp790.xyz - uEye790; float d790 = length( r790.xz );', 'r790.y -= d790 * d790 / ( 2.0 * ' + R.toFixed(1) + ' );',
        'float s790 = max( uInvK790, min( 1.0, ' + C.NEAR.toFixed(2) + ' / max( length( r790 ), 0.001 ) ) );', 'if ( aPart790 < -3.5 ) s790 *= ' + (1 - C.BEAM.TOEYE).toFixed(4) + ';', 'wp790.xyz = uEye790 + r790 * s790;',
        'vec4 mvPosition = viewMatrix * wp790;', 'gl_Position = projectionMatrix * mvPosition;'].join(NL))
      .replace('#include <fog_vertex>', '#include <fog_vertex>' + NL + '#ifdef USE_FOG' + NL + '  fogDepth /= s790;' + NL + '#endif');
    sh.fragmentShader = 'varying float vGlow790;' + NL + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>' + NL + '#ifdef USE_COLOR' + NL + 'totalEmissiveRadiance += vColor.rgb * vGlow790;' + NL + '#endif')
      .replace('#include <fog_fragment>', ['#ifdef USE_COLOR', 'if ( vGlow790 < 0.0 ) gl_FragColor.rgb = mix( ' + v859(C.BEAM.HEAD) + ', ' + v859(C.BEAM.TAIL) + ', vColor.b );', '#endif', '#include <fog_fragment>',   /* 859: light on the road, in the haze like all else */
        '#ifdef USE_COLOR', 'if ( vGlow790 < 0.0 ) {',   /* two lobes as they leave the lamps, one further on; soft at its sides, its start and its far end */
        '  float v859 = vColor.g, u859 = abs( vColor.r ), x859 = u859 / mix( 0.5, 1.0, sqrt( v859 ) ), c859 = max( 0.0, 1.0 - x859 * x859 ), l859 = ( u859 - 0.25 ) * 6.5;',
        '  c859 *= c859 * smoothstep( 0.0, 0.09, v859 ) * ( 1.0 - smoothstep( 0.12, 1.0, v859 ) ) * mix( 0.45 + 0.75 * exp( - l859 * l859 ), 1.0, smoothstep( 0.0, 0.45, v859 ) ) * - vGlow790;',
        '  #ifdef USE_FOG', '  c859 *= 1.0 - fogFactor;', '  #endif',
        '  gl_FragColor = vec4( gl_FragColor.rgb * c859, c859 * ' + C.BEAM.OVER.toFixed(3) + ' );', '}', '#endif'].join(NL));
  }
  function meshOf(name, b, cap) {
    var THREE = X.THREE, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(b.n), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(b.c), 3));
    g.setAttribute('aPart790', new THREE.BufferAttribute(new Float32Array(b.part), 1)); g.setAttribute('aAnim790', new THREE.BufferAttribute(new Float32Array(b.anim), 1)); g.setAttribute('aPiv790', new THREE.BufferAttribute(new Float32Array(b.piv), 1));
    var iA = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4), c1 = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3), c2 = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3), c3 = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
    var c4 = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); [iA, c1, c2, c3, c4].forEach(function (a) { a.setUsage(THREE.DynamicDrawUsage); }); g.setAttribute('iA790', iA); g.setAttribute('iC1790', c1); g.setAttribute('iC2790', c2); g.setAttribute('iC3790', c3); g.setAttribute('iC4790', c4);   /* 830: c4 = headwear colour, w = what is worn (1 robe, 2 headwear, 4 agal, 8 club) */
    var im = new THREE.InstancedMesh(g, st.mat, cap); im.name = 'life790:' + name; im.count = 0; im.visible = false; im.frustumCulled = false; im.matrixAutoUpdate = false; im.castShadow = false; im.receiveShadow = false; im.layers.set(C.LAYER); im.renderOrder = -9.35; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);   /* before the travel pass's depth clear (-9.3), as the trees and the city do: the buildings hide what is behind them */
    im.userData.tris = b.p.length / 9; im.userData.cap = cap; st.root.add(im); st.mesh[name] = im; st.lists[name] = []; return im;
  }

  /* ---------- a tile of the map, read once into metres round its own centre (x east, z south, like the frame) ---------- */
  var KY = 111132, CAR_W = { motorway: 3.0, trunk: 2.2, primary: 1.6, secondary: 1.2, tertiary: 0.8, minor: 0.35, busway: 0.2 },   /* service ways (alleys, drives, garages) carry no one: they run through buildings */
    WALK = { primary: 1, secondary: 1, tertiary: 1, minor: 1 }, SPEED = { motorway: 27, trunk: 22, primary: 14, secondary: 12.5, tertiary: 11, minor: 8, service: 5, busway: 11 },
    SIGNAL = { primary: 1, secondary: 1, tertiary: 1 }, TRAMNEAR = { primary: 1, secondary: 1, tertiary: 1, minor: 1, busway: 1 };
  function tileBounds(z, x, y) { var n = Math.pow(2, z), lon0 = x / n * 360 - 180, lon1 = (x + 1) / n * 360 - 180, la = function (yy) { return Math.atan(Math.sinh(Math.PI * (1 - 2 * yy / n))) / D2R; }; return { lat0: la(y + 1), lat1: la(y), lon0: lon0, lon1: lon1 }; }
  function Tile(z, x, y, feed) {
    var b = tileBounds(z, x, y); this.key = z + '/' + x + '/' + y; this.z = z; this.x = x; this.y = y; this.feed = feed; this.lat = (b.lat0 + b.lat1) / 2; this.lon = (b.lon0 + b.lon1) / 2; this.KX = 111320 * Math.cos(this.lat * D2R);
    this.x0 = (b.lon0 - this.lon) * this.KX; this.x1 = (b.lon1 - this.lon) * this.KX; this.z0 = (this.lat - b.lat1) * KY; this.z1 = (this.lat - b.lat0) * KY; this.cw = (this.x1 - this.x0) / C.GRID; this.ch = (this.z1 - this.z0) / C.GRID;
    this.paths = []; this.bgrid = grid9(); this.grid = grid9(); this.rgrid = grid9(); this.jmap = new Map(); this.lu = []; this.park = []; this.water = []; this.pois = []; this.nb = new Int16Array(C.GRID * C.GRID); this.hmax = new Float32Array(C.GRID * C.GRID);
    this.cells = null; this.ready = false; this.phase = 0; this.i = 0; this.j = 0; this.A = null; this.left = inBoxes(LEFT, this.lat, this.lon); this.skins = skins(this.lat, this.lon); this.reg = window.WFR_SACRED830 ? WFR_SACRED830.region(this.lat, this.lon) : null; this.golf = []; this.greens = []; this.dts = []; this.meet = new Map(); this.nodes = null; this.lit = []; this.lamps = []; this.sgrid = new Map(); this.tiny = []; this.odd9 = []; this.toronto = torontoish(this.lat, this.lon); this.r = rng(hash('life790/' + this.key));
    var rr = rng(hash('life790c/' + Math.round(this.lat * 4) + '/' + Math.round(this.lon * 4))); this.tram = this.toronto ? TRAMS[0] : pick(rr, TRAMS); this.train = pick(rr, TRAINS); this.bus = this.toronto ? BUSES[0] : pick(rr, BUSES); this.taxi = this.lat > 25 && this.lat < 50 && this.lon < -60 ? 0.08 : 0.03;
  }
  Tile.prototype.m = function (lat, lon, out) { out[0] = (lon - this.lon) * this.KX; out[1] = (this.lat - lat) * KY; return out; };
  Tile.prototype.ll = function (mx, mz) { return { lat: this.lat - mz / KY, lon: this.lon + mx / this.KX }; };
  Tile.prototype.anchor = function () {   // the frame's metres for this tile's metres: local = O + [a b; c d] (mx, mz); made again at each recentre
    if (this.A && this.A.ep === st.ep) return this.A; var W = window.WFR_WORLD, f = st.f, o = W.toLocal(f, this.lat, this.lon), e = W.toLocal(f, this.lat, this.lon + 0.01), s = W.toLocal(f, this.lat - 0.01, this.lon), kx = 0.01 * this.KX, ky = 0.01 * KY;
    var A = { ep: st.ep, ox: o.x, oz: o.z, a: (e.x - o.x) / kx, c: (e.z - o.z) / kx, b: (s.x - o.x) / ky, d: (s.z - o.z) / ky }; A.det = A.a * A.d - A.b * A.c; this.A = A; return A; };
  Tile.prototype.her = function () {   // her place in this tile's metres (once a frame)
    if (this.hf === st.frame && this.hep === st.ep) return this.hm; var A = this.anchor(), P = X.S.pos, dx = P.x - A.ox, dz = P.z - A.oz; this.hm = this.hm || [0, 0]; this.hm[0] = (A.d * dx - A.b * dz) / A.det; this.hm[1] = (-A.c * dx + A.a * dz) / A.det; this.hf = st.frame; this.hep = st.ep; return this.hm; };
  function ikey(gx, gz) { return (gx + 2048) * 4096 + gz + 2048; }   /* 859: a square of a grid as one whole number; as text it was made anew for every look */
  var get9 = Map.prototype.get; function grid9() { var M = new Map(); M.get = function (k) { if (typeof k === 'string') { var i = k.indexOf(','); k = ikey(+k.slice(0, i), +k.slice(i + 1)); } return get9.call(M, k); }; return M; }   // and whoever still asks by text (world-quests.js, for the neighbours' spots) is answered as before
  function gkey(mx, mz, s) { return ikey(Math.floor(mx / s), Math.floor(mz / s)); }
  var GS = 25;
  function mkPath(T, ll, cls, w, kind) {
    var n = ll.length / 2; if (n < 2) return null; var pts = [], cum = [], ov = [], q = [0, 0], px = null, pz = null, L = 0, i;
    for (i = 0; i < n; i++) { T.m(ll[2 * i + 1], ll[2 * i], q); var x = q[0], z = q[1];
      if (px !== null) { var dx = x - px, dz = z - pz, d = Math.sqrt(dx * dx + dz * dz); if (d < 0.05) continue; var k = Math.ceil(d / C.STEP); for (var j = 1; j < k; j++) { pts.push(px + dx * j / k, pz + dz * j / k); L += d / k; cum.push(L); } L += d / k; }
      pts.push(x, z); cum.push(L); ov.push(pts.length / 2 - 1); px = x; pz = z; }
    if (L < 12 || pts.length < 4) return null;
    var P = { id: ++st.ids, T: T, cls: cls, w: w, kind: kind, m: new Float32Array(pts), cum: new Float32Array(cum), len: L, ov: ov, hy: null, hT: -1e9, junc: null, jax: null, stops: null, dirOnly: 0, cells: null, act: false, nAg: 0,
      jph: null, jst: null, jl: null, hw: 0, hF: -1, hs: 0, hl: 0, h0: 0, h1: 0, rF: -9, rs: 0, rd: 0, xs: null, lay: null, mt: null, nl: 0, t9: 0, un9: null };   /* 859: nl its lanes each way, t9 a streetcar runs in it, un9 its crossings with no lights. junc its lights' stations, jph their phase, jst where a nose waits, jax each way's turn; hs and hl, her station and her side of it */
    return P;
  }
  function indexSegs(G, P) { for (var k = 0; k + 1 < P.cum.length; k++) { var x = (P.m[2 * k] + P.m[2 * k + 2]) / 2, z = (P.m[2 * k + 1] + P.m[2 * k + 3]) / 2, key = gkey(x, z, GS), L = G.get(key); if (!L) G.set(key, L = []); L.push(P, k); } }
  function nearSeg(G, x, z, rad, test) {   // the nearest segment to a point in a tile's grid: { P, k, d, t, tx, tz }
    var best = null, bd = rad * rad, gx = Math.floor(x / GS), gz = Math.floor(z / GS);
    for (var a = -1; a <= 1; a++) for (var c = -1; c <= 1; c++) { var L = G.get(ikey(gx + a, gz + c)); if (!L) continue;
      for (var q = 0; q < L.length; q += 2) { var P = L[q], k = L[q + 1]; if (test && !test(P)) continue; var x0 = P.m[2 * k], z0 = P.m[2 * k + 1], ex = P.m[2 * k + 2] - x0, ez = P.m[2 * k + 3] - z0, l2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((x - x0) * ex + (z - z0) * ez) / l2)), dx = x0 + ex * t - x, dz = z0 + ez * t - z, d2 = dx * dx + dz * dz;
        if (d2 < bd) { bd = d2; var l = Math.sqrt(l2); best = { P: P, k: k, d: Math.sqrt(d2), t: t, tx: ex / l, tz: ez / l, vx: x - (x0 + ex * t), vz: z - (z0 + ez * t) }; } } }
    return best;
  }
  function polyM(T, rings) { var out = [], q = [0, 0], x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (var i = 0; i < rings.length; i++) { var r = rings[i], m = new Float32Array(r.length); for (var k = 0; k < r.length; k += 2) { T.m(r[k + 1], r[k], q); m[k] = q[0]; m[k + 1] = q[1]; if (!i) { if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0]; if (q[1] < z0) z0 = q[1]; if (q[1] > z1) z1 = q[1]; } } out.push(m); }
    var A = 0, o = out[0]; for (var j = 0, n = o.length / 2; j < n; j++) { var a = j * 2, b = ((j + 1) % n) * 2; A += o[a] * o[b + 1] - o[b] * o[a + 1]; } return { rings: out, x0: x0, x1: x1, z0: z0, z1: z1, area: Math.abs(A) / 2 }; }
  function inRing(r, x, z) { var c = false, n = r.length / 2; for (var i = 0, j = n - 1; i < n; j = i++) { var xi = r[2 * i], zi = r[2 * i + 1], xj = r[2 * j], zj = r[2 * j + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; }
  function inPoly(p, x, z) { if (x < p.x0 || x > p.x1 || z < p.z0 || z > p.z1 || !inRing(p.rings[0], x, z)) return false; for (var h = 1; h < p.rings.length; h++) if (inRing(p.rings[h], x, z)) return false; return true; }
  var BS = 30;
  function addB(T, p) { if (p.area < 12) return; for (var gx = Math.floor(p.x0 / BS); gx <= Math.floor(p.x1 / BS); gx++) for (var gz = Math.floor(p.z0 / BS); gz <= Math.floor(p.z1 / BS); gz++) { var k = ikey(gx, gz), L = T.bgrid.get(k); if (!L) T.bgrid.set(k, L = []); L.push(p); } }
  function inB(T, x, z) { var L = T.bgrid.get(ikey(Math.floor(x / BS), Math.floor(z / BS))); if (!L) return false; for (var i = 0; i < L.length; i++) if (inPoly(L[i], x, z)) return true; return false; }   /* inside a building's footprint (no one stands in a wall) */
  function polyAt(L, x, z) { for (var i = 0; i < L.length; i++) if (inPoly(L[i], x, z)) return L[i]; return null; }

  /* the map's tile, read in slices (C.INGEST_MS a frame): roads and rails into paths, junctions, trams, land use, cells, water */
  function ingest(T, until) {
    var F = T.feed, R = F.roads || [], q = [0, 0], P, i;
    while (performance.now() < until) {
      if (T.phase === 0) {   // roads, paths, rails, rivers
        if (T.i >= R.length) { T.phase = 10; T.i = 0; continue; } var rd = R[T.i], cls = rd.cls, kind = CAR_W[cls] != null || WALK[cls] ? 'road' : cls === 'path' ? 'path' : cls === 'rail' || cls === 'transit' ? 'rail' : cls === 'water' && rd.width >= 9 ? 'river' : null;
        if (!kind && DRIVE[cls] && T.j < rd.lines.length) { drive859(T, rd.lines[T.j++], DRIVE[cls]); continue; }
        if (kind && T.j < rd.lines.length) { P = mkPath(T, rd.lines[T.j], cls, rd.width || 6, kind); T.j++; if (P) { P.sub = rd.sub || null; if (rd.lay) lay859(P, rd.lay[T.j - 1]); T.paths.push(P); if (kind === 'road') { indexSegs(T.grid, P); for (i = 0; i < P.ov.length; i++) { var vi = P.ov[i], jk = Math.round(P.m[2 * vi]) + ',' + Math.round(P.m[2 * vi + 1]); T.jmap.set(jk, (T.jmap.get(jk) || 0) + 1); } } else if (kind === 'rail') indexSegs(T.rgrid, P); } else if (kind === 'road') drive859(T, rd.lines[T.j - 1], wide859(cls, rd.width || 6) / 2); continue; }   /* 859: a stub of a road, too short for a car, is still a road no post may stand in */
        T.i++; T.j = 0; continue; }
      if (T.phase === 10) {   // 859: the vertices roads share, each with the roads that meet there
        if (T.i >= T.paths.length) { T.phase = 11; T.i = 0; T.jmap = null; T.nodes = Array.from(T.meet.values()); T.meet = null; continue; } P = T.paths[T.i++];
        if (P.kind === 'road') for (i = 0; i < P.ov.length; i++) { var mv = P.ov[i], mk = Math.round(P.m[2 * mv]) + ',' + Math.round(P.m[2 * mv + 1]); if ((T.jmap.get(mk) || 0) < 2) continue; var me = T.meet.get(mk); if (!me) T.meet.set(mk, me = []); me.push(P, mv); (P.xs = P.xs || []).push(P.cum[mv]); }   /* xs: where along it other roads meet it (the errands ask: no neighbour stands at a crossing) */
        continue; }
      if (T.phase === 11) { if (T.i >= T.nodes.length) { T.phase = 1; T.i = 0; T.nodes = null; continue; } cross859(T, T.nodes[T.i++]); continue; }   // 859: which of them have lights
      if (T.phase === 1) {   // the rails: a rail IN a street is a tram
        if (T.i >= T.paths.length) { T.phase = 13; T.i = 0; continue; } P = T.paths[T.i++];
        if (P.kind === 'rail') { var n = 0, hit = 0, vote = 0, offs = 0, on9 = [];
          for (var s = 5; s < P.len; s += 15) { var pt = pathAt(P, s, null), ns = nearSeg(T.grid, pt.x, pt.z, 8, function (Q) { return TRAMNEAR[Q.cls]; }); n++; if (ns) { hit++; on9.push(ns.P); var side = ns.vx * -ns.tz + ns.vz * ns.tx, al = ns.tx * pt.tx + ns.tz * pt.tz; vote += (side > 0 ? 1 : -1) * (al > 0 ? 1 : -1); offs += Math.abs(side); } }
          var subK = P.sub === 'tram' || P.sub === 'light_rail' ? 'tram' : P.sub === 'subway' || P.sub === 'monorail' || P.sub === 'funicular' ? 'train' : null;   /* the map's own word first (OpenMapTiles' transit class, fed by world-features.js), the street test second */
          if (subK === 'tram' || (!subK && n >= 2 && hit / n >= 0.6)) { P.kind = 'tram'; if (offs / Math.max(1, hit) > 0.8 && Math.abs(vote) > hit * 0.4) P.dirOnly = (vote > 0 ? 1 : -1) * (T.left ? -1 : 1); for (i = 0; i < on9.length; i++) on9[i].t9 = 1; } else P.kind = 'train'; }
        if (P.kind === 'tram' || (P.kind === 'road' && (P.cls === 'primary' || P.cls === 'secondary'))) { var sp = P.kind === 'tram' ? 360 : 420, s0 = 40 + T.r() * sp * 0.6, ss = []; for (var u = s0; u < P.len - 30; u += sp) ss.push(u); if (ss.length) P.stops = new Float32Array(ss); }
        continue; }
      if (T.phase === 13) { if (T.i >= T.lit.length) { T.phase = 2; T.i = 0; continue; } tram859(T, T.lit[T.i++]); continue; }   // 859: the streetcars keep the lights of their street
      if (T.phase === 2) {   // land use, parks, water, buildings, shops
        var lu = F.landuse || [], lc = F.landcover || [], wa = F.water || [], bu = F.buildings || [], po = F.pois || [], all = lu.length + lc.length + wa.length, k0 = T.i;
        if (k0 < lu.length) { var L1 = lu[k0], c1 = L1.cls || ''; if (L1.rings && L1.rings[0] && L1.rings[0].length >= 6) { var pm = polyM(T, L1.rings); pm.cls = /commercial|retail/.test(c1) ? 'core' : /residential|school|university|college|kindergarten|hospital|library|neighbourhood|suburb|quarter/.test(c1) ? 'res' : /industrial|garages|railway|military/.test(c1) ? 'ind' : /playground|pitch|stadium|theme_park|zoo|cemetery/.test(c1) ? 'park' : null; if (pm.cls === 'park') T.park.push(pm); else if (pm.cls) T.lu.push(pm); } T.i++; continue; }
        if (k0 < lu.length + lc.length) { var L2 = lc[k0 - lu.length], k2 = L2.subclass || ''; if (k2 === 'golf_course' && L2.rings && L2.rings[0] && L2.rings[0].length >= 6) { var gp830 = polyM(T, L2.rings); if (gp830.area > 5000) T.golf.push(gp830); }   /* 830: the golf courses */ if (/park|garden|recreation_ground|village_green|playground/.test(k2) && L2.rings && L2.rings[0] && L2.rings[0].length >= 6) { var pp = polyM(T, L2.rings); pp.cls = 'park'; if (pp.area > 1500) T.park.push(pp); } T.i++; continue; }
        if (k0 < all) { var L3 = wa[k0 - lu.length - lc.length]; if (L3.rings && L3.rings[0] && L3.rings[0].length >= 6) { var pw = polyM(T, L3.rings); pw.cls = L3.cls; if (pw.area > 600 && L3.cls !== 'swimming_pool') T.water.push(pw); else if (pw.area > 3) T.odd9.push(pw); } T.i++; continue; }
        var b0 = k0 - all, b1 = Math.min(bu.length, b0 + 300);   /* the buildings, 300 a slice: only where they stand and how tall (a town's density) */
        for (i = b0; i < b1; i++) { var r0 = bu[i].rings && bu[i].rings[0]; if (!r0 || r0.length < 2) continue; T.m(r0[1], r0[0], q); var ci = Math.floor((q[0] - T.x0) / T.cw), cj = Math.floor((q[1] - T.z0) / T.ch); var pb = polyM(T, [r0]); pb.h = (bu[i].minH || 0) < 4 ? bu[i].h || 5 : 0; if (pb.area < 12) T.tiny.push(pb); else addB(T, pb); if (ci < 0 || cj < 0 || ci >= C.GRID || cj >= C.GRID) continue; var cc = cj * C.GRID + ci; T.nb[cc]++; if ((bu[i].h || 0) > T.hmax[cc]) T.hmax[cc] = bu[i].h || 0; }   /* 859: a house that reaches in from the next tile is a wall here too (it was left out), and a kiosk stops a post */
        if (b1 < bu.length) { T.i = all + b1; continue; }
        for (i = 0; i < po.length; i++) { T.m(po[i].lat, po[i].lon, q); T.pois.push([q[0], q[1]]); }
        if (F.p830) { (F.p830.golf || []).forEach(function (g) { g.greens.forEach(function (gr) { T.m(gr[0], gr[1], q); T.greens.push([q[0], q[1]]); }); }); (F.p830.dt || []).forEach(function (d) { var P8 = dtPath(T, d); if (P8) T.dts.push(P8); }); }   /* 830: the greens and the drive-thru lanes world-features found */
        T.phase = 3; T.i = 0; T.cells = []; continue; }
      if (T.phase === 3) { makeCell(T, T.i++); if (T.i >= C.GRID * C.GRID) { T.phase = 4; T.i = 0; } continue; }
      if (T.phase === 4) {   // the paths sampled into the cells (every 20 m, inside the tile's own bounds: the buffer belongs to the neighbour)
        if (T.i >= T.paths.length) { T.phase = 5; T.i = 0; continue; } P = T.paths[T.i++]; var cs = null; if (P.jl) order859(P); if (P.un9) P.un9.sort(function (p, q) { return p.s - q.s; });
        if (P.kind === 'path') { var ins = 0, tot = 0; for (var s3 = 3; s3 < P.len; s3 += 10) { var p3 = pathAt(P, s3, null); tot++; if (inB(T, p3.x, p3.z)) ins++; } if (ins > tot * 0.25) { P.kind = 'indoor'; continue; } }   /* a footway through buildings (a mall, an underground walk): nobody is drawn there */
        for (var s2 = 6; s2 < P.len - 4; s2 += 20) { var p2 = pathAt(P, s2, null), c2 = cellAt(T, p2.x, p2.z); if (!c2) continue;
          if (P.kind === 'road') { if (WALK[P.cls]) { c2.walk.push(P, s2); c2.walkAt.push(p2.x, p2.z); } if (CAR_W[P.cls] != null) { c2.car.push(P, s2); c2.carAt.push(p2.x, p2.z); } if ((P.cls === 'primary' || P.cls === 'secondary') && P.stops) c2.bus.push(P, s2); }
          else if (P.kind === 'path') c2.path.push(P, s2);
          else { if (!cs) cs = []; if (cs.indexOf(c2) < 0) cs.push(c2); } }
        if (cs) { P.cells = cs; for (var w2 = 0; w2 < cs.length; w2++) cs[w2].transit.push(P); }
        if (P.stops) for (var u2 = 0; u2 < P.stops.length; u2++) { var ps = pathAt(P, P.stops[u2], null), cst = cellAt(T, ps.x, ps.z); if (cst) cst.stops.push(P, P.stops[u2]); }
        continue; }
      if (T.phase === 5) { if (T.i < T.water.length) { waterLife(T, T.i++); continue; } T.phase = 14; T.i = 0; continue; }
      if (T.phase === 14) { if (T.i < T.lit.length) { post859(T, T.lit[T.i++]); continue; } T.nLit = T.lit.length; T.lit = null; T.sgrid = null; for (var t9 = 0; t9 < T.tiny.length; t9++) if (T.tiny[t9].area > 3) T.odd9.push(T.tiny[t9]); T.tiny = null; T.phase = 6; T.ready = true; T.feed = null; st.tilesIn++; return true; }   // 859: where its posts stand, once the walls are known
      return true;
    }
    return T.ready;
  }
  /* ---------- 859 THE TRAFFIC LIGHTS (Marth, Dec 15 2026: "i want it to look and play like a bigger gta"). The streets already stopped at lights nobody could see. Now a slim post with a lit head
     stands at the kerb where each line of cars waits, and it tells the truth: the lamp and the cars read ONE rule (light859) from one record of the crossing, at the same moment. A crossing has
     lights when a main road runs through it (as before), and now also when two main roads meet there (the map cuts its roads at the big crossings, so most of them had none). Every way in keeps
     them: side streets, and the streetcars too. Its phase comes from where it is on the Earth, so the tile next door, which holds a copy of the roads along its edge, keeps the same time, and a
     street's lights turn one after another as she flies along it. A way in with no room for a bus to stop has no light and no post.
     BORROWED: Shibuya's lamp (world-interiors.js), this module's own mesh maker, instance buffers and one shader program, the city's drawn widths (WFR_CITY790). Nothing fetched. ---------- */
  var RANK859 = { trunk: 4, primary: 3, secondary: 2, tertiary: 1 }, DRIVE = { service: 2.1, track: 1.5, raceway: 5 };
  function wide859(cls, w) { var K = window.WFR_CITY790, c = K && K.C && K.C.W && K.on && K.on() ? K.C.W[cls] : 0; return Math.max(w, c || 0); }   // a street as wide as it is DRAWN (the city draws them wider than the map's own class width)
  function half859(P) { if (!P.hw) P.hw = wide859(P.cls, P.w) / 2; return P.hw; }
  function seg859(x, z, x0, z0, x1, z1) { var ex = x1 - x0, ez = z1 - z0, l2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((x - x0) * ex + (z - z0) * ez) / l2)), dx = x0 + ex * t - x, dz = z0 + ez * t - z; return Math.sqrt(dx * dx + dz * dz); }
  function drive859(T, ll, hw) {   // an alley, a drive, a track: no car of ours, but no post may stand in it (kept only while the tile is read)
    var q = [0, 0], px = null, pz = null; for (var i = 0; i < ll.length; i += 2) { T.m(ll[i + 1], ll[i], q); var x = q[0], z = q[1];
      if (px !== null) { var n = Math.max(1, Math.ceil(Math.sqrt((x - px) * (x - px) + (z - pz) * (z - pz)) / GS)); for (var k = 0; k < n; k++) { var x0 = px + (x - px) * k / n, z0 = pz + (z - pz) * k / n, x1 = px + (x - px) * (k + 1) / n, z1 = pz + (z - pz) * (k + 1) / n, key = gkey((x0 + x1) / 2, (z0 + z1) / 2, GS), L = T.sgrid.get(key); if (!L) T.sgrid.set(key, L = []); L.push(x0, z0, x1, z1, hw); } }
      px = x; pz = z; } }
  function turn859(a) { var t = Math.atan2(a.z, a.x); return t < 0 ? t + Math.PI : t; }
  function cross859(T, e) {   // a vertex roads share: has it lights? then its ways in, who goes with whom, its phase, and where a nose waits
    var A = [], B = null, n = 0, hw = 0, thr = false, two = false, cut = 1, i, j, k, a, x = 0, z = 0;
    for (i = 0; i < e.length; i += 2) { var P = e[i], v = e[i + 1], last = P.cum.length - 1, s = P.cum[v]; x = P.m[2 * v]; z = P.m[2 * v + 1]; if (P.cls === 'motorway') return;
      hw = Math.max(hw, half859(P)); if (SIGNAL[P.cls] && v > 0 && v < last) thr = true;
      for (k = 1; k >= -1; k -= 2) { if (v === (k > 0 ? 0 : last)) continue; var p = pathAt(P, s - k * 10, null), dx = p.x - x, dz = p.z - z, l = Math.sqrt(dx * dx + dz * dz) || 1; A.push({ P: P, s: s, d: k, x: dx / l, z: dz / l, r: RANK859[P.cls] || 0, ax: 0, j: 0, on: false, twin: false, N: null }); } }   // d: the way a car drives as it comes up to the crossing
    for (i = 0; i < A.length; i++) { a = A[i]; for (j = 0; j < i; j++) if (!A[j].twin && a.x * A[j].x + a.z * A[j].z > 0.94) { a.twin = true; break; } if (a.twin) continue; n++;   // the map can hold one street twice: one way in
      for (j = 0; j < i; j++) if (a.r && A[j].r && Math.min(a.r, A[j].r) < 4 && Math.abs(a.x * A[j].z - a.z * A[j].x) > 0.5) two = true;
      if (!B || a.r > B.r || (a.r === B.r && turn859(a) < turn859(B))) B = a; }
    if (n < 3) return; if (!(thr || two)) { open859(A, x, z, hw); return; }
    for (i = 0; i < A.length; i++) cut = Math.min(cut, Math.abs(A[i].x * B.x + A[i].z * B.z)); cut = cut > 0.7071 ? (1 + cut) / 2 : 0.7071;   // streets that cross at a slant still take turns
    var ll = T.ll(x, z), c = Math.abs(B.x) > Math.abs(B.z) ? 1 : 0, ph = (ll.lat * KY * 0.09 + ll.lon * 111320 * 0.07) % C.SIGNAL.CYCLE, N = { x: x, z: z, ph: ph < 0 ? ph + C.SIGNAL.CYCLE : ph, st: hw + C.SIGNAL.LINE, bx: B.x, bz: B.z, cut: cut, c: c, arms: A };
    for (i = 0; i < A.length; i++) { a = A[i]; a.N = N; a.ax = Math.abs(a.x * B.x + a.z * B.z) >= cut ? c : 1 - c; (a.P.jl = a.P.jl || []).push(a); }
    var X9 = mid859(T), w9; if (X9 && (x - X9[0]) * (x - X9[0]) + (z - X9[1]) * (z - X9[1]) < 2025) { N.ph = -1; for (i = 0; i < A.length; i++) if ((w9 = slab859(scr859(), x - X9[0], z - X9[1], A[i].x, A[i].z)) && w9[0] < 0) { A[i].st = Math.max(N.st, w9[1] + 0.5); A[i].ax = w9[3]; } }   // the Scramble: the walkers' light, and each way waits at the edge of their square
    T.lit.push(N);
  }
  function open859(A, x, z, hw) {   // a crossing with no lights: its ways in are kept, and the cars there work out between them who goes (go859)
    var N = { x: x, z: z, hw: hw, A: [], who: null, till: 0, ux: 0, uz: 0, turn: false, ask: null, ask0: 0, askT: -9, rest: 0, let: 0, letP: null }, i, j, a;
    for (i = 0; i < A.length; i++) { a = A[i]; N.A.push(a.P, a.s, a.d, a.r); for (j = 0; j < i; j++) if (A[j].P === a.P && A[j].s === a.s) break; if (j === i) (a.P.un9 = a.P.un9 || []).push({ s: a.s, N: N, r: a.r }); } }
  /* 859 THE SCRAMBLE. At the Shibuya Crossing everybody walks at once, on a light of their own (729: 24 s of walking in every 50), and the cars kept this module's light: a driver went through the crowd (seen
     Dec 16). The cars there keep the walkers' light now, off the walkers' own clock: red every way while they walk, then each street in turn, and the last car is across before they set off. And whatever
     the map makes of those streets (short pieces, five ways in, most too short for a light of their own), a car takes the turn of the side it comes in by, and waits outside while the road past it is full. */
  var SQ859 = { PAD: 3, CLEAR: 4.5, R: 90 };
  function scr859() { var K = window.WFR_INTERIORS729; return K && K.XC && K.crossT ? K : null; }
  function xt859(K, t) { var c = K.crossT(); if (c !== st.xc859) { st.xc859 = c; if (Math.abs(c - st.t - (st.xd859 || 0)) > 0.1) st.xd859 = c - st.t; } return (t + (st.xd859 || 0)) % K.XC.P; }   // where the walkers' clock stands in its round
  function turnX859(ax, t) { var K = scr859(), Z, g, h, u; if (!K) return 2; Z = K.XC; g = Z.G + 0.5; h = (Z.P - g - SQ859.CLEAR) / 2; u = xt859(K, t) - g - (ax ? h : 0); return u < 0 || u >= h - 1 ? 2 : u >= h - 1 - C.SIGNAL.AMBER ? 1 : 0; }
  function mid859(T) { var K = scr859(); if (T.xc859 === undefined) { var q = K ? T.m(K.XC.lat, K.XC.lon, [0, 0]) : null, R = SQ859.R; T.xc859 = q && q[0] > T.x0 - R && q[0] < T.x1 + R && q[1] > T.z0 - R && q[1] < T.z1 + R ? q : null; } return T.xc859; }   // the middle of the Scramble in this tile's metres; null everywhere else on the Earth
  function slab859(K, x, z, ux, uz) {   // a line from (x, z) off the middle, going (ux, uz): the metres to where it enters the walkers' square and to where it leaves it, and by which pair of its sides (0, 1) each
    var c = Math.cos(K.XC.ROT), s = Math.sin(K.XC.ROT), h = K.XC.HALF + SQ859.PAD, o = [x * c - z * s, x * s + z * c], u = [ux * c - uz * s, ux * s + uz * c], n0 = -1e9, n1 = 1e9, i0 = 0, i1 = 0;
    for (var i = 0; i < 2; i++) { if (Math.abs(u[i]) < 1e-6) { if (Math.abs(o[i]) > h) return null; continue; } var g = u[i] > 0 ? h : -h, e = (-g - o[i]) / u[i], f = (g - o[i]) / u[i]; if (e > n0) { n0 = e; i0 = i; } if (f < n1) { n1 = f; i1 = i; } }
    return n0 < n1 && n1 > 0 ? [n0, n1, i0, i1] : null; }
  function square859(a, P) {   // metres from a car's nose to the square it must not enter now; 99 when it may drive on
    var T = P.T || a.T, K, c; if (T.xc859 === null) return 99; K = scr859(); c = K && mid859(T); if (!c) return 99; var p = pathAt(P, a.s, null), x = p.x - c[0], z = p.z - c[1]; if (x * x + z * z > SQ859.R * SQ859.R) return 99;
    var w = slab859(K, x, z, p.tx * a.d, p.tz * a.d), d = w ? w[0] - a.len / 2 : -9; if (d < -1.5) return 99;   // its nose is in it already: it drives on out
    var t = turnX859(w[2], st.t), L = a.lead, ld = L && !L.dead && L.P === P ? (L.s - a.s) * a.d : -1;
    return t === 2 || (t === 1 && d > a.v * a.v / 10) || (ld > 0 && L.v < 1.5 && ld < w[1] + L.len / 2 + a.len + 3) ? d : 99; }
  function in859(a, P) { var K = scr859(), c = K && mid859(P.T || a.T), p, w; if (!c) return false; p = pathAt(P, a.s, null); w = slab859(K, p.x - c[0], p.z - c[1], p.tx, p.tz); return !!w && w[0] < 0; }   // in the walkers' square: no car is set down there, and one held up there (no room on the road it would join) fades when they set off
  function tram859(T, N) {   // a streetcar line through a crossing with lights keeps the turn of the street it runs along
    var gx = Math.floor(N.x / GS), gz = Math.floor(N.z / GS), F = [], i;
    for (var u = -1; u <= 1; u++) for (var v = -1; v <= 1; v++) { var L = T.rgrid.get(ikey(gx + u, gz + v)); if (!L) continue; for (var q = 0; q < L.length; q += 2) { var P = L[q], k = L[q + 1]; if (P.kind !== 'tram') continue;
      var x0 = P.m[2 * k], z0 = P.m[2 * k + 1], ex = P.m[2 * k + 2] - x0, ez = P.m[2 * k + 3] - z0, l = Math.sqrt(ex * ex + ez * ez) || 1, t = Math.max(0, Math.min(1, ((N.x - x0) * ex + (N.z - z0) * ez) / (l * l))), dx = x0 + ex * t - N.x, dz = z0 + ez * t - N.z, d2 = dx * dx + dz * dz; if (d2 > 144) continue;
      for (i = 0; i < F.length; i++) if (F[i].P === P) break; if (i === F.length) F.push({ P: P, d2: 1e9, s: 0, x: 0, z: 0 }); if (d2 < F[i].d2) { F[i].d2 = d2; F[i].s = P.cum[k] + t * l; F[i].x = ex / l; F[i].z = ez / l; } } }
    for (i = 0; i < F.length; i++) { var f = F[i], ax = Math.abs(f.x * N.bx + f.z * N.bz) >= N.cut ? N.c : 1 - N.c; f.P.jl = f.P.jl || []; f.P.jl.push({ P: f.P, s: f.s, d: 1, ax: ax, j: 0, on: false, N: N }, { P: f.P, s: f.s, d: -1, ax: ax, j: 0, on: false, N: N }); }
  }
  function order859(P) {   // a path's lights in order: where each is, its phase, where a nose waits, and each way's turn (2: no room to stop, so no light that way)
    var J = P.jl.sort(function (p, q) { return p.s - q.s; }), s = [], ph = [], wait = [], ax = [], n = 0, i; P.jl = null;
    for (i = 0; i < J.length; i++) { if (!n || J[i].s - s[n - 1] > 0.5) { s.push(J[i].s); ph.push(J[i].N.ph); wait.push(J[i].N.st); ax.push(2, 2); n++; } if (J[i].st) wait[n - 1] = Math.max(wait[n - 1], J[i].st); J[i].j = n - 1; }
    for (i = 0; i < J.length; i++) { var a = J[i], j = a.j, b = j - a.d, run = b >= 0 && b < n ? Math.abs(s[j] - s[b]) - wait[b] + C.SIGNAL.LINE : a.d > 0 ? s[j] : P.len - s[j]; if (run >= wait[j] + 9) { a.on = true; ax[2 * j + (a.d > 0 ? 0 : 1)] = a.ax; } }   // 9: half a bus, and room to stop it
    P.junc = new Float32Array(s); P.jph = new Float32Array(ph); P.jst = new Float32Array(wait); P.jax = new Uint8Array(ax);
  }
  function stand859(T, x, z) {   // may a post stand here? never in a road, a drive or on a rail, never in a wall, the water or another post
    var gx = Math.floor(x / GS), gz = Math.floor(z / GS), a, b, q, L, P, k;
    for (a = -1; a <= 1; a++) for (b = -1; b <= 1; b++) if (inB(T, x + a * 0.4, z + b * 0.4) || polyAt(T.tiny, x + a * 0.4, z + b * 0.4)) return false; if (polyAt(T.water, x, z)) return false;
    for (a = -1; a <= 1; a++) for (b = -1; b <= 1; b++) { var key = ikey(gx + a, gz + b);
      for (L = T.grid.get(key), q = 0; L && q < L.length; q += 2) { P = L[q]; k = L[q + 1]; if (seg859(x, z, P.m[2 * k], P.m[2 * k + 1], P.m[2 * k + 2], P.m[2 * k + 3]) < half859(P) + 0.3) return false; }
      for (L = T.rgrid.get(key), q = 0; L && q < L.length; q += 2) { P = L[q]; k = L[q + 1]; if (seg859(x, z, P.m[2 * k], P.m[2 * k + 1], P.m[2 * k + 2], P.m[2 * k + 3]) < 2) return false; }
      for (L = T.sgrid.get(key), q = 0; L && q < L.length; q += 5) if (seg859(x, z, L[q], L[q + 1], L[q + 2], L[q + 3]) < L[q + 4] + 0.3) return false; }
    for (q = 0; q < T.lamps.length; q++) if (Math.abs(T.lamps[q].mx - x) < 2 && Math.abs(T.lamps[q].mz - z) < 2) return false;
    return true;
  }
  function kerb859(P) { var o = half859(P) + 0.35; return o < P.w / 2 + 0.95 ? o : P.w / 2 + 2.55; }   // how far out from the middle of its street a post stands: just over the kerb, or behind the band where people walk (P.w / 2 + 1.3 to 2.2), never in it
  function post859(T, N) {   // a post for each way in: at the cars' own kerb beside the line they wait at, else the far kerb, else none
    if (N.x < T.x0 || N.x >= T.x1 || N.z < T.z0 || N.z >= T.z1) return;   // over the tile's edge: the tile next door stands it
    for (var i = 0; i < N.arms.length; i++) { var a = N.arms[i], P = a.P, kerb = (T.left ? -1 : 1) * a.d, done = false; if (a.twin || !a.on) continue;
      for (var q = 0; q < 2 && !done; q++) for (var b = 0; b < C.LAMP.BACK.length && !done; b++) { var s = a.s - a.d * ((a.st ? P.jst[a.j] : N.st) + C.LAMP.BACK[b]); if (s < 0.5 || s > P.len - 0.5) continue;
        var p = pathAt(P, s, null), o = (q ? -kerb : kerb) * kerb859(P), x = p.x - p.tz * o, z = p.z + p.tx * o; if (!stand859(T, x, z)) continue;
        done = true; T.lamps.push({ T: T, P: P, js: a.s, jd: a.d, wait: a.st ? P.jst[a.j] : N.st, mx: x, mz: z, hx: p.tx * a.d, hz: p.tz * a.d, ph: N.ph, ax: a.ax, y: null, yT: -1e9, d: 0, f: 0, to: 0, on: false, s: -1 }); } }
  }
  function light859(ph, ax, t) { if (ph < 0) return turnX859(ax, t); /* the Scramble */ var S = C.SIGNAL, u = (t + ph + (ax ? S.CYCLE / 2 : 0)) % S.CYCLE; return u < S.RED ? 2 : u >= S.CYCLE - S.AMBER ? 1 : 0; }   // THE rule: 0 green, 1 amber, 2 red
  var NEAR859 = [], LENS = { r: [1, 0.15, 0.11], a: [1, 0.62, 0.08], g: [0.12, 0.95, 0.42], r0: [0.1, 0.02, 0.02], a0: [0.1, 0.06, 0.01], g0: [0.01, 0.09, 0.04] };
  function step859() { var K = window.WFR_SAFE853; return K && K.step > 0 ? Math.min(3, K.step) : 0; }
  function pick859() {   // twice a second: the posts nearest her, as many as this phone's step allows; one that leaves the ring sinks away
    var K = C.LAMP, q = step859(), R = K.R[q], N = NEAR859, L = st.lit, i, m; N.length = 0;
    if (K.ON && st.agl < 450) st.tiles.forEach(function (T) { if (!T.ready || !T.lamps.length) return; var h = T.her(); if (h[0] < T.x0 - R || h[0] > T.x1 + R || h[1] < T.z0 - R || h[1] > T.z1 + R) return;
      for (var j = 0; j < T.lamps.length; j++) { var g = T.lamps[j], dx = g.mx - h[0], dz = g.mz - h[1]; g.d = Math.sqrt(dx * dx + dz * dz); if (g.d < R + (g.on ? 20 : 0)) N.push(g); } });
    if (N.length > K.CAP[q]) { N.sort(function (a, b) { return a.d - b.d; }); N.length = K.CAP[q]; }
    for (i = 0; i < L.length; i++) L[i].to = 0;
    for (i = 0; i < N.length; i++) { m = N[i]; if (!m.on) { if (L.length >= st.mesh.lamp.userData.cap) continue; m.on = true; m.f = 0; m.s = -1; L.push(m); } m.to = 1;
      if (m.y == null || st.t - m.yT > C.H_EVERY) { var y = groundAtM(m.T, m.mx, m.mz); if (m.y == null || Math.abs(y - m.y) > 0.02) st.litNew = true; m.y = y; m.yT = st.t; } }
  }
  function draw859(im) {   // every frame, after the recentre: the rule the cars read, at the same moment; the buffers are written only when a light turns, a post comes or goes, or the world shifts
    var L = st.lit, n = L.length, dt = st.t - st.litT, i, m, s; st.litT = st.t; if (st.litEp !== st.ep) { st.litEp = st.ep; st.litNew = true; }
    for (i = 0; i < n; i++) { m = L[i]; if (m.f !== m.to) { m.f = m.to ? Math.min(1, m.f + dt * 2) : Math.max(0, m.f - dt * 2); st.litNew = true; if (!m.to && m.f <= 0) { m.on = false; L[i] = L[n - 1]; L.length = --n; i--; continue; } }
      s = light859(m.ph, m.ax, st.t); if (s !== m.s) { m.s = s; st.litNew = true; } }
    if (!n || !st.litNew) return n; st.litNew = false;
    for (i = 0; i < n; i++) { m = L[i]; toLocal(m.T, m.mx, m.mz, Q2); put(im, i, Q2[0], m.y || 0, Q2[1], yawOf(m.T, m.hx, m.hz), Math.max(0.001, m.f) * C.LAMP.SCALE); attr(im, i, 0, 0, 0, 1, m.s === 2 ? LENS.r : LENS.r0, m.s === 1 ? LENS.a : LENS.a0, m.s === 0 ? LENS.g : LENS.g0); }
    var g = im.geometry.attributes; im.instanceMatrix.needsUpdate = true; g.iA790.needsUpdate = true; g.iC1790.needsUpdate = true; g.iC2790.needsUpdate = true; g.iC3790.needsUpdate = true; return n;
  }

  function cellAt(T, x, z) { var ci = Math.floor((x - T.x0) / T.cw), cj = Math.floor((z - T.z0) / T.ch); if (ci < 0 || cj < 0 || ci >= C.GRID || cj >= C.GRID) return null; return T.cells[cj * C.GRID + ci]; }
  function makeCell(T, i) {
    { var ci = i % C.GRID, cj = Math.floor(i / C.GRID), cx = T.x0 + (ci + 0.5) * T.cw, cz = T.z0 + (cj + 0.5) * T.ch, votes = { core: 0, res: 0, ind: 0, park: 0 }, pts = [[0, 0], [-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]];
      for (var k = 0; k < 5; k++) { var x = cx + pts[k][0] * T.cw, z = cz + pts[k][1] * T.ch, p = polyAt(T.park, x, z) || polyAt(T.lu, x, z); if (p) votes[p.cls]++; }
      var nb = T.nb[i], lu = 'none', best = 0; for (var v in votes) if (votes[v] > best) { best = votes[v]; lu = v; }
      if (lu === 'none' && nb >= 25) lu = 'res'; if ((lu === 'res' || lu === 'none') && (T.hmax[i] > 45 || nb >= 90)) lu = 'core'; if (lu === 'none' && nb >= 6) lu = 'res';
      var parkPts = []; if (T.park.length) { var rr = rng(hash('pk/' + T.key + '/' + i)); for (var a = 0; a < 12 && parkPts.length < 6; a++) { var px = cx + (rr() - 0.5) * T.cw, pz = cz + (rr() - 0.5) * T.ch; if (polyAt(T.park, px, pz) && !polyAt(T.water, px, pz)) parkPts.push(px, pz); } }
      T.cells.push({ key: T.key + '#' + i, T: T, i: i, cx: cx, cz: cz, lu: lu, nb: nb, walk: [], car: [], walkAt: [], carAt: [], g9: null, mv: [], n9: { walker: 0, jogger: 0, car: 0, bus: 0 }, fresh: false, path: [], bus: [], stops: [], transit: [], parkPts: parkPts, golfPts: golfPts(T, cx, cz), greens: T.greens.filter(function (g) { return Math.abs(g[0] - cx) <= T.cw / 2 && Math.abs(g[1] - cz) <= T.ch / 2; }), dts: T.dts.filter(function (P8) { return Math.abs(P8.m[0] - cx) <= T.cw / 2 && Math.abs(P8.m[1] - cz) <= T.ch / 2; }), loops: [], gulls: [], ducks: [], active: false, people: false, agents: [], flocks: [], tg: null, tgAt: -1e9, seed: hash('cell790/' + T.key + '/' + i) }); }
  }
  /* 830: the golf course's open ground in a cell (never in its water or a building), a drive-thru lane as a one-way path with its two stops */
  function golfPts(T, cx, cz) { if (!T.golf.length) return []; var out = [], rr = rng(hash('golf830/' + T.key + '/' + Math.round(cx) + ',' + Math.round(cz)));
    for (var a = 0; a < 20 && out.length < 12; a++) { var x = cx + (rr() - 0.5) * T.cw, z = cz + (rr() - 0.5) * T.ch; if (polyAt(T.golf, x, z) && !polyAt(T.water, x, z) && !inB(T, x, z)) out.push(x, z); } return out; }
  function synth(T, pts, kind) { var m = [], cum = [], L = 0; for (var i = 0; i < pts.length; i += 2) { if (i) L += Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]); m.push(pts[i], pts[i + 1]); cum.push(L); }
    if (L < 6) return null; return { id: ++st.ids, T: T, cls: 'path', w: 2, kind: kind, m: new Float32Array(m), cum: new Float32Array(cum), len: L, ov: [], hy: null, hT: -1e9, junc: null, jax: null, stops: null, dirOnly: 0, cells: null, act: false, nAg: 0, xs: null, lay: null, mt: null, nl: 0, t9: 0, un9: null }; }
  function sOn(P, x, z) { var best = 0, bd = 1e18; for (var k = 0; k + 1 < P.cum.length; k++) { var x0 = P.m[2 * k], z0 = P.m[2 * k + 1], ex = P.m[2 * k + 2] - x0, ez = P.m[2 * k + 3] - z0, l2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((x - x0) * ex + (z - z0) * ez) / l2)), dx = x0 + ex * t - x, dz = z0 + ez * t - z, d = dx * dx + dz * dz; if (d < bd) { bd = d; best = P.cum[k] + t * Math.sqrt(l2); } } return best; }
  function dtPath(T, d) { var P = mkPath(T, d.lane, 'service', 3.6, 'dt'); if (!P) return null; var q = [0, 0]; P.dirOnly = 1; T.m(d.board[0], d.board[1], q); var sb = sOn(P, q[0], q[1]); P.board = [q[0], q[1]]; T.m(d.win[0], d.win[1], q); var sw = sOn(P, q[0], q[1]); P.win = [q[0], q[1]];
    P.stops = new Float32Array([Math.max(1, sb - 1.5), Math.max(sb + 3, sw - 1.0)]); P.name = d.name; P.ll = [d.lat, d.lon]; return P; }
  function waterLife(T, w) {   // one water of the tile: boats on loops, gulls by the shore, ducks on the ponds (seeded by the tile and the water)
    var r = rng(hash('w790/' + T.key + '/' + w)), town = 0, i; for (i = 0; i < T.nb.length; i++) town += T.nb[i];
    { var p = T.water[w], o = p.rings[0], n = o.length / 2, small = p.area < 60000;
      var shoreAt = function (inMin, inMax) { for (var a = 0; a < 24; a++) { var k = Math.floor(r() * n), vx = o[2 * k], vz = o[2 * k + 1]; if (vx - T.x0 < 25 || T.x1 - vx < 25 || vz - T.z0 < 25 || T.z1 - vz < 25) continue; var ang = r() * 6.283, d = inMin + r() * (inMax - inMin), x = vx + Math.cos(ang) * d, z = vz + Math.sin(ang) * d; if (x > T.x0 && x < T.x1 && z > T.z0 && z < T.z1 && inPoly(p, x, z)) return [x, z]; } return null; };
      var loopOk = function (x, z, R) { for (var a = 0; a < 8; a++) if (!inPoly(p, x + Math.cos(a * 0.785) * R, z + Math.sin(a * 0.785) * R)) return false; return true; };
      if (small) { if (r() < 0.8) { var dp = shoreAt(4, 18); if (dp) { var cd = cellAt(T, dp[0], dp[1]); if (cd) cd.ducks.push({ x: dp[0], z: dp[1], n: 3 + Math.floor(r() * 5) }); } } return; }
      var nBoats = Math.min(5, Math.max(1, Math.round(p.area / 250000))), big = p.area > 1500000;
      for (var b = 0; b < nBoats; b++) { var c = shoreAt(50, 260); if (!c) continue; var R = 25 + r() * 70; if (!loopOk(c[0], c[1], R)) { R = 18; if (!loopOk(c[0], c[1], R)) continue; } var cl = cellAt(T, c[0], c[1]); if (cl) cl.loops.push({ x: c[0], z: c[1], R: R, k: r() < 0.55 ? 'sail' : 'motor', w: (r() < 0.5 ? -1 : 1) * (2.2 + r() * 2.5) / R, ph: r() * 6.283, c: r() }); }
      if (big && town > 150 && r() < 0.8) { var fc = shoreAt(250, 700); if (fc) { var FR = 160 + r() * 200; if (!loopOk(fc[0], fc[1], FR)) FR = 90; if (loopOk(fc[0], fc[1], FR)) { var fl = cellAt(T, fc[0], fc[1]); if (fl) fl.loops.push({ x: fc[0], z: fc[1], R: FR, k: 'ferry', w: (r() < 0.5 ? -1 : 1) * 4.5 / FR, ph: r() * 6.283, c: r() }); } } }
      var nG = Math.min(3, 1 + Math.floor(p.area / 800000)); for (var g = 0; g < nG; g++) if (r() < 0.75) { var gp = shoreAt(20, 120); if (gp) { var gc = cellAt(T, gp[0], gp[1]); if (gc) gc.gulls.push({ x: gp[0], z: gp[1], n: 4 + Math.floor(r() * 6) }); } } }
  }

  /* ---------- a point on a path at a station: its metres, its tangent (cached segment, walked from the last one) ---------- */
  var PT = { x: 0, z: 0, tx: 0, tz: 1, y: 0 };
  function pathAt(P, s, ag) {
    var cum = P.cum, n = cum.length, k = ag ? ag.seg : 0; if (s <= 0) { s = 0; k = 0; } else if (s >= P.len) { s = P.len; k = n - 2; }
    if (k > n - 2) k = n - 2; if (k < 0) k = 0;
    if (!ag) { var lo = 0, hi = n - 2; while (lo < hi) { var mid = (lo + hi + 1) >> 1; if (cum[mid] <= s) lo = mid; else hi = mid - 1; } k = lo; }
    else { while (k < n - 2 && cum[k + 1] <= s) k++; while (k > 0 && cum[k] > s) k--; ag.seg = k; }
    var m = P.m, l = cum[k + 1] - cum[k] || 1, t = (s - cum[k]) / l, x0 = m[2 * k], z0 = m[2 * k + 1], ex = m[2 * k + 2] - x0, ez = m[2 * k + 3] - z0;
    PT.x = x0 + ex * t; PT.z = z0 + ez * t; PT.tx = ex / l; PT.tz = ez / l; PT.k = k; PT.t = t; PT.y = P.hy ? P.hy[k] + (P.hy[k + 1] - P.hy[k]) * t : null; return PT;
  }
  function heights(P) {   // the drawn ground under the path's points (refreshed every few seconds: the finer ground arrives late)
    var T = P.T, A = T.anchor(), H = X.TR.st.H, n = P.cum.length; if (!P.hy) P.hy = new Float32Array(n);
    for (var i = 0; i < n; i++) { var mx = P.m[2 * i], mz = P.m[2 * i + 1]; P.hy[i] = Math.max(0, H(A.ox + A.a * mx + A.b * mz, A.oz + A.c * mx + A.d * mz)); }
    P.hT = st.t; st.hBudget -= n;
  }
  function groundAtM(T, mx, mz) { var A = T.anchor(); return Math.max(0, X.TR.st.H(A.ox + A.a * mx + A.b * mz, A.oz + A.c * mx + A.d * mz)); }

  /* ---------- the agents: a pooled record each, with the small interface part C will use ---------- */
  var KIND = { walker: 'person', jogger: 'person', sitter: 'person', waiter: 'person', busker: 'person', listener: 'person', dog: 'dog', car: 'car', bus: 'bus', tram: 'streetcar', train: 'train', river: 'boat' };
  function Agent() {}
  Agent.prototype.where = function () { var ll = this.T.ll(this.mx || 0, this.mz || 0); return { x: this.lx, y: this.ly, z: this.lz, lat: ll.lat, lon: ll.lon, yaw: this.yaw, v: this.v || 0, kind: KIND[this.k] || this.k }; };
  Agent.prototype.startle = function (x, z) {   // part C's door: people hurry off, cars brake hard, the rest flinch; never wired to her yet (except the birds, below)
    this.scared = st.t; if (this.P && (this.k === 'walker' || this.k === 'jogger')) { var dx = this.lx - x, dz = this.lz - z; this.d = (this.htx * dx + this.htz * dz) * this.d >= 0 ? this.d : -this.d; this.boost = 2.2; }
    if (this.k === 'car' || this.k === 'bus') this.brake = 2.5; if (this.k === 'sitter' || this.k === 'waiter' || this.k === 'listener') this.mode = 1; return true; };
  Agent.prototype.seat = function () { if (!this.rideable) return null; var h = { bus: 3.25, tram: 3.35, train: 4.15, river: 1.8 }[this.k] || 2; return { x: this.lx, y: this.ly + h, z: this.lz, yaw: this.yaw }; };
  /* 859 WHO IS FURTHER OFF MOVES LESS OFTEN: lod9 0 every frame, 1 every second, 2 every third, 4 every fifth, and 3 (not drawn, or only sitting there) every fourth, each in its own turn (TURN9), with the time it is owed
     (since ts9), and it is drawn anew in the very frame it moved, so nobody is seen half way. The others are not even looked at: to walk past twelve hundred of them three times a frame cost more than what
     the few hundred do. n9 counts its steps (what is asked "every eighth time" counts those), tp9 is when it was last placed, sl9 its place in its buffer. RATE: how far the first three reach, people, those who run, and cars, metres: a step is about a tenth of a degree for her eye, Dec 24: people's third ring drawn in (260 before): people under 50 m move every frame, to 145 m every second, and all past that decide at each of their steps; closer rings for cars or people past 85 m were tried, and feet859 F5 saw them step: 1.1 ms a frame became 1.0, the live game 1.3 */
  var RATE9 = { man: [50, 145, 200], run: [150, 300, 420], car: [230, 320, 500] }, TURN9 = [[[]], [[], []], [[], [], []], [[], [], [], []], [[], [], [], [], []]];
  function rate9(L, R0, q) { for (var i = 0, a, R; i < L.length; i++) { a = L[i]; R = a.k === 'jogger' ? RATE9.run : R0; a.lod9 = a.dist < R[0] || (a.vm > 20 && a.dist < 280) ? 0 : a.dist < R[1] ? 1 : a.dist < R[2] || a.vm > 8 ? 2 : 4;   /* a car far off: every third frame (at every fifth it jumped 4 to 7 m, lights859 T6) */ a.q9 = q; a.sl9 = i; } }   // q: 1 a person, 2 a car or a bus
  function turns9() { for (var i = 0, j, a, l; i < 5; i++) for (j = 0; j <= i; j++) TURN9[i][j].length = 0; for (i = 0; i < st.agents.length; i++) { a = st.agents[i]; if (a.dead) continue; l = a.P ? a.lod9 : a.fade !== a.fadeTo && a.k !== 'dog' ? 0 : 3; TURN9[l][a.id % (l + 1)].push(a); } }
  function about9(x, z, r) { var cx = x - st.cx9, cz = z - st.cz9; return st.ce9 === st.ep && Math.sqrt(cx * cx + cz * cz) + r < 140 ? st.close9 : st.agents; }   // who to ask about a small ring near her: those within 170 m of her at the last look, half a second ago; else everybody
  function newAgent(k, T, cell) { var a = new Agent(); a.id = ++st.ids; a.k = k; a.what = KIND[k] || k; a.T = T; a.cell = cell; a.P = null; a.s = 0; a.seg = 0; a.d = 1; a.v = 0; a.vm = 1; a.off = 0; a.lane = 0; a.mode = 0; a.fade = 0; a.fadeTo = 1; a.ph = Math.random() * 6.283; a.gait = 0; a.rate = 0;
    a.lx = 0; a.ly = 0; a.lz = 0; a.dF = -9; a.mx = 0; a.mz = 0; a.yaw = 0; a.htx = 0; a.htz = 1; a.dead = false; a.c1 = W1; a.c2 = W1; a.c3 = W1; a.rideable = k === 'bus' || k === 'tram' || k === 'train' || k === 'river'; a.dwell = 0; a.dist = 0; a.lastStop = -1;
    a.lead = null; a.len = 0; a.cars = 1; a.sw859 = 0; a.rd859 = 0; a.yw859 = 0; a.ov859 = false; a.rdT = 0; a.hold859 = 0; a.holdT = 0; a.hb859 = -9; a.endN = 0; a.endAt = 0; a.re859 = false; a.up9 = 0; a.upT = 0; a.at9 = 0; a.jx9 = 0; a.jz9 = 0; a.rx9 = 0; a.rz9 = 0; a.ep9 = -1; a.dg9 = 0; a.dgT = 0; a.u9 = 0.5; a.offT = 0; a.tb9 = -9; a.bF9 = -9; a.bh9 = 0; a.bs9 = 0; a.bt9 = 0; a.pv9 = 0; a.brk9 = 0; a.ln = 0; a.nx9 = null; a.ok9 = null; a.kv9 = 1; a.skip9 = -1; a.lod9 = 0; a.ts9 = st.t; a.tp9 = 0; a.n9 = 0; a.q9 = 0; a.sl9 = -1; a.mk9 = null; a.bm9 = -1; a.gi9 = -1; a.wl9 = false; a.un8 = 0; a.let9 = 0; a.lets9 = 0; a.letP9 = null;   /* 859: all of them at birth, so every agent keeps one shape (added as they went, a frame cost a quarter of a millisecond more) */
    st.agents.push(a); st.byId.set(a.id, a); if (cell) (MOVES[k] ? cell.mv : cell.agents).push(a); st.spawned++; return a; }
  var MOVES = { walker: 1, jogger: 1, car: 1, bus: 1 };   /* 859: those who move belong to the square they are in now (home859), everyone else to the one they were made in */
  function dress(a, r, T) { if (T.reg) { dressReg(a, r, T); return; } var sk = T.skins; a.c1 = pick(r, TOPS); a.c2 = pick(r, BOTS); a.c3 = hex(pick(r, sk)); }   /* 830: North Africa and the Middle East dress as they do */
  /* 859 THE LANES, as they are painted (world-features.js's road sheet): a main street has two each way, either side of its white dashes, everything smaller has one. All its cars ran in one file, on the dashes.
     A street with a streetcar in it leaves it the inner one. ln: 0 the inner lane, 1 the one by the kerb */
  function ways859(P) { if (!P.nl) P.nl = P.cls === 'motorway' || P.cls === 'trunk' || ((P.cls === 'primary' || P.cls === 'secondary') && half859(P) >= 5.5) ? 2 : 1; return P.nl; }
  function off859(P, n) { if (P.cls === 'motorway' || P.cls === 'trunk') return P.w * (n ? 0.34 : 0.17); return ways859(P) > 1 ? half859(P) * (n ? 0.7 : 0.29) : Math.max(1.3, P.w * 0.25); }
  function key859(P, d, n) { return P.id * 4 + (d > 0 ? 2 : 0) + n; }
  function into859(a, n) { a.ln = n; a.lane = (a.P.T.left ? -1 : 1) * off859(a.P, n); }

  function spawn(cell, kind, r) {
    if (st.agents.length >= C.AGENTS) return null; var T = cell.T, a;
    if (kind === 'walker' || kind === 'jogger') { if (!spot859(cell, kind, r)) return null; a = newAgent(kind, T, cell); born859(a);   /* 859: where nobody sees them come they are simply there */
      dress(a, r, T); a.d = r() < 0.5 ? 1 : -1; a.side = r() < 0.5 ? 1 : -1; a.u9 = r(); a.off = walk859(a, a.side); var sp0 = pathAt(a.P, a.s, null), tz0 = sp0.tz, tx0 = sp0.tx, px0 = sp0.x, pz0 = sp0.z, offIn = function (o) { return inB(T, px0 - tz0 * o, pz0 + tx0 * o); }; if (offIn(a.off)) { a.off = -a.off; if (offIn(a.off)) { a.off = (a.off > 0 ? 1 : -1) * (a.P.kind === 'path' ? 0 : half859(a.P) + 0.35); if (offIn(a.off)) { a.dead = true; return null; } } } a.offT = a.off;   /* the sidewalk side that is not a wall */ a.vm = kind === 'jogger' ? 2.6 + r() * 0.7 : 1.1 + r() * 0.45; a.v = a.vm; a.gait = kind === 'jogger' ? 0.85 : (a.c4 && (a.c4[3] & 1) ? 0.32 : 0.5); a.rate = (kind === 'jogger' ? 2.7 : 1.9) * 3.1416 * a.vm / (kind === 'jogger' ? 2.9 : 1.3); a.mode = 0;
      if (kind === 'jogger' && r() < 0.6) { a.c1 = pick(r, [hex(0xff4f6d), hex(0x2d9cdb), hex(0xf2f2ee), hex(0x1d1d1f), hex(0x9be15d)]); a.c2 = hex(0x1d1d1f); if (a.c4) a.c4 = (a.c4[3] & 2) ? [a.c4[0], a.c4[1], a.c4[2], 2] : null; }
      if (C.WAY.ON) for (var q854 = 0; q854 < cell.mv.length; q854++) { var o854 = cell.mv[q854]; if (o854 === a || o854.dead || o854.P !== a.P || (o854.k !== 'walker' && o854.k !== 'jogger') || (o854.off >= 0) !== (a.off >= 0) || Math.abs(o854.s - a.s) > 2) continue; a.s += (a.s >= o854.s ? 1 : -1) * 2.5; break; }   /* 854: never born on top of someone on its sidewalk */
      if (kind === 'walker' && r() < (cell.lu === 'core' ? 0.06 : 0.13)) { var dg = newAgent('dog', T, null); dg.owner = a; dg.fade = a.fade; a.dog = dg; dg.c1 = pick(r, DOGS); dg.gait = 0.7; dg.rate = a.rate * 1.6; dg.mode = 0; dg.size = 0.75 + r() * 0.5; }
      return a; }
    if (kind === 'car' || kind === 'bus') { var q = down859(cell, kind, r); if (!q) return null; a = newAgent(kind, T, cell); a.len = q.len; born859(a); a.d = q.d; into859(a, q.ln); link859(a, a.P, a.d, a.ln);
      a.kv9 = (0.85 + r() * 0.3) * (kind === 'bus' ? 0.85 : 1); a.vm = (SPEED[a.P.cls] || 10) * a.kv9; a.v = a.vm * 0.7; if (kind === 'bus') { a.c1 = T.bus[0]; a.c2 = T.bus[1]; } else a.c1 = r() < T.taxi ? TAXI : pick(r, CARS); a.c2 = a.c2 || a.c1; a.c3 = a.c1; return a; }
    return null;
  }
  var NEW9 = { k: 'car', len: 4.4, cars: 1, v: 0, ly: 0, s: 0, d: 1, ln: 0, T: null };   // a car to be, for its size and its place, before it is made
  function down859(cell, kind, r) {   // somewhere on the square's roads with room, clear of every crossing, where she does not see it come (859: it used to land on top of another car now and then). Its road and station are in SP
    var q = NEW9, t, i, P, X9, h = cell.T.her(), p; q.k = kind; q.len = kind === 'bus' ? 12 : 4.4;
    for (t = 0; t < 4; t++) { if (!spot859(cell, kind, r)) return null; P = SP.P; if (SP.s < q.len / 2 + 4 || SP.s > P.len - q.len / 2 - 4) continue; X9 = P.xs;
      for (i = 0; X9 && i < X9.length; i++) if (Math.abs(X9[i] - SP.s) < 8 + q.len / 2) break; if (X9 && i < X9.length) continue;
      p = pathAt(P, SP.s, null); q.d = r() < 0.5 ? 1 : -1; if (SP.d > 110 && r() < 0.6) q.d = (h[0] - p.x) * p.tx + (h[1] - p.z) * p.tz > 0 ? 1 : -1;   // far off, more of them come her way than go
      q.ln = ways859(P) < 2 ? 0 : P.t9 || kind === 'bus' || r() < 0.5 ? 1 : 0; q.s = SP.s; q.T = P.T; if (!by859(P, q.s, 32) && !in859(q, P) && room859(q, P, q.s, q.d, q.ln) > 0) return q; }
    return null; }
  function spawnStatic(cell, kind, x, z, yaw, r, mode) { if (inB(cell.T, x, z)) return { dead: true, yaw0: yaw };   /* never inside a building */ var a = newAgent(kind, cell.T, cell); a.P = null; a.mx = x; a.mz = z; a.yaw0 = yaw; a.mode = mode; a.up9 = C.FOOT.ON ? laidAt859(cell.T, x, z) : 0; dress(a, r, cell.T); a.gy = null; a.gait = 0; a.rate = 1; return a; }
  function transit(P, on) {   // a tram, train or river path comes alive while one of its cells is near her
    if (on === P.act) return; P.act = on; if (!on) { st.agents.forEach(function (a) { if (a.P === P && (a.k === 'tram' || a.k === 'train' || a.k === 'river') && !a.dead) { a.fadeTo = 0; a.leaving = true; } }); return; }
    var T = P.T, r = rng(hash('tr790/' + T.key + '/' + P.id + '/' + Math.floor(st.t / 600))), k = P.kind === 'tram' ? 'tram' : P.kind === 'train' ? 'train' : 'river', sp = k === 'tram' ? 650 : k === 'train' ? 2600 : 900;
    var n = Math.floor(P.len * (P.dirOnly ? 1 : 2) / sp + r()); if (k === 'river' && r() < 0.4) n = 0;   /* by length: the map splits a line into many short ways, so a short one most often has none */
    for (var i = 0; i < n && st.agents.length < C.AGENTS; i++) { var a = newAgent(k, T, null); a.P = P; a.s = r() * P.len; a.d = P.dirOnly || (i % 2 ? -1 : 1); a.seg = 0; a.lane = k === 'river' ? (a.d > 0 ? 1 : -1) * Math.min(4, P.w * 0.2) : 0;
      a.vm = k === 'tram' ? 9 + r() * 2 : k === 'train' ? 22 + r() * 6 : 3 + r() * 2; a.v = a.vm; a.cars = k === 'tram' ? 2 : k === 'train' ? 4 + Math.floor(r() * 3) : 1; a.len = k === 'tram' ? 14.4 : k === 'train' ? 21.4 : 7;
      if (k === 'tram') { a.c1 = T.tram[0]; a.c2 = T.tram[1]; } else if (k === 'train') { a.c1 = T.train[0]; a.c2 = T.train[1]; } else { a.c1 = pick(r, HULLS); a.c2 = pick(r, HULLS); a.boat = r() < 0.5 ? 'motor' : 'sail'; } a.c3 = a.c1; }
  }

  /* ---------- the cells near her: what each wants by its land and the hour, spawned a few at a time ---------- */
  function targets(cell) {
    var h = st.hour, lu = cell.lu, pk = peopleK(h, lu), ck = carK(h, lu), wl = cell.walk.length / 2 * 20, pl = cell.path.length / 2 * 20, t = { walker: 0, car: 0 };   /* 859: those two are want859's */
    var wr = WALK_LU[lu], pr = PATH_LU[lu]; cell.ck = ck; cell.pk = pk;
    var jogK = along859(CLOCK859.JOG, h); t.jogger = Math.round((pl / 100 * pr + wl / 100 * wr * 0.15) * pk * jogK);
    
    t.bus = cell.bus.length && (lu === 'core' ? (cell.seed % 10) < along859(CLOCK859.BUS, h) : lu === 'res' && h > 5.5 && h < 23.5 && (cell.seed % 10) < 5) ? 1 : 0;   /* 859: the heart of a town has its night buses */
    var day = h >= 9 && h < 19; t.sit = cell.parkPts.length && day && lu !== 'none' ? Math.round((lu === 'park' ? 6 : 2) * pk) : 0;
    t.busk = lu === 'core' && h >= 10 && h < 23.2 && (cell.seed % 100) < (cell.T.pois.length ? 40 : 22) && cell.walk.length ? 1 : 0;
    t.pigeon = (h < 5.5 || h >= 21) ? 0 : cell.walk.length || cell.parkPts.length ? (   /* pigeons roost at night */lu === 'core' ? 2 : lu === 'park' ? 1 : lu === 'res' ? ((cell.seed >> 3) % 2) : lu === 'ind' ? ((cell.seed >> 5) % 3 === 0 ? 1 : 0) : 0) : 0;
    t.waiters = lu === 'core' || (h > 5.5 && h < 23.5) ? Math.round(pk * (lu === 'core' ? 3 : 1.5)) : 0;
    t.dt = cell.dts.length ? cell.dts.length * ((h >= 11 && h < 14) || (h >= 17 && h < 20.5) ? 4 : h >= 6 && h < 23 ? 3 : 1) : 0;   /* 830: the drive-thru line, longest at lunch and supper */
    t.golf = cell.golfPts.length && h >= 6.5 && h < 19.5 ? 1 : 0;
    return t;
  }
  /* ---------- 859 THE THICK OF THE STREET (Marth, Dec 15 2026: "i want it to look and play like a bigger gta"). Today at noon a Manhattan avenue showed her one or two cars in 300 m, though four hundred drove: they were
     spread evenly over a circle 1,500 m across, side streets and all, counted by the square they were BORN in, and gone in one frame when it went to sleep. Now: those who move belong to the square they are in; each 20 m
     of street says how many it wants, by its class, its land, the hour and how far it is from HER (want859); the thick of it moves with her, ahead of her flight; and nobody comes or goes where she could see it
     (hides859): they start behind her, behind a house, or far down the street, and those too many leave the same way. A square that has just woken (a page that loads, a town she comes down in) is filled at once (wake859).
     ---------- */
  var CAR_LU = { core: 1.2, res: 0.8, ind: 0.8, park: 0.8, none: 0.7 }, WALK_LU = { core: 2.6, res: 0.7, ind: 0.25, park: 0.5, none: 0.06 }, PATH_LU = { core: 1.4, res: 0.8, ind: 0.2, park: 1.3, none: 0.15 }, BIG9 = { motorway: 1, trunk: 1, primary: 1, secondary: 1, tertiary: 1 };
  function weigh859(c) {   // what each 20 m of its streets carries: b as it always did, n in the thick of it, f far from her, m is it a main street; made when the square wakes, let go when it sleeps
    var K = C.GATHER, nc = c.car.length / 2, nw = c.walk.length / 2, tall = c.T.hmax[c.i] > K.TALL, land = K.LAND[c.lu], i, b, m, P, g = K.WALKERS[c.lu !== 'core' ? 'HOMES' : tall ? 'HEART' : 'TOWN'], set = function (n) { return { b: new Float32Array(n), n: new Float32Array(n), f: new Float32Array(n), w: new Float32Array(n), q: new Float32Array(n), m: new Uint8Array(n), main: 0, side: 0, S: 0 }; }, A = set(nc), W = set(nw);
    for (i = 0; i < nc; i++) { P = c.car[2 * i]; b = (CAR_W[P.cls] || 0) * 0.2 * CAR_LU[c.lu]; m = K.CARS[P.cls] || K.CARS.minor; A.m[i] = BIG9[P.cls] ? 1 : 0; A.b[i] = b; A.n[i] = b * (1 + (m[0] + (tall ? m[2] : 0) - 1) * land * (tall ? 1 : K.LOW)); A.f[i] = b * (1 + (m[1] - 1) * (land > 0 ? 1 : 0)); if (A.m[i]) A.main += b; else A.side += b; }
    var paths = c.path.length / 2 * 0.2 * PATH_LU[c.lu] * 0.7, sum = nw * 0.2 * WALK_LU[c.lu], more = sum > 0 ? 1 + Math.min(1.6, paths / sum) : 1;   // the people of its footpaths walk its streets, as they did
    for (i = 0; i < nw; i++) { P = c.walk[2 * i]; b = 0.2 * WALK_LU[c.lu] * more; W.m[i] = BIG9[P.cls] ? 1 : 0; m = g[W.m[i] ? 0 : 1]; W.b[i] = b; W.n[i] = b * (1 + (m[0] - 1) * (land > 0 ? 1 : 0)); W.f[i] = b * (1 + (m[1] - 1) * (land > 0 ? 1 : 0)); }
    c.g9 = { car: A, man: W }; return c.g9; }
  function ring859(R, d) { if (d <= R[0]) return 1; if (d >= R[1]) return 0; var u = (d - R[0]) / (R[1] - R[0]); return 1 - u * u * (3 - 2 * u); }
  function want859(L) {   // twice a second: how many each 20 m of street about her wants now, and so each square
    var K = C.GATHER, q = step859(), on = K.ON ? K.STEP[q] * ring859(K.AGL, st.agl) : 0, late = along859(CLOCK859.MAIN, st.hour), sp = st.sp9, reach = Math.min(K.REACH, sp * K.AHEAD), ux = sp > 0.5 ? st.vx9 / sp : 0, uz = sp > 0.5 ? st.vz9 / sp : 0, two, i, j, c, G, At, h, dx, dz, t, w, k, mainK, sideK, A, B, f, g, n, R0, R1, all;
    for (two = 0; two < 2; two++) { A = 0; B = 0; all = 0; R0 = two ? K.WALK : K.MAIN; R1 = two ? K.WALKSIDE : K.SIDE;
      for (i = 0; i < L.length; i++) { c = L[i]; G = (c.g9 || weigh859(c))[two ? 'man' : 'car']; At = two ? c.walkAt : c.carAt; h = c.T.her(); n = G.b.length; w = two ? c.pk : c.ck; mainK = sideK = w; if (two && !c.people) { G.S = 0; continue; }
        if (!two && late > 0 && G.main > 0) { sideK = w * (1 - 0.8 * late); mainK = w * Math.min(2, 1 + G.side * 0.8 * late / G.main); }   // late at night its cars keep to its main streets
        for (j = 0; j < n; j++) { dx = At[2 * j] - h[0]; dz = At[2 * j + 1] - h[1]; t = dx * ux + dz * uz; t = t < 0 ? 0 : t > reach ? reach : t; dx -= ux * t; dz -= uz * t; k = ring859(G.m[j] ? R0 : R1, Math.sqrt(dx * dx + dz * dz)); w = G.m[j] ? mainK : sideK; all += w * G.b[j];
          A += G.w[j] = w * ((1 - on) * G.b[j] + on * G.n[j] * k); B += G.q[j] = w * on * G.f[j] * (1 - k); } }
      f = Math.min(K.MOST[two ? 'man' : 'car'][q], all * (K.OVER[0] + (K.OVER[1] - K.OVER[0]) * st.night)); g = K.ON ? Math.min(1, f / Math.max(1, A)) : 1; f = B > 0 && K.ON ? Math.max(0, Math.min(1, (f - A * g) / B)) : 1;   // over the most there may be, the far ones give way first
      for (i = 0; i < L.length; i++) { c = L[i]; G = c.g9[two ? 'man' : 'car']; if (two && !c.people) { c.tg.walker = 0; continue; } n = G.b.length; for (j = 0, A = 0; j < n; j++) A += G.w[j] = G.w[j] * g + G.q[j] * f; G.S = A; c.tg[two ? 'walker' : 'car'] = Math.min(C.CELL_CAP[two ? 'walk' : 'car'], Math.floor(A + (c.seed % 89) / 89)); } } }
  /* where she could see it: her camera as it was last drawn (eye859, from place), wider by MARGIN and by how fast it turns, and the houses in between (hides859) */
  var EYE9 = { ok: false, x: 0, y: 0, z: 0, up: 3, ep: -1, fx: 0, fz: 1, cos: -2, yaw: 0, turn: 0, t: -1 }, SP = { P: null, s: 0, d: 0, see: 0, x: 0, z: 0 };
  function eye859(cam) {   // the camera the scene is being drawn with, when it is hers
    if (!cam || !cam.isPerspectiveCamera || !cam.matrixWorld || !X.S || !X.S.pos) return; var e = cam.matrixWorld.elements, P = X.S.pos, E = EYE9, dx = e[12] - P.x, dy = e[13] - P.y, dz = e[14] - P.z; if (dx * dx + dy * dy + dz * dz > 3600) return;
    var fx = -e[8], fy = -e[9], fz = -e[10], l = Math.sqrt(fx * fx + fz * fz), yaw = Math.atan2(fx, fz), dt = st.t - E.t, w; if (dt > 0) { w = yaw - E.yaw; w -= Math.round(w / 6.283185307) * 6.283185307; w = Math.min(4, Math.abs(w) / dt); E.turn += (w - E.turn) * (w > E.turn ? 1 : Math.min(1, dt * 2)); E.t = st.t; E.yaw = yaw; }
    E.ok = true; E.x = e[12]; E.y = e[13]; E.z = e[14]; E.up = dy; E.ep = st.ep; if (l < 0.5) { E.cos = -2; return; } E.fx = fx / l; E.fz = fz / l;   // looking nearly straight down: every way is in sight
    w = Math.atan(Math.tan(cam.fov * 0.5 * D2R) * cam.aspect / (cam.zoom || 1)) + 0.35 + E.turn * 0.8; E.cos = w > 3 ? -2 : Math.cos(w); }
  function hides859(T, x, z, d) {   // may somebody come or go at this spot? 0 no, she would see it; 1 yes, out of her sight; 2 yes, so far down the street that a fade does it
    var E = EYE9, dx, dz, l, a = st.agl > 0 ? st.agl : 0; if (d < 28) return 0; if (E.ok && E.ep === st.ep) { toLocal(T, x, z, Q3); dx = Q3[0] - E.x; dz = Q3[1] - E.z; l = Math.sqrt(dx * dx + dz * dz); if (dx * E.fx + dz * E.fz < E.cos * l) return 1; }
    a = d * d + a * a; l = C.GATHER.SIGHT + st.sp9; if (a >= l * l) return 2; return house859(T, x, z) ? 1 : 0; }
  function house859(T, x, z) {   // is there a house between her eye and a car's roof there, by this tile's own houses
    var h = T.her(), E = EYE9, A = E.ok && E.ep === st.ep ? T.anchor() : null, ax = A ? E.x - A.ox : 0, az = A ? E.z - A.oz : 0, x0 = A ? (A.d * ax - A.b * az) / A.det : h[0], z0 = A ? (A.a * az - A.c * ax) / A.det : h[1], dx = x - x0, dz = z - z0, l = Math.sqrt(dx * dx + dz * dz), y0 = Math.max(2, st.agl + (A ? E.up : 3)), n = Math.ceil(l / 12), was = null, i, j, k, key, L, p, r, u, v, ex, ez, den, m; if (l < 8) return false;
    for (i = 1; i < n; i++) { key = ikey(Math.floor((x0 + dx * i / n) / BS), Math.floor((z0 + dz * i / n) / BS)); if (key === was) continue; was = key; L = T.bgrid.get(key); if (!L) continue;
      for (j = 0; j < L.length; j++) { p = L[j]; if (p.h < 3 || Math.max(x0, x) < p.x0 || Math.min(x0, x) > p.x1 || Math.max(z0, z) < p.z0 || Math.min(z0, z) > p.z1) continue; r = p.rings[0]; m = r.length;
        for (k = 0; k < m; k += 2) { v = k ? k - 2 : m - 2; ex = r[k] - r[v]; ez = r[k + 1] - r[v + 1]; den = dx * ez - dz * ex; if (den < 1e-9 && den > -1e-9) continue; u = ((r[v] - x0) * ez - (r[v + 1] - z0) * ex) / den; if (u <= 0.02 || u >= 0.98) continue; den = ((r[v] - x0) * dz - (r[v + 1] - z0) * dx) / den; if (den >= 0 && den <= 1 && y0 + (1.6 - y0) * u < p.h - 0.5) return true; } } }
    return false; }
  function born859(a) { a.P = SP.P; a.s = SP.s; a.T = a.P.T; a.mx = SP.x; a.mz = SP.z; a.dist = SP.d; if (SP.see === 1) a.fade = 1; }   // set down at the spot found; where nobody sees them come they are simply there
  function spot859(c, kind, r) {   // a spot in the square for one more of a kind, the streets that want most first, where she does not see it come: left in SP
    var run = kind === 'jogger' && c.path.length > 0, car = kind === 'car', L = run ? c.path : kind === 'bus' ? c.bus : car ? c.car : c.walk, G = car ? c.g9 && c.g9.car : kind === 'bus' || run ? null : c.g9 && c.g9.man, n = L.length / 2, h = c.T.her(), t, i, u, x, z, p, w; if (!n || (G && !(G.S > 0))) return false;
    for (t = 0; t < 4; t++) { if (G) { u = r() * G.S; for (i = 0; i < n - 1; i++) { u -= G.w[i]; if (u <= 0) break; } } else i = Math.floor(r() * n);
      SP.P = L[2 * i]; SP.s = Math.max(1, Math.min(SP.P.len - 1, L[2 * i + 1] + (r() - 0.5) * 16)); p = pathAt(SP.P, SP.s, null); x = p.x; z = p.z; u = Math.sqrt((x - h[0]) * (x - h[0]) + (z - h[1]) * (z - h[1])); SP.see = c.fresh ? 1 : hides859(c.T, x, z, u); if (!SP.see) continue;
      if (SP.see === 1 && !c.fresh) { w = car || kind === 'bus' ? 2.5 : half859(SP.P) + 1.5; if (!hides859(c.T, x - p.tz * w, z + p.tx * w, u) || !hides859(c.T, x + p.tz * w, z - p.tx * w, u)) continue; }   // neither side of the street either
      SP.d = u; SP.x = x; SP.z = z; return true; }
    return false; }
  function home859(L) {   // everybody who moves belongs to the square they are in now; one far past every ring is let go, unseen
    var i, a, c; for (i = 0; i < L.length; i++) { c = L[i]; c.mv.length = 0; c.n9.walker = c.n9.jogger = c.n9.car = c.n9.bus = 0; } st.nBus = 0;
    for (i = 0; i < st.agents.length; i++) { a = st.agents[i]; if (a.dead || !MOVES[a.k] || a.golf) continue; c = cellAt(a.T, a.mx, a.mz); if (c && c.active) { a.cell = c; c.mv.push(a); if (!a.leaving && !a.re859) { c.n9[a.k]++; if (a.k === 'bus') st.nBus++; } }
      else { a.cell = null; if (a.dist > (a.k === 'car' || a.k === 'bus' ? C.C_R : C.P_R) + 40) { a.dead = true; if (a.dog) a.dog.dead = true; } } } }
  function even859(c, k, want, r, budget) {   // as many of a kind as the square wants: more are set down, those too many sent off; what she could see happen waits
    var have = c.n9[k], made = 0, miss = 0; if (have > want + 1 + (want >> 2)) { have -= send859(c, k, have - want); } while (have < want && made < budget && miss < 3) { if (spawn(c, k, r)) { have++; made++; } else miss++; } c.n9[k] = have; return made; }
  function send859(c, k, n) {   // those too many leave, the furthest from her and those in side streets first
    var L = c.mv, gone = 0, tries = n + 3, i, a, b, m, q, see; while (gone < n && tries-- > 0) { b = null; m = -1; for (i = 0; i < L.length; i++) { a = L[i]; if (a.k !== k || a.dead || a.leaving || a.skip9 === st.nRef) continue; q = a.dist + (k === 'car' && !BIG9[a.P.cls] ? 120 : 0); if (q > m) { b = a; m = q; } } if (!b) break;
      see = hides859(b.T, b.mx, b.mz, b.dist); if (!see) { b.skip9 = st.nRef; continue; } gone++; b.leaving = true; b.fadeTo = 0; if (see === 1 || b.fade <= 0) b.dead = true; if (b.dog) { b.dog.leaving = true; b.dog.fadeTo = 0; if (b.dead) b.dog.dead = true; } }
    return gone; }
  function wake859() {   // the squares that have just woken, a slice a frame, nearest first
    var t0 = performance.now(), W = st.wake9, c; while (W.length && performance.now() - t0 < 1.2) { c = W[0]; if (!c.active || !c.fresh) { W.shift(); continue; } if (!c.tg) break; if (fill(c, 8) < 1) { c.fresh = false; W.shift(); } } if (!W.length) { lanes(); lists(); } }
  function fill(cell, budget) {
    var r = rng((cell.seed ^ Math.floor(st.t * 60)) + st.spawned), tg = cell.tg, have, i, made = even859(cell, 'car', tg.car, r, budget);
    if (cell.people) { made += even859(cell, 'walker', tg.walker, r, budget - made); made += even859(cell, 'jogger', tg.jogger, r, budget - made); }
    if (tg.bus && !cell.n9.bus && st.nBus < st.wantBus && made < budget && spawn(cell, 'bus', r)) { cell.n9.bus++; st.nBus++; made++; }   /* 859: a bus drives on into the next square: they are counted over all of them */
    if (tg.dt) { for (have = 0, i = 0; i < cell.agents.length; i++) if (cell.agents[i].k === 'dt' && !cell.agents[i].dead) have++; for (; have < tg.dt && made < budget + 4; have++, made++) { var DP = cell.dts[have % cell.dts.length], qn = Math.floor(have / cell.dts.length); if (by859(DP, Math.max(0, DP.stops[1] - 2 - qn * 6.6), 5)) continue; var da = newAgent('dt', cell.T, cell);   /* 859: never set down on her */
     
      da.P = DP; da.T = DP.T; da.d = 1; da.s = Math.max(0, DP.stops[1] - 2 - qn * 6.6); da.seg = 0; da.lane = 0; da.vm = 2.6; da.v = 0; da.len = 4.4; da.lastStop = qn === 0 ? 0 : -1; da.c1 = pick(r, CARS); da.c2 = da.c1; da.c3 = da.c1; } }   /* 830: queued nose to tail, the first at the window */
    var late = (cell.seed % 97) / 160, band = st.hour < 6 ? 'night' : st.hour < 21 + late ? 'day' : cell.lu === 'core' && st.hour < 23.2 + late ? 'evening' : 'night';   /* the sitters, waiters, buskers and pigeons are made again when day turns to night (and back). 859: not all squares at one moment, the heart of a town has an evening between, and who goes home fades (they were gone in one frame) */
    if (cell.statics && cell.sband !== band) { for (var j = 0; j < cell.agents.length; j++) if (!cell.agents[j].P && cell.agents[j].k !== 'dog') { cell.agents[j].fadeTo = 0; cell.agents[j].leaving = true; if (cell.agents[j].fade <= 0) cell.agents[j].dead = true; } for (var g = 0; g < cell.flocks.length; g++) cell.flocks[g].dead = true; cell.flocks = []; cell.statics = false; }
    if (cell.people && !cell.statics) { cell.statics = true; cell.sband = band; statics(cell, rng(cell.seed)); made += 4; }
    if (!cell.people && cell.statics) { cell.statics = false; for (i = 0; i < cell.agents.length; i++) { var b = cell.agents[i]; if ((!b.P || b.golf) && !b.dead) b.dead = true; } for (i = 0; i < cell.mv.length; i++) { b = cell.mv[i]; if ((b.k === 'walker' || b.k === 'jogger') && !b.dead) { b.dead = true; if (b.dog) b.dog.dead = true; } } for (var f = 0; f < cell.flocks.length; f++) cell.flocks[f].dead = true; cell.flocks = []; }
    return made;
  }
  function statics(cell, r) {   // sitters on the park grass, waiters at the stops, a busker and a ring of listeners, the pigeons, the ducks
    var T = cell.T, tg = cell.tg, i, a;
    for (i = 0; i < tg.sit && i * 2 < cell.parkPts.length * 3; i++) { var j = (i % (cell.parkPts.length / 2)) * 2, x = cell.parkPts[j] + (r() - 0.5) * 8, z = cell.parkPts[j + 1] + (r() - 0.5) * 8; a = spawnStatic(cell, 'sitter', x, z, r() * 6.283, r, 2); a.ph = r() * 6; if (r() < 0.5 && i + 1 < tg.sit) { var b = spawnStatic(cell, 'sitter', x + 0.9, z + 0.3, a.yaw0 + 2.6 + r(), r, 2); i++; } }
    for (i = 0; i < cell.stops.length && i < 6; i += 2) { var P = cell.stops[i], s = cell.stops[i + 1], p = pathAt(P, s, null), side = P.kind === 'tram' ? 1 : (T.left ? -1 : 1), o = P.kind === 'tram' ? 3.4 : Math.max(P.w / 2 + 1.6, half859(P) + 0.5), nx = -p.tz * side, nz = p.tx * side, n = Math.round(tg.waiters * (0.5 + r()));
      if (P.kind === 'tram') { var st9 = nearSeg(T.grid, p.x, p.z, 10, function (Q) { return WALK[Q.cls]; }); if (st9) o = Math.max(o, half859(st9.P) + 0.5 - st9.vx * nx - st9.vz * nz); }   /* 859: a streetcar runs IN a street: they wait on its sidewalk (they stood in the car lane) */
      for (var w = 0; w < n; w++) { var u1 = r(), u2 = r(), u3 = r(), k9 = 0, sg9, wa, wo, wx, wz, K9 = C.FOOT.ON ? city859() : null;   /* 859: at a junction the spot beside the rails is the middle of the next street: along the stop, then across the street, until there is sidewalk under them; nobody where there is none */
        for (; k9 < 12; k9++) { sg9 = k9 % 2 ? -1 : 1; wa = ((u1 + k9 * 0.382) % 1 - 0.5) * (6 + k9 * 2); wo = (o + ((u2 + k9 * 0.618) % 1) * 1.2) * sg9; wx = p.x + nx * wo + p.tx * wa; wz = p.z + nz * wo + p.tz * wa; if (!K9 || (laidAt859(T, wx, wz) === K9.LIFT_S && !inB(T, wx, wz))) break; }
        if (k9 < 12) spawnStatic(cell, 'waiter', wx, wz, Math.atan2(-nx * sg9, -nz * sg9) + (u3 - 0.5) * 1.2, r, 1); } }
    if (tg.busk) { var L = cell.walk, m = Math.floor(r() * L.length / 2) * 2, BP = L[m], bp = pathAt(BP, L[m + 1], null), sd = r() < 0.5 ? 1 : -1, bo = half859(BP) + (BP.lay ? BP.lay.w : 0) + 2; if (inB(T, bp.x - bp.tz * sd * bo, bp.z + bp.tx * sd * bo)) bo = BP.w / 2 + 3.2; var bx = bp.x - bp.tz * sd * bo, bz = bp.z + bp.tx * sd * bo, by = Math.atan2(bp.tz * sd, -bp.tx * sd);
      var bk = spawnStatic(cell, 'busker', bx, bz, by, r, 3); bk.prop = 'guitar'; var nL = 3 + Math.floor(r() * 4);
      for (i = 0; i < nL; i++) { var an = by + (i - (nL - 1) / 2) * 0.5, rr = 2.6 + r() * 0.6, lx = bx + Math.sin(an) * rr, lz = bz + Math.cos(an) * rr; spawnStatic(cell, 'listener', lx, lz, Math.atan2(bx - lx, bz - lz), r, 1); } }
    for (i = 0; i < tg.pigeon; i++) { var fx, fz; if (cell.parkPts.length && (cell.lu === 'park' || r() < 0.3)) { var pj = Math.floor(r() * cell.parkPts.length / 2) * 2; fx = cell.parkPts[pj]; fz = cell.parkPts[pj + 1]; } else if (cell.walk.length) { var wq = Math.floor(r() * cell.walk.length / 2) * 2, WP = cell.walk[wq], wp = pathAt(WP, cell.walk[wq + 1], null), ws = r() < 0.5 ? 1 : -1; fx = wp.x - wp.tz * ws * (WP.w / 2 + 2.5); fz = wp.z + wp.tx * ws * (WP.w / 2 + 2.5); } else continue;
      flock(cell, 'pigeon', fx, fz, 7 + Math.floor(r() * 12), r); }
    for (i = 0; i < cell.ducks.length; i++) flock(cell, 'duck', cell.ducks[i].x, cell.ducks[i].z, cell.ducks[i].n, r);
    if (tg.golf) golfers(cell, r);
  }
  function golfers(cell, r) {   // 830: a group at a few spots of the course (one swings, the others wait, a cart parked by), two on each green, a cart and a pair walking on
    var T = cell.T, G = cell.golfPts, i, k, a; for (i = 0; i < cell.agents.length; i++) if (cell.agents[i].golf) cell.agents[i].dead = true; for (i = 0; i < cell.mv.length; i++) if (cell.mv[i].golf) cell.mv[i].dead = true;
    for (i = 0; i < G.length && i < 6; i += 2) { var x = G[i], z = G[i + 1], yaw = r() * 6.283, pl = spawnStatic(cell, 'golfer', x, z, yaw, r, 7); if (pl.dead) continue; golfDress(pl, r, T); pl.golf = true; pl.rate = 1; pl.ph = r() * 20;
      var nW = 1 + Math.floor(r() * 3); for (k = 0; k < nW; k++) { var an = yaw + 2.2 + k * 0.6, wx = x + Math.sin(an) * 3.2, wz = z + Math.cos(an) * 3.2, w = spawnStatic(cell, 'golfer', wx, wz, Math.atan2(x - wx, z - wz), r, 1); if (!w.dead) { golfDress(w, r, T); w.golf = true; if (r() < 0.5) w.c4 = [1, 1, 1, 0]; } }
      var ct = spawnStatic(cell, 'cart', x + Math.sin(yaw + 1.6) * 6, z + Math.cos(yaw + 1.6) * 6, yaw + 1.2, r, 1); if (!ct.dead) { ct.golf = true; ct.c1 = hex(0xf4f4f2); ct.c2 = ct.c1; ct.c3 = ct.c1; } }
    for (i = 0; i < cell.greens.length && i < 3; i++) { var gx = cell.greens[i][0], gz = cell.greens[i][1]; for (k = 0; k < 2; k++) { var ga = r() * 6.283, px = gx + Math.sin(ga) * (2 + r() * 5), pz = gz + Math.cos(ga) * (2 + r() * 5), pu = spawnStatic(cell, 'golfer', px, pz, Math.atan2(gx - px, gz - pz), r, 1); if (!pu.dead) { golfDress(pu, r, T); pu.golf = true; } } }
    if (G.length >= 4) { var P = synth(T, [G[0], G[1], G[G.length - 2], G[G.length - 1]], 'golf'); if (P) { a = newAgent('cart', T, cell); a.P = P; a.s = r() * P.len; a.d = 1; a.vm = 4.5; a.v = 0; a.len = 2.6; a.lane = 0; a.golf = true; a.c1 = hex(0xf4f4f2); a.c2 = a.c1; a.c3 = a.c1;
      var P2 = synth(T, [G[2], G[3], G[0], G[1]], 'golf'); if (P2) for (k = 0; k < 2; k++) { var w2 = newAgent('walker', T, cell); w2.P = P2; w2.s = P2.len * 0.3 + k * 1.2; w2.d = 1; w2.off = k ? 0.9 : -0.1; w2.vm = 1.0; w2.v = 1.0; w2.gait = 0.45; w2.rate = 1.9 * 3.1416 / 1.3; w2.mode = 0; w2.golf = true; golfDress(w2, r, T); } } }
  }
  function flock(cell, kind, x, z, n, r) { var F = { id: ++st.ids, kind: kind, what: kind === 'pigeon' ? 'pigeons' : kind === 'gull' ? 'gulls' : 'ducks', T: cell.T, cell: cell, mx: x, mz: z, n: n, b: [], state: 'ground', t0: -1e9, gy: null, gyT: -1e9, dead: false, R: 0, alt: 0 };
    for (var i = 0; i < n; i++) { var a = r() * 6.283, d = Math.sqrt(r()) * (kind === 'pigeon' ? 3.5 : kind === 'duck' ? 4 : 1); F.b.push({ ox: Math.cos(a) * d, oz: Math.sin(a) * d, yaw: r() * 6.283, ph: r() * 6.283, c1: kind === 'pigeon' ? pick(r, PIGEONS) : kind === 'duck' ? (r() < 0.5 ? hex(0x7a5c3e) : hex(0x8f8f88)) : W1, c2: kind === 'pigeon' ? pick(r, SHEEN) : kind === 'duck' ? (r() < 0.5 ? hex(0x1f6f3a) : hex(0x7a5c3e)) : W1, out: r() * 6.283, up: 3.5 + r() * 3, air: C.SCATTER.AIR[0] + r() * (C.SCATTER.AIR[1] - C.SCATTER.AIR[0]), cr: 10 + r() * 14, ca: r() * 6.283, cw: (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.35), ch: 9 + r() * 12, peck: r() < 0.6, up: 0, gd: 0 }); var B9 = F.b[i]; if (kind === 'pigeon' && C.FOOT.ON) B9.up = laidAt859(cell.T, x + B9.ox, z + B9.oz); }   /* 859: a pigeon on the sidewalk was under it */
    cell.flocks.push(F); st.flocks.push(F); st.byId.set(F.id, F); return F; }
  function wet(c, on) { c.wOn = on; if (on) { var rg = rng(c.seed ^ 77); c.gullsF = c.gulls.map(function (g) { return gullFlock(c, g, rg); }); } else { (c.gullsF || []).forEach(function (F) { F.dead = true; }); c.gullsF = []; } }
  function gullFlock(cell, g, r) { var F = flock(cell, 'gull', g.x, g.z, g.n, r); cell.flocks.pop();   /* gulls belong to the water's ring, not the cell's people */ F.state = 'air'; F.R = 25 + r() * 30; F.alt = 16 + r() * 22; F.b.forEach(function (b) { b.cr = F.R * (0.5 + r() * 0.8); b.cw = (r() < 0.5 ? -1 : 1) * (7 + r() * 3) / b.cr; b.ch = F.alt + (r() - 0.5) * 10; }); return F; }
  function flockWhere(F) { var ll = F.T.ll(F.mx, F.mz), A = F.T.anchor(); return { x: A.ox + A.a * F.mx + A.b * F.mz, y: F.gy || 0, z: A.oz + A.c * F.mx + A.d * F.mz, lat: ll.lat, lon: ll.lon, kind: F.kind, n: F.n, state: F.state }; }
  function scatter(F, hx, hz) { if (F.kind === 'duck') return false; if (F.kind === 'gull') { if (F.state === 'veer') return false; F.state = 'veer'; F.t0 = st.t; F.hx = hx; F.hz = hz; st.gullVeers++; return true; }
    if (F.state !== 'ground') return false; F.state = 'up'; F.t0 = st.t; var ang = Math.atan2(F.mz - hz, F.mx - hx); F.b.forEach(function (b) { b.out = ang + (b.ph - 3.14) * 0.45; }); st.scatters++; st.lastScatter = { id: F.id, t: +st.t.toFixed(2), n: F.n }; return true; }
  function cellDist(cell) { var h = cell.T.her(), dx = cell.cx - h[0], dz = cell.cz - h[1]; return Math.sqrt(dx * dx + dz * dz); }

  /* ---------- the refresh, twice a second: the tiles read, the cells near her alive, the counts kept, who is drawn with which mesh ---------- */
  function refresh() {
    var S = X.S, f = st.f, W = window.WFR_WORLD, ll = W.toLatLon(f, S.pos.x, S.pos.z); st.her = ll; st.hBudget = C.H_BUDGET;
    var agl = S.pos.y - Math.max(0, X.TR.st.H(S.pos.x, S.pos.z)), dt9 = st.t - st.vt9; st.agl = agl; if (st.ll9 && dt9 > 0) { var ve = (ll.lon - st.ll9.lon) * 111320 * Math.cos(ll.lat * D2R) / dt9, vs = (st.ll9.lat - ll.lat) * KY / dt9; if (ve * ve + vs * vs > 22500) ve = vs = 0; st.vx9 = ve; st.vz9 = vs; st.sp9 = Math.sqrt(ve * ve + vs * vs); } st.ll9 = ll; st.vt9 = st.t;   /* 859: how she flies over the ground, m/s east and south; set down somewhere else is no flight */
    var active = [], newC = 0, i, c;
    var water = [];
    st.tiles.forEach(function (T) { if (!T.ready) return; var h = T.her(), mx = Math.max(T.x0 - h[0], 0, h[0] - T.x1), mz = Math.max(T.z0 - h[1], 0, h[1] - T.z1); if (Math.sqrt(mx * mx + mz * mz) > C.W_R + 200) { T.cells.forEach(function (c2) { if (c2.active) sleep(c2); if (c2.wOn) wet(c2, false); }); return; }
      for (var k = 0; k < T.cells.length; k++) { c = T.cells[k]; var d = cellDist(c); c.d = d;
        if (!c.wOn && d < C.W_R && (c.loops.length || c.gulls.length)) wet(c, true); else if (c.wOn && d > C.W_R + 200) wet(c, false); if (c.wOn) water.push(c);   /* the water's life is seen from further: its own ring */
        if (c.active && d > C.DROP_R) sleep(c); else if (!c.active && d < C.ACT_R && (newC < C.NEW_CELLS || d < 480)) { c.active = true; newC++; st.cells.set(c.key, c); c.fresh = true; st.wake9.push(c); }
        if (c.active) { var pOn = c.people ? d < C.P_OFF : d < C.P_ON; if (pOn !== c.people) c.people = pOn; active.push(c); } } });
    st.tgAcc -= C.REFRESH; var reTg = st.tgAcc <= 0; if (reTg) st.tgAcc = C.TARGET_EVERY;
    active.sort(function (a, b) { return a.d - b.d; }); var budget = C.SPAWNS; home859(active); st.wantBus = 0;
    for (i = 0; i < active.length; i++) { c = active[i]; if (!c.tg || reTg) c.tg = targets(c); st.wantBus += c.tg.bus; } st.wantBus = Math.min(C.CAP.bus, st.wantBus); want859(active); if (newC) st.wake9.sort(function (a, b) { return a.d - b.d; });
    for (i = 0; i < active.length; i++) { c = active[i]; if (budget > 0 && !c.fresh) { budget -= fill(c, budget); st.filled = i + 1; } for (var q = 0; q < c.transit.length; q++) if (!c.transit[q].act) transit(c.transit[q], true); }
    st.tiles.forEach(function (T) { if (!T.ready) return; for (var k = 0; k < T.paths.length; k++) { var P = T.paths[k]; if (P.act && P.cells && !P.cells.some(function (c3) { return c3.active; })) transit(P, false); } });
    st.water9 = water; st.half9 = 1;
  }
  function second9() {   /* 859: the look's second part, a frame later, and the lists a frame after that: all of it in one frame was the module's longest */
    var water = st.water9, i;
    /* the dead out, the paths' ground kept fresh where someone stands on it */
    var keep = []; for (i = 0; i < st.agents.length; i++) { var a = st.agents[i]; if (a.dead) { st.byId.delete(a.id); continue; } keep.push(a); if (a.P && (!a.P.hy || st.t - a.P.hT > C.H_EVERY) && st.hBudget > 0) heights(a.P); if (!a.P && (a.gy == null || st.t - (a.gyT || 0) > C.H_EVERY) && st.hBudget > 0) { a.gy = groundAtM(a.T, a.mx, a.mz); a.gyT = st.t; st.hBudget--; } }
    st.agents = keep; st.cells.forEach(function (c4) { c4.agents = c4.agents.filter(function (a2) { return !a2.dead; }); });
    st.flocks = st.flocks.filter(function (F) { if (F.dead) st.byId.delete(F.id); return !F.dead; });
    for (i = 0; i < st.flocks.length; i++) { var F = st.flocks[i]; if (F.gy == null || st.t - F.gyT > C.H_EVERY) { F.gy = groundAtM(F.T, F.mx, F.mz); F.gyT = st.t; if (F.kind === 'pigeon') for (var b9 = 0; b9 < F.b.length; b9++) { var B8 = F.b[b9]; B8.gd = groundAtM(F.T, F.mx + B8.ox, F.mz + B8.oz) - F.gy; } } }
    /* the boats on the water loops of the active cells */
    var loops = []; for (i = 0; i < water.length; i++) for (var lq = 0; lq < water[i].loops.length; lq++) { var L = water[i].loops[lq]; L.T = water[i].T; if (L.gy == null || st.t - (L.gyT || 0) > C.H_EVERY * 2) { L.gy = groundAtM(L.T, L.x, L.z); L.gyT = st.t; } loops.push(L); } st.loops = loops;
    lanes(); pick859(); st.half9 = 2;
  }
  function sleep(c) { c.active = false; c.people = false; c.statics = false; c.fresh = false; c.g9 = null; st.cells.delete(c.key); for (var i = 0; i < c.agents.length; i++) c.agents[i].dead = true; for (i = 0; i < c.mv.length; i++) { c.mv[i].dead = true; if (c.mv[i].dog) c.mv[i].dog.dead = true; } c.agents = []; c.mv = []; c.flocks.forEach(function (F) { F.dead = true; }); c.flocks = []; c.tg = null; }
  function lanes() {   // who follows whom: the vehicles on each path, way and lane, in order; the first of each file looks on into the road it will take (the map cuts a street into pieces 50 to 80 m long)
    var M = st.lanes = new Map(), i, a, L, key, nx, rest; for (i = 0; i < st.agents.length; i++) { a = st.agents[i]; a.lead = null; if (a.dead || !a.P || !(a.k === 'car' || a.k === 'bus' || a.k === 'tram' || a.k === 'train' || a.k === 'dt')) continue; key = key859(a.P, a.d, a.ln); L = M.get(key); if (!L) M.set(key, L = []); L.push(a); }
    M.forEach(function (L) { L.sort(function (p, q) { return p.s * p.d - q.s * q.d; }); for (var j = 0; j + 1 < L.length; j++) L[j].lead = L[j + 1]; });
    for (i = 0; i < st.agents.length; i++) { a = st.agents[i]; if (a.dead || (a.k !== 'car' && a.k !== 'bus')) continue; rest = a.d > 0 ? a.P.len - a.s : a.s; if (a.lead || rest > 65) { if (a.lead && !a.leaving) over859(a); continue; }
      if (!a.nx9) a.nx9 = carryOn(a, 'road') || NONE9; nx = a.nx9; if (nx.Q) a.lead = first859(M, nx, lane859in(a, nx)); } }
  var NONE9 = { Q: null, s: 0, d: 1, dot: 0, rt: 0, n: 0 };   // the road ends
  function lane859in(a, c) { var Q = c.Q; return a.k === 'tram' || ways859(Q) < 2 ? 0 : Q.t9 || a.k === 'bus' ? 1 : ways859(a.P) > 1 ? a.ln : c.dot > 0.8 ? 1 : (c.rt > 0) !== Q.T.left ? 1 : 0; }   // which lane of the next road it takes: its own; out of a side street the near one, or the far one when it turns across
  function first859(M, c, n) { var L = M.get(key859(c.Q, c.d, n)), i; if (L) for (i = 0; i < L.length; i++) if ((L[i].s - c.s) * c.d > -2) return L[i]; return null; }
  function over859(a) {   // behind someone slow, with the other lane free: it moves over, rolling, and never near a light or the road's end
    var L = a.lead, P = a.P, ld, j; if (a.k !== 'car' || ways859(P) < 2 || P.t9 || a.v < 3 || a.rd859 || (a.id + st.nRef) % 3 || L.P !== P) return; ld = (L.s - a.s) * a.d; if (ld > 45 || ld < 10 || (L.v > a.vm * 0.5 && !(L.dwell > 0))) return;
    j = nextJ(P, a.s, a.d); if (j >= 0 && Math.abs(P.junc[j] - a.s) - P.jst[j] < 14) return; if ((a.d > 0 ? P.len - a.s : a.s) < 12 || (H859.on && a.dist < 60)) return; var was = a.lead;
    if (room859(a, P, a.s, a.d, 1 - a.ln) > 0 && (!NA9 || (NA9.s - a.s) * a.d > ld + 9)) { into859(a, 1 - a.ln); link859(a, P, a.d, a.ln); if (a.lead === was) a.lead = NA9; W859.over = (W859.over || 0) + 1; } }
  function lists() {   // each mesh's list, nearest first under its cap; the full figure near, the light one far
    var Ls = st.lists, k, i, near = st.close9, hp = X.S.pos; for (k in Ls) Ls[k].length = 0; near.length = 0; st.cx9 = hp.x; st.cz9 = hp.z; st.ce9 = st.ep; var was9 = st.placed === st.lv9 ? st.lv9 : -1; st.lv9++;   /* 859: close9, everyone about her (about9); was9, those drawn since the last list: where they stand is known */
    for (i = 0; i < st.agents.length; i++) { var a = st.agents[i]; if (a.dead) continue; a.q9 = 0; a.sl9 = -1; if (a.P) { if (a.dF !== was9) { var pp = pathAt(a.P, a.s, null); a.mx = pp.x; a.mz = pp.z; } a.T = a.P.T; a.lod9 = 3; } else if (a.k === 'dog' && a.owner) { a.mx = a.owner.mx; a.mz = a.owner.mz; a.T = a.owner.T; }
      var h = a.T.her(), dx = a.mx - h[0], dz = a.mz - h[1], d = Math.sqrt(dx * dx + dz * dz); a.dist = d; if (d < 170) near.push(a);
      switch (a.k) {
        case 'walker': case 'jogger': case 'waiter': case 'listener': case 'busker': case 'sitter': case 'golfer': if (d < C.P_NEAR || (a.mode === 2 && d < C.P_R) || a.k === 'busker') Ls.personN.push(a); else if (d < C.P_R) Ls.personF.push(a); if (a.prop && d < C.P_R) Ls.prop.push(a); break;
        case 'dog': break;   // drawn with its walker
        case 'car': case 'dt': if (d < C.C_NEAR) Ls.car.push(a); else if (d < C.C_R) Ls.carF.push(a); break;
        case 'cart': if (d < C.C_R) Ls.cart.push(a); break;
        case 'bus': if (d < C.C_R) Ls.bus.push(a); break;
        case 'tram': if (d < C.T_R) Ls.tram.push(a); break;
        case 'train': if (d < C.T_R) Ls.train.push(a); break;
        case 'river': if (d < C.W_R) Ls[a.boat].push(a); break; } }
    spill9(Ls.personN, Ls.personF, st.mesh.personN); spill9(Ls.car, Ls.carF, st.mesh.car);
    for (k in Ls) { var L = Ls[k], cap = st.mesh[k] ? st.mesh[k].userData.cap : 0, per = k === 'tram' ? 2 : k === 'train' ? 6 : 1; if (L.length * per > cap) { L.sort(function (p, q) { return p.dist - q.dist; }); L.length = Math.floor(cap / per); }
      if (k === 'personN' || k === 'personF') rate9(L, RATE9.man, 1); else if (k === 'car' || k === 'carF' || k === 'bus') rate9(L, RATE9.car, 2); else for (i = 0; i < L.length; i++) if (L[i].lod9 === 3) L[i].lod9 = 0; }
    turns9(); if (G854) G854.all = 2;
  }
  function spill9(A, B, im) {   /* 859: more of them near her than the full figure has room for: the furthest are drawn with the light one (they used to vanish in front of her) */
    var cap = im ? im.userData.cap : 0; if (A.length <= cap) return; A.sort(function (p, q) { return (p.mode === 2 ? 0 : p.dist) - (q.mode === 2 ? 0 : q.dist); }); while (A.length > cap) B.push(A.pop()); }

  /* ---------- the step, every frame: walkers walk, cars drive (the car ahead, the light, the stop), transit runs, flocks lift and land ---------- */
  /* 859 CARS MIND HER. Before this, traffic drove through her where she stood. Now, while she is on the road or low enough for a car to touch, every vehicle near her knows where she is on ITS road
     (onPath859: her station along it and her side of it, past its end too) and whether its own width will pass her. In its way: it slows, waits GAP m short of her, and drives on when she moves; after
     ROUND s it goes round her if there is room and nobody is coming the other way (who then waits for it), and no one waits WAIT s: one with no way round fades out softly and drives somewhere else.
     The time a car stands behind one she holds is counted too, so a queue never builds. Beside its way: it goes by slowly. Nothing is ever set down or turned onto a spot where she is, and a car is
     solid for her, as people are (solid808). No horns, no anger, nobody hurt. Streetcars, buses, trains and the drive-thru line mind her too (rails: they wait or fade).
     AND A ROAD'S END: a car joining another road looks for room first. Before, a side street's cars were set down on one spot of the main road, one on top of another (Toronto, eight deep, the pile
     growing for minutes: 8% of the cars standing became 17% in five). With no room it waits its turn at the corner. */
  var H859 = { on: false, foot: false, y: 0, fall: 0 }, W859 = { rounds: 0, fades: 0, waits: 0, longest: 0, corners: 0 }, TOP859 = { car: 1.5, dt: 1.5, bus: 3.25, tram: 3.35, train: 4.15 }, HW859 = { car: 0.9, dt: 0.9, bus: 1.27, tram: 1.3, train: 1.5 };
  function look859(dt) {   // once a tick: is she low enough for the street to mind her (fall: how far she comes down in the next 1.2 s)
    var S = X.S, y = S.pos.y, f = dt > 0 ? Math.max(0, Math.min(8, (H859.y - y) / dt)) * 1.2 : 0; H859.fall += (f - H859.fall) * 0.3; H859.y = y; H859.foot = S.mode === 'walk'; H859.on = C.HER.ON && y - Math.max(0, X.TR.st.H(S.pos.x, S.pos.z)) < 12; }
  function onPath859(P) {   // her station on a path and her side of it (its right +), once a frame; past an end the line is carried straight on 14 m
    var h = P.T.her(), m = P.m, n = P.cum.length - 1, bd = 1e18; P.hF = st.frame;
    for (var k = 0; k < n; k++) { var x0 = m[2 * k], z0 = m[2 * k + 1], ex = m[2 * k + 2] - x0, ez = m[2 * k + 3] - z0, l = Math.sqrt(ex * ex + ez * ez) || 1, t = ((h[0] - x0) * ex + (h[1] - z0) * ez) / l, lo = k ? 0 : -14, hi = k < n - 1 ? l : l + 14; t = t < lo ? lo : t > hi ? hi : t;
      var dx = h[0] - x0 - ex / l * t, dz = h[1] - z0 - ez / l * t, d2 = dx * dx + dz * dz; if (d2 < bd) { bd = d2; P.hs = P.cum[k] + t; P.hl = dz * ex / l - dx * ez / l; } }
    P.h0 = Math.sqrt((h[0] - m[0]) * (h[0] - m[0]) + (h[1] - m[1]) * (h[1] - m[1])); P.h1 = Math.sqrt((h[0] - m[2 * n]) * (h[0] - m[2 * n]) + (h[1] - m[2 * n + 1]) * (h[1] - m[2 * n + 1]));
  }
  function by859(P, s, r) { if (!H859.on) return false; var p = pathAt(P, s, null), h = P.T.her(), dx = p.x - h[0], dz = p.z - h[1]; return dx * dx + dz * dz < r * r; }   // is she within r m of a spot of a road
  function mind859(a, P) {   // the speed she allows this vehicle (99: she is not in its way)
    var K = C.HER, H = H859, hw = HW859[a.k] || 0.9, dy = H.y - a.ly; if (dy > (TOP859[a.k] || 1.5) + (H.foot ? 1.6 : 0.5) + H.fall || dy < -3) { a.rd859 = 0; return 99; }   // over its roof (she may be riding it)
    if (P.hF !== st.frame) onPath859(P); var rail = a.k === 'tram' || a.k === 'train', base = rail ? a.lane : a.lane * a.d, sw = a.sw859 || 0, ah = (P.hs - a.s) * a.d, nose = ah - a.len / 2, off = Math.abs(P.hl - base - sw), onRoad = Math.abs(P.hl) < half859(P), side = hw + (onRoad ? K.SIDE : K.WALK);
    if (ah + a.len / 2 + ((a.cars || 1) - 1) * (a.len + 0.6) < -0.4) { a.rd859 = 0; return 99; }   // she is behind it
    if (a.rd859) { if (Math.abs(P.hl - base - a.rd859) < hw + 1.15 || (off < hw + 1.15 && Math.abs(a.rd859 - sw) / 0.55 > nose)) a.rd859 = 0; else { if (a.ov859) { P.rF = st.frame; P.rs = a.s; P.rd = a.d; } return K.CREEP; } }   // on its way round her, while that way stays clear
    if (off >= side) { var e = a.d > 0 ? P.len - a.s : a.s, c = e < 24 && (a.d > 0 ? P.h1 : P.h0) < 12 ? Math.sqrt(6 * Math.max(0, e)) + 2.5 : 99; return onRoad && ah > 0 && ah < 22 && off < side + 1.2 ? Math.min(c, K.EASY) : c; }   // beside its way: by her slowly, and slowly up to a corner she is at
    if (nose < -0.6 && off > hw + 0.35) return K.CREEP;   // she is beside its flank (she landed there, or walked up to it): it rolls on past her, no nearer than it is
    if (nose <= K.MIN) { a.v = 0; return 0; }
    a.v = Math.min(a.v, Math.sqrt(28 * (nose - K.MIN))); var gap = K.GAP + (hw > 1 ? 1 : 0);
    if (!rail && a.k !== 'dt' && a.v < 1 && nose < gap + 2 && a.hold859 > K.ROUND && st.t > (a.rdT || 0)) { a.rdT = st.t + 0.4; if (round859(a, P, hw, base, nose)) return K.CREEP; }
    return Math.sqrt(7 * Math.max(0, nose - gap));
  }
  function round859(a, P, hw, base, nose) {   // a way round her: the nearer side with room, no one coming the other way in it
    var need = hw + C.HER.SIDE + 0.15, lim = half859(P) - hw + 0.25, best = null, q, i; if ((a.d > 0 ? P.len - P.hs : P.hs) < a.len + 6) return false;   // she is at the road's end: nowhere to come back in
    for (i = -1; i <= 1; i += 2) { q = P.hl + i * need; if (Math.abs(q) <= lim && Math.abs(q - base) * 1.82 < nose && (best === null || Math.abs(q - base) < Math.abs(best - base))) best = q; } if (best === null) return false;
    a.ov859 = Math.abs(best + base) < hw + 1.4; q = ways859(P) > 1; if (q && !free9(a, P, a.d, 1 - a.ln, -14, nose + a.len + 8)) return false; if (a.ov859 && !(free9(a, P, -a.d, 0, -8, 45) && (!q || free9(a, P, -a.d, 1, -8, 45)))) return false;
    a.rd859 = best - base; W859.rounds++; return true;
  }
  function free9(a, P, d, n, f, t) { var L = st.lanes.get(key859(P, d, n)), i, o, g; if (L) for (i = 0; i < L.length; i++) { o = L[i]; g = (o.s - a.s) * a.d; if (o !== a && !o.dead && o.P === P && o.d === d && g > f && g < t) return false; } return true; }   // nobody in that lane from f to t metres ahead of it
  function swerve859(a, dt) {   // it moves over as it rolls, never while it stands, and its nose turns with it
    if (a.v < 0.05) return; var w = (a.rd859 || 0) - (a.sw859 || 0), m = (a.rd859 ? 0.55 : 0.35) * a.v * dt, q = w > m ? m : w < -m ? -m : w, y = a.yw859 || 0; a.sw859 = (a.sw859 || 0) + q; y += (-a.d * Math.atan(q / (a.v * dt)) - y) * Math.min(1, dt * 6); a.yw859 = y;
    if (!a.rd859 && Math.abs(a.sw859) < 0.01 && Math.abs(y) < 0.01) { a.sw859 = 0; a.yw859 = 0; } }
  var NA9 = null, NB9 = null;
  function room859(a, Q, s, d, n) {   // room for it in a lane of a road, there? 1 (and NA9 who it would follow, NB9 who would follow it), 0 a car is there or coming, -1 she is
    var L = st.lanes.get(key859(Q, d, n)), na = null, nb = null, da = 1e9, db = 1e9, hl = a.len / 2;
    if (H859.on && C.HER.ON) { if (Q.hF !== st.frame) onPath859(Q); var ah = (Q.hs - s) * d, hw = HW859[a.k] || 0.9, la = a.k === 'tram' ? 0 : (Q.T.left ? -1 : 1) * off859(Q, n) * d; if (Math.abs(Q.hl - la) < hw + C.HER.SIDE && ah > -hl - 1.5 && ah < hl + C.HER.MIN + 1 + a.v * a.v / 20 && H859.y - (a.ly || 0) < (TOP859[a.k] || 1.5) + 1.6) return -1; }
    if (L) for (var i = 0; i < L.length; i++) { var o = L[i], g = (o.s - s) * d; if (o === a || o.dead || o.P !== Q || o.d !== d || o.ln !== n) continue; if (g >= 0) { g -= o.len / 2 + ((o.cars || 1) - 1) * (o.len + 0.6); if (g < da) { da = g; na = o; } } else { g = -g - o.len / 2 - Math.max(0, o.v - a.v * 0.5) * 0.8; if (g < db) { db = g; nb = o; } } }
    if (da - hl < 1.5 || db - hl - ((a.cars || 1) - 1) * (a.len + 0.6) < 1.5) return 0;
    NA9 = na; NB9 = nb; return 1;
  }
  function link859(a, Q, d, n) { var key = key859(Q, d, n), L = st.lanes.get(key); a.lead = NA9; if (NB9) NB9.lead = a; if (L) L.push(a); else st.lanes.set(key, [a]); }   // right after room859 said 1
  function enter859(a, c) {   // onto the road it carries on into: the lane it wants there, or the other one. 1 and it is linked in (c.n its lane), 0 no room, -1 she is there
    var Q = c.Q, n = lane859in(a, c), r = room859(a, Q, c.s, c.d, n); if (r < 1 && a.k !== 'tram' && a.k !== 'bus' && ways859(Q) > 1 && !Q.t9 && room859(a, Q, c.s, c.d, 1 - n) > 0) { n = 1 - n; r = 1; } if (r > 0) { c.n = n; link859(a, Q, c.d, n); } return r; }
  /* 859 AT A CROSSING WITH NO LIGHTS (the side streets') cars drove through each other. Now one lets the other go: those on the bigger road first, else whoever is there first; two going the same line go together. And no
     one drives onto a crossing, with lights or without, that it cannot drive off again (full859): it waits at the line, so a queue past it never stands across the street */
  function nextU(P, s, d) { var U = P.un9, i; if (d > 0) { for (i = 0; i < U.length; i++) if (U[i].s > s - 1) return U[i]; } else for (i = U.length - 1; i >= 0; i--) if (U[i].s < s + 1) return U[i]; return null; }
  function full859(a, ld, L, need) { return ld > 0 && L.v < 1.6 && ld - ((L.cars || 1) - 1) * (L.len + 0.6) - (L.len + a.len) / 2 - 2.2 < need; }   // the one ahead stands, and leaves it no room past there (need: how far on its middle must come)
  function soon859(a, ld, L, need, w) { return w > a.v * a.v / 8 && L.v >= 1.6 && full859(a, ld + L.v * L.v / 12, { v: 0, cars: L.cars, len: L.len }, need); }   // Dec 19: the one ahead still rolling, as were it to brake now, asked only while it can still stop gently (w: its way to the line); full859 alone asked once the queue stood, and a car followed it in and stood across the street
  function let859(a, c) {   // at a corner, joining a road that never leaves a gap: the first on that lane who can still stop short of it lets it in
    var L = st.lanes.get(key859(c.Q, c.d, lane859in(a, c))), i, o, g, b = null, m = 1e9; if (L) for (i = 0; i < L.length; i++) { o = L[i]; if (o.dead || o.P !== c.Q || o.d !== c.d || (o.k !== 'car' && o.k !== 'bus')) continue; g = (c.s - o.s) * c.d - o.len / 2 - 4.5; if (g > 0 && g > o.v * o.v / 10 - 1 && g < m) { m = g; b = o; } }
    if (b) { b.let9 = st.t + 1; b.lets9 = c.s; b.letP9 = c.Q; } }
  function ask859(N, a) {   // at the line for five seconds, and the bigger road never ends: the next there stop for it and for who follows it, 8 s at the most and then not for a while (a side street's queue stood two minutes)
    if (N.ask !== a) { if (st.t < N.rest || (N.ask && !N.ask.dead && st.t - N.askT < 0.6)) return; N.ask = a; N.ask0 = st.t; } N.askT = st.t; if (st.t - N.ask0 > 8) { N.ask = null; N.rest = st.t + 8; } }
  function go859(a, P, u, dn, rest) {
    var N = u.N, p = pathAt(P, u.s, null), hx = p.tx * a.d, hz = p.tz * a.d, W = N.who, A = N.A, i, j, n, L, o, g, Q, nx = a.nx9, end = rest < Math.abs(u.s - a.s) + 1, turn = end && nx && nx.Q ? nx.dot < 0.8 : false;
    if (dn > a.v * a.v / 10 - 1 && ((N.ask && N.ask.P !== P && !N.ask.dead && st.t - N.askT < 0.6) || (N.let > st.t && N.letP !== P))) return false;   // somebody has waited long enough: it stops and lets them go (ask859)
    if (W && W !== a && !W.dead && N.till > st.t && (turn || N.turn || Math.abs(hx * N.ux + hz * N.uz) < 0.9)) return false;
    for (i = 0; i < A.length; i += 4) { Q = A[i]; if (A[i + 3] <= u.r || Q === P) continue; for (n = 0; n < ways859(Q); n++) { L = st.lanes.get(key859(Q, A[i + 2], n)); if (L) for (j = 0; j < L.length; j++) { o = L[j]; if (o.dead || o.P !== Q || o.d !== A[i + 2]) continue; g = (A[i + 1] - o.s) * A[i + 2]; if (g > -3 && (N.ask === a ? o.ok9 === N || g < o.v * o.v / 8 + 2 : g < o.v * 2.6 + 6) && (o.v > 0.5 || g < N.hw + 2)) return false; } } }
    if (end && nx && nx.Q && room859(a, nx.Q, nx.s, nx.d, lane859in(a, nx)) < 1) return false;
    if (N.ask === a) { N.ask = null; N.let = st.t + 3; N.letP = P; N.rest = st.t + 11; W859.lets = (W859.lets || 0) + 1; } N.who = a; N.ux = hx; N.uz = hz; N.turn = turn; N.till = st.t + (Math.max(0, dn) + 2 * N.hw + a.len + 2) / Math.max(3.5, a.v) + 0.2; return true; }
  function soft859(a) { a.v = 0; if (a.k === 'cart') { a.d = -a.d; a.hold859 = 0; return; }   /* a golf cart turns back */
    a.re859 = true; a.fadeTo = 0; a.rd859 = 0; }   // out of her way for good: it fades where it stands (back859)
  function back859(a) { var P = a.P; a.re859 = false; a.hold859 = 0; a.endN = 0; a.endAt = 0; a.sw859 = 0; a.yw859 = 0; if (a.k !== 'tram' && a.k !== 'train') { a.dead = true; return; }   /* a car or a bus is gone, and another comes where the street wants one */
    var s = a.d > 0 ? 0 : P.len; if (by859(P, s, 60) || !start9(a)) { a.dead = true; return; } a.s = s; a.seg = 0; a.dF = -9; a.fade = 0; a.fadeTo = 1; a.lastStop = -1; }   // a streetcar comes in again at its line's start (dF: not drawn there yet)
  function solidCar859(pos, pad, body) {   // she is set back out of a car, a bus or a streetcar, by its nearest side (808's rule for people)
    if (!C.HER.ON) return false; var p = pad || 0.45, moved = false, A9 = about9(pos.x, pos.z, 60); for (var i = 0; i < A9.length; i++) { var a = A9[i], hw = HW859[a.k]; if (!hw || a.dead || a.dF !== st.placed || a.dist > 60 || a.fade < 0.5 || pos.y > a.ly + TOP859[a.k] + 0.3 || pos.y < a.ly - 1) continue;
      var fx = Math.sin(a.yaw), fz = Math.cos(a.yaw); for (var c = 0; c < (a.cars || 1); c++) { var dx = pos.x - a.lx + fx * c * (a.len + 0.6), dz = pos.z - a.lz + fz * c * (a.len + 0.6), f = dx * fx + dz * fz, r = dx * fz - dz * fx, eF = a.len / 2 + p - Math.abs(f), eR = hw + p - Math.abs(r); if (eF < 0.001 || eR < 0.001) continue;
        var mx = eR <= eF ? fz * (r < 0 ? -eR : eR) : fx * (f < 0 ? -eF : eF), mz = eR <= eF ? -fx * (r < 0 ? -eR : eR) : fz * (f < 0 ? -eF : eF); if (body && body.position) { body.position.x += mx; body.position.z += mz; } pos.x += mx; pos.z += mz; moved = true; st.solidCar859 = (st.solidCar859 || 0) + 1; } }
    return moved; }
  function nextJ(P, s, d) { var J = P.junc; if (!J) return -1; if (d > 0) { for (var i = 0; i < J.length; i++) if (J[i] > s + 0.5) return i; } else { for (var k = J.length - 1; k >= 0; k--) if (J[k] < s - 0.5) return k; } return -1; }
  function nextStop(P, s, d, last) { var S2 = P.stops; if (!S2) return -1; if (d > 0) { for (var i = 0; i < S2.length; i++) if (S2[i] > s + 0.5 && i !== last) return i; } else { for (var k = S2.length - 1; k >= 0; k--) if (S2[k] < s - 0.5 && k !== last) return k; } return -1; }
  function carryOn(a, want, on) {   // at a path's end: the nearest path of the same kind going on (a junction, a tile's seam), else null. on (859): so many metres further on, for a car
    var P = a.P, p = pathAt(P, a.d > 0 ? P.len : 0, null), hx = p.tx * a.d, hz = p.tz * a.d, T = P.T, ll = T.ll(p.x + hx * (on || 0), p.z + hz * (on || 0)), cand = [], car9 = a.k === 'car' || a.k === 'bus';
    var tiles = [T]; st.tiles.forEach(function (T2) { if (T2 !== T && T2.ready && ll.lat >= T2.lat - (T2.z1 / KY) - 0.002 && ll.lat <= T2.lat - (T2.z0 / KY) + 0.002 && ll.lon >= T2.lon + T2.x0 / T2.KX - 0.002 && ll.lon <= T2.lon + T2.x1 / T2.KX + 0.002) tiles.push(T2); });
    var q = [0, 0];
    for (var i = 0; i < tiles.length; i++) { var T3 = tiles[i]; T3.m(ll.lat, ll.lon, q); var G = want === 'road' ? T3.grid : T3.rgrid, gx = Math.floor(q[0] / GS), gz = Math.floor(q[1] / GS);
      for (var u = -1; u <= 1; u++) for (var v = -1; v <= 1; v++) { var L = G.get(ikey(gx + u, gz + v)); if (!L) continue;
        for (var j = 0; j < L.length; j += 2) { var Q = L[j], k = L[j + 1]; if (Q === P || (want === 'road' ? Q.kind !== 'road' : Q.kind !== want)) continue; if (want === 'road' && a.k !== 'walker' && a.k !== 'jogger' && CAR_W[Q.cls] == null) continue;
          var x0 = Q.m[2 * k], z0 = Q.m[2 * k + 1], ex = Q.m[2 * k + 2] - x0, ez = Q.m[2 * k + 3] - z0, l2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((q[0] - x0) * ex + (q[1] - z0) * ez) / l2)), dx = x0 + ex * t - q[0], dz = z0 + ez * t - q[1];
          if (dx * dx + dz * dz > 49) continue; var l = Math.sqrt(l2), dot = (ex * hx + ez * hz) / l, d2 = Q.dirOnly || (dot >= 0 ? 1 : -1); if (Q.dirOnly && dot * Q.dirOnly < -0.3) continue; var s2 = Q.cum[k] + t * l, rest = d2 > 0 ? Q.len - s2 : s2, al9 = dot < 0 ? -dot : dot; if (rest < (car9 ? al9 > 0.8 ? 3 : 14 : 25) || (on && al9 < 0.85)) continue;   /* 859: the map cuts a street into pieces as short as 12 m, and leaves gaps where they are shorter still: a tenth of Manhattan's ended a street for a car in the middle of it */
          
          cand.push({ Q: Q, s: s2, d: d2, sc: Math.abs(dot) + Math.random() * 0.9, dot: dot * d2, rt: (ez * hx - ex * hz) * d2, n: 0 }); } } }
    if (!cand.length) return car9 && want === 'road' && !(on > 8) ? carryOn(a, want, (on || 0) + 8) : null; cand.sort(function (m, n) { return n.sc - m.sc; }); return cand[0];
  }
  function moveTo(a, c) { a.P = c.Q; a.s = c.s; a.d = c.d; a.T = c.Q.T; a.seg = 0; a.lastStop = -1; a.sw859 = 0; a.rd859 = 0; a.yw859 = 0; a.endN = 0; a.nx9 = null; a.ok9 = null; a.un8 = 0; if (a.k === 'car' || a.k === 'bus') { into859(a, c.n); a.vm = (SPEED[a.P.cls] || 10) * a.kv9; } }
  function stepAgent(a, dt) {
    var t = st.t, P = a.P;
    if (a.fade !== a.fadeTo) { a.fade += (a.fadeTo > a.fade ? 1 : -1) * dt * 1.5; if (a.fade >= a.fadeTo && a.fadeTo === 1) a.fade = 1; if (a.fade <= 0 && a.fadeTo === 0) { a.fade = 0; if (a.re859 && !a.leaving) { back859(a); return; } a.dead = true; if (a.dog) a.dog.dead = true; return; } }
    if (a.k === 'dog') { if (!a.owner || a.owner.dead) { a.dead = true; return; } return; }
    if (!P) { if (a.mode === 1 && a.scared && t - a.scared > 4) a.scared = 0; return; }
    if (a.k === 'walker' || a.k === 'jogger') { var v = a.vm * (a.boost && t - a.scared < 3 ? a.boost : 1) * ease854(a, dt); a.v = v; a.s += a.d * v * dt; if (C.FOOT.ON) lane859(a, dt);
      if (a.s < 0 || a.s > P.len) { var c = P.kind !== 'golf' && Math.random() < (C.GATHER.ON && a.dist > 120 && a.dist < 330 && away9(a) ? 0.1 : 0.5) ? carryOn(a, P.kind === 'path' ? 'path' : 'road') : null; if (!c || !corner859(a, c)) { a.d = -a.d; a.s = Math.max(0, Math.min(P.len, a.s)); if (!C.WAY.ON) a.off = -a.off * (Math.random() < 0.5 ? 1 : -1); } } return; }   /* 854: at its run's end it turns back on its own sidewalk (it used to jump to the other side of the street, sometimes onto someone) */
    /* vehicles */
    var vt = a.vm, by = 0;   // by (859): who holds it, 1 her, 2 a car she holds
    if (a.re859 || a.endAt > t) { a.v = 0; return; }   // 859: fading out, or waiting its turn at a corner
    if (a.dwell > 0) { a.dwell -= dt; a.v = 0; if (a.dwell <= 0 && a.atEnd) { a.atEnd = false; a.d = -a.d; a.lastStop = -1; } return; }
    if (a.brake && t - a.scared < a.brake) vt = 0;
    var Ld = a.lead, nx = a.nx9, rest = a.d > 0 ? P.len - a.s : a.s, ld = -1; if (!nx && rest < 45 && (a.k === 'car' || a.k === 'bus')) { nx = a.nx9 = carryOn(a, 'road') || NONE9; if (!Ld && nx.Q) Ld = a.lead = first859(st.lanes, nx, lane859in(a, nx)); } if (Ld && !Ld.dead) { if (Ld.P === P && Ld.d === a.d && Ld.ln === a.ln) ld = (Ld.s - a.s) * a.d; else if (nx && nx.Q && Ld.P === nx.Q && Ld.d === nx.d) ld = rest + (Ld.s - nx.s) * nx.d; }   /* 859: on this piece of the street, or on the next one */
    if (ld > 0) { var gap = ld - (Ld.len + a.len) / 2 - ((Ld.cars || 1) - 1) * (Ld.len + 0.6) - 2.5; if (ld > 0 && gap < a.v * 1.3 + 3) { vt = Math.min(vt, Math.max(0, (gap - 1) / 1.3)); if (vt < 0.5 && Ld.hb859 >= st.frame - 3) by = 2; } if (ld > 0) a.v = Math.min(a.v, Math.sqrt(24 * Math.max(0, gap + 2))); }   /* 859: a streetcar's second car counted whole (two queued at a light ran into each other); one gone elsewhere on the same road is not ahead; and the last metres braked as firmly as it takes (a car turning a corner onto a standing queue used to run into it) */
    if (ld > 0 && Ld.P !== P && rest < 6 && a.v < 0.3 && nx && nx.Q) { a.endN += dt; if (a.endN > 1.5) let859(a, nx); if (a.endN > 14 && (a.endN > 60 || unseen9(a))) { a.endN = 0; soft859(a); return; } }   /* Dec 24: first at a corner behind one passing car after another of the road it joins, it never came to where it asks, and stood for minutes with a queue behind it (Kingston): it asks from here too, and fades from here too, where she does not see it */
    if (a.let9 > t && a.letP9 === P) { var gl = (a.lets9 - a.s) * a.d - a.len / 2 - 4.5; if (gl > -1 && gl > a.v * a.v / 10 - 2) vt = Math.min(vt, Math.sqrt(5 * Math.max(0, gl))); }   /* 859: it lets one in that has stood at the corner a while */
    if (P.junc && (a.k === 'car' || a.k === 'bus' || a.k === 'tram')) { var j = nextJ(P, a.s, a.d), jx = j < 0 ? 2 : P.jax[2 * j + (a.d > 0 ? 0 : 1)]; if (jx < 2) { var dj = Math.abs(P.junc[j] - a.s) - P.jst[j] - a.len / 2;   /* 859: the light, the one the lamp shows; its NOSE waits at the line (a bus used to stand in the crossing) */
      if (dj > -1.5 && dj < Math.max(40, a.v * a.v / 8 + 8)) { var lt = light859(P.jph[j], jx, t); if (lt === 0 && dj < Math.max(10, a.v * a.v / 8 + 4) && a.k !== 'tram' && (full859(a, ld, Ld, Math.abs(P.junc[j] - a.s) + P.jst[j] - C.SIGNAL.LINE + a.len / 2 + 0.5) || (a.v < 4 && nx && nx.Q && rest < Math.abs(P.junc[j] - a.s) + 1 && room859(a, nx.Q, nx.s, nx.d, lane859in(a, nx)) < 1))) lt = 2;   /* 859: green, but no way off the crossing yet */
        if (lt === 2 || (lt === 1 && dj > a.v * a.v / 10)) { vt = Math.min(vt, Math.sqrt(8 * Math.max(0, dj - 0.5))); a.v = Math.min(a.v, Math.sqrt(24 * Math.max(0, dj))); } } } }   /* amber: it stops if it still can */
    if (P.un9 && (a.k === 'car' || a.k === 'bus')) { var un = nextU(P, a.s, a.d), dn; if (un && a.ok9 !== un.N) { dn = Math.abs(un.s - a.s) - a.len / 2 - un.N.hw - 1; if (dn < Math.max(9, a.v * a.v / 8 + 5)) { var fu = dn >= -2 && (full859(a, ld, Ld, Math.abs(un.s - a.s) + un.N.hw + a.len / 2 + 0.5) || (Ld && soon859(a, ld, Ld, Math.abs(un.s - a.s) + un.N.hw + a.len / 2 + 0.5, dn))); if (dn < -2 || (!fu && go859(a, P, un, dn, rest))) { a.ok9 = un.N; a.un8 = 0; } else { vt = Math.min(vt, Math.sqrt(8 * Math.max(0, dn - 0.3))); a.v = Math.min(a.v, Math.sqrt(24 * Math.max(0, dn))); if (a.v < 0.5 && (!fu || (Ld && Ld.P !== P && Ld.v > 0.5))) { /* Dec 24: also while the road it joins rolls by before it (on an avenue it never came to ask: 77 s) */ if (!a.un8) a.un8 = t; else if (t - a.un8 > 5) ask859(un.N, a); } } } } }   /* 859: a crossing with no lights */
    if (a.k === 'car' || a.k === 'bus') { var dq = square859(a, P); if (dq < Math.max(40, a.v * a.v / 8 + 8)) { vt = Math.min(vt, Math.sqrt(8 * Math.max(0, dq - 0.5))); a.v = Math.min(a.v, Math.sqrt(24 * Math.max(0, dq))); } }   /* 859: the Scramble */
    if (P.rF >= st.frame - 1 && P.rd !== a.d) { var gr = (P.rs - a.s) * a.d; if (gr > 0 && gr < 45) vt = Math.min(vt, Math.sqrt(6 * Math.max(0, gr - 13))); }   // 859: someone is in its lane, going round her: it lets them by
    if ((a.k === 'bus' || a.k === 'tram' || a.k === 'dt') && P.stops) { var sI = nextStop(P, a.s, a.d, a.lastStop); if (sI >= 0) { var ds = Math.abs(P.stops[sI] - a.s); if (ds < 30) vt = Math.min(vt, Math.sqrt(Math.max(0, 2 * 2.5 * (ds - 0.3))) + 0.3); if (ds < 0.8) { a.dwell = a.k === 'tram' ? 10 : a.k === 'dt' ? (sI ? 9 : 7) : 8; a.lastStop = sI; a.v = 0; return; } } }   /* 830: a drive-thru car stops at the board, then at the window */
    if (H859.on && a.dist < 95 && a.k !== 'river') { var vh = mind859(a, P); if (vh < vt) { vt = vh; by = vh < 0.5 ? 1 : 0; } } else if (a.rd859) a.rd859 = 0;
    a.v += Math.max(-6 * dt, Math.min(2.4 * dt, vt - a.v)); if (a.v < 0) a.v = 0; a.s += a.d * a.v * dt; if (a.rd859 || a.sw859) swerve859(a, dt);
    if (by && a.v < 0.5) { if (!a.hold859) W859.waits++; a.hb859 = st.frame; a.hold859 = (a.hold859 || 0) + dt; a.holdT = t; if (a.hold859 > W859.longest) W859.longest = a.hold859; if (a.hold859 > C.HER.WAIT - 0.1) { W859.fades++; soft859(a); return; } } else if (a.hold859 && t - a.holdT > 3) a.hold859 = 0;   // 859: how long she has kept it, in front or down the queue
    if (a.s < 0 || a.s > P.len) {
      var want = a.k === 'car' || a.k === 'bus' ? 'road' : a.k === 'tram' ? 'tram' : a.k === 'train' ? 'train' : null, cc = !want ? null : want === 'road' && nx ? (nx.Q ? nx : null) : carryOn(a, want), past = a.s < 0 ? -a.s : a.s - P.len;
      if (cc && want !== 'train') { var rm = enter859(a, cc); if (rm < 1) { a.s = Math.max(0, Math.min(P.len, a.s)); a.v = 0; a.endAt = t + 0.4 + Math.random() * 0.2; a.endN = (a.endN || 0) + (rm < 0 ? 1 : 0.4); W859.corners++; if (rm === 0 && a.endN > 2.5) let859(a, cc); if ((a.endN > 14 && (rm < 0 || a.endN > 60 || unseen9(a))) || (in859(a, P) && xt859(scr859(), t) < scr859().XC.G)) { a.endN = 0; soft859(a); } return; } }   /* 859: no room on the road it would join: it waits at the corner and looks again twice a second (7 s for her, 18 s for traffic, then it fades) */
      if (cc) { moveTo(a, cc); a.s = Math.max(0, Math.min(cc.Q.len, a.s + cc.d * Math.min(past, 4))); return; }
      if (a.k === 'car' || a.k === 'bus') { a.s = Math.max(0, Math.min(P.len, a.s)); a.v = 0; if (P.len > a.len * 3 && a.dist < C.GATHER.SIGHT + st.sp9 && a.endN < 60) { if (room859(a, P, a.s, -a.d, a.ln) > 0) { a.d = -a.d; link859(a, P, a.d, a.ln); a.nx9 = null; a.ok9 = null; a.endN = 0; W859.back = (W859.back || 0) + 1; } else { a.endAt = t + 0.5; a.endN += 1; } return; }   /* 859: at the end of a street, in her sight, it turns round */
        soft859(a); return; }   /* 859: a road that ends: it fades (it used to be gone in one frame) */
      if (P.dirOnly) { if ((a.endN || 0) < 90 && !(unseen9(a) && start9(a))) { a.s = Math.max(0, Math.min(P.len, a.s)); a.v = 0; a.endAt = t + 1; a.endN = (a.endN || 0) + 1; return; }   /* 859: it waits there until she sees neither its going nor its coming (one came out of nothing 23 m ahead of her) */
        a.endN = 0; a.s = a.d > 0 ? 0 : P.len; a.seg = 0; a.fade = 0; a.fadeTo = 1; a.lastStop = -1; return; }   // a one-way track with no line going on: the next car comes in at its start
      a.s = Math.max(0, Math.min(P.len, a.s)); a.dwell = a.k === 'river' ? 3 : 14; a.atEnd = true; }
  }
  function away9(a) { var h = a.T.her(); return (a.mx - h[0]) * a.htx + (a.mz - h[1]) * a.htz > 0; }   // is it walking out of the thick of it? Most of those turn back at the next corner: nobody can come walking in from nowhere
  function start9(a) { var P = a.P, p = pathAt(P, a.d > 0 ? 0 : P.len, null), h = P.T.her(), x = p.x - h[0], z = p.z - h[1]; return hides859(P.T, p.x, p.z, Math.sqrt(x * x + z * z)) > 0; }   // could it come in at its line's start unseen
  function unseen9(a) { return a.dist > C.GATHER.SIGHT + st.sp9 || hides859(a.T, a.mx, a.mz, a.dist) > 0; }
  function stepFlocks(dt) {
    var S = X.S, P = S.pos, flying = S.mode === 'fly';
    for (var i = 0; i < st.flocks.length; i++) { var F = st.flocks[i]; if (F.dead) continue; var h = F.T.her(), dx = F.mx - h[0], dz = F.mz - h[1], dh = Math.sqrt(dx * dx + dz * dz);
      if (F.kind === 'pigeon') { var dy = P.y - (F.gy || 0); if (F.state === 'ground' && ((dh < C.SCATTER.R && dy < C.SCATTER.AGL) || Math.sqrt(dh * dh + dy * dy) < C.SCATTER.R3)) scatter(F, h[0], h[1]);
        if (F.state === 'up' && st.t - F.t0 > C.SCATTER.AIR[1] + 4) F.state = 'ground'; }
      else if (F.kind === 'gull') { var gy = (F.gy || 0) + F.alt, d3 = Math.sqrt(dh * dh + (P.y - gy) * (P.y - gy)); if (F.state === 'air' && d3 < F.R + C.SCATTER.GULL_R) scatter(F, h[0], h[1]); if (F.state === 'veer' && st.t - F.t0 > 9) F.state = 'air'; } }
  }

  /* ---------- the drawing, every frame after the recentre ---------- */
  var MM = null;
  function put(im, i, x, y, z, yaw, s) { var a = im.instanceMatrix.array, o = i * 16, c = Math.cos(yaw) * s, n = Math.sin(yaw) * s; a[o] = c; a[o + 1] = 0; a[o + 2] = -n; a[o + 3] = 0; a[o + 4] = 0; a[o + 5] = s; a[o + 6] = 0; a[o + 7] = 0; a[o + 8] = n; a[o + 9] = 0; a[o + 10] = c; a[o + 11] = 0; a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1; }
  var NOWEAR = [1, 1, 1, 0];
  function attr(im, i, ph, gait, rate, mode, c1, c2, c3, c4) { beat9(im, i, ph, gait, rate, mode); wear9(im, i, c1, c2, c3, c4); }
  function beat9(im, i, ph, gait, rate, mode) { var A = im.geometry.attributes.iA790.array, o = i * 4; A[o] = ph; A[o + 1] = gait; A[o + 2] = rate; A[o + 3] = mode; }
  function wear9(im, i, c1, c2, c3, c4) { var g = im.geometry.attributes, a = g.iC1790.array, b = g.iC2790.array, c = g.iC3790.array, d = g.iC4790.array, o = i * 4, p = i * 3; a[p] = c1[0]; a[p + 1] = c1[1]; a[p + 2] = c1[2]; b[p] = c2[0]; b[p + 1] = c2[1]; b[p + 2] = c2[2]; c[p] = c3[0]; c[p + 1] = c3[1]; c[p + 2] = c3[2]; c4 = c4 || NOWEAR; d[o] = c4[0]; d[o + 1] = c4[1]; d[o + 2] = c4[2]; d[o + 3] = c4[3]; }
  function toLocal(T, mx, mz, out) { var A = T.anchor(); out[0] = A.ox + A.a * mx + A.b * mz; out[1] = A.oz + A.c * mx + A.d * mz; return out; }
  function yawOf(T, hx, hz) { var A = T.anchor(); return Math.atan2(A.a * hx + A.b * hz, A.c * hx + A.d * hz); }
  var Q2 = [0, 0], Q3 = [0, 0];
  /* 859 A BEND IS WALKED ROUND: a spot beside a street was its middle plus a step square to the piece it is on, so at every bend everyone beside it, and every car in its lane, jumped (up to 4 m, some 90 times a
     minute round one corner of Kingston). Now the line beside the street bends as the street does: at each vertex the two parallel lines meet in one point (mitre859: the tangent of half the turn), and the
     way there and back is eased along the pieces on either side. Where the pieces are too short for it the rest is a jump still, and glide859 walks it off */
  function mitre859(P) {
    var m = P.m, n = P.cum.length, M = new Float32Array(n), r = half859(P) + (P.lay ? P.lay.w : 1); P.mt = M;
    for (var i = 1; i < n - 1; i++) { var a = P.cum[i] - P.cum[i - 1], b = P.cum[i + 1] - P.cum[i], ux = (m[2 * i] - m[2 * i - 2]) / a, uz = (m[2 * i + 1] - m[2 * i - 1]) / a, wx = (m[2 * i + 2] - m[2 * i]) / b, wz = (m[2 * i + 3] - m[2 * i + 1]) / b, co = ux * wx + uz * wz, t = (ux * wz - uz * wx) / Math.max(0.2, 1 + co), lim = Math.min(1.2, 0.48 * Math.min(a, b) / r); M[i] = t > lim ? lim : t < -lim ? -lim : t; }
    return M; }
  var SP9 = [0, 0];
  function beside859(P, p, lat) { var M = P.mt || mitre859(P), al = lat * (M[p.k] * (1 - p.t) - M[p.k + 1] * p.t); SP9[0] = p.x - p.tz * lat + p.tx * al; SP9[1] = p.z + p.tx * lat + p.tz * al; return SP9; }   // lat metres to the side of a path at pathAt's point
  var PO9 = { x: 0, y: 0, z: 0, yaw: 0 };
  function placeOn(a, s, lat, lift) {   // an agent's point on its path at a station, offset to its side: its frame metres, height, heading
    var P = a.P, p = pathAt(P, s, a), hx = p.tx * a.d, hz = p.tz * a.d, q9 = beside859(P, p, lat), mx = q9[0], mz = q9[1], y = p.y;
    if (y == null) y = groundAtM(P.T, mx, mz); a.mx = mx; a.mz = mz; a.htx = hx; a.htz = hz; toLocal(P.T, mx, mz, Q2); PO9.x = Q2[0]; PO9.y = y + lift; PO9.z = Q2[1]; PO9.yaw = yawOf(P.T, hx, hz); return PO9;   /* 859: one answer, written over by the next */
  }
  /* ---------- 859 THEIR FEET ON THE PAVEMENT (Marth, Dec 15 2026: "i want it to look and play like a bigger gta"). The city lays its streets, sidewalks and footpaths a few decimetres over the ground,
     so the ground never shows through them. She got her own feet on them in 798; the street's people never did: measured over Kingston and Toronto, nearly everyone stood 49 cm down in the sidewalk,
     their dogs and the pigeons with them. Now each stands on what is laid under it: the sidewalk, the road (a step down at the kerb and up again across it), a footpath, or the bare ground. The city
     itself says where it laid a sidewalk and where it left one out (world-features.js, a street's lay), so nobody is lifted onto a pavement that is not there. ---------- */
  var KF9 = -1, KC9 = null;
  function city859() { if (KC9 && KF9 === st.frame) return KC9; var K = window.WFR_CITY790; KF9 = st.frame; KC9 = K && K.C && K.C.W && K.on && K.on() ? K.C : null; return KC9; }   // once there, asked once a frame
  function lay859(P, q) { if (q && q.w > 0) P.lay = { w: q.w, k: q.len > 0 ? q.len / P.len : 1, no: q.no.length ? new Float32Array(q.no) : null, tip: q.tip && q.tip.length ? new Float32Array(q.tip) : null }; }   // w how wide its sidewalks are, no where none lies: [from, to, side] in the city's own metres along it (k of ours); tip its rounded corners: [where the kerb's arc starts, the side, the metres on from the corner that is, how round]
  function laid859(K, P, s, off) {   // how far what is laid under a spot beside a path's middle stands over the ground
    var o = off < 0 ? -off : off, L = P.lay, h, N, i; if (P.kind === 'path') return o <= P.w / 2 + 0.1 ? 0.3 : 0; if (P.kind !== 'road') return 0;   // 0.3: world-features.js's own lift for a footpath (C.LIFT[14])
    h = half859(P); if (o < h - 0.06) return K.LIFT_A; if (!L || o > h + L.w + 0.15) return 0;
    s *= L.k; if ((N = L.no)) for (i = 0; i < N.length; i += 3) if (s > N[i] && s < N[i + 1] && N[i + 2] * off >= 0) return N[i + 2] ? K.LIFT_A : 0;   // left out there: another street's roadway; on both sides: this stretch has none
    if ((N = L.tip) && o - h < 9) for (i = 0; i < N.length; i += 4) { if (N[i + 1] * off < 0) continue; var x9 = N[i + 2] < 0 ? s - N[i] : N[i] - s, r9 = N[i + 3], y9 = r9 - Math.max(0, o - h); if (x9 > 0 && x9 < Math.abs(N[i + 2]) + 0.2 && y9 > 0 && x9 * x9 + y9 * y9 > r9 * r9) return K.LIFT_A; }   // outside a corner's arc: road
    return K.LIFT_S; }
  function laidAt859(T, x, z) {   // the same for any spot of a tile: the highest of the streets and sidewalks that reach it
    var K = city859(), gx = Math.floor(x / GS), gz = Math.floor(z / GS), best = 0; if (!K) return 0;
    for (var a = -1; a <= 1; a++) for (var c = -1; c <= 1; c++) { var L = T.grid.get(ikey(gx + a, gz + c)); if (!L) continue;
      for (var q = 0; q < L.length; q += 2) { var P = L[q], k = L[q + 1], x0 = P.m[2 * k], z0 = P.m[2 * k + 1], ex = P.m[2 * k + 2] - x0, ez = P.m[2 * k + 3] - z0, l2 = ex * ex + ez * ez || 1, t = ((x - x0) * ex + (z - z0) * ez) / l2; if (t < 0 || t > 1) continue;
        var l = Math.sqrt(l2), off = (ex * (z - z0) - ez * (x - x0)) / l; if (off > 11 || off < -11) continue; best = Math.max(best, laid859(K, P, P.cum[k] + t * l, off)); } }
    return best; }
  function pave859(x, z) {   // the same for a spot of the world's frame (world-people.js's townsfolk ask it); 0 where nothing is laid, or while its tile is not read yet
    var T = X && X.TR, best = 0; if (!st.inited || !C.FOOT.ON || !T || !T.on || !T.f || !city859()) return 0; var ll = window.WFR_WORLD.toLatLon(T.f, x, z);
    st.tiles.forEach(function (q) { if (!q.ready || best) return; q.m(ll.lat, ll.lon, Q3); if (Q3[0] >= q.x0 && Q3[0] <= q.x1 && Q3[1] >= q.z0 && Q3[1] <= q.z1) best = laidAt859(q, Q3[0], Q3[1]); }); return best; }
  function clear859(key, lat, lon, by) {   // may someone stand there (by: or walk by: a road is no bar then), by what map tile 'key' holds? null: it is not read yet; false: past its edge, in a house (or within a step of its wall), in water or a pool, in a roadway, on a rail
    var T = st.tiles.get(key), K = city859(), q = Q3, x, z, i; if (!T || !T.ready || !K || !C.FOOT.ON) return null; T.m(lat, lon, q); x = q[0]; z = q[1]; if (x < T.x0 || x > T.x1 || z < T.z0 || z > T.z1) return false;
    for (i = 0; i < 5; i++) if (inB(T, x + (i === 1 ? 0.4 : i === 2 ? -0.4 : 0), z + (i === 3 ? 0.4 : i === 4 ? -0.4 : 0))) return false;
    if (polyAt(T.odd9, x, z) || polyAt(T.water, x, z)) return false; return !!by || (laidAt859(T, x, z) !== K.LIFT_A && !nearSeg(T.rgrid, x, z, 2.2, null)); }
  function tread859(K, b, p, s, off, w, near, dt, far9) {   // b's height, w the walker it goes with (itself, or the one who holds the lead): the ground under its own feet, for a street on a hill leans, and what is laid there, a kerb taken as a step. Asked each frame near her, in turn further off
    var fresh = st.lv9 - b.dF > 1, turn = fresh || (b.id + w.n9) % 8 === 0, up, m, d;
    if (turn || near || far9) { up = far9 ? laidAt859(b.P.T, b.mx, b.mz) : laid859(K, w.P, s, off);
      if (up === K.LIFT_S) b.at9 = 0; else { if (b !== w) b.at9 = w.at9; else if (turn) b.at9 = laidAt859(w.P.T, b.mx, b.mz); if (b.at9 > up) up = b.at9; }   // not on its own street's sidewalk: another street's may lie there (the map draws footpaths along many sidewalks)
      b.upT = up; }
    if (b !== w) b.dgT = w.dgT; else if (turn) b.dgT = Math.max(0, X.TR.st.H(p.x, p.z)) - (p.y - 0.04);
    if (fresh) { b.up9 = b.upT; b.dg9 = b.dgT; } else { m = C.FOOT.STEP * dt; if (b.up9 !== b.upT) { d = b.upT - b.up9; b.up9 = d > m ? b.up9 + m : d < -m ? b.up9 - m : b.upT; } if (b.dg9 !== b.dgT) { d = b.dgT - b.dg9; b.dg9 = d > m ? b.dg9 + m : d < -m ? b.dg9 - m : b.dgT; } }
    p.y += b.up9 + b.dg9 + (b === w ? C.FOOT.UP - 0.04 : 0); }
  /* where they walk: on the sidewalk as the city draws it (the main streets are drawn wider than the map's own width, and 1 in 8 walked in the road), past its trees when their right hand is to the houses
     (the left one where they drive on the left) and inside the trees otherwise, so two who meet are on two sides already; a house that stands out into the sidewalk is passed on the kerb side (in
     Kingston's old streets 1 in 12 was inside a wall), and where there is no way by they turn back */
  function glide859(b, p, dt, G) {   // what is left of a jump (a corner, a bend too sharp for mitre859) is walked off, or driven: the body stays where it was and comes to its line at G m/s, facing the way it goes
    var ex = p.x - b.rx9, ez = p.z - b.rz9, l, k = 0.12 + dt * ((b.v || 0) * 1.4 + 2); if (st.lv9 - b.dF > 1) b.jx9 = b.jz9 = 0; else if (ex * ex + ez * ez > k * k && b.ep9 === st.ep) { b.jx9 -= ex; b.jz9 -= ez; }
    b.rx9 = p.x; b.rz9 = p.z; b.ep9 = st.ep; if (b.jx9 === 0 && b.jz9 === 0) return false; l = Math.sqrt(b.jx9 * b.jx9 + b.jz9 * b.jz9) || 1e-9; k = Math.max(0, 1 - G * dt / l); if (l > 0.3) p.yaw = Math.atan2(Math.sin(p.yaw) * (b.v || 0) - b.jx9 / l * G, Math.cos(p.yaw) * (b.v || 0) - b.jz9 / l * G);
    b.jx9 *= k; b.jz9 *= k; p.x += b.jx9; p.z += b.jz9; var A = b.P.T.anchor(), dx = p.x - A.ox, dz = p.z - A.oz; b.mx = (A.d * dx - A.b * dz) / A.det; b.mz = (-A.c * dx + A.a * dz) / A.det; return k > 0; }
  function face859(b, yaw, dt) { var d = yaw - b.yaw; if ((d < 1e-3 && d > -1e-3) || st.lv9 - b.dF > 1) { b.yaw = yaw; return; } if (d > 3.1415927 || d < -3.1415927) d -= Math.round(d / 6.283185307) * 6.283185307; b.yaw += d * Math.min(1, dt * C.FOOT.TURN); }   // nobody turns on the spot in one frame
  function walk859(a, sg) {
    var P = a.P, K = city859(), F = C.FOOT; if (P.kind === 'path') return sg * (0.3 + a.u9 * 0.5); var h = half859(P), w = P.lay ? P.lay.w : 0, tr = w * (K ? K.TREE_S || 0.6 : 0), lo, hi;
    if (!F.ON || !w) return sg * (Math.max(P.w / 2 + 1.3, h + 0.5) + a.u9 * 0.9); if ((sg * a.d > 0) !== P.T.left) { lo = tr + F.TREE; hi = w - F.EDGE; } else { lo = F.KERB; hi = tr - F.TIN; }
    return sg * (h + lo + a.u9 * Math.max(0, hi - lo)); }
  function wall859(P, p, o, sg) { var q = beside859(P, p, o), x = q[0], z = q[1], r = sg * C.FOOT.WALL; return inB(P.T, x, z) || inB(P.T, x - p.tz * r, z + p.tx * r); }
  function corner859(a, c) {   // onto the next street, on the side of it that is nearest to where the walker stands; false when that is across a street (it turns back then: it used to skip there, up to 12 m)
    var Q = c.Q, ll = a.P.T.ll(a.mx, a.mz), q = Q.T.m(ll.lat, ll.lon, [0, 0]), p = pathAt(Q, c.s, null), s = Math.max(0.5, Math.min(Q.len - 0.5, c.s + (q[0] - p.x) * p.tx + (q[1] - p.z) * p.tz)), was = [a.P, a.s, a.d, a.T, a.off], sg, o; p = pathAt(Q, s, null); sg = (q[0] - p.x) * -p.tz + (q[1] - p.z) * p.tx < 0 ? -1 : 1;
    c.s = s; a.P = Q; a.d = c.d; o = walk859(a, sg); p = beside859(Q, p, o); if (Math.hypot(p[0] - q[0], p[1] - q[1]) > C.FOOT.CORNER) { a.P = was[0]; a.d = was[2]; return false; }
    moveTo(a, c); a.off = a.offT = o; return true; }
  function lane859(a, dt) {
    var P = a.P, F = C.FOOT, sg, p, w, d; if (P.kind === 'golf') return;
    if (a.dist < C.P_R + 40 && (a.id + a.n9) % (a.lod9 ? 10 : 12) === 0) { sg = a.off < 0 ? -1 : 1; w = walk859(a, sg); a.offT = w;
      if (P.kind === 'road') { p = pathAt(P, Math.max(0, Math.min(P.len, a.s + a.d * F.LOOK)), null); a.wl9 = wall859(P, p, w, sg); if (a.wl9) { w = sg * (half859(P) + F.KERB); if (wall859(P, p, w, sg)) w = sg * (half859(P) + 0.3); a.offT = w; if (wall859(P, p, w, sg) && st.t > a.tb9) { a.d = -a.d; a.tb9 = st.t + 4; } } } }
    d = a.offT - a.off; w = F.SLIDE * dt; a.off += d > w ? w : d < -w ? -w : d; }

  /* 808 PEOPLE STEP ROUND HER (Marth's Nov 14 recording: "a man walks straight through her and the camera"). When she is on foot (or within 2 m of the
     ground) a walker whose way passes within 1 m of her steps sideways on the sidewalk to pass her at 1 m (eased, ~0.3 s), and back afterwards; and she
     herself is set back out of any person she walks into (solid808, asked each travel frame by the trees' tick, world-vegetation.js). */
  function foot808Now() { var S = X.S, T = X.TR; if (!S || !S.pos || !T || !T.st) return false; return S.pos.y - Math.max(0, T.st.H(S.pos.x, S.pos.z)) < 2.5; }
  function step808(b, on, dt) {
    var want = 0; if (on && b.k === 'walker' || on && b.k === 'jogger') { var h = b.T.her(), dx = h[0] - (b.mx || 0), dz = h[1] - (b.mz || 0), d = Math.sqrt(dx * dx + dz * dz);
      if (d < 3.5) { var tx = (b.htx || 0) * b.d, tz = (b.htz || 0) * b.d, ahead = dx * (b.htx || 0) + dz * (b.htz || 0), lr = dx * -tz + dz * tx;
        if (ahead > -0.8 && Math.abs(lr) < 1.0) { var cur = b.off + (b.av808 || 0) + (b.av854 || 0), herLat = cur + lr; want = herLat - (lr > 0 ? 1.0 : -1.0) - b.off - (b.av854 || 0); }   /* 854: its give-way step is part of where it is */ else if (Math.abs(lr) < 1.0 && ahead <= -0.8) want = b.av808 || 0; } }
    b.av808 = (b.av808 || 0) + (want - (b.av808 || 0)) * Math.min(1, dt * 6);
  }
  function solid808(pos, pad, body) {   // she is set back out of a person (a walker's or a jogger's middle within pad + 0.25 m)
    var moved = false, R = (pad || 0.45) + 0.25, A9 = about9(pos.x, pos.z, 2); for (var i = 0; i < A9.length; i++) { var a = A9[i]; if (a.dead || (a.k !== 'walker' && a.k !== 'jogger') || a.lx == null) continue; var dx = pos.x - a.lx, dz = pos.z - a.lz; if (dx > R || dx < -R || dz > R || dz < -R) continue;
      if (pos.y > a.ly + 1.9 || pos.y < a.ly - 0.5) continue; var d = Math.sqrt(dx * dx + dz * dz); if (d >= R) continue; if (d < 1e-3) { dx = 1; dz = 0; d = 1; } var nx = a.lx + dx / d * R, nz = a.lz + dz / d * R;
      if (body && body.position) { body.position.x += nx - pos.x; body.position.z += nz - pos.z; } pos.x = nx; pos.z = nz; moved = true; st.solid808 = (st.solid808 || 0) + 1; }
    return solidCar859(pos, pad, body) || moved;   /* 859 */
  }
  function lensOut808(cam, her) {   // the lens never inside a person: it steps toward her (above their heads is fine)
    for (var i = 0, A9 = about9(cam.x, cam.z, 2); i < A9.length; i++) { var a = A9[i]; if (a.dead || a.lx == null || (a.k !== 'walker' && a.k !== 'jogger')) continue; var dx = cam.x - a.lx, dz = cam.z - a.lz; if (dx * dx + dz * dz > 0.16 || cam.y > a.ly + 1.9) continue;
      var L = Math.hypot(her.x - cam.x, her.y + 0.5 - cam.y, her.z - cam.z); for (var s2 = 0.2; s2 <= L; s2 += 0.2) { var f = Math.min(1, s2 / L), x = cam.x + (her.x - cam.x) * f, z = cam.z + (her.z - cam.z) * f; if ((x - a.lx) * (x - a.lx) + (z - a.lz) * (z - a.lz) > 0.2) { cam.set(x, cam.y + (her.y + 0.5 - cam.y) * f, z); st.lens808 = (st.lens808 || 0) + 1; return true; } } }
    return false;
  }
  /* 854 PEOPLE SEE EACH OTHER AND GIVE WAY (Marth, Dec 2 2026, his iPhone on live #164: "the npc's walk into another. take note of gta 6 and their
     dynamic world"; the bar is a world that lives like that one, never its look or its people). Every drawn walker and jogger looks 3 s ahead at everyone
     drawn near it (walkers, joggers, people standing at the stops and round a busker, world-people.js's townsfolk, and her when she is on foot) and gives
     way as people do. Meeting someone head-on, each steps aside a little over half the room needed (away from where the other will be; dead ahead, to the
     side the country keeps: left where cars keep left, as in Jamaica). Catching someone up, it steps out to pass, or with no room falls in behind at their
     pace. Crossing someone's way, the one who would come second slows (or waits, when close) and lets them by. Someone standing in its way is walked
     round. It steps to the nearest spot clear of everyone near it (CLEAR from where each will be), not only of the one in its way, so stepping round
     one never steps into another, and back to its line only as far as the way stays clear (someone standing it has passed is kept clear of until
     it is a body past); with no such spot it holds where it is and falls in behind or slows. Someone standing that it would reach before its step aside is out,
     it stops for. People more than C.WAY.LEVEL m above or below it (a road over a pool, a bridge) are on another level and not in its way.
     A sidestep is at most C.WAY.LAT m (STILL round someone standing, WALL toward the wall side of its sidewalk), eased at LAT_V m/s; slowing
     shortens its steps and slows their beat (the shader's phase is carried, never a pop); a stand-off that lasts WAIT s ends with one turning back.
     Each decides from everyone's OWN line (where they would be with no sidestep), so two people passing never chase each other's step. Cheap: one grid
     of everyone drawn (cells of C.WAY.CELL m, a fixed hash, no allocation a frame); a walker reads the 9 cells round the point 2.5 m ahead of it; the
     far ring (140 to 420 m, a few pixels tall on her phone) decides every sixth frame and eases between (Toronto, the densest street read: deciding
     every third frame, 71% of the decisions were out there; every sixth, 50%). C.WAY.ON false is the plant: none of it, as before 854. */
  var G854 = null, W854 = { decides: 0, far: 0, steps: 0, slows: 0, waits: 0, turns: 0, stops: 0, n: 0, her: 0, p724: 0, ms: 0 }, IV854 = new Float32Array(64);   // IV854: the sideways spans (own-right m from its own line) a walker keeps out of, [from, to] pairs, made once
  function free854(lo, hi, n, pref, cur) {   // where to step in [lo, hi], from where it is (cur): its own line (0) when the way there is clear; NaN when nowhere is free
    var x0 = cur < lo ? lo : cur > hi ? hi : cur, a = lo, b = hi, best = NaN, bd = 1e9, c, k, s, e, x, d;
    for (k = 0; k < n; k++) { s = IV854[2 * k]; e = IV854[2 * k + 1]; if (x0 > s + 1e-3 && x0 < e - 1e-3) break; if (e <= x0 + 1e-3) { if (e > a) a = e; } else if (s < b) b = s; }
    if (k === n) return 0 < a ? a : 0 > b ? b : 0;   // where it is is clear: back toward its line only as far as the way stays clear (never through anyone's room)
    for (c = 0; c < 2 * n + 2; c++) { x = c < 2 * n ? IV854[c] : c === 2 * n ? lo : hi; if (x < lo || x > hi) continue;   // in someone's room: out by the shortest way
      for (k = 0; k < n; k++) if (x > IV854[2 * k] + 1e-3 && x < IV854[2 * k + 1] - 1e-3) break;
      if (k < n) continue; d = x - x0; d = d < 0 ? -d : d; if (d < bd - 1e-3 || (d < bd + 1e-3 && x * pref > best * pref)) { best = x; bd = d; } }
    return best;
  }
  function hash854(i, j) { return (Math.imul(i, 73856093) ^ Math.imul(j, 19349663)) & 1023; }
  function put854(a, x, z, vx, vz, mv, y) { var G = G854, i = G.n; if (i >= G.cap) return -1; G.x[i] = x; G.z[i] = z; G.y[i] = y; G.vx[i] = vx; G.vz[i] = vz; G.mv[i] = mv; G.a[i] = a; var h = hash854(Math.floor(x / C.WAY.CELL), Math.floor(z / C.WAY.CELL)); G.next[i] = G.head[h]; G.head[h] = i; G.n++; return i; }
  function add724(x, z, ux, uz, y) { if (put854(null, x, z, ux, uz, ux || uz ? 4 : 2, y) >= 0) W854.p724++; }   // world-people.js's townsfolk on their own line: 4 walking (given way to as walkers are), 2 standing
  function spot854(G, b) {   // one person's place in the grid: its own line (where it is less its sidestep, own-right metres; the path's right is its own right going forward) and its pace
    var i = b.gi9, mv = b.P && (b.k === 'walker' || b.k === 'jogger') ? 1 : 0, hx, hz, sh; if (b.dead || b.lx == null) { G.mv[i] = 9; return; } hx = Math.sin(b.yaw); hz = Math.cos(b.yaw); sh = mv ? (b.av854 || 0) * b.d : 0;
    G.x[i] = b.lx + hz * sh; G.z[i] = b.lz - hx * sh; G.y[i] = b.ly; G.vx[i] = mv ? hx * b.v : 0; G.vz[i] = mv ? hz * b.v : 0; G.mv[i] = mv; }
  function see854() {
    var W = C.WAY; if (!W.ON) return; var t0 = performance.now(), Ls = st.lists, i, b, L, mk, S = X.S;
    if (!G854) { var cap = C.CAP.personN + C.CAP.personF + 80; G854 = { head: new Int32Array(1024), own: new Int32Array(1024), next: new Int32Array(cap), x: new Float32Array(cap), z: new Float32Array(cap), y: new Float32Array(cap), vx: new Float32Array(cap), vz: new Float32Array(cap), mv: new Uint8Array(cap), a: new Array(cap), cap: cap, n: 0, m: 0, all: 2 }; }
    var G = G854, l, j, h, fr = st.frame;
    if (G.all > 0) { G.all--; G.m = 0; for (mk = 0; mk < 2; mk++) { L = mk ? Ls.personF : Ls.personN; for (i = 0; i < L.length && G.m < G.cap - 80; i++) { b = L[i]; b.gi9 = G.m; G.a[G.m++] = b; spot854(G, b); } } }   /* 859: a new list: everyone (twice, for the new ones are placed only after the first) */
    else for (l = 0; l < 5; l++) for (L = TURN9[l][(fr + l) % (l + 1)], i = 0; i < L.length; i++) { b = L[i]; if (b.q9 === 1 && b.gi9 >= 0) spot854(G, b); }   /* else those who moved and were drawn in the last frame */
    if (G.all === 1 || fr % 3 === 0) for (G.own.fill(-1), i = 0; i < G.m; i++) { if (G.mv[i] > 8) continue; h = hash854(Math.floor(G.x[i] / W.CELL), Math.floor(G.z[i] / W.CELL)); G.next[i] = G.own[h]; G.own[h] = i; }   /* who is in which 4 m square: every third frame (nobody walks a tenth of one in that time); the townsfolk and she are laid over it each frame */
    G.head.set(G.own); G.n = G.m;
    if (window.WFR_PEOPLE724 && WFR_PEOPLE724.each854) WFR_PEOPLE724.each854(add724);
    if (S && S.pos && foot808Now()) { put854(null, S.pos.x, S.pos.z, 0, 0, 3, S.pos.y); W854.her++; }   // her, on foot: walked round and waited for too (808 still steps them round her)
    W854.n = G.n;
    for (l = 0; l < 5; l++) for (L = TURN9[l][fr % (l + 1)], i = 0; i < L.length; i++) { b = L[i]; if (b.q9 === 1 && (b.lod9 > 0 || b.n9 & 1) && b.gi9 >= 0 && !b.dead && G.mv[b.gi9] === 1) decide854(b, b.gi9); }   /* 859: each at every second of its own steps: near her every second frame, far off every sixth */
    W854.ms += performance.now() - t0;
  }
  function decide854(b, i) {
    var W = C.WAY, G = G854, px = G.x[i], pz = G.z[i], py = G.y[i], hx = Math.sin(b.yaw), hz = Math.cos(b.yaw), sp = b.vm * (b.boost && st.t - b.scared < 3 ? b.boost : 1), vx = hx * sp, vz = hz * sp;   // its own pace, not its slowed one: the way it wants to go
    var WT = b.wl9 ? 1.5 : W.T, look = Math.min(9, WT * sp + 1.2), ax = px + hx * 2.5, az = pz + hz * 2.5, i0 = Math.floor(ax / W.CELL), j0 = Math.floor(az / W.CELL), CL = W.CLEAR + (b.lod9 ? 0.15 : 0), RE = CL + W.STILL;   /* Dec 24: who steps less often keeps 15 cm more clear (in the thick of it 15 shoulders a minute touched, 70 m off and more; now 1 to 3) */
    var lo = -W.STILL, hi = W.STILL, n = 0, q = 1, still = 0, stop = 0, follow = 9, cur = (b.av854 || 0) * b.d, kerb = b.P.kind === 'path' ? (b.T.left ? -1 : 1) : -(b.off >= 0 ? 1 : -1) * b.d, keep = b.T.left ? -1 : 1;   // cur: where it has stepped to (own-right m)
    for (var di = -1; di <= 1; di++) for (var dj = -1; dj <= 1; dj++) for (var j = G.head[hash854(i0 + di, j0 + dj)]; j >= 0; j = G.next[j]) {
      if (j === i) continue; var dy = G.y[j] - py; if (dy > W.LEVEL || dy < -W.LEVEL) continue;   // on another level (a road over a pool, a bridge): not in its way
      var rx = G.x[j] - px, rz = G.z[j] - pz, d2 = rx * rx + rz * rz; if (d2 > look * look) continue;
      var ahead = rx * hx + rz * hz; if (ahead < -0.8) continue;   // well behind it: past
      var ux = G.vx[j], uz = G.vz[j], wx = ux - vx, wz = uz - vz, w2 = wx * wx + wz * wz, tc = w2 > 1e-4 ? -(rx * wx + rz * wz) / w2 : 0; tc = tc < 0 ? 0 : tc > WT ? WT : tc;
      var cx = rx + wx * tc, cz = rz + wz * tc, dm2 = cx * cx + cz * cz; if (dm2 >= RE * RE) continue;   // they pass clear of each other, even of the most it would step aside
      var vj = Math.sqrt(ux * ux + uz * uz), mvj = (G.mv[j] === 1 || G.mv[j] === 4) && vj > 0.05, cosA = mvj ? (ux * hx + uz * hz) / vj : 0, inway = dm2 < CL * CL;   // a walker stopped (letting someone by) is walked round like anyone standing
      if (ahead < -0.2) { if (!mvj) { still = 1; if (n < 32) { var lb = -cx * hz + cz * hx; IV854[2 * n] = lb - CL; IV854[2 * n + 1] = lb + CL; n++; } } continue; }   // just behind it: someone standing that it has passed it keeps clear of until it is a body past (only then back to its line); someone moving behind passes it
      if (mvj && cosA > -0.5 && cosA < 0.5) {   // crossing its way: the one who would come second lets the other by
        if (inway) { var aj = -(rx * ux + rz * uz) / vj; if (ahead > aj || (ahead === aj && (!G.a[j] || b.id > G.a[j].id))) { q = Math.min(q, d2 < 2.6 ? 0 : W.SLOW); W854.waits++; } }
        continue; }
      var lr = -cx * hz + cz * hx, al = lr < 0 ? -lr : lr;   // where the other will be, to its right (+) or left
      if (mvj && cosA <= -0.5 && al < CL) { var c = 0.55 * CL + 0.45 * al; if (al > 0.04 ? lr > 0 : keep < 0) { if (lr - c < hi) hi = lr - c; } else if (lr + c > lo) lo = lr + c; }   // head-on: each takes a little over half the room, away from the other (dead ahead, to the side the country keeps)
      else if (n < 32) { IV854[2 * n] = lr - CL; IV854[2 * n + 1] = lr + CL; n++; }   // anyone else: it keeps CLEAR of where they will be
      if (!mvj && ahead > 0 && ahead < 1.5 && Math.abs(lr - cur) < 0.55) stop = 1;   // someone standing that it would reach before its step aside is out: it stops for them
      if (inway) { if (!mvj) still = 1; else if (cosA >= 0.5) { var vf = (ux * hx + uz * hz) / sp; if (vf < follow) follow = vf; }   // the one it catches up: their pace, a share of its own
        if (d2 < 1 && dm2 < 0.25) q = Math.min(q, 0.3); }   // nearly touching already: slow while it steps
    }
    var lim = still ? W.STILL : W.LAT; if (lo < -lim) lo = -lim; if (hi > lim) hi = lim;
    var w0 = -9, w1 = 9; if (b.P.kind !== 'path') { var ws = (b.off >= 0 ? 1 : -1) * b.d, ao = b.off < 0 ? -b.off : b.off, wl = b.wl9 ? 0.05 : b.P.lay ? Math.max(0, Math.min(W.WALL, half859(b.P) + b.P.lay.w - ao)) : W.WALL, kb = b.wl9 ? 0.75 : Math.max(0, ao - half859(b.P) - 0.1);   // the wall side of its sidewalk: no further than WALL (859: and where a house stands out into it, no step at all), and on the other side never off the kerb, but for a moment in such a narrow spot (859: in a thick crowd one in eighty walked in the road)
      w0 = ws > 0 ? -kb : -wl; w1 = ws > 0 ? wl : kb; if (w0 > lo) lo = w0; if (w1 < hi) hi = w1; }
    var want = lo <= hi ? free854(lo, hi, n, still ? kerb : keep, cur) : NaN;
    if (want !== want) { want = lo > hi ? (lo + hi) / 2 : cur < lo ? lo : cur > hi ? hi : cur; q = Math.min(q, follow < 9 ? Math.max(0, follow * 0.95) : W.SLOW); want = want < w0 ? w0 : want > w1 ? w1 : want; }   // no room to step round: fall in behind, or slow
    if (stop) { q = 0; W854.stops++; }
    var o = b.d * want;   // own-right metres to the path's sideways (its right going forward)
    b.w854 = o; b.q854 = q; b.f854 = st.frame; W854.decides++; if (b.dist > C.P_NEAR) W854.far++; if (o) W854.steps++; if (q < 1) W854.slows++;
  }
  function ease854(a, dt) {   // each step: toward what it last decided (a sidestep, a pace); not decided for a few frames (not drawn), back to its own line and pace
    if (st.frame - (a.f854 == null ? -1e9 : a.f854) > 13) { a.w854 = 0; a.q854 = 1; }
    var k = a.k854 == null ? 1 : a.k854, q = a.q854 == null ? 1 : a.q854; k += (q - k) * Math.min(1, dt * (q < k ? 5 : 2)); if (k > 0.999) k = 1; a.k854 = k;
    var aw = a.av854 || 0, dw = ((a.w854 || 0) - aw) * Math.min(1, dt * 4), lim = C.WAY.LAT_V * dt; a.av854 = aw + (dw > lim ? lim : dw < -lim ? -lim : dw);
    if (q < 0.2 && k < 0.2) { a.wait854 = (a.wait854 || 0) + dt; if (a.wait854 > C.WAY.WAIT) { a.d = -a.d; a.wait854 = 0; a.q854 = 1; W854.turns++; } } else a.wait854 = 0;   // a stand-off: it turns back
    if (k < 1) a.ph854 = ((a.ph854 || 0) + (k - 1) * a.rate * dt) % 6283.185307179586;   // the legs' beat slows with it (the shader's phase carried)
    return k;
  }
  function around854(x, z, r, fn) {   // 854's door for world-people.js: this module's people drawn within r m of a point this frame (their own line, their pace), her excluded
    var G = G854; if (!G || !G.n || !C.WAY.ON) return 0; var cs = C.WAY.CELL, i0 = Math.floor((x - r) / cs), i1 = Math.floor((x + r) / cs), j0 = Math.floor((z - r) / cs), j1 = Math.floor((z + r) / cs), n = 0;
    for (var ci = i0; ci <= i1; ci++) for (var cj = j0; cj <= j1; cj++) for (var k = G.head[hash854(ci, cj)]; k >= 0; k = G.next[k]) { if (G.mv[k] > 1) continue; var dx = G.x[k] - x, dz = G.z[k] - z; if (dx * dx + dz * dz > r * r) continue; fn(G.x[k], G.z[k], G.vx[k], G.vz[k], G.mv[k], G.y[k]); n++; }
    return n;
  }
  /* 859 THEIR LIGHT ON THE ROAD. At night every car, bus and streetcar lays a soft warm pool on the road ahead of it, and a red one behind that brightens as it brakes: from 60 m up she sees them move along the street, from
     400 m a street is a string of white and red. It lies on the road as the road lies there: the ground is asked at three points (its nose, and both corners of the far end), near ones every sixth frame, far ones every
     eighteenth, in turn. */
  function beam859(im, i, b, p, yaw, nose, lift, road, near, what) {   // what: 1 ahead, 2 behind, 3 both; lift how far over the ground p is, road how far the road is. Returns how many of im's it has now
    var K = C.BEAM, sn = Math.sin(yaw), cs = Math.cos(yaw), L = K.LONG, W = K.WIDE, g = p.y - lift, f = b.fade, far = 1 + K.FAR * Math.min(1, Math.max(0, (b.dist - K.FROM) / 260)), x, z, l, w, A = im.instanceMatrix.array, Q = im.geometry.attributes.iC1790.array;
    if (what & 1) { x = p.x + sn * nose * f; z = p.z + cs * nose * f;
      if (st.frame - b.bF9 > 4 || (b.id + b.n9) % 6 === 0) { var H = X.TR.st.H, ex = x + sn * L, ez = z + cs * L, y0 = Math.max(0, H(x, z)), yr = Math.max(0, H(ex + cs * W, ez - sn * W)), yl = Math.max(0, H(ex - cs * W, ez + sn * W)); b.bh9 = y0 - g; b.bs9 = (yr + yl) / 2 - y0; b.bt9 = (yr - yl) / 2; }
      b.bF9 = st.frame; slab9(A, i * 16, x, g + b.bh9 + road + K.UP, z, cs * W, b.bt9, -sn * W, sn * L, b.bs9, cs * L); Q[3 * i] = Math.min(1, K.K * far) * f; Q[3 * i + 1] = 0; i++; }
    if (what & 2) { l = K.BACK[0]; w = K.BACK[1]; slab9(A, i * 16, p.x - sn * nose * f, g - b.bh9 + road + K.UP, p.z - cs * nose * f, cs * w, b.bt9 * w / W, -sn * w, -sn * l, -b.bs9 * l / L, -cs * l); Q[3 * i] = Math.min(1, (K.RED[0] + (K.RED[1] - K.RED[0]) * b.brk9) * far) * f; Q[3 * i + 1] = 1; i++; }
    return i; }
  function slab9(A, o, x, y, z, ax, ay, az, lx, ly, lz) { A[o] = ax; A[o + 1] = ay; A[o + 2] = az; A[o + 3] = 0; A[o + 4] = 0; A[o + 5] = 1; A[o + 6] = 0; A[o + 7] = 0; A[o + 8] = lx; A[o + 9] = ly; A[o + 10] = lz; A[o + 11] = 0; A[o + 12] = x; A[o + 13] = y; A[o + 14] = z; A[o + 15] = 1; }
  function brake9(b, dt) { var on = b.v < 0.4 || b.pv9 - b.v > 0.4 * dt ? 1 : 0; b.pv9 = b.v; b.brk9 += (on - b.brk9) * Math.min(1, dt * 7); }   // slowing, or standing: its red lights are up
  function some9(a, n) { if (a.updateRange) a.updateRange.count = n; a.needsUpdate = true; }   // only what is drawn goes to the card
  var KEPT9 = ['personN', 'personF', 'car', 'carF', 'bus'], V9 = { K: null, B: null, R: 0, G: 0.32, M: null, foot: false, dt8: 0, all: true, nd: 0, nb: 0 };   /* 859: the meshes that keep what was written, and this draw's own facts for man9 and car9: the city's lifts, the lights' mesh and reach, is she on foot, is everyone written, dogs and lights so far */
  function man9(b, mk, i) {   // one of the street's people, at its place in the buffer (and its dog at the dog's)
    var V = V9, K9 = V.K, near = mk === 'personN', im2 = V.M[mk], dt9 = Math.min(0.4, Math.max(0, st.t - b.tp9)), p, g, gp, off; b.tp9 = st.t; b.mk9 = mk; b.sl9 = i;   /* dt9: the street's own clock since it was last placed */
    if (b.P) { if (near) step808(b, V.foot, V.dt8); off = b.off + (b.av808 || 0) + (b.av854 || 0); p = placeOn(b, b.s, off, 0.04); if (K9) { var g9 = glide859(b, p, dt9, C.FOOT.GLIDE); tread859(K9, b, p, b.s, off, b, near, dt9, g9); if (near) face859(b, p.yaw, dt9); else b.yaw = p.yaw; } else b.yaw = p.yaw; }
    else { toLocal(b.T, b.mx, b.mz, Q2); p = PO9; p.x = Q2[0]; p.y = (b.gy || 0) + b.up9 + 0.02; p.z = Q2[1]; b.yaw = yawOf(b.T, Math.sin(b.yaw0), Math.cos(b.yaw0)); if (b.mode === 1 && b.scared) b.yaw += Math.PI; }
    at859(b, p); if (b.fade <= 0.001 && b.fadeTo === 1) b.fade = 0.001; put(im2, i, p.x, p.y, p.z, b.yaw, Math.min(1, b.fade * 3) * (b.size || 1) * (near ? C.SCALE.person : C.SCALE.personFar));
    beat9(im2, i, b.ph + (b.ph854 || 0), b.k854 < 1 ? b.gait * Math.min(1, b.k854 * 1.6) : b.gait, b.rate, b.mode); if (V.all) wear9(im2, i, b.c1, b.c2, b.c3, b.c4);   /* 854: slowing, its steps shorten and their beat slows with it */
    if (!(g = b.dog)) return; if (V.all) g.sl9 = V.nd < V.M.dog.userData.cap && b.dist < C.P_NEAR * 1.6 ? V.nd++ : -1; if (g.sl9 < 0) return; off = b.off + (b.off > 0 ? -0.55 : 0.55) + (b.av854 || 0); gp = placeOn(b, b.s - b.d * 1.4, off, 0.02);
    if (K9) { gp.x += b.jx9; gp.z += b.jz9; tread859(K9, g, gp, b.s - b.d * 1.4, off, b, false, dt9, false); face859(g, gp.yaw, dt9); } else g.yaw = gp.yaw; at859(g, gp); g.mx = b.mx; g.mz = b.mz;
    put(V.M.dog, g.sl9, gp.x, gp.y, gp.z, gp.yaw, g.dead ? 0.001 : (g.size || 1) * Math.min(1, b.fade * 3)); attr(V.M.dog, g.sl9, (b.ph + (b.ph854 || 0)) * 1.3, 0.7, b.rate * 1.5, 0, g.c1, g.c1, g.c1); }
  function car9(b, mk, i) {   // a car or a bus at its place in the buffer, and its light on the road at its own
    var V = V9, K9 = V.K, B9 = V.B, R9 = V.R, im2 = V.M[mk], dt9 = Math.min(0.4, Math.max(0, st.t - b.tp9)), p = placeOn(b, b.s, b.lane * b.d + (b.sw859 || 0), K9 ? K9.LIFT_A : 0.32); b.tp9 = st.t; b.mk9 = mk; b.sl9 = i;
    if (K9) { glide859(b, p, dt9, Math.max(3, b.v * 0.7)); if (mk === 'carF') b.yaw = p.yaw; else face859(b, p.yaw + (b.yw859 || 0), dt9); } else b.yaw = p.yaw + (b.yw859 || 0);
    at859(b, p); put(im2, i, p.x, p.y, p.z, b.yaw, Math.max(0.001, b.fade)); if (V.all) { attr(im2, i, 0, 0, 0, 1, b.c1, b.c2, b.c3); b.bm9 = -1; }
    if (B9 && b.dist < R9) { brake9(b, dt9); if (V.all) { b.bm9 = V.nb; V.nb += 2; } if (b.bm9 >= 0) beam859(B9, b.bm9, b, p, b.yaw, mk === 'bus' ? 6.1 : mk === 'car' ? 2.25 : 2.32, V.G, V.G, mk !== 'carF', 3); } }
  function at859(b, p) { b.lx = p.x; b.ly = p.y; b.lz = p.z; b.dF = st.lv9; }   // 859: where it stands, and the list it was drawn from (near() gives out those of the last list drawn and nobody else: one not drawn yet, or over the cap, has an old place or the frame's own corner)
  function place() {
    if (!st.inited || !st.enabled) return; var t0 = performance.now(); st.placed = st.lv9;   /* 859: the list that was drawn last */
    try {
      var T = X.TR, U = st.U, M = st.mesh, Ls = st.lists, k; if (st.mode !== 'travel' || !T.on || !T.u) { for (k in M) { M[k].count = 0; M[k].visible = false; } return; }
      if (T.f && T.f !== st.f) { st.f = T.f; st.ep++; }   /* 859: the world shifted under her AFTER this frame's tick (a recentre, every 10 km): the anchors are made again before anyone is placed. They were placed in the old frame, 10 km off, so everyone blinked out for that one frame */
      U.eye.value.copy(T.u.uEye.value); U.invK.value = T.u.uInvK.value; U.t.value = st.t; U.glow.value = st.night;
      var n = {}, i, a, w, im; for (k in M) n[k] = 0;
      /* people and cars. 859: everyone when there is a new list, the world has shifted or dusk has fallen, else only those whose turn it was in this frame, each in the place in its buffer the list gave it */
      var V = V9, tn808 = performance.now(), K9 = C.FOOT.ON ? city859() : null, G9 = K9 && K9.LIFT_A || 0.32, R9 = C.BEAM.R[step859()], l9, L9; V.foot = foot808Now(); V.dt8 = Math.min(0.1, (tn808 - (st.pl808 || tn808)) / 1000); st.pl808 = tn808;
      var B9 = C.BEAM.ON && st.night > 0.01 ? M.beam : null, all9 = st.lv9 !== st.pv9 || st.ep !== st.pe9 || B9 !== V.B || R9 !== V.R || K9 !== V.K || st.frame - st.pf9 > 1;   /* 859: B9, their light on the road */
      V.K = K9; V.B = B9; V.R = R9; V.G = G9; V.M = M; V.all = all9; st.pv9 = st.lv9; st.pe9 = st.ep;
      if (all9) { V.nd = V.nb = 0; for (k = 0; k < 5; k++) for (L9 = Ls[KEPT9[k]], i = 0; i < L9.length; i++) if (k < 2) man9(L9[i], KEPT9[k], i); else car9(L9[i], KEPT9[k], i); }
      else if (st.frame !== st.pf9) for (l9 = 0; l9 < 5; l9++) for (L9 = TURN9[l9][st.frame % (l9 + 1)], i = 0; i < L9.length; i++) { a = L9[i]; if (a.q9 === 1) man9(a, a.mk9, a.sl9); else if (a.q9 === 2) car9(a, a.mk9, a.sl9); }
      st.pf9 = st.frame; for (k = 0; k < 5; k++) n[KEPT9[k]] = Ls[KEPT9[k]].length; n.dog = V.nd; n.beam = V.nb;
      for (i = 0; i < Ls.prop.length; i++) { a = Ls.prop[i]; put(M.prop, n.prop, a.lx, a.ly, a.lz, a.yaw, 1); attr(M.prop, n.prop, 0, 0, 0, 1, W1, W1, W1); n.prop++; }
      /* 830: the golf carts (driving a course path, or parked) */
      for (i = 0; i < Ls.cart.length; i++) { a = Ls.cart[i]; var pc; if (a.P) { pc = placeOn(a, a.s, 0, 0.05); a.yaw = pc.yaw; } else { toLocal(a.T, a.mx, a.mz, Q2); pc = { x: Q2[0], y: (a.gy || 0) + 0.05, z: Q2[1] }; a.yaw = yawOf(a.T, Math.sin(a.yaw0), Math.cos(a.yaw0)); }
        at859(a, pc); put(M.cart, n.cart, pc.x, pc.y, pc.z, a.yaw, Math.max(0.001, a.fade) * 1.15); attr(M.cart, n.cart, 0, 0, 0, 1, a.c1, a.c2, a.c3); n.cart++; }
      /* streetcars and trains: their sections follow the line */
      ['tram', 'train'].forEach(function (mk) { var L = Ls[mk], im2 = M[mk]; for (var q = 0; q < L.length; q++) { var b = L[q], seg0 = b.seg;
        for (var c = 0; c < b.cars && n[mk] < im2.userData.cap; c++) { var s = b.s - b.d * c * (b.len + 0.6), sOk = s >= 0 && s <= b.P.len, p = placeOn(b, Math.max(0, Math.min(b.P.len, s)), b.lane, 0.3); if (c === 0) { at859(b, p); b.yaw = p.yaw; b.mx0 = b.mx; b.mz0 = b.mz; }
          put(im2, n[mk], p.x, p.y, p.z, p.yaw, sOk ? Math.max(0.001, b.fade) : 0.001); attr(im2, n[mk], 0, 0, 0, 1, b.c1, b.c2, b.c3); n[mk]++;
          if (B9 && mk === 'tram' && sOk && b.dist < R9 && (c === 0 || c === b.cars - 1)) { if (c === 0) { brake9(b, Math.min(0.25, Math.max(0, st.t - b.tp9))); b.tp9 = st.t; } n.beam = beam859(B9, n.beam, b, p, p.yaw, 7.08, 0.3, G9, b.dist < C.C_NEAR, (c === 0 ? 1 : 0) + (c === b.cars - 1 ? 2 : 0)); } }
        b.seg = seg0; if (b.mx0 != null) { b.mx = b.mx0; b.mz = b.mz0; } } });
      /* boats: on the rivers (agents) and the water loops */
      ['sail', 'motor'].forEach(function (mk) { var L = Ls[mk]; for (var q = 0; q < L.length; q++) { var b = L[q], p = placeOn(b, b.s, b.lane, 0.15); at859(b, p); b.yaw = p.yaw; put(M[mk], n[mk], p.x, p.y, p.z, p.yaw, Math.max(0.001, b.fade)); attr(M[mk], n[mk], 0, 0, 0, 1, b.c1, b.c2, b.c1); n[mk]++; } });
      for (i = 0; i < st.loops.length; i++) { var Lp = st.loops[i], mk = Lp.k, imL = M[mk]; if (n[mk] >= imL.userData.cap) continue; var ang = Lp.ph + Lp.w * st.t, lx = Lp.x + Math.cos(ang) * Lp.R, lz = Lp.z + Math.sin(ang) * Lp.R, hx = -Math.sin(ang) * Lp.w, hz = Math.cos(ang) * Lp.w;
        toLocal(Lp.T, lx, lz, Q2); var c1 = mk === 'ferry' ? FERRY[Lp.c < 0.5 ? 0 : 1] : SAILS[Math.floor(Lp.c * SAILS.length) % SAILS.length], c2 = mk === 'ferry' ? hex(0xc8261d) : HULLS[Math.floor(Lp.c * 7) % HULLS.length]; if (mk === 'motor') c1 = c2;
        put(imL, n[mk], Q2[0], (Lp.gy || 0) + 0.2, Q2[1], yawOf(Lp.T, hx, hz), 1); attr(imL, n[mk], 0, 0, 0, 1, c1, mk === 'sail' ? hex(0xf4f4f2) : c2, c1); n[mk]++; }
      /* birds: pigeons on the ground or lifting, gulls wheeling, ducks drifting */
      var G = st.t;
      for (i = 0; i < st.flocks.length; i++) { var F = st.flocks[i]; if (F.dead) continue; var hF = F.T.her(), fdx = F.mx - hF[0], fdz = F.mz - hF[1], fd = Math.sqrt(fdx * fdx + fdz * fdz); if (all9) { F.sl9 = fd > (F.kind === 'gull' ? C.W_R : C.F_R) ? -1 : n[F.kind]; F.n9 = 0; } if (F.sl9 < 0) continue;   /* 859: who is in, and where in the buffer, is settled with each new list */
        if (!all9 && F.kind !== 'gull' && F.state !== 'up' && fd > 40 && (F.id + st.frame) & 3) { n[F.kind] = F.sl9 + F.n9; continue; }   /* 859: one that only pecks about, a street off: every fourth frame */
        var imF = M[F.kind], sc0 = C.SCALE[F.kind] || 1, gy0 = F.gy || 0;
        for (var bi = 0, nb9 = all9 ? F.b.length : F.n9; bi < nb9 && n[F.kind] < imF.userData.cap; bi++) { var B = F.b[bi], bx, by, bz, yaw, mode;
          if (F.kind === 'pigeon') { var u = F.state === 'up' ? G - F.t0 : 1e9; gy0 = (F.gy || 0) + B.gd + B.up;
            if (u < 1.6) { var e = u / 1.6; bx = F.mx + B.ox + Math.cos(B.out) * e * 9; bz = F.mz + B.oz + Math.sin(B.out) * e * 9; by = gy0 + e * e * B.ch * 0.8; yaw = Math.atan2(Math.cos(B.out), Math.sin(B.out)); mode = 4; }
            else if (u < B.air) { var a2 = B.ca + B.cw * (u - 1.6), e2 = Math.min(1, (u - 1.6) / 1.5), cxp = F.mx + B.ox + Math.cos(B.out) * 9, czp = F.mz + B.oz + Math.sin(B.out) * 9; bx = cxp + (F.mx - cxp) * e2 + Math.cos(a2) * B.cr * e2; bz = czp + (F.mz - czp) * e2 + Math.sin(a2) * B.cr * e2; by = gy0 + B.ch * (0.8 + 0.2 * e2) + Math.sin(u * 1.3 + B.ph) * 1.2; yaw = Math.atan2(-Math.sin(a2) * B.cw, Math.cos(a2) * B.cw); mode = Math.sin(u * 0.7 + B.ph) > 0.3 ? 5 : 4; }
            else if (u < B.air + 2.6) { var e3 = (u - B.air) / 2.6, a3 = B.ca + B.cw * (B.air - 1.6), sx = F.mx + Math.cos(a3) * B.cr, sz = F.mz + Math.sin(a3) * B.cr; bx = sx + (F.mx + B.ox - sx) * e3; bz = sz + (F.mz + B.oz - sz) * e3; by = gy0 + B.ch * (1 - e3) * (1 - e3); yaw = Math.atan2(F.mx + B.ox - sx, F.mz + B.oz - sz); mode = 4; }
            else { bx = F.mx + B.ox + Math.sin(G * 0.13 + B.ph) * 0.4; bz = F.mz + B.oz + Math.cos(G * 0.11 + B.ph) * 0.4; by = gy0 + 0.03; yaw = B.yaw + Math.sin(G * 0.3 + B.ph) * 0.8; mode = B.peck ? 6 : 7; }
            var mx3 = bx, mz3 = bz; toLocal(F.T, mx3, mz3, Q2); var yl = yawOf(F.T, Math.sin(yaw), Math.cos(yaw));
            put(imF, n.pigeon, Q2[0], by, Q2[1], yl, sc0); attr(imF, n.pigeon, B.ph, 0, mode === 4 ? 16 : 5, mode, B.c1, B.c2, B.c1); n.pigeon++; }
          else if (F.kind === 'gull') { var v2 = F.state === 'veer' ? Math.min(1, (G - F.t0) / 2) * Math.max(0, 1 - (G - F.t0 - 6) / 3) : 0, ag = B.ca + B.cw * G * (1 + v2 * 0.6), rr = B.cr * (1 + v2 * 1.6);
            bx = F.mx + Math.cos(ag) * rr; bz = F.mz + Math.sin(ag) * rr; by = gy0 + B.ch + v2 * 18 + Math.sin(G * 0.4 + B.ph) * 2; toLocal(F.T, bx, bz, Q2);
            put(imF, n.gull, Q2[0], by, Q2[1], yawOf(F.T, -Math.sin(ag) * B.cw, Math.cos(ag) * B.cw), sc0); attr(imF, n.gull, B.ph, 0, v2 > 0.1 ? 14 : 6, Math.sin(G * 0.5 + B.ph) > 0 || v2 > 0.1 ? 4 : 5, W1, W1, W1); n.gull++; }
          else { bx = F.mx + B.ox + Math.sin(G * 0.05 + B.ph) * 2; bz = F.mz + B.oz + Math.cos(G * 0.04 + B.ph) * 2; toLocal(F.T, bx, bz, Q2); put(imF, n.duck, Q2[0], gy0 + 0.25, Q2[1], B.yaw + G * 0.03, sc0); attr(imF, n.duck, 0, 0, 0, 1, B.c1, B.c2, B.c1); n.duck++; } } if (all9) F.n9 = n[F.kind] - F.sl9; }
      n.lamp = draw859(M.lamp);   /* 859 */
      if (n.beam) { some9(M.beam.instanceMatrix, n.beam * 16); some9(M.beam.geometry.attributes.iC1790, n.beam * 3); }
      for (k in M) { im = M[k]; im.count = n[k]; im.visible = n[k] > 0; if (n[k] && k !== 'lamp' && k !== 'beam') { var ga = im.geometry.attributes, c9 = n[k]; some9(im.instanceMatrix, c9 * 16); some9(ga.iA790, c9 * 4); if (all9 || KEPT9.indexOf(k) < 0) { some9(ga.iC1790, c9 * 3); some9(ga.iC2790, c9 * 3); some9(ga.iC3790, c9 * 3); some9(ga.iC4790, c9 * 4); } } }
      st.drawnN = n;
    } catch (e) { fail('place', e); }
    st.placeMs = performance.now() - t0; if (st.placeMs > (st.placeMax || 0)) st.placeMax = st.placeMs;
  }
  /* 830, THE LOOP (row 829, "every system feeds the next"): she lands at a drive-thru window and is handed a few fries; carried home, they feed her chick
     (the page's own beak and feed: food 20, stamina +1). One a window an in-game day. */
  var TREAT830 = { id: 'fries830', emoji: '🍟', name: 'a few fries from the drive-thru window', gives: { sta: 1 }, food: 20, xp: 4 };
  function treat830() { var S = X.S; if (!S || !S.pos || (st.frame & 7)) return; var T = X.TR, gr = Math.max(0, T.st.H(S.pos.x, S.pos.z)); if (S.pos.y - gr > 5 || S.fruit) return;
    st.cells.forEach(function (c) { for (var i = 0; i < c.dts.length; i++) { var P = c.dts[i]; toLocal(P.T, P.win[0], P.win[1], Q2); if (Math.hypot(S.pos.x - Q2[0], S.pos.z - Q2[1]) > 8) continue;
      var day = Math.floor(S.dawns || 0), key = P.T.key + '/' + Math.round(P.win[0]) + ',' + Math.round(P.win[1]); st.treats = st.treats || {}; if (st.treats[key] === day) continue;
      if (window.WFR_BEAK830 && WFR_BEAK830(TREAT830, P.name)) { st.treats[key] = day; st.treated = (st.treated || 0) + 1; st.lastTreat = { at: P.name, key: key }; } return; } }); }
  function fail(where, e) { st.fault = where + ': ' + (e && e.stack ? String(e.stack).split('\n').slice(0, 3).join(' | ') : e); st.enabled = false; for (var k in st.mesh) { st.mesh[k].count = 0; st.mesh[k].visible = false; } }   // a fault takes the life away, never the game

  /* ---------- the feed: world-features.js hands each tile it builds (z14 only: the streets near her) ---------- */
  function listen() {
    var F = window.WFR_FEATURES; if (st.hooked || !F || typeof F.onTile !== 'function') return; st.hooked = true;
    try { F.onTile(function (z, x, y, feed) { try { if (!st.enabled || z !== 14 || !feed) return; var key = z + '/' + x + '/' + y; if (st.tiles.has(key)) return; var T = new Tile(z, x, y, feed);   /* the same tile built again (a recentre): its life is in its own metres, kept as it is */ st.tiles.set(key, T); st.queue.push(T); } catch (e) { st.listenFault = String(e && e.message || e); } });
      if (typeof F.onDrop === 'function') F.onDrop(function (z, x, y) { try { dropTile(z + '/' + x + '/' + y); } catch (e) { st.listenFault = String(e && e.message || e); } }); } catch (e) { st.hookFault = String(e && e.message || e); }
  }
  function dropTile(key) { var T = st.tiles.get(key); if (!T) return; st.tiles.delete(key); var qi = st.queue.indexOf(T); if (qi >= 0) st.queue.splice(qi, 1); if (T.cells) T.cells.forEach(function (c) { if (c.active) sleep(c); }); for (var li = st.lit.length - 1; li >= 0; li--) if (st.lit[li].T === T) { st.lit.splice(li, 1); st.litNew = true; }   /* 859: its posts go with it */
    for (var i = 0; i < st.agents.length; i++) { var a = st.agents[i]; if (a.T === T || (a.P && a.P.T === T)) a.dead = true; } st.flocks.forEach(function (F) { if (F.T === T) F.dead = true; }); }

  function beams859(THREE) {   /* 859: the pools' mesh. Blending is the card's, not the program's: the same program, and by day, or with nothing lit, no draw at all. In the opaque list with its own blending (as world-sky756.js's clouds), for the
     travel pass clears the depth before the see-through list is drawn; the colour is added, the paint under it dimmed by OVER of it, the picture's alpha left alone. Its offset is a little more than the roads' own (-3, -6: world-features.js), which draws them nearer than they lie. One empty instance of it is drawn in the first sixty frames, so her phone builds it at load and not at dusk */
    var m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
    m.name = 'life790:beam'; m.onBeforeCompile = OBC; m.customProgramCacheKey = st.mat.customProgramCacheKey; var Cp = C.CAP, im = meshOf('beam', beamBody(), 2 * (Cp.car + Cp.carF + Cp.bus) + Cp.tram); im.material = m; im.renderOrder = -9.345; delete st.lists.beam;
    var k = meshOf('keepB', beamBody(), 1), n = 0; k.material = m; k.renderOrder = -9.345; delete st.mesh.keepB; delete st.lists.keepB; k.count = 1; k.visible = true; k.layers.set(0); k.setMatrixAt(0, new THREE.Matrix4().makeScale(0, 0, 0)); k.onAfterRender = function () { if (++n > 60) k.visible = false; }; }
  function init(ctx) {
    if (st.inited) return true; X = ctx || {};
    try {
      if (!X.THREE || !X.scene || !window.WFR_WORLD) { st.fault = 'init: no THREE, scene or WFR_WORLD'; return false; }
      if (X.classic && X.classic()) { st.why = 'classic'; st.fault = 'classic look: life790 is Standard only (board 645)'; return false; }
      var THREE = X.THREE; st.U = { eye: { value: new THREE.Vector3() }, invK: { value: 1 }, t: { value: 0 }, glow: { value: 0 } };
      st.mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); st.mat.name = 'life790'; st.mat.onBeforeCompile = OBC; st.mat.customProgramCacheKey = function () { return 'life790'; };
      st.root = new THREE.Group(); st.root.name = 'life790'; st.root.matrixAutoUpdate = false;
      var Cp = C.CAP; meshOf('personN', personBody(), Cp.personN); meshOf('personF', personFar(), Cp.personF); meshOf('prop', guitarBody(), Cp.prop); meshOf('dog', dogBody(), Cp.dog); meshOf('car', carBody(), Cp.car); meshOf('carF', carFar(), Cp.carF); meshOf('bus', busBody(), Cp.bus);
      meshOf('tram', tramBody(), Cp.tram); meshOf('train', trainBody(), Cp.train); meshOf('sail', sailBody(), Cp.sail); meshOf('motor', motorBody(), Cp.motor); meshOf('ferry', ferryBody(), Cp.ferry); meshOf('pigeon', pigeonBody(), Cp.pigeon); meshOf('gull', gullBody(), Cp.gull); meshOf('duck', duckBody(), Cp.duck); meshOf('cart', cartBody(), Cp.cart); meshOf('lamp', lampBody(), C.LAMP.CAP[0] + 16); delete st.lists.lamp;   /* 859: its own list (st.lit), 16 more for the ones sinking away */
      var kb = new Body(); kb.tri([0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]); var keeper = meshOf('keep', kb, 1); delete st.mesh.keep; delete st.lists.keep; keeper.count = 1; keeper.visible = true; keeper.layers.set(0); keeper.setMatrixAt(0, new THREE.Matrix4().makeScale(0, 0, 0));   // one empty instance: the program compiles at load, never in flight
      beams859(THREE); X.scene.add(st.root); st.root.updateMatrixWorld(true);
      var prev = X.scene.onBeforeRender; X.scene.onBeforeRender = function () { if (typeof prev === 'function') prev.apply(this, arguments); eye859(arguments[2]); place(); };
      listen(); st.inited = true; return true;
    } catch (e) { st.fault = 'init: ' + (e && e.message || e); return false; }
  }
  function tick(dt) {
    if (!st.inited || !st.enabled) return; var t0 = performance.now(); dt = Math.min(0.1, dt || 0);
    try {
      st.t += dt; st.frame++; if (!st.hooked) listen(); var T = X.TR, on = !!(T && T.on && T.f && T.st && X.S && X.S.pos); st.mode = on ? 'travel' : 'off';
      if (!on) { st.acc = 0; } else {
        if (T.f !== st.f) { st.f = T.f; st.ep++; }
        st.hour = hourOf((window.WFR_HIGH809 && WFR_HIGH809.clockHere ? WFR_HIGH809.clockHere() : X.S.clock));   /* 809: the people keep the hour of where they are (her local sky) */ st.night = nightOf(st.hour);
        var ti = performance.now(), until = ti + C.INGEST_MS; while (st.queue.length && performance.now() < until) { if (ingest(st.queue[0], until)) { st.queue.shift(); st.acc = 0; } } var im = performance.now() - ti; st.ingestMs += im; if (im > st.ingestMax) st.ingestMax = im;
        look859(dt);   /* 859 */
        st.acc -= dt; if (st.acc <= 0) { st.acc = C.REFRESH; var tr = performance.now(); st.nRef = (st.nRef || 0) + 1; refresh(); tr = performance.now() - tr; if (tr > st.refMax) st.refMax = tr; }
        else if (st.half9) { tr = performance.now(); if (st.half9 === 1) second9(); else { st.half9 = 0; lists(); } tr = performance.now() - tr; if (tr > st.refMax) st.refMax = tr; } else if (st.wake9.length) wake859();   /* 859 */
        for (var l9 = 0, i, a, L9, q9; l9 < 5; l9++) for (L9 = TURN9[l9][st.frame % (l9 + 1)], i = 0; i < L9.length; i++) { a = L9[i]; if (a.dead || (!a.P && a.fade === a.fadeTo && !a.scared && a.k !== 'dog')) continue;   /* 859: those whose turn it is; who only sits there has nothing to do */
          q9 = st.t - a.ts9; a.ts9 = st.t; a.n9++; stepAgent(a, q9 > 0.4 ? 0.4 : q9); }
        see854();   /* 854: who gives way to whom, from where everyone was drawn last frame */
        stepFlocks(dt);
        treat830();
      }
    } catch (e) { fail('tick', e); }
    var ms = performance.now() - t0 + st.placeMs; st.placeMs = 0; st.ms.push(ms); if (st.ms.length > 600) st.ms.shift(); if (ms > st.msMax) st.msMax = ms;
  }

  /* ---------- part C's doors (handles), and the bench's reads (guards only) ---------- */
  function near(x, z, r, kinds, all) {   // every living thing drawn within r m of a frame point (agents and flocks), nearest first; all: those not drawn too (the bench's)
    var out = [], r2 = r * r, i, A9 = all ? st.agents : about9(x, z, r);   /* 859: interact790.js asks it every frame for what is at her wing */
    for (i = 0; i < A9.length; i++) { var a = A9[i]; if (a.dead || (!all && a.dF !== st.placed) || (kinds && kinds.indexOf(a.what) < 0 && kinds.indexOf(a.k) < 0)) continue; var dx = a.lx - x, dz = a.lz - z; if (dx * dx + dz * dz <= r2) out.push({ d: Math.sqrt(dx * dx + dz * dz), h: a }); }
    for (i = 0; i < st.flocks.length; i++) { var F = st.flocks[i]; if (F.dead || (kinds && kinds.indexOf(F.kind) < 0 && kinds.indexOf(F.what) < 0)) continue; var w = flockWhere(F), ex = w.x - x, ez = w.z - z; if (ex * ex + ez * ez <= r2) out.push({ d: Math.sqrt(ex * ex + ez * ez), h: fHandle(F) }); }
    return out.sort(function (p, q) { return p.d - q.d; }).map(function (o) { return o.h; });
  }
  function fHandle(F) { return { id: F.id, kind: F.kind, what: F.what, n: F.n, rideable: false, where: function () { return flockWhere(F); }, startle: function (x, z) { var A = F.T.anchor(), dx = x - A.ox, dz = z - A.oz; return scatter(F, (A.d * dx - A.b * dz) / A.det, (-A.c * dx + A.a * dz) / A.det); }, seat: function () { return null; }, state: function () { return F.state; } }; }
  function get(id) { var o = st.byId.get(id); if (!o) return null; return o instanceof Agent ? o : fHandle(o); }
  function peek() {
    var byK = {}, i; for (i = 0; i < st.agents.length; i++) { var a = st.agents[i]; if (!a.dead) byK[a.k] = (byK[a.k] || 0) + 1; } var fl = {}; st.flocks.forEach(function (F) { if (!F.dead) { fl[F.kind] = (fl[F.kind] || 0) + 1; fl[F.kind + 'Birds'] = (fl[F.kind + 'Birds'] || 0) + F.n; } });
    var draws = 0, tris = 0, n = {}; for (var k in st.mesh) { var im = st.mesh[k]; n[k] = im.count; if (im.count && im.visible) { draws++; tris += im.count * im.userData.tris; } }
    var ms = st.ms.slice().sort(function (p, q) { return p - q; }), q = function (p) { return ms.length ? +ms[Math.min(ms.length - 1, Math.floor(ms.length * p))].toFixed(3) : null; };
    var lu = {}, cellsN = 0; st.cells.forEach(function (c) { cellsN++; lu[c.lu] = (lu[c.lu] || 0) + 1; }); var paths = { tram: 0, train: 0, road: 0, path: 0, river: 0 }, wat = { polys: 0, big: 0, cls: {}, loops: 0, gulls: 0, ducks: 0 }; st.tiles.forEach(function (T) { T.paths.forEach(function (P) { paths[P.kind] = (paths[P.kind] || 0) + 1; }); T.water.forEach(function (w) { wat.polys++; if (w.area >= 60000) wat.big++; wat.cls[w.cls] = (wat.cls[w.cls] || 0) + 1; }); (T.cells || []).forEach(function (c) { wat.loops += c.loops.length; wat.gulls += c.gulls.length; wat.ducks += c.ducks.length; }); });
    return { inited: st.inited, enabled: st.enabled, fault: st.fault, why: st.why, mode: st.mode, t: +st.t.toFixed(2), hour: +st.hour.toFixed(2), night: +st.night.toFixed(2), tiles: st.tiles.size, tilesIn: st.tilesIn, queue: st.queue.length, cells: cellsN, lu: lu, paths: paths,
      agents: st.agents.length, byKind: byK, water: wat, flocks: fl, loops: st.loops.length, n: n, draws: draws, tris: Math.round(tris), caps: C.CAP, scatters: st.scatters, gullVeers: st.gullVeers, lastScatter: st.lastScatter, agl: st.agl != null ? +st.agl.toFixed(1) : null,
      ms: { n: ms.length, mean: ms.length ? +(ms.reduce(function (s, v) { return s + v; }, 0) / ms.length).toFixed(4) : null, med: q(0.5), p95: q(0.95), max: +st.msMax.toFixed(3) }, ingest: { ms: +st.ingestMs.toFixed(1), max: +st.ingestMax.toFixed(2) }, refMax: +(st.refMax || 0).toFixed(2), nRef: st.nRef || 0, filled: st.filled, nActive: st.cells.size, frame: st.frame, placeMax: +(st.placeMax || 0).toFixed(2), programs: X && X.renderer ? X.renderer.info.programs.filter(function (p) { return /life790/.test(p.cacheKey || ''); }).length : null, listenFault: st.listenFault, hookFault: st.hookFault, way854: { on: C.WAY.ON, decides: W854.decides, far: W854.far, steps: W854.steps, slows: W854.slows, waits: W854.waits, turns: W854.turns, n: W854.n, her: W854.her, p724: W854.p724, stops: W854.stops, ms: +W854.ms.toFixed(1) },
      g830: (function () { var g = { courses: 0, greens: 0, dts: 0, golfCells: 0, regions: {} }; st.tiles.forEach(function (T) { g.courses += T.golf.length; g.greens += T.greens.length; g.dts += T.dts.length; if (T.reg) g.regions[T.reg] = (g.regions[T.reg] || 0) + 1; (T.cells || []).forEach(function (c) { if (c.golfPts.length) g.golfCells++; }); }); g.treated = st.treated || 0; g.lastTreat = st.lastTreat || null; return g; })() }; }
  function drawn(kind) {   // what SHIPS: read back from the instance buffers, with each point's lat/lon
    var out = [], f = st.f; for (var k in st.mesh) { if (kind && k !== kind) continue; var im = st.mesh[k], A = im.instanceMatrix.array; if (!im.visible) continue; for (var i = 0; i < im.count; i++) { var o = i * 16, x = A[o + 12], z = A[o + 14], ll = f ? WFR_WORLD.toLatLon(f, x, z) : null; var ga = im.geometry.attributes; out.push({ k: k, x: x, y: A[o + 13], z: z, s: Math.hypot(A[o], A[o + 1], A[o + 2]), lat: ll && ll.lat, lon: ll && ll.lon, mode: ga.iA790.array[i * 4 + 3], wear: ga.iC4790.array[i * 4 + 3], head: [ga.iC4790.array[i * 4], ga.iC4790.array[i * 4 + 1], ga.iC4790.array[i * 4 + 2]], c1: [ga.iC1790.array[i * 3], ga.iC1790.array[i * 3 + 1], ga.iC1790.array[i * 3 + 2]], c2: [ga.iC2790.array[i * 3], ga.iC2790.array[i * 3 + 1], ga.iC2790.array[i * 3 + 2]], c3: [ga.iC3790.array[i * 3], ga.iC3790.array[i * 3 + 1], ga.iC3790.array[i * 3 + 2]] }); } } return out; }
  function flocksNear(r) { var out = []; st.flocks.forEach(function (F) { if (F.dead) return; var h = F.T.her(), d = Math.hypot(F.mx - h[0], F.mz - h[1]); if (d <= r) { var w = flockWhere(F); out.push({ id: F.id, kind: F.kind, state: F.state, n: F.n, d: +d.toFixed(1), x: w.x, y: w.y, z: w.z, lat: w.lat, lon: w.lon }); } }); return out.sort(function (p, q) { return p.d - q.d; }); }
  function pathsNear(lat, lon, r, kind) { var out = []; st.tiles.forEach(function (T) { if (!T.ready) return; var q = T.m(lat, lon, [0, 0]); T.paths.forEach(function (P) { if (kind && P.kind !== kind) return; for (var i = 0; i < P.cum.length; i++) { var dx = P.m[2 * i] - q[0], dz = P.m[2 * i + 1] - q[1]; if (dx * dx + dz * dz < r * r) { out.push({ id: P.id, kind: P.kind, cls: P.cls, len: Math.round(P.len), dirOnly: P.dirOnly, stops: P.stops ? P.stops.length : 0 }); return; } } }); }); return out; }
  function onLine(lat, lon, kinds) {   // the bench's read: metres from a point to the nearest path of these kinds (the map's own line), with its class
    var best = null; st.tiles.forEach(function (T) { if (!T.ready) return; var q = T.m(lat, lon, [0, 0]); if (q[0] < T.x0 - 80 || q[0] > T.x1 + 80 || q[1] < T.z0 - 80 || q[1] > T.z1 + 80) return;
      T.paths.forEach(function (P) { if (kinds.indexOf(P.kind) < 0) return; for (var k = 0; k + 1 < P.cum.length; k++) { var x0 = P.m[2 * k], z0 = P.m[2 * k + 1], ex = P.m[2 * k + 2] - x0, ez = P.m[2 * k + 3] - z0, l2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((q[0] - x0) * ex + (q[1] - z0) * ez) / l2)), dx = x0 + ex * t - q[0], dz = z0 + ez * t - q[1], d = Math.sqrt(dx * dx + dz * dz);
        if (!best || d < best.d) best = { d: +d.toFixed(2), kind: P.kind, cls: P.cls, sub: P.sub || null, w: P.w }; } }); });
    return best; }
  /* 859: the round map's one door (hud795.js, its streets), read only: the tiles in memory, how many were ever made ready, which frame their anchors speak of. null: nothing to draw (life
     off, not out in the world, no tile). late: the frame moved after this module's tick (a recentre, every 10 km), so until the next tick every anchor still speaks of the old frame and
     nobody may place a street by it. One object, reused: the map asks 30 times a second. */
  var D859 = { tiles: st.tiles, made: 0, ep: 0, late: false };
  function map859() { var T = X && X.TR; if (!st.inited || !st.enabled || !T || !T.on || !T.f || !st.f || !st.tiles.size) return null; D859.made = st.tilesIn; D859.ep = st.ep; D859.late = T.f !== st.f; return D859; }
  function lamps859() {   // 859, a guard's read: the posts drawn now, in the buffers' own order (drawn('lamp')), each with the way it speaks to and where a nose waits; and what the cars did for her
    var out = [], nodes = 0, posts = 0, i; st.tiles.forEach(function (T) { nodes += T.nLit || 0; posts += T.lamps.length; });
    for (i = 0; i < st.lit.length; i++) { var m = st.lit[i], p = pathAt(m.P, m.js - m.jd * m.wait, null), A = m.T.anchor(), q = [0, 0], w = [0, 0], at = [0, 0]; toLocal(m.T, p.x, p.z, w); p = pathAt(m.P, m.js, null); toLocal(m.T, p.x, p.z, at); toLocal(m.T, m.mx, m.mz, q); out.push({ tile: m.T.key, path: m.P.id, kind: m.P.kind, cls: m.P.cls, js: m.js, d: m.jd, half: half859(m.P), x: q[0], z: q[1], y: m.y, hx: A.a * m.hx + A.b * m.hz, hz: A.c * m.hx + A.d * m.hz, line: w, at: at, s: m.s, f: m.f, rule: light859(m.ph, m.ax, st.t) }); }
    return { step: step859(), nodes: nodes, posts: posts, list: out, cars: W859, her: H859 }; }
  function tramLines() { var n = 0, sub = 0, len = 0; st.tiles.forEach(function (T) { T.paths.forEach(function (P) { if (P.kind === 'tram') { n++; len += P.len; if (P.sub === 'tram' || P.sub === 'light_rail') sub++; } }); }); return { n: n, fromMap: sub, km: +(len / 1000).toFixed(2) }; }
  return { C: C, init: init, tick: tick, peek: peek, drawn: drawn, outfit830: function (reg, r) { var a = {}; outfit830(reg, r, a); a.skin = hex(pick(r, SKIN830[REGSKIN[reg]] || SKIN.all)); return a; }, dts830: function () { var o = []; st.tiles.forEach(function (T) { T.dts.forEach(function (P) { var w = T.ll(P.win[0], P.win[1]); o.push({ name: P.name, tile: T.key, win: [w.lat, w.lon], len: Math.round(P.len), stops: Array.from(P.stops).map(function (v) { return +v.toFixed(1); }) }); }); }); return o; }, near: near, laid859: pave859, clear859: clear859, solid808: solid808, lensOut808: lensOut808, around854: around854, keepsLeft: function (lat, lon) { return inBoxes(LEFT, lat, lon); }, reset854: function () { for (var k in W854) W854[k] = 0; }, get: get, flocksNear: flocksNear, pathsNear: pathsNear, onLine: onLine, map859: map859, lamps859: lamps859, tramLines: tramLines, hourOf: hourOf, clock859: function (h, lu) { return [peopleK(h, lu), carK(h, lu)]; }, resetMs: function () { st.ms = []; st.msMax = 0; st.ingestMax = 0; st.refMax = 0; st.placeMax = 0; },
    set enabled(v) { st.enabled = !!v; if (!v) for (var k in st.mesh) { st.mesh[k].count = 0; st.mesh[k].visible = false; } }, get enabled() { return st.enabled; } };
})();
