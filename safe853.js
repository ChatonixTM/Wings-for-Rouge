/* safe853.js - BOARD 853, round 2 (Dec 3 2026): THE PHONE'S SAFETY NET, AND THE DETAIL STEP. Wings for Rouge.
   Marth, Dec 3 2026, verbatim (his iPhone 12, live #165): "after my game loads and does the gta finding character thing, it crashes and re-loads
   (from title screen) like i just opened the app" and "just crashde again ... keeps crashing". The page is KILLED by iOS (memory: a WebKit engineer
   puts one tab near 1.5 GB "soft", lower on a 4 GB phone, WebKit bug 277848), and his save being in Kingston, every reopen woke her there again: a
   loop. Measured (board 853): opening Quests is not it; hovering over Kingston, WebKit's page process holds ~1.3 GB. Plan: Itachi's pre-build.
   WHAT IT DOES:
     - THE BEAT: every 2 s while the page is seen, one small key of its own (wfr.beat853, never inside the save): the time, 'visible', the step, where
       she is, what she is doing, the board open over the game (859), and a few counters. 'hidden' on visibilitychange and on pagehide (a reload,
       another app, a closed tab). A page the phone KILLS runs no more script, so its last beat still says 'visible'. Written at once on load too, so a
       kill while loading is seen, and (859) the moment a board opens, closes or gives way to another, so a kill one second later names the right one.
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
    'veg.BAND': [480, 480, 360, 360], 'veg.MID': [2600, 2600, 2600, 1800], 'city.TREE_R': [800, 800, 600, 600]
  };
  var WORDS = {
    line: 'Your phone closed the game here last time, so the world is drawn a little lighter now. Pause › Settings › Detail changes it.',
    home: 'Your phone closed the game again, so you woke at home. Pause › Settings › Detail changes how much is drawn.',
    report: 'Last closed by the phone',
    still: 'The picture has stopped', stillBody: 'Your game is saved. Start again, and all you have is still yours.', again: 'Start again', stopped: 'The picture stopped'   // DRAFTS
  };
  /* 859 (audit round 2, Dec 15 2026): THE SCREENS the beat can name, the one on top first: [its id, its words in the report's line (DRAFTS)]. Before this a
     crash while opening Quests read like one in flight (ph names a held card only from the next frame on, and What to do only as 'paused'). Open means the
     page's own state: the element is there, and neither it nor anything it sits in is [hidden]; no layout is ever read. #start is Pause only in a paused
     game (else it is the title, and ph says so). A small card she flies on under (a toast, a chat, the chick's panel, a yes or no) is not a screen. */
  var SCREENS = [['pzSheet', 'the song\'s pause page'], ['s7photo', 'the Photo page'], ['s7m', 'the Missions board'], ['map705', 'the map'], ['ledger817', 'Threads of Time'], ['end667', 'the ending card'], ['choice703', 'the Hawk\'s choice'],
    ['market781', 'the Market'], ['race782p', 'the Race'], ['school782p', 'the School'], ['ring782p', 'the Ring'], ['new786', 'the village\'s letter'], ['craft787', 'Crafting'], ['chain829', 'Errands'], ['up829', 'Beandie\'s upgrades'],
    ['quests720', 'Quests'], ['missions', 'What to do'], ['quick', 'the Pouch'], ['songPick', 'the song list'], ['net678', 'Fly together'], ['journal', 'the Journal'], ['saveBox', 'Back up'], ['start', 'Pause'], ['story', 'the story'], ['card', 'the birthday card']];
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
  var eye = null, top = '', leaving = false;   // 859: what watches the boards, the last screen written, and the page on its way out
  function open859() {   // the board on top now, by its id ('' when the game is clear)
    for (var i = 0; i < SCREENS.length; i++) { var id = SCREENS[i][0], e = document.getElementById(id); if (e && !e.closest('[hidden]') && (id !== 'start' || (X.S && X.S.mode === 'paused'))) return id; }
    return '';
  }
  function watch() {   // each board there now is watched for its [hidden]; the body and the kit's layer (ui795.js) for the boards made as they open
    if (!eye) return; var hold = function (e, how) { if (e && !e.__w859) { e.__w859 = 1; eye.observe(e, how); } };
    SCREENS.forEach(function (q) { hold(document.getElementById(q[0]), { attributes: true, attributeFilter: ['hidden'] }); });
    hold(document.body, { childList: true }); hold(document.getElementById('u795'), { childList: true });
  }
  function turn() { watch(); if (!leaving && open859() !== top) beat(seen()); }   // a board opened, closed or changed: the beat says so at once
  function fill(b) {
    var S = X.S, T = X.T, R = X.renderer, W = window.WFR_WORLD;
    b.scr = top = open859();   // 859
    b.ph = X.phase ? X.phase() : 'load';
    if (T && T.on && T.f && W && S && S.pos) { var ll = W.toLatLon(T.f, S.pos.x, S.pos.z); if (ll && isFinite(ll.lat)) { b.lat = +ll.lat.toFixed(4); b.lon = +ll.lon.toFixed(4); } }
    if (S && S.pos) b.y = Math.round(S.pos.y);
    if (R && R.info) { b.geo = R.info.memory.geometries; b.tex = R.info.memory.textures; b.prog = R.info.programs ? R.info.programs.length : 0; }
    var F = window.WFR_FEATURES && WFR_FEATURES.count853 ? WFR_FEATURES.count853() : null; if (F) { b.fk = F[0]; b.fv = F[1]; b.ft = F[2]; }
    var Ts = T && T.st && T.st.stats; if (Ts) { b.tk = Ts.kept; b.td = Ts.drawn; }
  }
  function beat(vis) {
    if (quiet()) return;
    var b = { t: Date.now(), vis: vis, step: step, build: build, up: Math.round((Date.now() - t0) / 1000), sh: Math.round((Date.now() - shownAt) / 1000), ph: 'load', lost: lost }; if (errs) { b.en = errs; b.er = err; }   // 859
    if (X) { try { fill(b); } catch (e) { b.err = String(e && e.message || e).slice(0, 80); } }
    if (put(K.BEAT, JSON.stringify(b))) beats++;
  }
  /* 859: the last error the game threw, and how many. The main loop goes on past one now, so it no longer shows itself as a still picture: the beat keeps it, and so does the record of a death */
  var errs = 0, err = '';
  function tripped(e, file, line) { errs++; err = (String(e && (e.stack ? e.name + ': ' + e.message : e.message || e) || 'unknown').replace(/^Uncaught /, '') + (file ? ' at ' + String(file).split('/').pop().split('?')[0] + ':' + (line || '?') : '')).slice(0, 160); }
  addEventListener('error', function (e) { if (e && (e.error || e.message)) { tripped(e.error || e.message, e.filename, e.lineno); still(); } });
  /* 859 (Obito, Dec 16 2026): A STILL PICTURE SAYS SO. One error costs one frame; but when every frame throws before it draws, sound and buttons live on over a picture that never moves again,
     and nobody is told. Two seconds of errors with not one picture drawn between them (the renderer counts its pictures): a card, one button. It goes by itself if the picture moves again. */
  var STILL = { MS: 2000, N: 20 }, run9 = null, card9 = null;
  function drawn() { return X && X.renderer && X.renderer.info ? X.renderer.info.render.frame : -1; }
  function still() { if (quiet() || card9 || !X || seen() !== 'visible') return; var f = drawn(), t = performance.now();
    if (!run9 || run9.f !== f || t - run9.t1 > 500) run9 = { f: f, t0: t, t1: t, n: 1 }; else { run9.n++; run9.t1 = t; } if (f >= 0 && run9.n >= STILL.N && t - run9.t0 >= STILL.MS) stopped(f); }
  function stopped(f) {
    beat(seen()); var b = json(K.BEAT); if (b) { b.still = 1; b.was = b.now = step; put(K.DIED, JSON.stringify(b)); }   // the Detail page's line can tell of it
    var el = function (tag, css, text) { var e = document.createElement(tag); e.style.cssText = css; if (text) e.textContent = text; return e; }, go = function () { location.reload(); };
    card9 = el('div', 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2147483000;width:min(320px,84vw);box-sizing:border-box;padding:20px;border-radius:18px;background:rgba(11,16,34,.97);border:1px solid rgba(232,196,106,.8);box-shadow:0 12px 40px rgba(0,0,0,.5);color:#fff;text-align:center;font-family:inherit;line-height:1.4');
    card9.id = 'still859'; card9.setAttribute('role', 'alertdialog'); card9.setAttribute('aria-label', WORDS.still); card9.appendChild(el('div', 'font-size:19px;font-weight:700', WORDS.still)); card9.appendChild(el('div', 'font-size:15px;margin:8px 0 16px;color:#dfe6f5', WORDS.stillBody));
    var btn = card9.appendChild(el('button', 'display:block;width:100%;min-height:48px;border:0;border-radius:14px;background:#e3b63a;color:#1a1408;font-family:inherit;font-size:17px;font-weight:700', WORDS.again)); btn.type = 'button'; btn.addEventListener('pointerup', go); btn.addEventListener('click', go); document.body.appendChild(card9);
    var iv = setInterval(function () { if (drawn() > f + 5) { clearInterval(iv); if (card9) card9.remove(); card9 = null; run9 = null; } }, 300);
  }
  addEventListener('unhandledrejection', function (e) { tripped(e && e.reason); });
  function seen() { return document.visibilityState === 'visible' ? 'visible' : 'hidden'; }
  document.addEventListener('visibilitychange', function () { if (seen() === 'visible') shownAt = Date.now(); });   // first, so the beat below counts from this showing
  document.addEventListener('visibilitychange', function () { beat(seen()); say(); });
  addEventListener('pagehide', function () { beat('hidden'); });
  addEventListener('pagehide', function () { leaving = true; }); addEventListener('pageshow', function () { leaving = false; });   // 859: a board the page shuts on its way out never beats 'visible' after that 'hidden'
  setInterval(function () { watch(); if (seen() === 'visible') { beat('visible'); say(); } }, C.EVERY);
  beat(seen());

  /* ---------- the page's calls ---------- */
  function init(ctx) {   // once the game is up: what the beat reads, the toast, and when she can see the world
    X = ctx; try { if (X.canvas) X.canvas.addEventListener('webglcontextlost', function () { lost++; beat(seen()); }); } catch (e) { /* no canvas: no count */ }
    if (!quiet() && typeof MutationObserver === 'function') { eye = new MutationObserver(turn); watch(); }   // 859
    beat(seen());
  }
  function say() {   // the wake line, once, after a death this load found, when she can see the world (the title gone, not mid-wake)
    if (!killed || said || homed || !X || !X.ready || !X.ready()) return; said = true;
    try { X.toast(home ? WORDS.home : WORDS.line, 7000); } catch (e) { /* no toast */ }   // home with no far place to wake from: she was home already
  }
  function homeNow() { if (!home || homed) return null; homed = true; said = true; return WORDS.home; }   // 751b asks at Go: the words she wakes home to, once
  function set(n) { n = Math.max(0, Math.min(C.TOP, n | 0)); put(K.STEP, String(n)); return n; }   // the Detail picker: kept for the reload that follows
  function words(id) { var q = SCREENS.filter(function (x) { return x[0] === id; })[0]; return q ? q[1] : ''; }
  function told(d) {   // 859: what she was doing and the screen open over it, in plain words. A record from before 859 has no scr: a held card is named inside its ph ('board:quests720')
    var ph = d.ph || '?', held = /^board:(.+)$/.exec(ph), was = held ? words(held[1]) : '', now = d.scr == null ? was : words(d.scr);
    if (now) return (held || ph === 'paused' || ph === 'map' ? '' : ph + ', ') + 'with ' + now + ' open';
    return was ? 'just after ' + was + ' closed' : ph;   // the hold ends a frame after its board
  }
  function report() {   // the last death the phone dealt, in a line Marth can screenshot (null when there is none)
    var d = json(K.DIED); if (!d || !isFinite(d.t)) return null;
    var hm = new Date(d.t).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    var at = isFinite(d.lat) ? d.lat.toFixed(4) + ', ' + d.lon.toFixed(4) + (isFinite(d.y) ? ' at ' + d.y + ' m' : '') : 'not in the wide world';
    return (d.still ? WORDS.stopped : WORDS.report) + ' (' + hm + '): ' + told(d) + ', ' + Math.round((d.up || 0) / 60) + ' min after it opened, ' + at + '. City tiles ' + (d.fk != null ? d.fk : '?') +
      ' (' + (d.fv != null ? d.fv : '?') + ' shown, ' + (d.ft != null ? Math.round(d.ft / 1000) + 'k' : '?') + ' triangles), ground tiles ' + (d.tk != null ? d.tk : '?') +
      '; ' + (d.geo != null ? d.geo : '?') + ' shapes, ' + (d.tex != null ? d.tex : '?') + ' pictures, ' + (d.prog != null ? d.prog : '?') + ' programs' + (d.lost ? ', ' + d.lost + ' lost views' : '') +
      (d.en ? '. ' + d.en + (d.en === 1 ? ' error: ' : ' errors, the last: ') + String(d.er || '?') : '') +   // 859
      '. Detail was ' + C.NAMES[d.was || 0] + ', now ' + (d.home ? C.NAMES[C.TOP] + ' (woke at home)' : C.NAMES[d.now || 0]) + '. Build ' + (d.build || '?') + '.';
  }
  function peek() { return { step: step, kept: kept, classic: classic, test: test, killed: killed, home: home, homed: homed, said: said, beats: beats, lost: lost, errs: errs, err: err, screen: top, build: build, last: json(K.BEAT), died: json(K.DIED) }; }

  return { C: C, V: V, K: K, WORDS: WORDS, step: step, classic: classic, killed: killed, home: home, v: v, init: init, homeNow: homeNow, set: set, report: report, peek: peek, beat: function () { beat(seen()); } };
})();
