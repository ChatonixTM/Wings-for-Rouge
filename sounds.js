/* Wings for Rouge: the birds' voices (window.WFR_SOUND), v2 - TONAL.
   v1 built the harsh birds from noise through a bandpass; on Marth's phone that read as "scratches", and he said it was
   not pleasing to hear on repeat (Oct 9). v2 makes every call from pitched sources only:
     tone() - a sine or triangle with gentle pitch glides (any number of points), an optional low-index FM modulator for
              a little grain, an optional formant (a peaking filter) for nasal or bright colour, vibrato, a soft lowpass
     breath() - a faint noise puff under a note, at -24 dB or less, never the body of a call (owl and crow only)
   Gentle attacks (15-80 ms) and soft releases; a 6 kHz lowpass on the whole bus; at vol 1 a call peaks <= 0.25.
   Every call varies: pitch +-6%, duration +-15%, note count, small timing jitter between notes, and one of 2-3 variants
   per species. FM ratios are never 1 (a ratio of 1 puts a sideband at 0 Hz: DC, a thump).
   The numbers say where the energy is; Marth's ear is the real test.

   API
     WFR_SOUND.init(ctx, destination, { isMuted })   ctx = the game's AudioContext; destination defaults to ctx.destination
     WFR_SOUND.setMuted(bool)                        silences the bus at once (cuts tails already ringing)
     WFR_SOUND.call(kind, { vol, distance, pan, notes, when, variant })
        kind: cardinal, cardinal:chip, bluejay, bluejay:pump, crow, falcon, owl, eagle, hawk
        vol 0..1 (default 0.7) · distance 0 close .. 1 far (-18 dB and a 2.5 kHz lowpass; the hawk defaults to 0.55)
        pan -1..1 · notes: play only the first N notes · when: seconds from now · variant: force one (0, 1, 2)
        returns true when it played; false when muted / not ready / at the voice cap (6)
     WFR_SOUND.near(kind, dist, pan, vol)   a call from a bird's home: dist 0 (beside her) .. 1 (edge of hearing)
     WFR_SOUND.ambient(dt, { mood, exclude, vol, pool })   optional background: one distant call every 6-14 s
     WFR_SOUND.KINDS
     WFR_SOUND.bed859 / bell859 / hush859            the city under her (859): see their own note near the end */
