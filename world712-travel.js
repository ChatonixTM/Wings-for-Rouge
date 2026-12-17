/* world712-travel.js - BOARD 712 S4b-1, FLY ANYWHERE (Marth, Oct 28 2026: "Not just Jamaica, the whole world. I want you to port the whole damn world into
   the game today"; Oct 29: "only dunns river?? lol we need every part of the world made. falls included, high altitude, andcient places, modenr ubranistic
   places them all"; "don’t cut any corners"; "make sure it looks AND works at LEAST as as good as GTA: San Andreas"). Plan: PLAN_712_S4B_FLY_ANYWHERE
   (Itachi, Oct 28). Trunks, Oct 29 2026.
   What this file is: the LIBRARY of the travel zone. It never touches the game: the page's glue (tools/wiring/wire-712f-fly-anywhere.js) hands it THREE
   (r128), the scene and the tile sets, and calls it. Reused, not rewritten (MBAEEMP):
     - earth/tiles.js (Trunks, Oct 21; written for r186 modules): the quadtree, the parent drawn while a child loads, the skirts, the LRU, H() from the
       height field; ported to r128 and a classic script here, with three additions: many tile sets in ONE tree (the world z0-5, the Caribbean z5-8,
       Tahoe and Antigua z10-13), VIRTUAL children (a child with no file of its own is cut from its nearest real ancestor's heights, so the tree reaches
       Tahoe's z10 through z6-z9 that were never downloaded, and every pixel of a coarse tile is used), and a BUDGET (<= 64 drawn, 96 kept, 4 loads,
       1 mesh built a frame; refined where the error is largest first);
     - earth/terrarium.js (and world712-frame.js, which copies it): the tile maths, line for line (sampleField, childrenOf, the Mercator frame);
     - carib712's shrink-and-curve (wings-for-rouge.html CLIMB712_SHRINK): the far pass draws the ground shrunk toward the eye by K, bent by the
       Earth's curve (the same refraction radius, 7,432,843 m), its fog measured at TRUE distance; one shared material (one program);
     - the atlas palette (world712-mapview.js SEA / LAND, the classroom-atlas look Marth chose Oct 28) made 3D, with the island's meadow greens
       (tiles.js tint) at the low end, sand on the coasts and snow by latitude.
   Hooks for S5 (the streamed street layer, OpenFreeMap vector tiles; per-place landmark models): opts.layers, each { id, onTile(rec, api),
   onDrop(rec) }: a layer is told when a tile becomes drawable (with its bounds, frame, height sampler and the group to add to) and when it is
   dropped; nothing here knows what a layer draws. */
