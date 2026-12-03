/* safe853.js - BOARD 853, round 2 (Dec 3 2026): THE PHONE'S SAFETY NET, AND THE DETAIL STEP. Wings for Rouge.
   Marth, Dec 3 2026, verbatim (his iPhone 12, live #165): "after my game loads and does the gta finding character thing, it crashes and re-loads
   (from title screen) like i just opened the app" and "just crashde again ... keeps crashing". The page is KILLED by iOS (memory: a WebKit engineer
   puts one tab near 1.5 GB "soft", lower on a 4 GB phone, WebKit bug 277848), and his save being in Kingston, every reopen woke her there again: a
   loop. Measured (board 853): opening Quests is not it; hovering over Kingston, WebKit's page process holds ~1.3 GB. Plan: Itachi's pre-build.
   WHAT IT DOES:
     - THE BEAT: every 2 s while the page is seen, one small key of its own (wfr.beat853, never inside the save): the time, 'visible', the step, where
       she is, what she is doing, and a few counters. 'hidden' on visibilitychange and on pagehide (a reload, another app, a closed tab). A page the
       phone KILLS runs no more script, so its last beat still says 'visible'. Written at once on load too, so a kill while loading is seen.
     - THE STEP-DOWN, decided HERE, before any world module builds its sizes: a last beat that says 'visible', is under 30 minutes old, and came
       under 10 minutes after the page was last shown (opened, or back from another app) means the phone closed the game while she played. The 10
       minutes (a draft) is Obito's (Dec 3): iOS fires no event when she opens the App Switcher (WebKit bug 206213), so swiping the game away there
       also leaves a 'visible' beat, and every close after a long session would read as a crash; his crashes come right after the wake, so the loop
       is still caught on the first reopen. The world is then drawn one step lighter on this phone (wfr.detail853: 0 Full, 1 Lighter, 2 Light,
       3 Lightest); at Lightest she wakes at home instead (751b's own way home, place751bEnd). The death is kept (wfr.died853) for the Pause page,
       where Marth can screenshot it.
     - THE DETAIL PICKER (Pause > Settings, Standard only; hud795.js draws it): the step in use; a tap on another saves and reloads where she is.
   NOT HERE: Classic always runs Full and beats nothing (frozen, board 645; 751b never wakes Classic away from home, so Classic has no loop). A test
   link (?weather=, ?act703=, the same values the page takes) and the creative world decide nothing and beat nothing. Nothing is sent anywhere: the
   beat stays on the phone. None of this writes the save. Every value in V is a DRAFT (Itachi's; Full is today's value, byte for byte); so are the words. */