(function () {
  'use strict';
  var ctx = null, bus = null, busLp = null, noise = null, isMuted = null, voices = 0;
  var MAX_VOICES = 6, ambT = 8, rnd = Math.random, noBreath = false, last = null, stepsOn = 0, stepN = 0, rustleOn = 0, rustleN = 0;   // SU39: steps ringing now, steps played

  /* per-kind loudness, measured offline over many renders so the loudest variant peaks ~0.22 at vol 1, distance 0 */
  var CAL = { cardinal: 0.2, 'cardinal:chip': 0.22, bluejay: 0.14, 'bluejay:pump': 0.2, crow: 0.17, falcon: 0.19, owl: 0.21, eagle: 0.2, hawk: 0.165, gull: 0.16, pelican: 0.2, mongoose: 0.12, crab: 0.14, dolphin: 0.12 };   // SU39: the animals' levels DRAFT (unmeasured)

  function init(c, dest, opts) {
    if (!c) return false;
    if (opts && typeof opts.isMuted === 'function') isMuted = opts.isMuted;
    if (ctx === c && bus) return true;
    ctx = c; voices = 0; bell859At = -99;
    bus = c.createGain(); bus.gain.value = 1;
    busLp = c.createBiquadFilter(); busLp.type = 'lowpass'; busLp.frequency.value = 6000; busLp.Q.value = 0.5;
    bus.connect(busLp); busLp.connect(dest || c.destination);
    var len = Math.floor(c.sampleRate * 1), b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    noise = b;
    return true;
  }
  function setMuted(m) {
    if (!bus) return; var t = ctx.currentTime;
    bus.gain.cancelScheduledValues(t); bus.gain.setValueAtTime(bus.gain.value, t); bus.gain.linearRampToValueAtTime(m ? 0 : 1, t + 0.03);
  }

  /* ---------- a voice: every node it makes, disconnected when its last source ends ---------- */
  function keep(v, n) { v.nodes.push(n); return n; }
  function run(v, s, t0, t1) { v.srcs++; s.onended = function () { if (--v.srcs === 0) finish(v); }; s.start(t0); s.stop(t1); }
  function finish(v) {
    for (var i = 0; i < v.nodes.length; i++) { try { v.nodes[i].disconnect(); } catch (e) { /* already gone */ } }
    v.nodes.length = 0; if (v.rustle) rustleOn = 0; else if (v.step) stepsOn = Math.max(0, stepsOn - 1); else if (!v.bell) voices = Math.max(0, voices - 1);   // SU39: a step is counted apart from the calls; 859: so is a streetcar's bell
  }
  function envGain(v, t, dur, vol, atk, rel) {
    if (atk + rel > dur) { var k = dur / (atk + rel); atk *= k; rel *= k; }
    var g = keep(v, ctx.createGain());
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + atk);
    g.gain.setValueAtTime(vol, t + dur - rel); g.gain.linearRampToValueAtTime(0, t + dur);
    return g;
  }
  function glide(param, pts, t, mul) {   // pts: [[time, value], ...], exponential between points
    param.setValueAtTime(pts[0][1] * mul, t);
    for (var i = 1; i < pts.length; i++) param.exponentialRampToValueAtTime(pts[i][1] * mul, t + pts[i][0]);
  }

  /* ---------- the primitives ---------- */
  function tone(v, out, t, o) {
    var dur = o.dur, end = t + dur + 0.02;
    var g = envGain(v, t, dur, o.vol, o.atk != null ? o.atk : 0.02, o.rel != null ? o.rel : 0.06);
    var car = keep(v, ctx.createOscillator()); car.type = o.type || 'sine'; glide(car.frequency, o.pts, t, 1);
    car.connect(g); run(v, car, t, end);
    var h = null;
    if (o.harm) {
      h = keep(v, ctx.createOscillator()); var hg = keep(v, ctx.createGain());
      glide(h.frequency, o.pts, t, 2); hg.gain.value = o.harm; h.connect(hg); hg.connect(g); run(v, h, t, end);
    }
    var fMid = Math.sqrt(o.pts[0][1] * o.pts[o.pts.length - 1][1]);
    if (o.fm) {   // [ratio, index]: deviation = index * modulator frequency, so the grain follows the glide
      var m = keep(v, ctx.createOscillator()), mg = keep(v, ctx.createGain());
      glide(m.frequency, o.pts, t, o.fm[0]); glide(mg.gain, o.pts, t, o.fm[0] * o.fm[1]);
      m.connect(mg); mg.connect(car.frequency); run(v, m, t, end);
    }
    if (o.vib) {  // [rate Hz, depth as a fraction of pitch]
      var l = keep(v, ctx.createOscillator()), lg = keep(v, ctx.createGain());
      l.frequency.value = o.vib[0]; lg.gain.value = o.vib[1] * fMid; l.connect(lg); lg.connect(car.frequency);
      if (h) { var lg2 = keep(v, ctx.createGain()); lg2.gain.value = o.vib[1] * fMid * 2; l.connect(lg2); lg2.connect(h.frequency); }
      run(v, l, t, end);
    }
    var tail = g;
    if (o.trem) { // [rate, depth]: gain swings (1 - 2*depth) .. 1
      var tg = keep(v, ctx.createGain()), tl = keep(v, ctx.createOscillator()), tlg = keep(v, ctx.createGain());
      tg.gain.value = 1 - o.trem[1]; tl.frequency.value = o.trem[0]; tlg.gain.value = o.trem[1];
      tl.connect(tlg); tlg.connect(tg.gain); tail.connect(tg); tail = tg; run(v, tl, t, end);
    }
    if (o.formant) { // [freq, Q, dB]
      var pk = keep(v, ctx.createBiquadFilter()); pk.type = 'peaking';
      pk.frequency.value = o.formant[0]; pk.Q.value = o.formant[1]; pk.gain.value = o.formant[2]; tail.connect(pk); tail = pk;
    }
    if (o.lp) {
      var lp = keep(v, ctx.createBiquadFilter()); lp.type = 'lowpass'; lp.frequency.value = o.lp; lp.Q.value = 0.5; tail.connect(lp); tail = lp;
    }
    tail.connect(out);
  }
  function breath(v, out, t, fc, dur, vol) {   // a faint puff of air under a note's onset
    if (noBreath) return;
    var g = envGain(v, t, dur, vol, dur * 0.4, dur * 0.6);
    var bp = keep(v, ctx.createBiquadFilter()); bp.type = 'bandpass'; bp.frequency.value = fc; bp.Q.value = 0.8;
    var ns = keep(v, ctx.createBufferSource()); ns.buffer = noise; ns.loop = true;
    ns.connect(bp); bp.connect(g); g.connect(out);
    v.srcs++; ns.onended = function () { if (--v.srcs === 0) finish(v); };
    ns.start(t, rnd() * 0.8); ns.stop(t + dur + 0.01);
  }

  /* ---------- recipe helpers ---------- */
  function j(a) { return 1 + (rnd() * 2 - 1) * a; }                         // +-a jitter factor
  function ri(lo, hi) { return lo + Math.floor(rnd() * (hi - lo + 1)); }    // integer lo..hi
  function T(o) { return function (v, out, t) { tone(v, out, t, o); }; }
  function Br(fc, dur, vol) { return function (v, out, t) { breath(v, out, t, fc, dur, vol); }; }
  function N(at, dur) { return { at: at, dur: dur, parts: Array.prototype.slice.call(arguments, 2) }; }
  function seq(count, gap, make) {   // count notes, each gap apart (with +-8% timing jitter); make(i) -> [dur, parts...]
    var n = [], t = 0;
    for (var i = 0; i < count; i++) { var m = make(i); n.push(N.apply(null, [t, m[0]].concat(m.slice(1)))); t += Math.max(m[0] + 0.03, gap * j(0.08)); }
    return n;
  }
  function after(a, b, gap) { var last = a[a.length - 1], s = last.at + last.dur + gap; return a.concat(b.map(function (x) { x.at += s; return x; })); }

  /* ---------- the recipes: (P = pitch factor, D = duration factor, V = variant) -> notes ---------- */
  var R = {
    /* Northern Cardinal: clear whistles. 0 = "cheer cheer cheer, purty-purty", 1 = "what-cheer" pairs, 2 = purty run */
    cardinal: function (P, D, V) {
      function cheer() { var d = 0.22 * D * j(0.08), q = P * j(0.015); return [d, T({ pts: [[0, 2600 * q], [d, 1700 * q]], dur: d, vol: 0.9, harm: 0.08, atk: 0.02, rel: 0.07 })]; }
      function purty() { var d = 0.09 * D * j(0.08), q = P * j(0.015); return [d, T({ pts: [[0, 1800 * q], [d, 2400 * q]], dur: d, vol: 0.75, harm: 0.08, atk: 0.018, rel: 0.04 })]; }
      if (V === 0) return after(seq(ri(2, 4), 0.3 * D, cheer), seq(ri(3, 5), 0.14 * D, purty), 0.12 * D * j(0.2));
      if (V === 1) {   // "what-cheer": a short rising slur, then the long falling one, as one note
        return seq(ri(2, 3), 0.62 * D, function () {
          var q = P * j(0.015), du = 0.1 * D * j(0.08), dd = 0.24 * D * j(0.08);
          return [du + 0.03 + dd, T({ pts: [[0, 1500 * q], [du, 2700 * q]], dur: du, vol: 0.7, harm: 0.08, atk: 0.02, rel: 0.03 }),
            function (v, out, t) { tone(v, out, t + du + 0.03, { pts: [[0, 2900 * q], [dd, 1800 * q]], dur: dd, vol: 0.9, harm: 0.08, atk: 0.02, rel: 0.07 }); }];
        });
      }
      return seq(ri(4, 7), 0.15 * D, function () { var d = 0.1 * D * j(0.08), q = P * j(0.02); return [d, T({ pts: [[0, 1700 * q], [d, 2500 * q]], dur: d, vol: 0.8, harm: 0.08, atk: 0.018, rel: 0.045 })]; });
    },
    /* the cardinal's short "chip" (softened: a 15 ms attack) */
    'cardinal:chip': function (P, D) {
      return seq(ri(1, 2), 0.2 * D, function () { var d = 0.06 * D * j(0.1), q = P * j(0.02); return [d, T({ pts: [[0, 4000 * q], [d, 3500 * q]], dur: d, vol: 0.8, harm: 0.05, atk: 0.015, rel: 0.035 })]; });
    },
    /* Blue Jay: 0 = a bright FM "jay-jay" (1-3), 1 = the musical "queedle", 2 = the pump */
    bluejay: function (P, D, V) {
      if (V === 2) return R['bluejay:pump'](P, D);
      if (V === 1) {
        return seq(ri(2, 3), 0.28 * D, function () { var d = 0.18 * D * j(0.1), q = P * j(0.02);
          return [d, T({ pts: [[0, 1300 * q], [d * 0.5, 2000 * q], [d, 1400 * q]], dur: d, vol: 0.85, fm: [2, 0.25], atk: 0.02, rel: 0.06 })]; });
      }
      return seq(ri(1, 3), 0.32 * D, function () { var d = 0.2 * D * j(0.1), q = P * j(0.02);
        return [d, T({ pts: [[0, 1500 * q], [0.04, 1650 * q], [d, 1150 * q]], dur: d, vol: 0.85, fm: [2, 0.8], formant: [2600, 1.5, 5], lp: 4500, atk: 0.02, rel: 0.07 })]; });
    },
    /* the Blue Jay's "pump": two or three rising notes with a soft 20 Hz flutter */
    'bluejay:pump': function (P, D) {
      return seq(ri(2, 3), 0.22 * D, function () { var d = 0.14 * D * j(0.1), q = P * j(0.02);
        return [d, T({ pts: [[0, 900 * q], [d, 1500 * q]], dur: d, vol: 0.85, harm: 0.25, fm: [2, 0.2], trem: [20, 0.2], atk: 0.02, rel: 0.05 })]; });
    },
    /* American Crow: a warm, rounded "caw" - a triangle ~600-900 Hz with a quick downward bend and a nasal formant.
       0 = 2-4 caws each a little lower, 1 = 2-3 slow low "caaw"s, 2 = "ca-ca-caaw" */
    crow: function (P, D, V) {
      function caw(f, d, vol) {
        return [d, T({ pts: [[0, f], [0.05, f * 1.04], [d * 0.45, f * 0.84], [d, f * 0.78]], dur: d, vol: vol, type: 'triangle', fm: [2, 0.4],
          formant: [1250, 2.5, 7], lp: 2600, atk: 0.025, rel: 0.09 }), Br(1300, Math.min(0.05, d * 0.3), 0.012)];
      }
      if (V === 1) return seq(ri(2, 3), 0.55 * D, function (i) { return caw(780 * P * j(0.02) * (1 - 0.03 * i), 0.4 * D * j(0.1), 0.9); });
      if (V === 2) return seq(3, 0.22 * D, function (i) { return i < 2 ? caw(880 * P * j(0.02), 0.14 * D * j(0.1), 0.7) : caw(820 * P * j(0.02), 0.34 * D * j(0.1), 0.9); });
      return seq(ri(2, 4), 0.4 * D, function (i) { return caw(840 * P * j(0.02) * (1 - 0.04 * i), 0.3 * D * j(0.1), 0.9); });
    },
    /* Peregrine: a light tonal "kek-kek-kek" of short FM blips. 0 = 3-7 quick, 1 = 3-5 slower and lower, 2 = a wail then keks */
    falcon: function (P, D, V) {
      function kek(f) { var d = 0.075 * D * j(0.1); return [d, T({ pts: [[0, f], [d, f * 0.88]], dur: d, vol: 0.8, fm: [1.5, 0.5], lp: 4500, atk: 0.015, rel: 0.04 })]; }
      if (V === 1) return seq(ri(3, 5), 0.2 * D, function () { return kek(1800 * P * j(0.02)); });
      if (V === 2) {
        var wail = seq(1, 0, function () { var d = 0.32 * D * j(0.1); return [d, T({ pts: [[0, 1600 * P], [0.12, 2200 * P], [d, 1500 * P]], dur: d, vol: 0.8, fm: [1.5, 0.3], lp: 4500, atk: 0.03, rel: 0.1 })]; });
        return after(wail, seq(ri(2, 3), 0.13 * D, function () { return kek(2100 * P * j(0.02)); }), 0.12 * D);
      }
      return seq(ri(3, 7), 0.13 * D, function () { return kek(2100 * P * j(0.02)); });
    },
    /* Great Horned Owl: round, soft hoots. 0 = "hoo, hoo-hoo, hoo, hoo", 1 = four, 2 = three slow */
    owl: function (P, D, V) {
      var sets = [
        [[0, 0.25, 365], [0.45, 0.15, 352], [0.66, 0.15, 350], [1.05, 0.3, 340], [1.6, 0.3, 334]],
        [[0, 0.3, 360], [0.5, 0.15, 350], [0.7, 0.15, 348], [1.15, 0.35, 336]],
        [[0, 0.3, 350], [0.6, 0.3, 344], [1.2, 0.35, 335]],
      ];
      return sets[V].map(function (h, i) {
        var d = h[1] * D * j(0.08), f = h[2] * P;
        return N(i ? h[0] * D * j(0.04) : 0, d, T({ pts: [[0, f], [d, f * 0.97]], dur: d, vol: 0.9, harm: 0.05, vib: [5, 0.01], atk: Math.min(0.06, d * 0.3), rel: Math.min(0.12, d * 0.5) }),
          Br(500, 0.03, 0.01));
      });
    },
    /* Bald Eagle (its honest call): thin whistles "kleek kik-ik-ik". 0 = kleek + 3-5 iks, 1 = two kleeks + 2-4 iks, 2 = 4-6 iks */
    eagle: function (P, D, V) {
      function kleek() { var d = 0.1 * D * j(0.08), q = P * j(0.015); return [d, T({ pts: [[0, 3200 * q], [d, 2600 * q]], dur: d, vol: 0.85, harm: 0.06, fm: [2, 0.12], atk: 0.015, rel: 0.04 })]; }
      function ik() { var d = 0.05 * D * j(0.08), q = P * j(0.02); return [d, T({ pts: [[0, 3400 * q], [d, 3200 * q]], dur: d, vol: 0.7, harm: 0.05, atk: 0.015, rel: 0.03 })]; }
      if (V === 2) return seq(ri(4, 6), 0.08 * D, ik);
      return after(seq(V === 1 ? 2 : 1, 0.18 * D, kleek), seq(V === 1 ? ri(2, 4) : ri(3, 5), 0.08 * D, ik), 0.06 * D);
    },
    /* the HAWK: a distant, clean, descending "kee-eeer" 2.6 -> 1.2 kHz over ~1.4 s, slight vibrato, soft lowpass.
       0 = one cry, 1 = a cry then a shorter, lower echo, 2 = a longer "kee" before the fall */
    hawk: function (P, D, V) {
      function cry(d, q, hold) {
        return [d, T({ pts: [[0, 2300 * q], [0.15 * hold, 2600 * q], [d * 0.6, 1700 * q], [d, 1200 * q]], dur: d, vol: 0.9, harm: 0.15, fm: [2, 0.12],
          vib: [6, 0.012], lp: 3200, atk: 0.08, rel: 0.5 })];
      }
      if (V === 1) return seq(2, 1.75 * D, function (i) { return i ? cry(0.9 * D * j(0.08), P * 0.94, 1) : cry(1.4 * D * j(0.08), P, 1); });
      if (V === 2) return seq(1, 0, function () { return cry(1.6 * D * j(0.08), P, 2); });
      return seq(1, 0, function () { return cry(1.4 * D * j(0.08), P, 1); });
    },
    /* SU39 · THE ISLAND'S ANIMALS (board 778; Marth, Nov 11 2026, verbatim: "Animals need to make noise"). Same tonal rules as the birds.
       LAUGHING GULL: a run of falling "kyah" notes, nasal (a formant), quickening. 0 = the laugh, 1 = one long call */
    gull: function (P, D, V) {
      function kyah(f, d, vol) { return [d, T({ pts: [[0, f * 0.92], [d * 0.25, f], [d, f * 0.72]], dur: d, vol: vol, type: 'triangle', fm: [2.5, 0.3], formant: [1500, 3, 8], lp: 3200, atk: 0.02, rel: 0.06 })]; }
      if (V === 1) return seq(1, 0, function () { return kyah(1150 * P, 0.42 * D * j(0.08), 0.9); });
      var n = ri(4, 7); return seq(n, 0.2 * D, function (i) { return kyah(1250 * P * (1 - 0.035 * i), (0.17 - 0.008 * i) * D * j(0.08), 0.85); });
    },
    /* BROWN PELICAN: mostly quiet; a low soft grunt or two */
    pelican: function (P, D, V) { return seq(ri(1, 2), 0.32 * D, function () { var d = 0.2 * D * j(0.1); return [d, T({ pts: [[0, 190 * P], [d, 140 * P]], dur: d, vol: 0.9, type: 'triangle', harm: 0.3, lp: 900, atk: 0.03, rel: 0.08 })]; }); },
    /* MONGOOSE: a quick bright chitter */
    mongoose: function (P, D, V) { return seq(ri(5, 9), 0.06 * D, function (i) { var d = 0.04 * D * j(0.15), f = 2100 * P * j(0.05); return [d, T({ pts: [[0, f], [d, f * 1.18]], dur: d, vol: 0.7, fm: [1.5, 0.2], lp: 4200, atk: 0.006, rel: 0.02 })]; }); },
    /* LAND CRAB: two or three tiny dry clicks of the claws */
    crab: function (P, D, V) { return seq(ri(2, 3), 0.09 * D, function () { var d = 0.018 * j(0.2), f = 3200 * P * j(0.08); return [d, T({ pts: [[0, f], [d, f * 0.7]], dur: d, vol: 0.6, type: 'triangle', lp: 5000, atk: 0.002, rel: 0.012 })]; }); },
    /* BOTTLENOSE DOLPHIN: a rising whistle that bends, sometimes twice */
    dolphin: function (P, D, V) { return seq(ri(1, 2), 0.5 * D, function () { var d = 0.38 * D * j(0.1); return [d, T({ pts: [[0, 2300 * P], [d * 0.4, 3600 * P], [d * 0.7, 3100 * P], [d, 4200 * P]], dur: d, vol: 0.75, vib: [9, 0.01], lp: 5200, atk: 0.03, rel: 0.08 })]; }); },
  };
  var VARIANTS = { cardinal: 3, 'cardinal:chip': 1, bluejay: 3, 'bluejay:pump': 1, crow: 3, falcon: 3, owl: 3, eagle: 3, hawk: 3, gull: 2, pelican: 1, mongoose: 1, crab: 1, dolphin: 1 };
  var VOICE_LP = { owl: 900 };          // the owl is all chest
  var DEFAULT_DIST = { hawk: 0.55 };    // the hawk is heard far away unless the game says otherwise
  var KINDS = Object.keys(R);

  function call(kind, o) {
    o = o || {};
    if (!ctx || !bus || !R[kind]) return false;
    if (isMuted && isMuted()) return false;
    if (voices >= MAX_VOICES) return false;
    var P = j(0.06), D = j(0.15);
    var V = o.variant != null ? Math.min(VARIANTS[kind] - 1, Math.max(0, o.variant | 0)) : Math.floor(rnd() * VARIANTS[kind]);
    var notes = R[kind](P, D, V);
    if (o.notes > 0) notes = notes.slice(0, o.notes);
    last = { kind: kind, variant: V, notes: notes.length, pitch: +P.toFixed(3), dur: +D.toFixed(3) };
    var vol = o.vol != null ? Math.max(0, Math.min(1, o.vol)) : 0.7;
    var dist = Math.max(0, Math.min(1, o.distance != null ? o.distance : (DEFAULT_DIST[kind] || 0)));
    var v = { nodes: [], srcs: 0 };
    voices++;
    var vg = keep(v, ctx.createGain());
    vg.gain.value = vol * (CAL[kind] || 1) * Math.pow(10, (-18 * dist) / 20);
    var head = vg, tail = vg;
    if (VOICE_LP[kind]) { var lp0 = keep(v, ctx.createBiquadFilter()); lp0.type = 'lowpass'; lp0.frequency.value = VOICE_LP[kind]; lp0.Q.value = 0.5; lp0.connect(vg); head = lp0; }
    if (dist > 0) {
      var lp = keep(v, ctx.createBiquadFilter()); lp.type = 'lowpass'; lp.Q.value = 0.5;
      lp.frequency.value = 20000 * Math.pow(2500 / 20000, dist); tail.connect(lp); tail = lp;
    }
    if (o.pan && ctx.createStereoPanner) {
      var pn = keep(v, ctx.createStereoPanner()); pn.pan.value = Math.max(-1, Math.min(1, o.pan)); tail.connect(pn); tail = pn;
    }
    tail.connect(bus);
    var t0 = ctx.currentTime + 0.01 + (o.when > 0 ? o.when : 0);
    for (var i = 0; i < notes.length; i++) for (var k = 0; k < notes[i].parts.length; k++) notes[i].parts[k](v, head, t0 + notes[i].at);
    if (!v.srcs) finish(v);
    return true;
  }

  /* a call from a bird's home: dist 0 = beside her, 1 = the edge of hearing (silent beyond) */
  function near(kind, dist, pan, vol) {
    if (!(dist >= 0) || dist >= 1) return false;
    return call(kind, { distance: dist, pan: pan || 0, vol: vol != null ? vol : 0.8 });
  }

  /* ---------- optional background: a distant bird now and then ---------- */
  var MOODS = {
    day: ['cardinal', 'cardinal', 'cardinal:chip', 'bluejay', 'bluejay:pump', 'crow'],
    dusk: ['cardinal', 'crow', 'owl', 'bluejay:pump'],
    night: ['owl', 'owl', 'owl'],
    storm: [],
  };
  function ambient(dt, o) {
    o = o || {};
    if (!ctx) return null;
    ambT -= Math.min(0.25, Math.max(0, dt || 0));
    if (ambT > 0) return null;
    ambT = 6 + rnd() * 8;
    var pool = (o.pool || MOODS[o.mood] || MOODS.day).filter(function (k) { return k.split(':')[0] !== o.exclude; });
    if (!pool.length) return null;
    var k = pool[Math.floor(rnd() * pool.length)];
    var ok = call(k, { vol: o.vol != null ? o.vol : 0.5, distance: 0.65 + rnd() * 0.35, pan: (rnd() * 2 - 1) * 0.85 });
    return ok ? k : null;
  }

  /* for the offline bench only: a seeded random, and a switch to render without the breath */
  function seed(s) {
    if (s == null) { rnd = Math.random; return; }
    var a = s >>> 0;
    rnd = function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  var windV = null;
  function windState() {   /* 683 A bench: what the whistle was last asked for (the TARGET gain and band: what ships), how often, and the gain's value now */
    if (!windV) return { made: false, calls: 0, level: null, gain: null, freq: null, at: null, now: null, state: ctx ? ctx.state : null };
    return { made: true, calls: windV.n, level: windV.last.L, gain: windV.last.gain, freq: windV.last.freq, at: windV.last.t, now: windV.g.gain.value, state: ctx ? ctx.state : null };
  }
  function wind(level) {   /* 673 V2 (b): the stoop's wind whistle: the noise buffer looped through a bandpass that rises with the dive, on the bus (muted with it). Called each frame of a dive; it fades by itself 0.3 s after the last call, so no mode has to switch it off */
    if (!ctx || !bus || !noise) return false; var t = ctx.currentTime;
    if (!windV) { var s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; var f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.6; var g = ctx.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(bus); s.start(t); windV = { f: f, g: g, n: 0, last: { L: 0, gain: 0, freq: 0, t: 0 } }; }
    var L = Math.max(0, Math.min(1, level || 0));
    var F = 250 + 650 * L, G = 0.015 * L;   /* 683 A: a low rush (250 -> 900 Hz) at a fifth of the old gain (0.07 -> 0.015). Marth, Oct 22: "the annoying dive sound" */
    windV.f.frequency.setTargetAtTime(F, t, 0.1);
    windV.g.gain.cancelScheduledValues(t); windV.g.gain.setTargetAtTime(G, t, 0.08); windV.last.L = L; windV.last.gain = G; windV.last.freq = F; windV.last.t = t; windV.n++; windV.g.gain.setTargetAtTime(0, t + 0.3, 0.12);
    return true;
  }
  /* SU39 · FOOTSTEPS (board 778; Marth, Nov 11 2026, verbatim: "Slight putter patter for the birds and slight heavier sound do the eagle hawk etc and other
     animals"). One step: a soft tonal tap (a sine dropping fast in pitch, no click: a 4 ms attack) and, on grass, a faint brush of air under it. weight
     0 = a small bird (high, light, short: the pitter-patter), 1 = an eagle or a deer (lower, longer, a little louder: a padded thud). surface: 'grass'
     (default), 'wood' (a hollow knock, no brush), 'sand' (softer, a duller brush), 'stone' (a short dry tap). Never more than 2 steps ringing; muted with the bus. */
  function step(o) {
    o = o || {};
    if (!ctx || !bus || (isMuted && isMuted()) || stepsOn >= 2) return false;
    var w = Math.max(0, Math.min(1, o.weight || 0)), sf = o.surface || 'grass', vol = (o.vol != null ? o.vol : 0.6) * Math.pow(10, (-18 * Math.max(0, Math.min(1, o.distance || 0))) / 20);
    var f0 = (1400 - 1150 * w) * j(0.08), f1 = f0 * (sf === 'wood' ? 0.62 : 0.45), d = (0.035 + 0.06 * w) * j(0.12), pk = (0.05 + 0.05 * w) * vol * (sf === 'sand' ? 0.6 : 1);
    var v = { nodes: [], srcs: 0, step: true }, vg = keep(v, ctx.createGain()); vg.gain.value = 1; stepsOn++; stepN++;
    var tail = vg; if (o.pan && ctx.createStereoPanner) { var pn = keep(v, ctx.createStereoPanner()); pn.pan.value = Math.max(-1, Math.min(1, o.pan)); vg.connect(pn); tail = pn; } tail.connect(bus);
    var t = ctx.currentTime + 0.005 + (o.when > 0 ? o.when : 0);
    tone(v, vg, t, { pts: [[0, f0], [d, f1]], dur: d, vol: pk, type: sf === 'wood' ? 'triangle' : 'sine', atk: 0.004, rel: d * 0.7, lp: sf === 'stone' ? 5000 : 2200 + 1600 * (1 - w) });
    if (sf === 'grass' || sf === 'sand') breath(v, vg, t, sf === 'sand' ? 1800 : 3200 - 1400 * w, d * 1.6, pk * (sf === 'sand' ? 0.35 : 0.5));
    return true;
  }
  /* SU39 · A PLACE'S PHRASE (board 779 (5): "an ocarina of time inspired country introduction"; ours, nothing of Nintendo's): four or five soft notes
     under a name rising over the view. 'sea': open fifths climbing, airy (the water ahead); 'land': a warm rise that settles home on its root; 'found':
     a bright little turn for a place she discovers. Triangle and sine only, slow attacks, long tails, a soft fifth under the last note. */
  var PHR = { sea: [[0, 62, 0.5], [0.32, 69, 0.5], [0.64, 74, 0.55], [1.0, 76, 1.4, 69]], land: [[0, 67, 0.4], [0.26, 71, 0.4], [0.52, 74, 0.45], [0.8, 72, 0.5], [1.12, 67, 1.5, 60]],
    found: [[0, 72, 0.3], [0.2, 76, 0.3], [0.4, 79, 0.35], [0.62, 84, 1.2, 76]],
    /* 781 (ours): 'get', a find held up: a quick climb in A major that leaps a sixth and rings, the third under it; 'door', the Haven's door: low, a
       question that turns warm; 'haven', the garden's arrival: a lilting fall and rise that lands home; 'buy', a purchase: two bright steps and a bell */
    get: [[0, 64, 0.16], [0.11, 68, 0.16], [0.22, 71, 0.18], [0.36, 73, 0.22], [0.56, 81, 1.5, 73], [0.62, 88, 1.0]],
    door: [[0, 57, 0.6], [0.45, 60, 0.55], [0.9, 64, 0.6], [1.35, 69, 1.6, 61]],
    haven: [[0, 74, 0.35], [0.3, 72, 0.35], [0.6, 69, 0.4], [0.95, 71, 0.4], [1.3, 74, 0.45], [1.7, 78, 1.6, 66]],
    buy: [[0, 79, 0.12], [0.1, 84, 0.18], [0.24, 91, 0.7, 84]],
    /* 782 #129 (ours): 'crack', the shell giving: two tiny high ticks; 'hatch', its first look: a slow rise in F that turns and settles home, a sixth under it;
       'count' and 'go', the Race's start (one soft note each second, then a leap); 'win', a little climb that rings */
    crack: [[0, 91, 0.05], [0.05, 86, 0.08]],
    hatch: [[0, 65, 0.42], [0.36, 69, 0.42], [0.72, 72, 0.5], [1.14, 77, 0.7, 69], [1.7, 76, 0.36], [2.0, 74, 0.36], [2.32, 72, 1.9, 65]],
    count: [[0, 76, 0.22]], go: [[0, 76, 0.12], [0.12, 83, 0.7, 76]],
    win: [[0, 72, 0.15], [0.14, 76, 0.15], [0.28, 79, 0.15], [0.44, 84, 0.5], [0.8, 83, 0.2], [1.0, 84, 1.4, 76]],
    /* 783 #130 (ours): 'country', a land rising out of the sea under its name: a slow climb in D from the A below, a step past the octave, and it lands
       wide on the sixth with the fifth under it; 'call', a rumour that pulls her inland: a question that turns and hangs */
    country: [[0, 57, 0.55, 50], [0.42, 62, 0.5], [0.84, 66, 0.55], [1.3, 69, 0.5], [1.72, 71, 0.45], [2.08, 74, 0.55], [2.56, 78, 2.4, 69]],
    call: [[0, 74, 0.5], [0.45, 71, 0.45], [0.9, 76, 1.7, 67]],
    /* 781 #133 (ours): 'stat', a chick's strength reaches a level: a quick bright pair; 'level', her level: a climb in G that leaps and rings over its fifth;
       'levelBig', a level that gives her something new: the climb carried two steps higher to a held top over the octave; 'grow', the chick's new form:
       a rise in C that turns and lands home, the root under it */
    stat: [[0, 84, 0.12], [0.1, 88, 0.5, 81]],
    level: [[0, 67, 0.14], [0.1, 71, 0.14], [0.2, 74, 0.16], [0.32, 79, 0.9, 72]],
    levelBig: [[0, 67, 0.14], [0.1, 71, 0.14], [0.2, 74, 0.14], [0.3, 79, 0.18], [0.44, 83, 0.2], [0.6, 86, 1.4, 74]],
    grow: [[0, 72, 0.3], [0.24, 76, 0.3], [0.48, 79, 0.35], [0.76, 84, 0.4], [1.1, 83, 0.3], [1.36, 84, 1.6, 72]] };
  function phrase(kind, o) {
    o = o || {}; var P2 = PHR[kind] || PHR.land;
    if (!ctx || !bus || (isMuted && isMuted()) || voices >= MAX_VOICES) return false;
    var v = { nodes: [], srcs: 0 }, vg = keep(v, ctx.createGain()); vg.gain.value = o.vol != null ? o.vol : 0.5; vg.connect(bus); voices++;
    var hz = function (m) { return 440 * Math.pow(2, (m - 69) / 12); }, t0 = ctx.currentTime + 0.02;
    for (var i = 0; i < P2.length; i++) { var n = P2[i], f = hz(n[1]);
      tone(v, vg, t0 + n[0], { pts: [[0, f], [n[2], f * 0.998]], dur: n[2], vol: 0.11, type: 'triangle', atk: 0.06, rel: n[2] * 0.6, lp: 3000, vib: n[2] > 1 ? [4.5, 0.004] : null });
      if (n[3]) tone(v, vg, t0 + n[0] + 0.05, { pts: [[0, hz(n[3])], [n[2], hz(n[3])]], dur: n[2], vol: 0.06, atk: 0.2, rel: n[2] * 0.7, lp: 2000 }); }
    return true;
  }
  /* 798 · LEAVES ON HER WINGS (Marth, Nov 13 2026: "you can't descend past the tree line"): as she passes through a crown, a soft dry rustle: four to six
     short puffs of high filtered noise, scattered over ~0.3 s, a little lower and fuller for a big bird (weight 0..1). One at a time; muted with the bus. */
  function rustle(o) {
    o = o || {};
    if (!ctx || !bus || !noise || (isMuted && isMuted()) || rustleOn) return false;
    var w = Math.max(0, Math.min(1, o.weight || 0)), vol = (o.vol != null ? o.vol : 0.5), v = { nodes: [], srcs: 0, rustle: true }, vg = keep(v, ctx.createGain()); vg.gain.value = 1; vg.connect(bus); rustleOn = 1; rustleN++;
    var t0 = ctx.currentTime + 0.005, n = ri(4, 6);
    for (var i = 0; i < n; i++) { var t = t0 + rnd() * 0.3, d = (0.035 + 0.05 * rnd()) * (1 + 0.5 * w), g = envGain(v, t, d, 0.05 * vol * j(0.3), d * 0.15, d * 0.85);
      var bp = keep(v, ctx.createBiquadFilter()); bp.type = 'bandpass'; bp.frequency.value = (4200 - 1600 * w) * j(0.25); bp.Q.value = 1.1;
      var ns = keep(v, ctx.createBufferSource()); ns.buffer = noise; ns.connect(bp); bp.connect(g); g.connect(vg); run(v, ns, t, t + d + 0.01); }
    return true;
  }
  /* 859 / 778 · THE CITY UNDER HER (Marth, Dec 15 2026, board row 859: "i want it to look and play like a bigger gta"). Up to three quiet beds and one
     bell; world-traffic.js (hear859) says how much, from the cars and people really near her. Nothing new is loaded or held: a bed is wind()'s shape, the
     one noise buffer looped through filters onto the muted bus, and it fades by itself half a second after the last call. The buffer turns so slowly
     (hum: an 11 s loop) that it is never heard going round, and the two filters (Q -6 dB: no ring) keep it between about 100 and 600 Hz: warm, no hiss.
     Levels are DRAFT, his ear decides. In an offline model (tests/offline-ear.js), dB(A): ordinary rain -47; the hum 40 m over Kingston at 8 a.m. -56, over
     Toronto -52, the fullest; a car going by 6 m away -57; the bell 40 m away -43 at its loudest moment; a cardinal's call -19.
       bed859(id, { L, lp, pan, tc })   'hum', 'passA' or 'passB'; L 0..1. Asked about ten times a second
       bell859({ dist, pan, pitch })    two soft strokes, dist 0 beside her .. 1 silent. Refused within 8 s of the last: never a string, whoever asks
       hush859()                        all of it down to nothing now, a bell in the middle of its strokes too (a pause, a board, the app left, a fault) */
  var BED859 = { hum: { G: 0.042, rate: 0.09, hp: 90, lp: 420 }, passA: { G: 0.032, rate: 0.13, hp: 130, lp: 650 }, passB: { G: 0.032, rate: 0.17, hp: 130, lp: 650 } };
  var BELL859 = [[1, 1, 0.3], [2, 0.36, 0.2], [2.76, 0.2, 0.12], [5.4, 0.04, 0.05]], beds859 = {}, bell859At = -99, bellG859 = null, bells859 = 0, made859 = 0;   // the bell's partials: [ratio, loudness, seconds to fall to a third]
  function can859() { return !!(ctx && bus && noise && ctx.state === 'running' && !(isMuted && isMuted())); }   // the game's own rule: her tap started the sound, and it is on. Never started from here
  function dial859(v) { return { from: v, to: v, t: 0, tc: 1, off: 1e9 }; }   // the last order a dial was given: from, to, when, how slowly, and when it lets itself down to nothing
  function ease859(p, d, v, t, tc, hold) {   // where the dial stands now is worked out from its last order, never read back from it (a browser that answers late would make the hum flutter); the old orders are wiped first, so an hour over a town never piles them up
    var u = Math.min(t, d.off), now = (d.to + (d.from - d.to) * Math.exp(-(u - d.t) / d.tc)) * (t > d.off ? Math.exp(-(t - d.off) / 0.15) : 1);
    p.cancelScheduledValues(0); p.setValueAtTime(now, t); p.setTargetAtTime(v, t, tc); d.from = now; d.to = v; d.t = t; d.tc = tc; d.off = 1e9; if (hold) { d.off = t + hold; p.setTargetAtTime(0, d.off, 0.15); }
  }
  function drop859(id, soft) {   // let a bed's nodes go: at once, or (soft) after a fade too short to notice
    var b = beds859[id], off; if (!b) return; delete beds859[id];
    off = function () { for (var i = 0; i < b.n.length; i++) { try { b.n[i].disconnect(); } catch (e) { /* already gone */ } } };
    try { if (soft && b.c === ctx) { ease859(b.g.gain, b.dG, 0, ctx.currentTime, 0.03); b.n[0].onended = off; b.n[0].stop(ctx.currentTime + 0.3); return; } b.n[0].stop(); } catch (e) { /* already stopped */ }
    off();
  }
  function bed859(id, o) {
    var K = BED859[id], b = beds859[id], t, L, pan, s, hp, lp, g; if (b && b.c !== ctx) { drop859(id); b = null; }   // the page made a new context: this bed belonged to the old one
    if (!K || !ctx || !bus || !noise || ctx.state !== 'running') return false;
    t = ctx.currentTime; L = can859() ? Math.max(0, Math.min(1, o.L || 0)) : 0; pan = Math.max(-0.8, Math.min(0.8, o.pan || 0));
    if (!b) {
      if (L < 0.004) return false;
      s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; s.playbackRate.value = K.rate; hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = K.hp; hp.Q.value = -6;
      lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.lp || K.lp; lp.Q.value = -6; g = ctx.createGain(); g.gain.value = 0; s.connect(hp); hp.connect(lp); lp.connect(g);
      b = beds859[id] = { c: ctx, n: [s, hp, lp, g], lp: lp, g: g, pn: null, quiet: 0, dG: dial859(0), dF: dial859(o.lp || K.lp), dP: dial859(pan) }; made859++;
      if (ctx.createStereoPanner) { b.pn = ctx.createStereoPanner(); b.pn.pan.value = pan; g.connect(b.pn); b.n.push(b.pn); b.pn.connect(bus); } else g.connect(bus);
      s.start(t);
    }
    if (L >= 0.004) b.quiet = 0; else if (!b.quiet) b.quiet = t; else if (t - b.quiet > 3) { drop859(id); return false; }   // three quiet seconds: its nodes are let go until she is over a street again
    ease859(b.g.gain, b.dG, K.G * L, t, o.tc || 0.35, 0.5); ease859(b.lp.frequency, b.dF, o.lp || K.lp, t, 0.3); if (b.pn) ease859(b.pn.pan, b.dP, pan, t, 0.25);   // 0.5: it lets itself down half a second after the last call
    return true;
  }
  function hush859() {
    var q = bellG859, id; bellG859 = null; if (q && q.c === ctx) { q.p.setValueAtTime(q.v, ctx.currentTime); q.p.setTargetAtTime(0, ctx.currentTime, 0.03); }
    for (id in beds859) drop859(id, true);
  }
  function bell859(o) {
    var d = Math.max(0, o.dist || 0), t, v, vg, lp, tail, s, i, P, t0, os, g; if (d >= 1 || !can859()) return false;
    t = ctx.currentTime + 0.01; if (t - bell859At < 8) return false; bell859At = t; bells859++;
    v = { nodes: [], srcs: 0, bell: true }; vg = keep(v, ctx.createGain()); bellG859 = { c: ctx, p: vg.gain, v: 0.02 * Math.pow(1 - d, 1.5) }; vg.gain.value = bellG859.v;
    lp = keep(v, ctx.createBiquadFilter()); lp.type = 'lowpass'; lp.frequency.value = 3600 - 2200 * d; lp.Q.value = -6; vg.connect(lp); tail = lp;
    if (ctx.createStereoPanner) { tail = keep(v, ctx.createStereoPanner()); tail.pan.value = Math.max(-0.8, Math.min(0.8, o.pan || 0)); lp.connect(tail); } tail.connect(bus);
    for (s = 0; s < 2; s++) for (i = 0; i < BELL859.length; i++) {
      P = BELL859[i]; t0 = t + s * 0.36; os = keep(v, ctx.createOscillator()); g = keep(v, ctx.createGain()); os.frequency.value = 784 * (o.pitch || 1) * P[0];
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(P[1] * (s ? 0.75 : 1), t0 + 0.008); g.gain.setTargetAtTime(0, t0 + 0.008, P[2]); os.connect(g); g.connect(vg); run(v, os, t0, t0 + P[2] * 7);
    }
    return true;
  }
  function state859() { var o = {}, id; for (id in beds859) o[id] = +beds859[id].g.gain.value.toFixed(5); return { beds: o, made: made859, bells: bells859, bellAt: bell859At, now: ctx ? ctx.currentTime : null, can: can859() }; }   // the bench's read
  window.WFR_SOUND = {
    bed859: bed859, bell859: bell859, hush859: hush859, can859: can859, state859: state859,
    rustle: rustle, get rustles() { return rustleN; },
    step: step, get steps() { return stepN; }, phrase: phrase,
    init: init, setMuted: setMuted, call: call, wind: wind, windState: windState, near: near, ambient: ambient, KINDS: KINDS, VARIANTS: VARIANTS, MOODS: MOODS, CAL: CAL,
    get voices() { return voices; },
    _test: { seed: seed, breath: function (on) { noBreath = !on; }, last: function () { return last; } },
  };
})();