window.WFR_TRAVEL712 = (function () {
  'use strict';
  var W = window.WFR_WORLD, PX = 256, WORLD = 2 * Math.PI * 6378137;   var S853 = function (k, full) { return window.WFR_SAFE853 ? window.WFR_SAFE853.v(k, full) : full; };   /* 853b: the phone's Detail step (safe853.js); at Full every value below is today's, byte for byte */
  /* Every number DRAFT (plan section 3: the iPhone 12 budget, unmeasured on the phone). */
  var C = { ON: 2000, OFF: 1800, RECENTRE: 10000, TOP: 1800, TOP2: 20000, KNOTS: [[1800, 60], [6000, 600], [20000, 6000]], XP_V: 30,
    DRAWN: 64, KEPT: S853('terr.KEPT', 96), LOADS: 4, BUILDS: 1, GRID: 32, SPLIT: 1.25, VDEPTH: 3, FLOOR: 30, LAYER: 7, REFR: !W ? 7432843 : isFinite(W.curveR()) ? W.curveR() : 1e30, FAR_MIN: 60000, FAR_MAX: 800000, FAR_PAD: 150000,
    FLAT: 0.25, SEA_Z: 8, SKIRT_K: 4, FETCH_MS: 12000, FAR_NEAR: 8000, FAR_P: 0.5, DRAWN_DEEP: 44 };   /* W-TERRAIN (Nov 4): the LOD's error is the sheet's spacing scaled by the ground's own relief (never below FLAT of it); an all-sea tile stops at SEA_Z; skirts reach SKIRT_K coarser spacings of the edge's slope */

  /* ---------- the height sets the speed (plan section 2): S4a's x1-x4 below 1,800 m stays the page's; above it, log-even between the knots ---------- */
  function speedAt(y) {
    var K = C.KNOTS; if (y <= K[0][0]) return K[0][1]; if (y >= K[K.length - 1][0]) return K[K.length - 1][1];
    for (var i = 1; i < K.length; i++) if (y <= K[i][0]) { var a = K[i - 1], b = K[i], t = (y - a[0]) / (b[0] - a[0]); return a[1] * Math.pow(b[1] / a[1], t); }
    return K[K.length - 1][1];
  }
  function horizon(h) { return Math.sqrt(2 * C.REFR * Math.max(1, h)); }   // how far the curve lets an eye at h metres see the sea
  function farOf(h) { return Math.max(C.FAR_MIN, Math.min(C.FAR_MAX, horizon(h) + C.FAR_PAD)); }   // + 150 km: mountains past the sea's horizon still stand up over it

  /* ---------- terrarium.js, line for line ---------- */
  function keyOf(z, x, y) { return z + '/' + x + '/' + y; }
  function childrenOf(t) { var z = t.z + 1, x = t.x * 2, y = t.y * 2; return [{ z: z, x: x, y: y }, { z: z, x: x + 1, y: y }, { z: z, x: x, y: y + 1 }, { z: z, x: x + 1, y: y + 1 }]; }
  function fieldOf(rgba, channels) { var n = PX * PX, h = new Float32Array(n); for (var i = 0; i < n; i++) { var j = i * channels; h[i] = rgba[j] * 256 + rgba[j + 1] + rgba[j + 2] / 256 - 32768; } return h; }
  function sampleField(h, u, v) {   // bilinear over pixel centres, clamped at the edges; u east 0..1, v south 0..1
    var fx = Math.min(PX - 1, Math.max(0, u * PX - 0.5)), fy = Math.min(PX - 1, Math.max(0, v * PX - 0.5));
    var x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = Math.min(PX - 1, x0 + 1), y1 = Math.min(PX - 1, y0 + 1), tx = fx - x0, ty = fy - y0;
    var a = h[y0 * PX + x0], b = h[y0 * PX + x1], c = h[y1 * PX + x0], d = h[y1 * PX + x1];
    return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
  }
  function reliefOf(h, u0, v0, s) {   // W-TERRAIN: the lowest and highest pixel of a field under a window (u0, v0, side s), the sea at 0
    var a = Math.max(0, Math.floor(u0 * PX)), b = Math.min(PX, Math.ceil((u0 + s) * PX)), c = Math.max(0, Math.floor(v0 * PX)), d = Math.min(PX, Math.ceil((v0 + s) * PX)), lo = 1e9, hi = -1e9;
    for (var y = c; y < d; y++) for (var x = a, r = y * PX; x < b; x++) { var v = h[r + x]; if (v < lo) lo = v; if (v > hi) hi = v; }
    return [Math.max(0, lo), Math.max(0, hi)];
  }
  /* a tile's square in a frame, the antimeridian wrapped to the copy nearest the frame's origin: x0 its west edge, z0 its NORTH edge, size its side */
  function boundsOf(f, z, x, y) { return W.tileBox(f, z, x, y); }   // 725b: the door's (world712-frame.js mTileBox: these lines, moved in whole)

  /* ---------- the atlas made 3D (world712-mapview.js SEA / LAND; tiles.js's meadow at the low end; sand at the coast; snow by latitude) ---------- */
  var SEA = [[-8000, 2, 34, 66], [-5000, 3, 40, 78], [-3000, 3, 48, 90], [-1000, 4, 56, 100], [-200, 8, 90, 130], [-30, 30, 150, 175], [0, 120, 205, 220]];   // 737: the atlas's pale blue, once it stood whole over the ocean fill, flipped the sea from 4,64,113 to 121,184,224 at the gate (sea737 S2: 54 to 174): this ramp is measured to the sea just before the gate
  var LAND = [[0, 112, 168, 98], [150, 142, 186, 108], [400, 196, 206, 128], [800, 226, 206, 142], [1300, 214, 170, 112], [2000, 182, 130, 88], [3000, 150, 104, 78], [4000, 196, 184, 176], [4800, 244, 244, 244]];
  var MEADOW = [[0, 134, 178, 92], [60, 111, 162, 78], [250, 92, 140, 69]];   /* the island's G1 G2 G3 (0x86b25c 0x6fa24e 0x5c8c45): the lowlands wear her island's own greens */
  var SAND = [230, 214, 168], SNOW = [244, 246, 248], ROCK = [139, 134, 118], DRY = [206, 184, 132];
  function ramp(R, e, out) { if (e <= R[0][0]) { out[0] = R[0][1]; out[1] = R[0][2]; out[2] = R[0][3]; return out; }
    for (var k = 1; k < R.length; k++) if (e <= R[k][0]) { var a = R[k - 1], b = R[k], t = (e - a[0]) / (b[0] - a[0]); out[0] = a[1] + (b[1] - a[1]) * t; out[1] = a[2] + (b[2] - a[2]) * t; out[2] = a[3] + (b[3] - a[3]) * t; return out; }
    var L = R[R.length - 1]; out[0] = L[1]; out[1] = L[2]; out[2] = L[3]; return out; }
  function mix(o, c, t) { o[0] += (c[0] - o[0]) * t; o[1] += (c[1] - o[1]) * t; o[2] += (c[2] - o[2]) * t; }
  var cA = [0, 0, 0], cB = [0, 0, 0];
  function tint(h, slope, lat, out, k) {   // out: Float32 rgb 0..1 at k
    if (h <= 0) { ramp(SEA, h, cA); }
    else {
      ramp(LAND, h, cA); ramp(MEADOW, h, cB); mix(cA, cB, 1 - Math.min(1, h / 600));   // low land: her meadow, fading into the atlas by 600 m
      var al = Math.abs(lat), dry = Math.max(0, 1 - Math.abs(al - 24) / 9) * (1 - Math.min(1, h / 2500));   // the dry belts (Sahara, Arabia, Sonora, the Outback) near 24 degrees
      if (dry > 0) mix(cA, DRY, dry * 0.55);
      if (h < 8) mix(cA, SAND, 1 - h / 8);   // the coast's sand
      if (slope > 0.45) mix(cA, ROCK, Math.min(0.7, (slope - 0.45) / 0.8));
      var snowLine = al < 20 ? 4900 : al < 66 ? 4900 - (al - 20) * 100 : 300;   // DRAFT: the snow line falls with latitude (Kilimanjaro's top white, the Andes', the Rockies' lower, the Arctic's at the sea)
      if (h > snowLine - 300) mix(cA, SNOW, Math.min(1, (h - snowLine + 300) / 600) * (slope > 0.9 ? 0.5 : 1));
    }
    out[k] = cA[0] / 255; out[k + 1] = cA[1] / 255; out[k + 2] = cA[2] / 255;
  }
  /* 725b: latOfV moved into the door (W.tileRowLats) */

  /* ---------- the far pass's material: carib712's shrink toward the eye and the Earth's curve, at true-distance fog (ONE program for every tile) ---------- */
  /* 822: ZC the zoom whose data every colour reads (the last before the fine surveys start at z11); off in Classic (frozen, board 645): there the colour
     height is the vertex's own, exactly as before */
  /* 822 follow-up (the coordinator: "Kingston's Palisadoes spit turning green is wrong. It's a real sand spit she knows"): THE BEACH COMES BACK where it can
     never seam. A vertex may wear the low-land sand only (1) where its own height and the z10 data's agree within AGREE m (one height family: Jamaica, Cuba,
     the Bahamas are SRTM at every zoom; Miami's survey land, 0.5-2 m against SRTM's 8-17 m, does not agree, so it never wears sand, at any zoom), and (2) where
     the OPEN SEA is near: a pixel of the z8 data (ZS: every tile from z8 reads the same) at DEEP m or deeper within SEA m (the Dutch polders read -6 at z8,
     the Ganges delta's channels -3: they wore sand by height alone; Kingston's shallows reach the deep 2-3 km off the Palisadoes). A distance band from the
     z10 shore was tried first: it traced the z10 pixels' squares, and a z9 tile (which never reads z10) set it off at its edge */
  var C822 = { ZC: 10, AGREE: 2.5, ZS: 8, DEEP: -8, SEA: 3000, ON: !(function () { try { return localStorage.getItem('wfr.look') === 'classic'; } catch (e) { return false; } })() };
  /* 825 (Nov 14 2026; Marth, verbatim: "This is Maurice Gibbs?"): BISCAYNE BAY DREW AS GREEN LAND. Its heights are the sea (z9-z10 -2 to -3 m, the fine
     survey from z11 0 to -1 m), but the ground's colour is NASA's (Blue Marble: the photo layer and the drape), and a shallow bay's pixel there is sea-grass
     olive (44,46,6 to 56,64,23): green over blue, so 754's water test by colour (blue over green and red) calls it land, and it is too bright (luminance
     0.16-0.22) for 755b's dark-water rule (under 0.1-0.2); 755b then painted it grass. Height alone cannot judge (the Dutch polders, New Orleans and the
     Ganges delta lie at or under 0 too, and NASA's polder green is the bay's olive), and NASA's land cover map alone cannot either (MODIS, IGBP, z8: a
     500 m pixel; it calls the 500 m of bay beside the park 'urban'). So the two together: a vertex is WATER where its height says sea (0 or under) AND
     the land cover has water or wetland (17, 11) within a pixel of it (its 3 x 3); 'sea' is LOW m or under, or a face under SHALLOW m whose four grid
     neighbours are too (the fine survey's bay face reads 0.1-0.3 m in places; a beach at that height climbs to land beside it, so Miami Beach's strip,
     the Palisadoes and Negril keep their sand, and the fine tile's coast meets its coarse neighbour's): the coast is the height's (the fine survey's, from z11), the land
     cover only says the low ground is a bay and not a polder's middle (a polder's or New Orleans' edge within ~500 m of real water wears water; DRAFT).
     THE BAY'S FILLED FACE: the terrain flattens much of the bay to a plateau at exactly 2.0 m (z10 everywhere, z11 too, z12+ on its east half), and to z10
     the islands smear over the rest (2-10 m), so ground under HMAX m is water too deep inside the land cover's water: its pixel and all eight round it
     water (over SHALLOW m; at most SHALLOW m, its four nearest pixels). A coast's mixed pixel never is, so a beach, Kingston's Palisadoes (its airport's
     pixels are town) and Negril keep their sand, and the Venetian Islands (their pixels wetland and town) stand.
     One float a vertex (aW825), filled at the build and again when a land cover tile arrives (an attribute's bytes: nothing compiled or added);
     world-look755b.js takes it as the sea. Tiles under ZMIN keep the colour rules (far, and a z7 tile would ask for 4 x 4 land cover tiles). Off in Classic
     (frozen) and with the land cover switched off ('wfr.landclass' off). */
  var C825 = { ON: C822.ON, ZMIN: 8, WATER: 17, WET: 11, Z: 8, HMAX: 12, LOW: 0, SHALLOW: 0.35 };
  var GREY821 = [720, 360], G821 = { tex: null, frame: null };   /* 821 U2: the discovered mask's size (half a degree a byte, the whole world) and the one mask */
  function makeMaterial(THREE, u, tag) {
    if (!G821.tex) { var g821 = new THREE.DataTexture(new Uint8Array(GREY821[0] * GREY821[1]), GREY821[0], GREY821[1], THREE.LuminanceFormat, THREE.UnsignedByteType); g821.magFilter = g821.minFilter = THREE.LinearFilter; g821.generateMipmaps = false; g821.needsUpdate = true; G821.tex = { value: g821 }; G821.frame = { value: new THREE.Vector4(0, 0, 1, 0) }; }
    u.uGrey821 = G821.tex; u.uFrame821 = G821.frame;   /* 821 U2: undiscovered land is grey (0 colour, 255 grey; painted by arrive821.js, all colour until then); the frame (ox, oy or oz, k, disc) lets a ground point find its latitude and longitude */
    var m = new THREE.MeshLambertMaterial({ vertexColors: true }); if (!tag) m.extensions = { derivatives: true };   /* 805g: the ground's surf lines are measured in metres by screen derivatives (every ground material alike: one program) */ if (!u.uHole) u.uHole = { value: new THREE.Vector4(1, 1, -1, -1) }; if (!u.uPhoto) u.uPhoto = { value: null }; if (!u.uBarC) { u.uBarTex = { value: null }; u.uBarC = { value: new THREE.Vector4(0, 0, 1 / 224, 0) }; u.uBarHer = { value: new THREE.Vector4(0, 0, 1, 0) }; u.uBarUK = { value: 0 }; u.uBarNo = { value: new THREE.Vector4(0, 0, 1, 0) }; }   /* 859: the shade map's own numbers (world-bar761.js keeps them), for the streets to read; uBarNo: never any shade */   /* 723d: one rectangle of world metres (x0, z0, x1, z1) cut out of the far ground: the Dunn's patch draws there */
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uEye712t = u.uEye; sh.uniforms.uInvK712t = u.uInvK; sh.uniforms.uHole712t = u.uHole; var NL723 = String.fromCharCode(10);
      sh.uniforms.uGrey821 = u.uGrey821; sh.uniforms.uFrame821 = u.uFrame821; var W821 = window.WFR_WORLD || { R_EARTH: 6378137, R_MEAN: 6371008.8, ROT_LON: -77 };   /* 821 U2 */
      sh.fragmentShader = 'uniform sampler2D uGrey821; uniform vec4 uFrame821; varying float vH821;' + NL723 + sh.fragmentShader.replace('#include <emissivemap_fragment>', [
        '  if ( vH821 > -1.0 ) {',   /* the sea floor is never grey; land from the waterline up is (a beach tile whose heights are all under half a metre stayed in colour, a hard square: 821 follow-up 2); the water itself keeps its blue below */
        '    float la821, lo821;',
        '    if ( uFrame821.w > 0.5 ) { vec2 d821 = vW712t + uFrame821.xy; lo821 = degrees( atan( d821.x, d821.y ) ) + ' + W821.ROT_LON.toFixed(4) + '; la821 = 90.0 - degrees( length( d821 ) / ' + W821.R_MEAN.toFixed(1) + ' ); }',   /* his disc */
        '    else { float mx821 = vW712t.x / uFrame821.z + uFrame821.x, my821 = uFrame821.y - vW712t.y / uFrame821.z; lo821 = degrees( mx821 / ' + W821.R_EARTH.toFixed(1) + ' ); la821 = degrees( 2.0 * atan( exp( my821 / ' + W821.R_EARTH.toFixed(1) + ' ) ) - 1.5707963 ); }',   /* the globe's Mercator */
        '    float g821 = texture2D( uGrey821, vec2( mod( lo821 + 180.0, 360.0 ) / 360.0, ( la821 + 90.0 ) / 180.0 ) ).r;',
        '    float w821 = smoothstep( 0.0, 0.03, diffuseColor.b - diffuseColor.g ) * smoothstep( 0.05, 0.12, diffuseColor.b - diffuseColor.r );',   /* water by its colour (754's own test: blue over green and over red): a bay, a lake, a river stay blue */
        '    diffuseColor.rgb = mix( diffuseColor.rgb, vec3( dot( diffuseColor.rgb, vec3( 0.299, 0.587, 0.114 ) ) ), g821 * 0.92 * ( 1.0 - w821 ) );',
        '  }', '#include <emissivemap_fragment>'].join(NL723));
      sh.vertexShader = 'varying vec2 vW712t; varying float vH821; attribute float aB822;' + NL723 + sh.vertexShader;   /* 821 U2: vH821, the ground's height. 822 follow-up: aB822 the beach's leave (world-look755b.js reads it; a mesh without it reads 0: no beach) */
      sh.fragmentShader = 'uniform vec4 uHole712t; varying vec2 vW712t;' + NL723 + sh.fragmentShader.replace('void main() {', 'void main() {' + NL723 + '  if ( vW712t.x > uHole712t.x && vW712t.x < uHole712t.z && vW712t.y > uHole712t.y && vW712t.y < uHole712t.w ) discard;');
      sh.uniforms.uPhoto712t = u.uPhoto; sh.vertexShader = 'attribute vec3 aPh712t; varying vec3 vPh712t;' + NL723 + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + NL723 + 'vPh712t = aPh712t;');   /* 723e: the photo layer (world712-photo.js) */
      sh.fragmentShader = 'uniform sampler2D uPhoto712t; varying vec3 vPh712t;' + NL723 + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>' + NL723 + '  if ( vPh712t.z > 0.5 ) { vec3 ph712t = texture2D( uPhoto712t, vPh712t.xy ).rgb; if ( ph712t.r + ph712t.g + ph712t.b > 0.03 ) { float sea737 = step( ph712t.g, ph712t.b ) * ( 1.0 - smoothstep( 0.07, 0.14, max( ph712t.r, ph712t.g ) ) ); diffuseColor.rgb = mix( ph712t, diffuseColor.rgb, sea737 ); } }');   /* 723e: the atlas where aPh712t.z is 1; pure black is the tiler's no-data, the vertex colour stays. 737: so is Blue Marble's flat ocean fill (RGB 2,5,20: measured 100% of open-sea tiles, under 0.5% of dark land), or the sea draws black past 20 km */
      sh.vertexShader = 'uniform vec3 uEye712t; uniform float uInvK712t;\n' + sh.vertexShader.replace('#include <project_vertex>', [
        'vec4 wp712t = modelMatrix * vec4( transformed, 1.0 );', 'vW712t = wp712t.xz; vH821 = wp712t.y;',
        'vec3 r712t = wp712t.xyz - uEye712t; float d712t = length( r712t.xz );',
        'r712t.y -= d712t * d712t / ( 2.0 * ' + C.REFR.toFixed(1) + ' );',   // the Earth's curve (carib712's refraction radius)
        'wp712t.xyz = uEye712t + r712t * uInvK712t;',   // shrunk toward the eye: the same picture, inside the near and far planes
        'vec4 mvPosition = viewMatrix * wp712t;', 'gl_Position = projectionMatrix * mvPosition;'].join('\n'))
        .replace('#include <fog_vertex>', '#include <fog_vertex>\n#ifdef USE_FOG\n  fogDepth /= uInvK712t;\n#endif');   // the haze at TRUE distance
      if (window.WFR_CITY790 && WFR_CITY790.lit859) WFR_CITY790.lit859(sh, tag || ''); if (window.WFR_CITY790 && WFR_CITY790.shade859) WFR_CITY790.shade859(sh, tag || '', m, u);   /* 859: the shade on the streets. 859: the street lamps' light on the roads ('feat') and the sidewalks (the ground), last, on the anchors above; nothing in Classic */
    };
    var key = 'travel712far' + (tag || ''); m.customProgramCacheKey = function () { return key; };
    return m;
  }

  /* ---------- the streamer ---------- */
  function makeStreamer(THREE, o) {
    var sets = o.sets, have = new Map(), deep = new Map(), missing = new Set(), layers = o.layers || [];
    sets.forEach(function (s) { var p = s.manifest.path || 'terrarium/{z}/{x}/{y}.png'; s.manifest.tiles.forEach(function (t) { var k = keyOf(t.z, t.x, t.y); if (!have.has(k)) have.set(k, s.base + p.replace('{z}', t.z).replace('{x}', t.x).replace('{y}', t.y)); }); });
    have.forEach(function (url, k) { var a = k.split('/'), z = +a[0], x = +a[1], y = +a[2]; for (var zz = z; zz >= 0; zz--) { var kk = keyOf(zz, x >> (z - zz), y >> (z - zz)); if (!(deep.get(kk) >= z)) deep.set(kk, z); } });
    if (!have.has('0/0/0')) throw new Error('travel712: the tile sets have no world root (0/0/0)');
    var u = o.u || { uEye: { value: new THREE.Vector3() }, uInvK: { value: 1 } };   // the page's own uniforms when it made the material at load
    var material = o.material || makeMaterial(THREE, u);
    var group = new THREE.Group(); group.name = 'travel712'; group.matrixAutoUpdate = false;
    var tiles = new Map(), inflight = new Map(), waiting = new Set(), seen = new Set(), fetchQ = [], buildQ = [], f = o.frame, drawn = [], drawnSet = new Set();
    var stats = { loaded: 0, built: 0, virt: 0, evicted: 0, errors: 0, missing: 0, inflight: 0, inflightMax: 0, drawn: 0, drawnMax: 0, kept: 0, keptMax: 0, buildsMax: 0, overBudget: 0, updates: 0, bytes: 0, uniq: 0, uniqBytes: 0, tris: 0, fault: null, lastError: null, recentres: 0 };
    var canvas = document.createElement('canvas'); canvas.width = PX; canvas.height = PX;
    var ctx = canvas.getContext('2d', { willReadFrequently: true });
    var MAXZ = 0; deep.forEach(function (z) { if (z > MAXZ) MAXZ = z; });
    /* W-TERRAIN (Nov 4): o.remote is a set holding EVERY tile from minZ to maxZ, fetched at runtime ({ url(z,x,y), minZ, maxZ, up(), ok(), fail(), decode? });
       the local sets still come first (offline, despiked). o.capZ(z,x,y) is the ice top: a tile deeper than its cap is never real, its heights are cut from the cap. */
    var R = o.remote || null, FN = o.farNear != null ? o.farNear : (R ? C.FAR_NEAR : 0), FP = o.farP != null ? o.farP : C.FAR_P, DRAWN = o.drawn || (R ? C.DRAWN_DEEP : C.DRAWN), capOf = o.capZ || function () { return null; }, splitWait = new Set();
    if (R && R.maxZ > MAXZ) MAXZ = R.maxZ;

    function decode(blob) {   // the PNG's bytes to heights, through the browser's own decoder (no colour management: the bytes ARE the heights)
      if (window.createImageBitmap) return createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).then(function (bmp) { ctx.clearRect(0, 0, PX, PX); ctx.drawImage(bmp, 0, 0); if (bmp.close) bmp.close(); return fieldOf(ctx.getImageData(0, 0, PX, PX).data, 4); });
      return new Promise(function (res, rej) { var url = URL.createObjectURL(blob), im = new Image(); im.onload = function () { ctx.clearRect(0, 0, PX, PX); ctx.drawImage(im, 0, 0); URL.revokeObjectURL(url); res(fieldOf(ctx.getImageData(0, 0, PX, PX).data, 4)); }; im.onerror = function () { URL.revokeObjectURL(url); rej(new Error('image')); }; im.src = url; });
    }
    var upAt = -1, upNow = false;   // W-TERRAIN: R.up() asked ONCE a frame (it reads localStorage; asked per leaf it cost the Alps 8 ms a frame at 3x throttle)
    function remoteHas(z) { if (!R || z < R.minZ || z > R.maxZ) return false; if (upAt !== stats.updates) { upAt = stats.updates; upNow = !!R.up(); } return upNow; }   // offline or backing off: the remote set is not there (its tiles are cut from their ancestors)
    function real(k) { if (missing.has(k)) return false; var a = k.split('/'), z = +a[0], cap = capOf(z, +a[1], +a[2]); if (cap != null && z > cap) return false; return have.has(k) || remoteHas(z); }
    function urlOf(k) { if (have.has(k)) return have.get(k); var a = k.split('/'); return R.url(+a[0], +a[1], +a[2]); }
    function srcOf(t) {   // the nearest REAL ancestor that is built (or t itself): its field and the window of it that t covers
      for (var dz = 1; dz <= t.z; dz++) { var z = t.z - dz, x = t.x >> dz, y = t.y >> dz, r = tiles.get(keyOf(z, x, y)); if (r && r.field && r.real) { var n = 1 << dz; return { rec: r, s: 1 / n, u0: (t.x - x * n) / n, v0: (t.y - y * n) / n }; } }
      return null;
    }
    function deepOf(rec) { var cap = capOf(rec.z, rec.x, rec.y), d = deep.get(rec.key); if (cap != null && rec.z >= cap) return cap; d = d != null ? d : -1; return remoteHas(rec.z) ? Math.max(d, R.maxZ) : d; }   // W-TERRAIN: the remote set is real data under every tile (the ice top stops it)
    function limitOf(rec) { return Math.max(deepOf(rec), rec.srcZ + C.VDEPTH); }   // real data deeper, or the source's own pixels not yet all used
    function errOf(rec) {   // W-TERRAIN: the sheet's geometric error in metres: its spacing, scaled by how much the ground there really moves (a flat plain or the open sea needs no fine sheet)
      var sp = rec.b.size / C.GRID; if (rec.fmax <= 0 && rec.z >= C.SEA_Z) return 0;
      return sp * C.GRID * Math.min(1, Math.max(C.FLAT, (rec.fmax - Math.max(0, rec.fmin)) / sp)); }

    /* 822 (Nov 14 2026): THE COLOUR HEIGHT. The terrain's sources change with the zoom: to z10 SRTM / GMTED / ETOPO (Miami's land 8-17 m), from z11 the fine
       surveys (USGS NED's bare earth: the same land 0.5-2 m, the sea exactly 0). Every colour rule that reads a height near the waterline (the coast's sand,
       755b's harbour water and its low-land sand) then gave a z11 tile one answer and its z10 or z9 neighbour another: whole squares of sand, and water
       on the beach, cut along the tile edges (Miami's square seams and its pale wash). Here, the vertex colours (the atlas tint, worn where NASA's pixel
       is open ocean or not loaded yet) read ONE height family everywhere: a vertex on land takes the larger of its own height and the z10 data's height
       there (the coarse family every tile has an ancestor in), so low land is low only when both say so; the sea stays the vertex's own. The shader's
       own height rules are mended in world-look755b.js. The geometry never changes (the ground's shape stays its own data). */
    function ancestor822(rec) { for (var z = Math.min(C822.ZC, rec.z - 1); z >= 0; z--) { var dz = rec.z - z, r = tiles.get(keyOf(z, rec.x >> dz, rec.y >> dz)); if (r && r.field) return { r: r, n: 1 << dz, x: rec.x >> dz, y: rec.y >> dz }; } return null; }
    function colourH822(a, rec, u, v) { var r = a.r; return sampleField(r.field, r.u0 + (rec.x - a.x * a.n + u) / a.n * r.s, r.v0 + (rec.y - a.y * a.n + v) / a.n * r.s); }
    /* 822 follow-up: the open sea near a tile, ONCE a build: the z8 pixels round the tile (its window plus SEA m each way, across the z8 tile's edge into
       its loaded neighbours) marked at DEEP or deeper, then grown SEA m each way (a square, a row pass and a column pass); a vertex reads its z8 pixel */
    function seaNear822(a, rec, mpp) {
      var r = a.r, n = a.n, K = Math.ceil(C822.SEA / mpp), f = function (u) { return (r.u0 + (rec.x - a.x * n + u) / n * r.s) * PX; }, g = function (v) { return (r.v0 + (rec.y - a.y * n + v) / n * r.s) * PX; };
      var x0 = Math.floor(f(0)) - K, y0 = Math.floor(g(0)) - K, w = Math.ceil(f(1)) + K - x0 + 1, h = Math.ceil(g(1)) + K - y0 + 1, deep = new Uint8Array(w * h), tmp = new Uint8Array(w * h), out = new Uint8Array(w * h);
      var sk = (r.srcKey || r.key).split('/'), sz = +sk[0], sx = +sk[1], sy = +sk[2], nb = {};
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
        var px = x0 + x, py = y0 + y, ox = Math.floor(px / PX), oy = Math.floor(py / PX), fld = r.field;
        if (ox || oy) { var nk = ox + ',' + oy; if (!(nk in nb)) { var t2 = tiles.get(keyOf(sz, sx + ox, sy + oy)); nb[nk] = t2 && t2.field && t2.real ? t2.field : null; } fld = nb[nk]; if (!fld) continue; }
        if (fld[(py - oy * PX) * PX + (px - ox * PX)] <= C822.DEEP) deep[y * w + x] = 1; }
      for (y = 0; y < h; y++) { var run = -1e9; for (x = 0; x < w; x++) { if (deep[y * w + x]) run = x; if (x - run <= K) tmp[y * w + x] = 1; } run = 1e9; for (x = w - 1; x >= 0; x--) { if (deep[y * w + x]) run = x; if (run - x <= K) tmp[y * w + x] = 1; } }
      for (x = 0; x < w; x++) { run = -1e9; for (y = 0; y < h; y++) { if (tmp[y * w + x]) run = y; if (y - run <= K) out[y * w + x] = 1; } run = 1e9; for (y = h - 1; y >= 0; y--) { if (tmp[y * w + x]) run = y; if (run - y <= K) out[y * w + x] = 1; } }
      return function (u, v) { var x = Math.floor(f(u)) - x0, y = Math.floor(g(v)) - y0; return x >= 0 && y >= 0 && x < w && y < h ? out[y * w + x] : 0; };
    }
    function anc822(rec, z) { var dz = rec.z - z; if (dz < 0) return null; var r = dz ? tiles.get(keyOf(z, rec.x >> dz, rec.y >> dz)) : rec; return r && r.field ? { r: r, n: 1 << dz, x: rec.x >> dz, y: rec.y >> dz } : null; }
    /* 825: the water by land cover, a vertex at a time (the tile's own web-map fraction: the data tiles are web-map tiles in both frames); 0 on land by
       height, and 0 while the land cover tile is on its way (asked for by the read; painted when it comes, below) */
    var LC825 = C825.ON && window.WFR_LANDCLASS && WFR_LANDCLASS.rawAt && WFR_LANDCLASS.enabled() ? WFR_LANDCLASS : null, SP825 = 256 << C825.Z;
    function water825(rec, w, hv, N) {
      var n = 1 << rec.z, any = 0, L = LC825;
      for (var j = 0; j <= N; j++) for (var i = 0; i <= N; i++) { var q = j * (N + 1) + i, h = hv[q]; w[q] = 0; if (h >= C825.HMAX) continue;
        var gx = (rec.x + i / N) / n * SP825, gy = (rec.y + j / N) / n * SP825, c, dx, dy;
        if (h <= C825.LOW || (h <= C825.SHALLOW && nbMax825(hv, N, i, j) <= C825.SHALLOW)) { var px = Math.floor(gx), py = Math.floor(gy);   // the sea by height: water when the land cover has water or wetland within a pixel
          for (dy = -1; dy <= 1 && !w[q]; dy++) for (dx = -1; dx <= 1; dx++) { c = L.rawAt((px + dx + 0.5) / SP825, (py + dy + 0.5) / SP825); if (c === C825.WATER || c === C825.WET) { w[q] = 1; break; } } }
        else { var px2 = Math.floor(gx), py2 = Math.floor(gy), x0 = Math.floor(gx - 0.5), y0 = Math.floor(gy - 0.5), all = 1, deep = h > C825.SHALLOW;   // low ground over the sea's face: water only inside the land cover's water
          if (deep) { for (dy = -1; dy <= 1 && all; dy++) for (dx = -1; dx <= 1 && all; dx++) { c = L.rawAt((px2 + dx + 0.5) / SP825, (py2 + dy + 0.5) / SP825); if (c !== C825.WATER) all = 0; } }   // its pixel and all eight round it (a spit, a beach, an airport's pixel is never all water)
          else for (var b = 0; b < 4 && all; b++) { c = L.rawAt((x0 + (b & 1) + 0.5) / SP825, (y0 + (b >> 1) + 0.5) / SP825); if (c !== C825.WATER) all = 0; }   // its four nearest pixels
          w[q] = all; }
        if (w[q]) any = 1; }
      return any;
    }
    function nbMax825(hv, N, i, j) { return Math.max(i > 0 ? hv[j * (N + 1) + i - 1] : -1e9, i < N ? hv[j * (N + 1) + i + 1] : -1e9, j > 0 ? hv[(j - 1) * (N + 1) + i] : -1e9, j < N ? hv[(j + 1) * (N + 1) + i] : -1e9); }   // the highest of its four grid neighbours
    function paint825(rec) { var a = rec.mesh && rec.mesh.geometry.getAttribute('aW825'); if (!a || !rec.hv) return; var N = Math.round(Math.sqrt(rec.hv.length)) - 1, w = a.array, V = (N + 1) * (N + 1);
      water825(rec, w, rec.hv, N); var vs = V; for (var e = 0; e < 4; e++) for (var g = 0; g <= N; g++) { var ii = e < 2 ? g : (e === 2 ? 0 : N), jj = e === 0 ? 0 : e === 1 ? N : g; w[vs++] = w[jj * (N + 1) + ii]; }   // the skirt, in the streamer's order
      a.needsUpdate = true; stats.w825 = (stats.w825 || 0) + 1; }
    if (LC825 && LC825.onArrive) LC825.onArrive(function (x, y) {   // a land cover tile came: every built tile it lies under (or over) is painted again
      var t0 = performance.now(); tiles.forEach(function (r) { if (!r.mesh || r.z < C825.ZMIN || !r.lo825) return; var dz = r.z - C825.Z; if (Math.abs((r.x >> dz) - x) <= 1 && Math.abs((r.y >> dz) - y) <= 1) paint825(r); });   // its neighbours too (a vertex reads a pixel either side); only tiles with low ground
      var ms = performance.now() - t0; if (!(stats.p825Max >= ms)) stats.p825Max = +ms.toFixed(2); });
    function depth737(rec, u, v) { for (var dz = 1; dz <= 6 && dz <= rec.z; dz++) { var n = 1 << dz, x = rec.x >> dz, y = rec.y >> dz, r = tiles.get(keyOf(rec.z - dz, x, y)); if (r && r.field) { var h = sampleField(r.field, r.u0 + (rec.x - x * n + u) / n * r.s, r.v0 + (rec.y - y * n + v) / n * r.s); if (h < 0) return h; } } return -30; }   // 737: the remote terrain has no sea floor past z10 (its sea is exactly 0): the depth comes from the nearest ancestor that has one; none says land is beside her, so shallow
    function build(rec) {   // one tile: a GRID x GRID sheet in the tile's own mercator metres (scaled by the frame's k), plus a skirt round its edge
      var N = C.GRID, V = (N + 1) * (N + 1), E = 4 * (N + 1), s = WORLD / Math.pow(2, rec.z), b = boundsOf(f, rec.z, rec.x, rec.y), skirt = Math.max(30, b.size * 0.04);
      var pos = new Float32Array((V + E) * 3), col = new Float32Array((V + E) * 3), hv = new Float32Array(V), idx = [], fld = rec.field, U0 = rec.u0, V0 = rec.v0, SS = rec.s, minH = 1e9, maxH = -1e9, eps = 0.5 / N;
      for (var j = 0; j <= N; j++) for (var i = 0; i <= N; i++) { var h = sampleField(fld, U0 + i / N * SS, V0 + j / N * SS), q = j * (N + 1) + i; hv[q] = h; }
      var lats = W.tileRowLats(f, rec.z, rec.x, rec.y, b), latTop = lats[0], latBot = lats[1], o725 = W.tilePlace(f, rec.z, rec.x, rec.y);
      var hc = new Float32Array(V), a822 = C822.ON && rec.z > C822.ZC ? ancestor822(rec) : null;   /* 822: the colour height (0 on the sea) */
      var bch = new Float32Array(V + E), sea822 = C822.ON ? anc822(rec, C822.ZS) : null, t822 = performance.now(), near822 = sea822 ? seaNear822(sea822, rec, b.size * sea822.n / (sea822.r.s * PX)) : null, ms822 = performance.now() - t822;   /* 822 follow-up: 1 where the low land may be a beach */
      if (near822 && !(stats.b822Max >= ms822)) stats.b822Max = +ms822.toFixed(2);   // the open sea's look, the costliest part (the bench reads it)
      var edgeSlope = 0;   // W-TERRAIN: the steepest ground along the edge (the skirt must hide a coarser neighbour's step there)
      for (j = 0; j <= N; j++) for (i = 0; i <= N; i++) { q = j * (N + 1) + i; var k = q * 3, hh = hv[q], y = Math.max(0, hh);
        var c822 = a822 ? colourH822(a822, rec, i / N, j / N) : hh; hc[q] = hh <= 0 ? 0 : Math.max(hh, c822);
        bch[q] = near822 && hh < 3 && (hh <= 0 || Math.abs(hh - Math.max(0, c822)) < C822.AGREE) && near822(i / N, j / N) ? 1 : 0;   // the sea by the open sea 1 too (it never wears sand itself: its height is 0), so the beach runs to the water's edge; a polder's floor 0
        var tl = W.tileLocal(f, rec.z, rec.x, rec.y, i / N, j / N, o725); pos[k] = tl.x; pos[k + 1] = y; pos[k + 2] = tl.z; if (y < minH) minH = y; if (y > maxH) maxH = y;
        var hx = hv[j * (N + 1) + Math.min(N, i + 1)] - hv[j * (N + 1) + Math.max(0, i - 1)], hz = hv[Math.min(N, j + 1) * (N + 1) + i] - hv[Math.max(0, j - 1) * (N + 1) + i], step = 2 * b.size / N;
        if ((i === 0 || j === 0 || i === N || j === N) && hh > 0) edgeSlope = Math.max(edgeSlope, Math.hypot(hx, hz) / step);
        tint(hh === 0 ? depth737(rec, i / N, j / N) : hh > 0 ? hc[q] : hh, Math.hypot(hx, hz) / step, latTop + (latBot - latTop) * j / N, col, k); }   // 822: land wears its colour height
      var fr = reliefOf(fld, U0, V0, SS); rec.fmin = fr[0]; rec.fmax = fr[1];   // the field's own range under the tile (every pixel, not the sheet's 33 x 33): the LOD's relief
      skirt = Math.max(skirt, Math.min(maxH - minH + 30, C.SKIRT_K * b.size / N * edgeSlope));
      for (j = 0; j < N; j++) for (i = 0; i < N; i++) { var a = j * (N + 1) + i, c = a + N + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }   // tiles.js's diagonal (H() below reads the same two triangles)
      var gridFaces = idx.length, edges = [[], [], [], []], vs = V;
      for (i = 0; i <= N; i++) { edges[0].push(i); edges[1].push(N * (N + 1) + i); edges[2].push(i * (N + 1)); edges[3].push(i * (N + 1) + N); }
      for (var ei = 0; ei < 4; ei++) { var e = edges[ei], first = vs, outA = ei === 0 || ei === 3;   // north and east wind one way, south and west the other: every skirt faces OUT
        for (var g = 0; g < e.length; g++) { var kk = vs * 3, qq = e[g] * 3; pos[kk] = pos[qq]; pos[kk + 1] = pos[qq + 1] - skirt; pos[kk + 2] = pos[qq + 2]; col[kk] = col[qq] * 0.8; col[kk + 1] = col[qq + 1] * 0.8; col[kk + 2] = col[qq + 2] * 0.8; bch[vs] = bch[e[g]]; vs++; }
        for (i = 0; i < e.length - 1; i++) { var ea = e[i], eb = e[i + 1], sa = first + i, sb = first + i + 1; if (outA) idx.push(ea, eb, sa, eb, sb, sa); else idx.push(ea, sa, eb, eb, sa, sb); } }
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('aB822', new THREE.BufferAttribute(bch, 1));   /* 822 follow-up: the beach's leave (world-look755b.js) */
      if (LC825 && rec.z >= C825.ZMIN) { var w825 = new Float32Array(V + E); for (q = 0; q < V && !rec.lo825; q++) if (hv[q] < C825.HMAX) rec.lo825 = 1; if (water825(rec, w825, hv, N)) { vs = V; for (ei = 0; ei < 4; ei++) for (g = 0; g < edges[ei].length; g++) w825[vs++] = w825[edges[ei][g]]; } geo.setAttribute('aW825', new THREE.BufferAttribute(w825, 1)); }   /* 825: the water by land cover (always made at z8+, so a tile whose land cover comes later is painted in place) */
      geo.setIndex(idx.slice(0, gridFaces)); geo.computeVertexNormals();   // the sheet's normals alone; the skirt copies its edge's
      var nrm = geo.getAttribute('normal').array; vs = V; for (ei = 0; ei < 4; ei++) for (g = 0; g < edges[ei].length; g++) { nrm[vs * 3] = nrm[edges[ei][g] * 3]; nrm[vs * 3 + 1] = nrm[edges[ei][g] * 3 + 1]; nrm[vs * 3 + 2] = nrm[edges[ei][g] * 3 + 2]; vs++; }
      geo.setIndex(idx);
      var mesh = new THREE.Mesh(geo, o.materialFor ? o.materialFor(rec) : material); mesh.name = 'travel712:' + rec.key; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.visible = false; mesh.renderOrder = -9.4;
      mesh.castShadow = false; mesh.receiveShadow = false; mesh.layers.set(o.layer == null ? C.LAYER : o.layer);
      rec.gen = ++gen798;   /* 798: each built sheet's own number (what a road draped on it remembers) */
      rec.mesh = mesh; rec.hv = hv; rec.hc = hc; rec.b822 = bch; rec.c822 = a822 ? keyOf(rec.z - Math.log2(a822.n), a822.x, a822.y) : null; rec.skirt = skirt; rec.minH = minH; rec.maxH = maxH; rec.tris = idx.length / 3; place(rec); group.add(mesh); stats.built++; if (!rec.real) stats.virt++;
      for (var L = 0; L < layers.length; L++) try { if (layers[L].onTile) layers[L].onTile(rec, api); } catch (err) { stats.fault = 'layer ' + layers[L].id + ': ' + (err && err.message || err); }
    }
    function place(rec) { var b = boundsOf(f, rec.z, rec.x, rec.y), tp = W.tilePlace(f, rec.z, rec.x, rec.y); rec.b = b; rec.mesh.position.set(tp.x, 0, tp.z); rec.mesh.scale.set(tp.scale, 1, tp.scale); rec.mesh.updateMatrix(); rec.mesh.matrixWorld.copy(rec.mesh.matrix); }
    function drop(rec) { for (var L = 0; L < layers.length; L++) try { if (layers[L].onDrop) layers[L].onDrop(rec, api); } catch (err) { stats.fault = 'layer ' + layers[L].id + ': ' + (err && err.message || err); }
      if (rec.mesh) { group.remove(rec.mesh); rec.mesh.geometry.dispose(); } tiles.delete(rec.key); stats.evicted++; }

    function want(t, d) {   // a tile is needed: a real one is fetched, a virtual one (or one whose file is missing) is cut from its ancestor
      var k = keyOf(t.z, t.x, t.y), had = tiles.get(k); if ((had && (had.real || !real(k))) || inflight.has(k) || waiting.has(k)) return;   // decoded and waiting its turn to build: never fetched twice (W-TERRAIN: a virtual stand-in is fetched for real once the remote is back)
      if (real(k)) { for (var i = 0; i < fetchQ.length; i++) if (fetchQ[i].k === k) { fetchQ[i].d = Math.min(fetchQ[i].d, d); return; } fetchQ.push({ k: k, t: t, d: d }); return; }
      var src = srcOf(t); if (!src) return; for (i = 0; i < buildQ.length; i++) if (buildQ[i].key === k) { buildQ[i].d = Math.min(buildQ[i].d, d); return; }
      buildQ.push({ key: k, z: t.z, x: t.x, y: t.y, real: false, field: src.rec.field, u0: src.u0, v0: src.v0, s: src.s, srcZ: src.rec.z, srcKey: src.rec.key, d: d });
    }
    function pump() {
      fetchQ.sort(function (a, b) { return a.t.z - b.t.z || a.d - b.d; });   // coarse first, then near (tiles.js: the ground shows at once and sharpens)
      while (inflight.size < C.LOADS && fetchQ.length) {
        (function (q) { var rem = !have.has(q.k), url = urlOf(q.k), ac = typeof AbortController !== 'undefined' ? new AbortController() : null, tm = null;   // W-TERRAIN: a request that never answers is given up after FETCH_MS (a weak phone line must not hold a load slot for good)
          var got = (o.fetch || fetch)(url, ac ? { signal: ac.signal } : undefined).then(function (r) { if (!r.ok) { var he = new Error('HTTP ' + r.status); he.http = true; throw he; } if (rem && R.saw) R.saw(q.k, r.headers.get('x-amz-meta-x-imagery-sources')); return r.blob(); });
          var p = Promise.race([got, new Promise(function (res, rej) { tm = setTimeout(function () { var te = new Error('timeout ' + C.FETCH_MS + ' ms'); te.timeout = true; stats.timeouts = (stats.timeouts || 0) + 1; if (ac) try { ac.abort(); } catch (e) { /* gone */ } rej(te); }, C.FETCH_MS); })])
          .then(function (bl) { clearTimeout(tm); return bl; }, function (e) { clearTimeout(tm); throw e; })
          .then(function (bl) { stats.bytes += bl.size; if (!seen.has(q.k)) { seen.add(q.k); stats.uniq++; stats.uniqBytes += bl.size; } return decode(bl); })
          .then(function (fl) { stats.loaded++; if (rem) { stats.remote = (stats.remote || 0) + 1; if (R.clean) R.clean(fl, q.t.z, q.t.x, q.t.y); if (R.ok) R.ok(); } else if (R.level) R.level(fl, q.t.z, q.t.x, q.t.y);   /* 859: a tile of our own too is level under a great building */ waiting.add(q.k); buildQ.push({ key: q.k, z: q.t.z, x: q.t.x, y: q.t.y, real: true, field: fl, u0: 0, v0: 0, s: 1, srcZ: q.t.z, srcKey: q.k, d: q.d }); })
          .catch(function (e) { stats.errors++; stats.lastError = q.k + ': ' + (e && e.message || e);   // a missing tile: its parent stands in (it becomes virtual)
            if (rem && !(e && e.http)) { if (R.fail) R.fail(); return; } if (e && e.timeout) return;   // W-TERRAIN: the network, not the tile (offline, a tunnel): never marked missing; the remote backs off and the coarse world stands in
            stats.missing++; missing.add(q.k); })
          .then(function () { inflight.delete(q.k); stats.inflight = inflight.size; });
          inflight.set(q.k, p); stats.inflight = inflight.size; if (inflight.size > stats.inflightMax) stats.inflightMax = inflight.size; })(fetchQ.shift());
      }
      fetchQ.length = 0;   // asked again next frame by the walk, so the queue is always this frame's need
      buildQ.sort(function (a, b) { return a.z - b.z || a.d - b.d; });
      var n = 0; while (n < C.BUILDS && buildQ.length) { var r = buildQ.shift(), old = tiles.get(r.key); waiting.delete(r.key); if (old && (old.real || !r.real)) continue; if (old) { drop(old); stats.upgraded = (stats.upgraded || 0) + 1; } tiles.set(r.key, r); build(r); n++; }   // W-TERRAIN: a real field replaces its virtual stand-in
      if (n > stats.buildsMax) stats.buildsMax = n;
      for (var i = buildQ.length - 1; i >= 0; i--) if (!buildQ[i].real) buildQ.splice(i, 1);   // virtual asks are re-made each frame; decoded real fields wait their turn
    }

    var cam = { x: 0, y: 0, z: 0 };
    function distOf(b, top) { var dx = Math.max(b.x0 - cam.x, 0, cam.x - (b.x0 + b.size)), dz = Math.max(b.z0 - cam.z, 0, cam.z - (b.z0 + b.size)); return Math.hypot(dx, dz, Math.max(0, cam.y - top)); }
    /* 853: a tile's four children (each with its key and box) and its ancestors' keys, made once per tile (the children again after a recentre), never each
       frame: the walk from the root made them anew every frame, 3.8 MB of garbage a second with her held still over Kingston */
    function kidsOf(P) { if (P._kf === f && P._kg === stats.recentres) return P._kids; var c = childrenOf(P); for (var i = 0; i < 4; i++) { c[i].key = keyOf(c[i].z, c[i].x, c[i].y); c[i].b = boundsOf(f, c[i].z, c[i].x, c[i].y); } P._kf = f; P._kg = stats.recentres; P._kids = c; return c; }
    function ancOf(a) { if (!a._anc) { var k = []; for (var dz = 1; dz <= a.z; dz++) k.push(keyOf(a.z - dz, a.x >> dz, a.y >> dz)); a._anc = k; } return a._anc; }
    function update(camPos, o2) {
      cam.x = camPos.x; cam.y = camPos.y; cam.z = camPos.z; var F = farOf(cam.y), opt = o2 || {};
      var root = tiles.get('0/0/0'); drawn.length = 0;
      if (!root) { want({ z: 0, x: 0, y: 0 }, 0); pump(); stats.updates++; return drawn; }
      var leaves = [root], stuck = new Set(), protect = new Set(['0/0/0']), waits = [], guard = 0, reserved = 0; splitWait.clear();
      while (guard++ < 400) {
        var best = -1, be = 0;
        for (var i = 0; i < leaves.length; i++) { var L = leaves[i]; if (stuck.has(L.key)) continue; if (L._ef !== stats.updates) { L._ef = stats.updates; L._lim = L.z >= Math.min(limitOf(L), MAXZ + C.VDEPTH); var dd = Math.max(1, distOf(L.b, L.maxH)); L._e = errOf(L) / dd * (FN > 0 && dd > FN ? Math.pow(FN / dd, FP) : 1); }   /* W-TERRAIN (Su 37, Nov 5): past FAR_NEAR the deep set splits less (coarser far tiles, the frame gap within +25% of HEAD); near her untouched; no remote set, no change */ if (L._lim) continue; var e = L._e; if (e > 1 / C.SPLIT && e > be) { be = e; best = i; } }   // W-TERRAIN: the screen error (relief-scaled), the largest first; once a frame per leaf (a split that does not fit no longer ends the walk)
        if (best < 0) break;
        var P = leaves[best], kids = kidsOf(P), ready = [], need = [];
        for (i = 0; i < 4; i++) { var t = kids[i], kb = t.b, kd = distOf(kb, P.maxH); if (kd > F + kb.size * 0.5) continue;   // past the haze and the curve: nothing to draw there
          var r = tiles.get(t.key); if (r && r.mesh) ready.push(r); else need.push({ t: t, d: kd }); }
        if (leaves.length - 1 + ready.length + need.length + reserved > DRAWN) { stats.overBudget++; stuck.add(P.key); continue; }   // W-TERRAIN: this split does not fit; a cheaper one (children past the haze) still may: a hard stop here left a z5 beside a z10 over Antigua (a 1.9 km step, seams 1.16). The thrash (1,527 loads for 88 tiles over Everest) is held by the waiting splits' reserve above, not by stopping (node, 30 s circles: 32 loads either way)
        if (need.length) { stuck.add(P.key); waits.push({ ready: ready, need: need }); splitWait.add(P.key); reserved += ready.length + need.length - 1; continue; }   // the PARENT stays drawn while a child loads (no hole, no pop); its leaves are held for it
        protect.add(P.key); leaves.splice(best, 1); for (i = 0; i < ready.length; i++) leaves.push(ready[i]);
      }
      for (i = 0; i < leaves.length; i++) { drawn.push(leaves[i]); protect.add(leaves[i].key); }
      for (i = 0; i < leaves.length; i++) { var anc = ancOf(leaves[i]); for (var dz = 0; dz < anc.length; dz++) protect.add(anc[dz]); }   // every drawn tile's ancestors stay: the tree is walked from the root each frame
      /* the waiting splits, the most needed first, while the budget has room: their children already here are KEPT (else the LRU throws a child away while its
         siblings load, and the split never happens: Antigua's cut was never reached, Oct 29), and only their missing children are asked for */
      for (i = 0; i < waits.length; i++) { var wq = waits[i]; if (protect.size + wq.ready.length + wq.need.length > (o.unbounded ? 1e9 : C.KEPT) - 2) break;
        for (var q2 = 0; q2 < wq.ready.length; q2++) protect.add(wq.ready[q2].key); for (q2 = 0; q2 < wq.need.length; q2++) { var nt = wq.need[q2].t; protect.add(nt.key); want(nt, wq.need[q2].d); } }
      for (i = 0; i < drawn.length; i++) if (!drawn[i].real && remoteHas(drawn[i].z) && real(drawn[i].key)) want(drawn[i], distOf(drawn[i].b, drawn[i].maxH));   // W-TERRAIN: back online, a drawn stand-in is fetched for real (the third state: real data, cut while the network was away)
      pump();
      for (i = 0; i < drawn.length; i++) { var nr = tiles.get(drawn[i].key); if (nr && nr !== drawn[i] && nr.mesh) drawn[i] = nr; }   // a stand-in replaced this frame: its real sheet is the drawn one (never a frame's hole)
      drawnSet.clear(); stats.tris = 0; for (i = 0; i < drawn.length; i++) { drawnSet.add(drawn[i].key); stats.tris += drawn[i].tris; }
      protect.forEach(function (k) { var r = tiles.get(k); if (r) { tiles.delete(k); tiles.set(k, r); } });   // touch: most recent at the end
      tiles.forEach(function (r, k) { var v = drawnSet.has(k) && !opt.hide; if (r.mesh && r.mesh.visible !== v) r.mesh.visible = v; });
      var budget = o.unbounded ? 1e9 : C.KEPT, g2 = tiles.size;
      while (tiles.size > budget && g2-- > 0) { var victim = null; for (var kk of tiles.keys()) if (!protect.has(kk)) { victim = kk; break; } if (!victim) { stats.overBudget++; break; } drop(tiles.get(victim)); }
      stats.drawn = drawn.length; stats.kept = tiles.size; if (stats.drawn > stats.drawnMax) stats.drawnMax = stats.drawn; if (stats.kept > stats.keptMax) stats.keptMax = stats.kept; stats.updates++;
      var K = opt.k1 ? 1 : Math.max(1, Math.min(F / 1400, Math.max(1, (cam.y - groundUnder(cam.x, cam.z)) * 0.5), opt.kMax || 1e9));   /* kMax (859): beside a tower's top, less */   // shrunk inside 1.4 km, the ground below never nearer the eye than half a metre per metre of K
      u.uInvK.value = 1 / K; u.uEye.value.set(cam.x, cam.y, cam.z); stats.K = K; stats.F = F;
      return drawn;
    }
    function setFrame(f2) { f = f2; tiles.forEach(function (r) { if (r.mesh) place(r); }); stats.recentres++; }   // re-centred: every tile's corner and scale from the new frame (no rebuild)

    var last798 = null, gen798 = 0;   /* 798: the last drawn sheet a lookup found (a road's points come in runs on one sheet); drawn sheets never overlap */
    function recAt(x, z, onlyDrawn) {   // the drawn tile under a point (else the finest built one)
      var l = last798; if (l && drawnSet.has(l.key) && tiles.get(l.key) === l) { var lb = l.b; if (x >= lb.x0 && x < lb.x0 + lb.size && z >= lb.z0 && z < lb.z0 + lb.size) return l; }
      var best = null; for (var i = 0; i < drawn.length; i++) { var r = drawn[i], b = r.b; if (x >= b.x0 && x < b.x0 + b.size && z >= b.z0 && z < b.z0 + b.size) { best = r; break; } }
      if (best) { last798 = best; return best; } if (onlyDrawn) return best;
      for (var zz = MAXZ + C.VDEPTH; zz >= 0; zz--) { var ti = W.tileIndexAtWrapped(f, zz, x, z), r2 = tiles.get(keyOf(zz, ti.x, ti.y)); if (r2 && r2.mesh) return r2; }
      return null;
    }
    function surf(r, x, z) {   // the height of the DRAWN sheet at a point: its two triangles (tiles.js's diagonal), the sea at 0
      var N = C.GRID, uv = W.tileUV(f, r.z, r.x, r.y, x, z), fx = Math.min(N - 1e-9, Math.max(0, uv.u * N)), fz = Math.min(N - 1e-9, Math.max(0, uv.v * N)), i = Math.floor(fx), j = Math.floor(fz), a = fx - i, c = fz - j, hv = r.hv;
      var h00 = Math.max(0, hv[j * (N + 1) + i]), h10 = Math.max(0, hv[j * (N + 1) + i + 1]), h01 = Math.max(0, hv[(j + 1) * (N + 1) + i]), h11 = Math.max(0, hv[(j + 1) * (N + 1) + i + 1]);
      return a + c <= 1 ? h00 + (h10 - h00) * a + (h01 - h00) * c : h11 + (h01 - h11) * (1 - a) + (h10 - h11) * (1 - c);
    }
    function groundUnder(x, z) { var r = recAt(x, z, false); return r ? surf(r, x, z) : 0; }
    function probe(x, z) { var r = recAt(x, z, false); if (!r) return null; return { h: surf(r, x, z), key: r.key, zoom: r.z, real: r.real, srcKey: r.srcKey, u0: r.u0, v0: r.v0, s: r.s, b: { x0: r.b.x0, z0: r.b.z0, size: r.b.size }, grid: C.GRID, drawn: drawnSet.has(r.key) }; }
    function loadingUnder(x, z) { var r = recAt(x, z, true); return !r || splitWait.has(r.key); }   // the tile the LOD wants there is still loading (the descent waits for it). W-TERRAIN: was "finer real data exists", which with the whole world z13 is ALWAYS true up high

    function seams() {   // every drawn pair sharing an edge: the largest height step along it, against the smaller skirt that must hide it (tiles.js)
      var D = drawn, pairs = 0, worst = null, maxRatio = 0;
      function along(A, B, vertical, cc, lo, hi) { var st = 0; for (var i = 0; i <= 32; i++) { var p = lo + (hi - lo) * i / 32, x = vertical ? cc : p, z = vertical ? p : cc; st = Math.max(st, Math.abs(surf(A, x, z) - surf(B, x, z))); } return st; }
      for (var i = 0; i < D.length; i++) for (var j = i + 1; j < D.length; j++) { var A = D[i], B = D[j], a = A.b, b = B.b, st = null, tol = 0.01 * Math.max(1, a.size / 1e4);
        var lo = Math.max(a.z0, b.z0), hi = Math.min(a.z0 + a.size, b.z0 + b.size), lx = Math.max(a.x0, b.x0), hx = Math.min(a.x0 + a.size, b.x0 + b.size);
        if (Math.abs(a.x0 + a.size - b.x0) < tol && hi > lo) st = along(A, B, true, b.x0, lo, hi); else if (Math.abs(b.x0 + b.size - a.x0) < tol && hi > lo) st = along(A, B, true, a.x0, lo, hi);
        else if (Math.abs(a.z0 + a.size - b.z0) < tol && hx > lx) st = along(A, B, false, b.z0, lx, hx); else if (Math.abs(b.z0 + b.size - a.z0) < tol && hx > lx) st = along(A, B, false, a.z0, lx, hx);
        if (st == null) continue; pairs++; var sk = Math.min(A.skirt, B.skirt), ratio = st / sk; if (ratio > maxRatio) { maxRatio = ratio; worst = { a: A.key, b: B.key, step: +st.toFixed(2), skirt: +sk.toFixed(1) }; } }
      return { drawn: D.length, pairs: pairs, maxRatio: +maxRatio.toFixed(3), worst: worst, ok: pairs > 0 && maxRatio < 1 };
    }
    var api = { update: update, setFrame: setFrame, H: groundUnder, probe: probe, loadingUnder: loadingUnder, seams: seams, stats: stats, group: group, material: material, u: u, tiles: tiles,
      frame: function () { return f; },
      drawnSig: function (x0, z0, x1, z1) { var s = 0, n = 0; for (var i = 0; i < drawn.length; i++) { var b = drawn[i].b; if (b.x0 > x1 || b.x0 + b.size < x0 || b.z0 > z1 || b.z0 + b.size < z0) continue; s = (s + Math.imul(drawn[i].gen | 0, 2654435761)) | 0; n++; } return s + ':' + n; },   /* 798: which sheets are drawn over a box (a road draped on them knows when the ground under it changed) */ drawnKeys: function () { return drawn.map(function (r) { return r.key; }); }, liveKeys: function () { return Array.from(tiles.keys()); }, inflightKeys: function () { return Array.from(inflight.keys()); },
      missingKeys: function () { return Array.from(missing); }, maxZ: MAXZ, sets: sets.map(function (s) { return s.id; }), have: have.size,
      remote: R, real: real, errOf: errOf };   // W-TERRAIN: the remote set (its health and credits) and the tree's own answers, for the bench
    return api;
  }

  /* the depth's clean slate between the far pass and everything near (the bird is never hidden by a mountain shrunk toward the eye) */
  function makeClearer(THREE, layer) {
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
    var m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false })); m.name = 'travel712:clear'; m.frustumCulled = false; m.renderOrder = -9.3;
    m.layers.set(layer == null ? C.LAYER : layer); m.onBeforeRender = function (r) { r.clearDepth(); }; return m;
  }

  return { C: C, speedAt: speedAt, horizon: horizon, farOf: farOf, keyOf: keyOf, childrenOf: childrenOf, sampleField: sampleField, fieldOf: fieldOf, boundsOf: boundsOf, tint: tint,
    makeMaterial: makeMaterial, makeStreamer: makeStreamer, makeClearer: makeClearer, version: 1, grey821: function () { return G821; }, C822: C822, C825: C825 };
})();