window.WFR_SAFE853 = (function () {
  'use strict';
  var K = { BEAT: 'wfr.beat853', STEP: 'wfr.detail853', DIED: 'wfr.died853' };
  var C = { EVERY: 2000, FRESH: 30 * 60 * 1000, SHOWN: 10 * 60, TOP: 3, NAMES: ['Full', 'Lighter', 'Light', 'Lightest'] };   // SHOWN: seconds on screen, a draft
  var V = {   // [Full, Lighter, Light, Lightest]: Full is what every module used before 853b
    dpr: [2, 1.5, 1.5, 1.25], aa: [true, true, false, false],
    'feat.KEPT': [56, 36, 36, 36], 'feat.GEO_MAX': [24 * 1048576, 12 * 1048576, 12 * 1048576, 12 * 1048576], 'feat.TRI_MAX': [1500000, 1500000, 900000, 900000],
    'feat.z14r': [2600, 2600, 1900, 1300], 'feat.z14show': [3200, 3200, 2300, 1600],
    'terr.KEPT': [96, 72, 72, 72],   // the ground's DRAWN is not stepped: the page's streamer is world-terrain's remote one, so DRAWN_DEEP (44) is its budget at every step, and all its sheets at Kingston are ~6 MB (Semiu, Dec 3)
    'veg.BAND': [480, 480, 360, 360], 'veg.MID': [2600, 2600, 2600, 1800]
  };
  var WORDS = {
    line: 'Your phone closed the game here last time, so the world is drawn a little lighter now. Pause › Settings › Detail changes it.',
    home: 'Your phone closed the game again, so you woke at home. Pause › Settings › Detail changes how much is drawn.',
    report: 'Last closed by the phone'
  };
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function json(k) { try { return JSON.parse(get(k) || 'null'); } catch (e) { return null; } }

  /* ---------- decided at load, before the world modules ---------- */
  var t0 = Date.now(), classic = get('wfr.look') === 'classic';
  var test = (function () { try { var q = new URLSearchParams(location.search), wx = String(q.get('weather') || '').toLowerCase(), act = String(q.get('act703') || '').toLowerCase();
    return /^(rain|storm|thunder|clear)$/.test(wx) || /^(call|voyage|ride|fight|damned|ride715)$/.test(act) || sessionStorage.getItem('wfr.creative712.on') === '1'; } catch (e) { return false; } })();   // the page's own test links (665 P1, 703) and the creative world (712)
  var build = (function () { try { var s = document.currentScript && document.currentScript.src, m = s && /[?&]v=([^&]+)/.exec(s); return m ? m[1] : 'dev'; } catch (e) { return 'dev'; } })();
  var kept = Math.max(0, Math.min(C.TOP, parseInt(get(K.STEP), 10) || 0)), last = json(K.BEAT), killed = false, home = false, died = null;
  if (!classic && !test && last && last.vis === 'visible' && isFinite(last.t) && t0 - last.t >= 0 && t0 - last.t < C.FRESH && isFinite(last.sh) && last.sh < C.SHOWN) {   // sh: on screen under 10 minutes when it last beat
    killed = true; died = last; died.found = t0; died.was = kept;
    if (kept < C.TOP) kept++; else home = true;
    died.now = kept; died.home = home;
    put(K.STEP, String(kept)); put(K.DIED, JSON.stringify(died));
  }
  var step = classic ? 0 : kept;
  function v(k, full) { var a = V[k]; return a && !classic ? a[step] : full; }

  /* ---------- the beat ---------- */
  var X = null, beats = 0, lost = 0, said = false, homed = false, shownAt = t0;   // shownAt: when the page was last shown (its load, or back from another app)
  function quiet() { return classic || test || !!window.__wfrWxTest; }
  function fill(b) {
    var S = X.S, T = X.T, R = X.renderer, W = window.WFR_WORLD;
    b.ph = X.phase ? X.phase() : 'load';
    if (T && T.on && T.f && W && S && S.pos) { var ll = W.toLatLon(T.f, S.pos.x, S.pos.z); if (ll && isFinite(ll.lat)) { b.lat = +ll.lat.toFixed(4); b.lon = +ll.lon.toFixed(4); } }
    if (S && S.pos) b.y = Math.round(S.pos.y);
    if (R && R.info) { b.geo = R.info.memory.geometries; b.tex = R.info.memory.textures; b.prog = R.info.programs ? R.info.programs.length : 0; }
    var F = window.WFR_FEATURES && WFR_FEATURES.count853 ? WFR_FEATURES.count853() : null; if (F) { b.fk = F[0]; b.fv = F[1]; b.ft = F[2]; }
    var Ts = T && T.st && T.st.stats; if (Ts) { b.tk = Ts.kept; b.td = Ts.drawn; }
  }
  function beat(vis) {
    if (quiet()) return;
    var b = { t: Date.now(), vis: vis, step: step, build: build, up: Math.round((Date.now() - t0) / 1000), sh: Math.round((Date.now() - shownAt) / 1000), ph: 'load', lost: lost };
    if (X) { try { fill(b); } catch (e) { b.err = String(e && e.message || e).slice(0, 80); } }
    if (put(K.BEAT, JSON.stringify(b))) beats++;
  }
  function seen() { return document.visibilityState === 'visible' ? 'visible' : 'hidden'; }
  document.addEventListener('visibilitychange', function () { if (seen() === 'visible') shownAt = Date.now(); });   // first, so the beat below counts from this showing
  document.addEventListener('visibilitychange', function () { beat(seen()); say(); });
  addEventListener('pagehide', function () { beat('hidden'); });
  setInterval(function () { if (seen() === 'visible') { beat('visible'); say(); } }, C.EVERY);
  beat(seen());

  /* ---------- the page's calls ---------- */
  function init(ctx) {   // once the game is up: what the beat reads, the toast, and when she can see the world
    X = ctx; try { if (X.canvas) X.canvas.addEventListener('webglcontextlost', function () { lost++; beat(seen()); }); } catch (e) { /* no canvas: no count */ }
    beat(seen());
  }
  function say() {   // the wake line, once, after a death this load found, when she can see the world (the title gone, not mid-wake)
    if (!killed || said || homed || !X || !X.ready || !X.ready()) return; said = true;
    try { X.toast(home ? WORDS.home : WORDS.line, 7000); } catch (e) { /* no toast */ }   // home with no far place to wake from: she was home already
  }
  function homeNow() { if (!home || homed) return null; homed = true; said = true; return WORDS.home; }   // 751b asks at Go: the words she wakes home to, once
  function set(n) { n = Math.max(0, Math.min(C.TOP, n | 0)); put(K.STEP, String(n)); return n; }   // the Detail picker: kept for the reload that follows
  function report() {   // the last death the phone dealt, in a line Marth can screenshot (null when there is none)
    var d = json(K.DIED); if (!d || !isFinite(d.t)) return null;
    var hm = new Date(d.t).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    var at = isFinite(d.lat) ? d.lat.toFixed(4) + ', ' + d.lon.toFixed(4) + (isFinite(d.y) ? ' at ' + d.y + ' m' : '') : 'not in the wide world';
    return WORDS.report + ' (' + hm + '): ' + (d.ph || '?') + ', ' + Math.round((d.up || 0) / 60) + ' min after it opened, ' + at + '. City tiles ' + (d.fk != null ? d.fk : '?') +
      ' (' + (d.fv != null ? d.fv : '?') + ' shown, ' + (d.ft != null ? Math.round(d.ft / 1000) + 'k' : '?') + ' triangles), ground tiles ' + (d.tk != null ? d.tk : '?') +
      '; ' + (d.geo != null ? d.geo : '?') + ' shapes, ' + (d.tex != null ? d.tex : '?') + ' pictures, ' + (d.prog != null ? d.prog : '?') + ' programs' + (d.lost ? ', ' + d.lost + ' lost views' : '') +
      '. Detail was ' + C.NAMES[d.was || 0] + ', now ' + (d.home ? C.NAMES[C.TOP] + ' (woke at home)' : C.NAMES[d.now || 0]) + '. Build ' + (d.build || '?') + '.';
  }
  function peek() { return { step: step, kept: kept, classic: classic, test: test, killed: killed, home: home, homed: homed, said: said, beats: beats, lost: lost, build: build, last: json(K.BEAT), died: json(K.DIED) }; }

  return { C: C, V: V, K: K, WORDS: WORDS, step: step, classic: classic, killed: killed, home: home, v: v, init: init, homeNow: homeNow, set: set, report: report, peek: peek, beat: function () { beat(seen()); } };
})();
