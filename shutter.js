// vlogmi.com home page. Built by design/proposals/site-motion-20261209/site.mjs in the app repository; do not edit here.
(function () {
'use strict';
function kBoot(root, env) {
// Behaviour shared by both concept pages. It only switches classes and CSS variables on markup that is already
// there. build.mjs puts this text inside a function kBoot(root, env): in the preview page as a plain script, on the
// canvas as a method of the artboard's component.
if (!root || root.__k) return; root.__k = true;
Array.prototype.forEach.call(root.querySelectorAll('.k-get-store'), function (a) { a.tabIndex = -1; });
var doc = root.ownerDocument, win = doc.defaultView;
var qa = function (s, r) { return Array.prototype.slice.call((r || root).querySelectorAll(s)); };
var scroller = null, vhPx = 840, isStatic = false, listeners = [];
var lastW = -1, viewH = 0, coarse = !!(win.matchMedia && win.matchMedia('(pointer: coarse)').matches);
// A phone's address bar slides away as you scroll, which changes the window's height by a little. That is not a new
// layout: sizes taken from the height stay as they were until the width changes or the height changes a lot.
function stableH() {
  var h = scroller ? scroller.clientHeight : win.innerHeight, w = scroller ? scroller.clientWidth : win.innerWidth;
  if (!scroller && coarse && w === lastW && Math.abs(h - viewH) < 180) return viewH;
  lastW = w; viewH = h; return h;
}
function findScroller() {
  var el = root.parentElement;
  while (el && el !== doc.body && el !== doc.documentElement) {
    var cs = win.getComputedStyle(el);
    if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 4) return el;
    el = el.parentElement;
  }
  return null;
}
function measure() {
  scroller = findScroller();
  var h = stableH();
  // On the canvas board the page sits in a frame as tall as the whole page (up to 8000 px) and nothing scrolls:
  // no real window is that tall. There, show every part in its finished state.
  isStatic = !scroller && h >= 4000;
  vhPx = Math.max(540, Math.min(isStatic ? 860 : h, 1100));
  root.style.setProperty('--vh', (vhPx / 100) + 'px');
  root.classList.toggle('k-static', isStatic);
  root.classList.toggle('k-scroll', !isStatic);
  fit(h);
}
// A page taller than its frame on the board is drawn smaller, laid out as in a wider window, so all of it shows.
function fit(h) {
  var de = doc.documentElement;
  root.style.zoom = '';
  if (!isStatic) return;
  if (doc.body) doc.body.style.background = '#101112';
  var s = de.scrollHeight;
  if (s <= h + 2) return;
  var z = h / s;
  for (var i = 0; i < 4; i++) { root.style.zoom = z; s = de.scrollHeight; if (s <= h + 2) break; z = z * h / s * 0.995; }
}
measure();
var top = function () { return scroller ? scroller.getBoundingClientRect().top : 0; };

// Parts that arrive as they scroll into view, and graphics that only run while on screen.
var ioIn = null, ioLive = null, ioVid = null;
function watch() {
  [ioIn, ioLive, ioVid].forEach(function (o) { if (o) o.disconnect(); });
  if (isStatic || !win.IntersectionObserver) { qa('[data-in]').forEach(function (e) { e.classList.add('in'); }); qa('[data-vig]').forEach(function (e) { e.classList.add('k-live'); }); qa('video[data-src]').forEach(startVideo); return; }
  ioIn = new win.IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); ioIn.unobserve(e.target); } }); }, { root: scroller, rootMargin: '0px 0px -10% 0px', threshold: 0.01 });
  qa('[data-in]').forEach(function (e) { if (!e.classList.contains('in')) ioIn.observe(e); });
  ioLive = new win.IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('k-live', e.isIntersecting); }); }, { root: scroller, rootMargin: '5% 0px 5% 0px', threshold: 0.01 });
  qa('[data-vig]').forEach(function (e) { ioLive.observe(e); });
  ioVid = new win.IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) startVideo(e.target); else if (!e.target.paused) e.target.pause(); }); }, { root: scroller, rootMargin: '20% 0px 20% 0px', threshold: 0.01 });
  qa('video[data-src]').forEach(function (v) { ioVid.observe(v); });
}
// Clips are silent loops. On the canvas each is fetched whole first (env.video), which Safari needs there.
var saveData = !!(win.navigator.connection && win.navigator.connection.saveData);
var calm = !!(win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches);
function startVideo(v) {
  if (saveData || calm) return; // someone who asked for less data or less motion keeps the still picture
  // The first clip waits until the page itself has arrived, so it never competes with the first screen.
  if (doc.readyState !== 'complete' && !v.__src) {
    if (!v.__wait) { v.__wait = true; win.addEventListener('load', function () { v.__wait = false; var r = v.getBoundingClientRect(); if (r.bottom > 0 && r.top < win.innerHeight) startVideo(v); }); }
    return;
  }
  v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', '');
  var play = function () { var p = v.play(); if (p && p.catch) p.catch(function () {}); };
  if (v.__src) { play(); return; }
  v.__src = true;
  env.video(v.getAttribute('data-src') || v.getAttribute('data-clip')).then(function (url) { v.src = url; v.addEventListener('playing', function () { v.classList.add('on'); }, { once: true }); play(); });
}

// Scroll position, handed to whatever asked for it, once a frame.
var ticking = false;
function frame() { ticking = false; var t = top(); for (var i = 0; i < listeners.length; i++) listeners[i](vhPx, t); }
function onScroll() { if (!ticking) { ticking = true; win.requestAnimationFrame(frame); } }
// [data-p] gets --p: 0 as its top edge reaches the bottom of the window, 1 as its bottom edge leaves the top.
var ps = qa('[data-p]');
listeners.push(function (vh, t) { for (var i = 0; i < ps.length; i++) { var r = ps[i].getBoundingClientRect(); if (r.bottom - t < -200 || r.top - t > vh + 200) continue; var p = (vh - (r.top - t)) / (vh + r.height); ps[i].style.setProperty('--p', Math.max(0, Math.min(1, p)).toFixed(4)); } });

var bound = null;
function bind() { if (bound) bound.removeEventListener('scroll', onScroll); bound = scroller || win; bound.addEventListener('scroll', onScroll, { passive: true }); }
function refresh() { measure(); bind(); watch(); onScroll(); }
bind(); watch(); frame();
var rt = 0; win.addEventListener('resize', function () { win.clearTimeout(rt); rt = win.setTimeout(refresh, 120); });
// The page's height settles after fonts and pictures load; look again a few times.
[300, 1200, 3000].forEach(function (ms) { win.setTimeout(function () { var was = isStatic, s = scroller; measure(); if (was !== isStatic || s !== scroller) { bind(); watch(); } onScroll(); }, ms); });

// Download pills: one button that splits into iPhone and Android.
function closeGets(except) { qa('.k-get.is-open').forEach(function (g) { if (g === except) return; g.classList.remove('is-open'); g.firstElementChild.setAttribute('aria-expanded', 'false'); qa('.k-get-store', g).forEach(function (a) { a.tabIndex = -1; }); }); }
qa('.k-get').forEach(function (g) {
  var btn = g.firstElementChild;
  btn.addEventListener('click', function () { closeGets(g); g.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); var s = qa('.k-get-store', g); s.forEach(function (a) { a.tabIndex = 0; }); win.setTimeout(function () { s[0].focus({ preventScroll: true }); }, 60); });
  g.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeGets(); btn.focus(); } });
});
// A click anywhere else closes an open pill. Clicks are not stopped on their way up, so a listener on the page
// (the site's visit counter) still sees taps on the store links.
root.addEventListener('click', function (e) { closeGets(e.target && e.target.closest ? e.target.closest('.k-get') : null); });
// Open store buttons close again once the page has moved on by a good part of a screen.
var getY = null;
function scrollY0() { return scroller ? scroller.scrollTop : (win.pageYOffset || 0); }
root.addEventListener('click', function () { getY = root.querySelector('.k-get.is-open') ? scrollY0() : null; });
win.addEventListener('scroll', function () { if (getY !== null && Math.abs(scrollY0() - getY) > 360) { getY = null; closeGets(); } }, { passive: true, capture: true });

// Questions that open and close.
qa('.k-q').forEach(function (b) { b.addEventListener('click', function () { var item = b.parentElement, open = !item.classList.contains('open'); if (b.hasAttribute('data-solo')) qa('.open', item.parentElement).forEach(function (o) { if (o !== item) { o.classList.remove('open'); o.firstElementChild.setAttribute('aria-expanded', 'false'); } }); item.classList.toggle('open', open); b.setAttribute('aria-expanded', open ? 'true' : 'false'); }); });

// Links that scroll to a part of the page.
qa('[data-to]').forEach(function (a) { a.addEventListener('click', function (e) { var el = root.querySelector(a.getAttribute('data-to')); if (!el) return; e.preventDefault(); if (api.glideTo) api.glideTo(el); else el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }); });

var api = { qa: qa, on: function (fn) { listeners.push(fn); }, vh: function () { return vhPx; }, isStatic: function () { return isStatic; }, scroller: function () { return scroller; }, refresh: refresh, win: win, doc: doc, h: function () { return viewH; }, video: startVideo };
if (env.page) env.page(root, api);

}
function kPage(root, api) {

var W = api.win, D = api.doc, qs = function (s, r) { return (r || root).querySelector(s); };
var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; }, lerp = function (a, b, t) { return a + (b - a) * t; };
var backOut = function (t) { var c = 1.9; t -= 1; return t * t * ((c + 1) * t + c) + 1; }, cubOut = function (t) { return 1 - Math.pow(1 - t, 3); }, inOut = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
var reduce = !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches);
var HEART = "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\" width=\"96\" height=\"96\" fill=\"currentColor\" class=\"_2\"><path d=\"M12 20.600s-7.600-4.500-9.300-9.400C1.500 7.700 3.700 4.400 7.100 4.400c1.900 0 3.700 1 4.900 2.800 1.200-1.800 3-2.800 4.900-2.800 3.400 0 5.600 3.300 4.400 6.800-1.700 4.900-9.300 9.400-9.300 9.400z\"></path></svg>";
var stat = false, flat = false, wh = 860, T = 0;
function topNow() { var sc = api.scroller(); return sc ? sc.getBoundingClientRect().top : 0; }
function sizes() { var sc = api.scroller(); stat = api.isStatic(); flat = stat || reduce; wh = stat ? 860 : (api.h() || (sc ? sc.clientHeight : W.innerHeight)); root.style.setProperty('--wh', wh + 'px'); root.classList.toggle('m-flat', flat); root.classList.toggle('m-tall', !stat && wh > root.offsetWidth * 1.15); }
function seen(el) { var r = el.getBoundingClientRect(); return r.bottom > T + 2 && r.top < T + wh - 2; }
function again(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
// Scrolling to a place is animated here, frame by frame, because browsers' own smooth scrolling stops short in Safari.
// Any touch, wheel or key hands the page straight back to the person.
var glideId = 0;
function scrollPos() { var sc = api.scroller(); return sc ? sc.scrollTop : (W.pageYOffset || D.documentElement.scrollTop || 0); }
function glide(y) {
  var sc = api.scroller(), from = scrollPos(), id = ++glideId, t0 = 0, dur = clamp(380 + Math.abs(y - from) * .32, 420, 950);
  function put(v) { if (sc) sc.scrollTop = v; else W.scrollTo(0, v); }
  if (reduce || Math.abs(y - from) < 2) { put(y); return; }
  function step(now) {
    if (id !== glideId) return;
    if (!t0) t0 = now;
    var p = clamp((now - t0) / dur, 0, 1), e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    put(from + (y - from) * e);
    if (p < 1) W.requestAnimationFrame(step);
  }
  W.requestAnimationFrame(step);
}
['wheel', 'touchstart', 'keydown'].forEach(function (t) { W.addEventListener(t, function () { glideId++; }, { passive: true }); });
api.glideTo = function (el) { glide(scrollPos() + el.getBoundingClientRect().top - T); };

// ---- 1. the camera: what was not filmed here is turned away, what the shutter takes is posted ----
var hero = qs('.m-hero'), vf = qs('.m-vf'), vfw = qs('.m-vfw'), noEls = api.qa('.m-no'), moms = api.qa('.m-vf-m'), slots = api.qa('.m-slot'), flyer = qs('.m-flyer'), today = qs('.m-today'), hv = qs('.m-vf video');
var bodies = api.qa('[data-chip]').map(function (el, i) { return { el: el, bot: el.classList.contains('m-bot'), no: el.getAttribute('data-no'), ht: 9, x: 0, y: 0, vx: 0, vy: 0, r: 0, vr: 0, r0: [-7, 6, 5, -4][i] * Math.PI / 180, hx: 0, hy: 0, hw: 60, hh: 28, mode: 'idle', t: 0, held: false, ph: i * 1.7, placed: false }; });
var door = null, HW = 0, HH = 0, heroRun = false, heroT = 0, noI = 0, nextAt = 1.5, turn = 0, clock = 0, phase = 'try', got = 0, cur = 0, userAt = -99;
function draw(o) { var s = o.ht < .8 ? Math.exp(-7 * o.ht) * Math.cos(21 * o.ht) * .24 : 0; o.el.style.transform = 'translate3d(' + (o.x - o.hw).toFixed(1) + 'px,' + (o.y - o.hh).toFixed(1) + 'px,0) rotate(' + o.r.toFixed(3) + 'rad)' + (s ? ' scale(' + (1 + s).toFixed(3) + ',' + (1 - s).toFixed(3) + ')' : ''); }
function heroLayout() {
  var a = hero.getBoundingClientRect(), b = vf.getBoundingClientRect(), zf = a.width / hero.offsetWidth || 1;
  HW = hero.offsetWidth; HH = hero.offsetHeight;
  var l = (b.left - a.left) / zf, t = (b.top - a.top) / zf, w = b.width / zf, h = b.height / zf;
  // Beside the headline there is no room, so in the wide layout they wait at the viewfinder's four corners.
  var wide = W.getComputedStyle(qs('.m-h1s')).display === 'none', gap = clamp(l * .4, 56, 230), gx = clamp(l * .26, 20, 150), ins = -4;
  var spots = wide ? [[l - gx, t + 8], [l + w + gx, t + 4], [l - gx * 1.06, t + h + 2], [l + w + gx, t + h + 12]] : [[l - gap, t + h * .2], [l + w + gap, t + h * .36], [l - gap * .82, t + h * .74], [l + w + gap * .9, t + h * .88]];
  // The two lower ones wait clear of the labels (left) and the download button (right).
  if (wide) [[2, qs('.m-tags')], [3, qs('.m-col-r .m-cta')]].forEach(function (p) {
    var o = bodies[p[0]], sp = spots[p[0]], bw = o.el.offsetWidth / 2, bh = o.el.offsetHeight / 2, r = { left: 1e9, right: -1e9, top: 1e9, bottom: -1e9 };
    // The row's own box is as wide as its column, so measure what is in it.
    [].forEach.call(p[1].children, function (c) { var q = c.getBoundingClientRect(); r.left = Math.min(r.left, q.left); r.right = Math.max(r.right, q.right); r.top = Math.min(r.top, q.top); r.bottom = Math.max(r.bottom, q.bottom); });
    var L = (r.left - a.left) / zf, R = (r.right - a.left) / zf, tp = (r.top - a.top) / zf, bt = (r.bottom - a.top) / zf;
    if (sp[0] + bw > L - 10 && sp[0] - bw < R + 10 && sp[1] + bh > tp - 10 && sp[1] - bh < bt + 14) {
      // Under them if there is room above the next sheet, otherwise out to the side at their height.
      var below = bt + 28 + bh;
      if (below <= HH - 52 - bh) sp[1] = below;
      else if (p[0] === 2 && L - 18 - bw * 2 > 8) { sp[0] = L - 18 - bw; sp[1] = (tp + bt) / 2; }
      else if (p[0] === 3 && R + 18 + bw * 2 < HW - 8) { sp[0] = R + 18 + bw; sp[1] = (tp + bt) / 2; }
      else sp[1] = HH - 52 - bh;
    }
  });
  bodies.forEach(function (o, i) {
    o.hw = o.el.offsetWidth / 2; o.hh = o.el.offsetHeight / 2;
    o.hx = clamp(spots[i][0], o.hw + 8, HW - o.hw - (o.bot ? 22 : 8)); o.hy = spots[i][1];
    var over = i % 2 ? (l + w) - (o.hx - o.hw) : (o.hx + o.hw) - l; if (over + 14 > ins) ins = over + 14;
    if (!o.placed || flat) { o.x = o.hx; o.y = o.hy; o.r = o.r0; o.vx = o.vy = o.vr = 0; o.mode = 'idle'; o.placed = true; }
    draw(o);
  });
  ins = Math.min(ins, w * .3);
  var iy = Math.max(ins, 0) * .3;
  door = { l: l + ins, t: t + iy, r: l + w - ins, b: t + h - iy, cx: l + w / 2, cy: t + h / 2 };
  hero.classList.add('ready'); rowSync(); if (flat && cur) view(0);
}
function hit(o, px, py, nx, ny) {
  var n = noEls[noI++ % noEls.length]; n.lastElementChild.textContent = o.no;
  var half = n.offsetWidth / 2 + 8; n.style.left = clamp(px, half, HW - half) + 'px'; n.style.top = py + 'px'; again(n, 'on');
  var k = o.bot ? 15 : 7; vf.style.setProperty('--hx', (-nx * k) + 'px'); vf.style.setProperty('--hy', (-ny * k) + 'px'); again(vf, 'hit');
}
// The row under the camera: what was posted today. A shot sends the frame down into the next empty square.
function rowSync() { slots.forEach(function (s, i) { s.classList.toggle('on', flat || i < got); }); }
function view(k) {
  cur = k; moms.forEach(function (m, i) { m.classList.toggle('on', i + 1 === k); });
  if (hv && hv.__src) { if (k) hv.pause(); else { var pr = hv.play(); if (pr && pr.catch) pr.catch(function () {}); } }
}
function momReady(k) { var im = slots[k] && slots[k].querySelector('img'); return !!(im && im.naturalWidth) && (k + 1 >= slots.length || moms[k].naturalWidth > 0); }
function rowReset() { got = 0; today.classList.remove('full'); slots.forEach(function (s) { s.classList.remove('on'); s.classList.remove('pop'); }); view(0); }
function shoot(user) {
  hero.classList.remove('snap'); hero.classList.remove('snapv'); void hero.offsetWidth; hero.classList.add(user ? 'snap' : 'snapv');
  if (flat || got >= slots.length || !momReady(got)) return;
  var k = got++, slot = slots[k], box = slot.firstElementChild, a = vf.getBoundingClientRect(), b = box.getBoundingClientRect(), w = vfw.getBoundingClientRect(), zf = a.width / vf.offsetWidth || 1, st = flyer.style;
  flyer.firstElementChild.src = box.firstElementChild.src;
  st.width = box.offsetWidth + 'px'; st.height = box.offsetHeight + 'px'; st.left = ((b.left - w.left) / zf).toFixed(1) + 'px'; st.top = ((b.top - w.top) / zf).toFixed(1) + 'px';
  st.transition = 'none'; st.opacity = '1';
  st.transform = 'translate(' + ((a.left + a.width / 2 - b.left - b.width / 2) / zf).toFixed(1) + 'px,' + ((a.top + a.height * .45 - b.top - b.height / 2) / zf).toFixed(1) + 'px) scale(' + (a.width * .58 / b.width).toFixed(2) + ')';
  void flyer.offsetWidth; st.transition = 'transform .72s cubic-bezier(.55,-.22,.25,1) .34s'; st.transform = 'translate(0px,0px) scale(1)';
  W.setTimeout(function () { if (k < got) { slot.classList.add('on'); again(slot, 'pop'); } st.transition = 'none'; st.opacity = '0'; }, 1080);
  if (k === slots.length - 1) W.setTimeout(function () { if (got >= slots.length) { slots.forEach(function (x) { x.classList.remove('pop'); }); again(today, 'full'); } }, 1560);
  if (k + 1 < slots.length) W.setTimeout(function () { if (got === k + 1) view(k + 1); }, 400);
}
function momLoad() { api.qa('.m-vf-m,.m-slot img').forEach(function (im) { if (!im.getAttribute('src')) im.src = im.getAttribute('data-src'); }); }
if (D.readyState === 'complete') momLoad(); else W.addEventListener('load', momLoad);
if (hv) hv.addEventListener('playing', function () { if (cur) hv.pause(); });
function collide(o) {
  var ol = o.x + o.hw - door.l, or = door.r - (o.x - o.hw), ot = o.y + o.hh - door.t, ob = door.b - (o.y - o.hh);
  if (ol <= 0 || or <= 0 || ot <= 0 || ob <= 0) return false;
  var m = Math.min(ol, or, ot, ob), nx = 0, ny = 0;
  if (m === ol) { nx = -1; o.x -= ol; } else if (m === or) { nx = 1; o.x += or; } else if (m === ot) { ny = -1; o.y -= ot; } else { ny = 1; o.y += ob; }
  var sp = Math.sqrt(o.vx * o.vx + o.vy * o.vy), out = Math.max(sp * (o.bot ? .95 : .7), o.bot ? 920 : 560), side = (nx ? o.vy : o.vx) * .3;
  if (nx) { o.vx = nx * out; o.vy = side - 160 - Math.random() * 180; } else { o.vy = ny * out; o.vx = side + (Math.random() - .5) * 320; }
  var counts = o.mode !== 'free' || o.thrown; o.thrown = false;
  o.vr = (Math.random() < .5 ? -1 : 1) * (o.bot ? 13 : 7); o.mode = 'free'; o.t = o.bot ? 1.3 : 1; o.held = false; o.ht = 0; o.el.classList.remove('grab');
  if (counts) hit(o, nx ? (nx < 0 ? door.l : door.r) : clamp(o.x, door.l, door.r), ny ? (ny < 0 ? door.t : door.b) : clamp(o.y, door.t, door.b), nx, ny);
  return true;
}
function heroStep(now) {
  if (flat || !seen(hero)) { heroRun = false; return; }
  var rem = Math.min(.2, (now - heroT) / 1000 || .016); heroT = now;
  while (rem > .0005) { var h = Math.min(rem, .017); heroSim(h); rem -= h; }
  W.requestAnimationFrame(heroStep);
}
function heroSim(dt) {
  clock += dt;
  if (got >= slots.length && phase !== 'hold' && phase !== 'wait') { phase = 'hold'; nextAt = clock + 5.2; }
  var busy = false; for (var q = 0; q < bodies.length; q++) if (bodies[q].mode !== 'idle') busy = true;
  // One story, in order: something that was not filmed here tries the glass and is told no, then the shutter takes
  // a real moment and it joins "Posted today". After four of each the row clears and the day starts again.
  if (!busy && clock > nextAt) {
    if (phase === 'try') { var pick = bodies[turn % bodies.length]; pick.mode = 'wind'; pick.t = .44; phase = 'wait'; }
    else if (phase === 'shot') {
      if (clock - userAt < 12) { turn++; phase = 'try'; nextAt = clock + 1.5; } // someone is taking the pictures: leave the shutter to them
      else if (got < slots.length && !momReady(got)) nextAt = clock + .4;
      else { shoot(false); turn++; if (got >= slots.length) { phase = 'hold'; nextAt = clock + 5.2; } else { phase = 'try'; nextAt = clock + 2.1; } }
    } else if (phase === 'hold') { if (clock - userAt < 12) nextAt = clock + 1; else { rowReset(); phase = 'try'; nextAt = clock + 1.9; } } // a row someone filled by hand stays a while
  }
  for (var i = 0; i < bodies.length; i++) {
    var o = bodies[i]; o.ht += dt;
    if (o.held) { draw(o); continue; }
    if (o.mode === 'idle') {
      var hx = o.hx + Math.sin(clock * 1.1 + o.ph) * 7, hy = o.hy + Math.cos(clock * .9 + o.ph) * 9, k = Math.pow(.0008, dt);
      o.vx += (hx - o.x) * 70 * dt; o.vy += (hy - o.y) * 70 * dt; o.vx *= k; o.vy *= k;
      o.vr += (o.r0 - o.r) * 80 * dt; o.vr *= Math.pow(.0005, dt);
    } else if (o.mode === 'wind') {
      o.t -= dt; o.r = o.r0 + Math.sin((.44 - o.t) * 36) * .17; o.vx *= .8; o.vy *= .8; o.vr = 0;
      if (o.t <= 0) { var dx = door.cx - o.x, dy = (door.cy + (o.y - door.cy) * .45) - o.y, d = Math.sqrt(dx * dx + dy * dy) || 1, sp = o.bot ? 1500 : 1250; o.vx = dx / d * sp; o.vy = dy / d * sp; o.mode = 'go'; o.t = 1.2; }
    } else {
      o.t -= dt;
      if (o.mode === 'free') { var k2 = Math.pow(.1, dt); o.vx *= k2; o.vy *= k2; o.vr *= Math.pow(.18, dt); }
      if (o.t <= 0) { o.mode = 'idle'; o.r = o.r0 + Math.atan2(Math.sin(o.r - o.r0), Math.cos(o.r - o.r0)); nextAt = clock + .55; if (phase === 'wait') phase = 'shot'; }
    }
    o.x += o.vx * dt; o.y += o.vy * dt; o.r += o.vr * dt;
    if (o.mode !== 'idle') collide(o);
    var ex = o.bot ? 20 : 4; if (o.x < o.hw + 4) { o.x = o.hw + 4; o.vx = Math.abs(o.vx) * .5; } else if (o.x > HW - o.hw - ex) { o.x = HW - o.hw - ex; o.vx = -Math.abs(o.vx) * .5; }
    if (o.y < o.hh + 74) { o.y = o.hh + 74; o.vy = Math.abs(o.vy) * .5; } else if (o.y > HH - o.hh - 8) { o.y = HH - o.hh - 8; o.vy = -Math.abs(o.vy) * .5; }
    draw(o);
  }
}
function heroGo() { if (heroRun || flat || !door) return; heroRun = true; heroT = W.performance.now(); W.requestAnimationFrame(heroStep); }
bodies.forEach(function (o) {
  var el = o.el;
  el.addEventListener('pointerdown', function (e) { if (flat) return; var a = hero.getBoundingClientRect(); o.held = true; o.mode = 'held'; o.ox = o.x - (e.clientX - a.left); o.oy = o.y - (e.clientY - a.top); o.px = e.clientX; o.py = e.clientY; o.pt = e.timeStamp; o.vx = o.vy = o.vr = 0; el.classList.add('grab'); try { el.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); heroGo(); });
  el.addEventListener('pointermove', function (e) { if (!o.held) return; var a = hero.getBoundingClientRect(), dt = Math.max(8, e.timeStamp - o.pt) / 1000; o.vx = lerp(o.vx, (e.clientX - o.px) / dt, .6); o.vy = lerp(o.vy, (e.clientY - o.py) / dt, .6); o.px = e.clientX; o.py = e.clientY; o.pt = e.timeStamp; o.x = e.clientX - a.left + o.ox; o.y = e.clientY - a.top + o.oy; collide(o); });
  var up = function () { if (!o.held) return; o.held = false; el.classList.remove('grab'); var sp = Math.sqrt(o.vx * o.vx + o.vy * o.vy); if (sp > 2600) { o.vx *= 2600 / sp; o.vy *= 2600 / sp; } o.vr = o.vx / 160; o.mode = 'free'; o.thrown = true; o.t = 1.1; };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
});
// Tapping the shutter posts what is on screen and stays put, so the row can be filled by hand. A full row starts over.
qs('.m-hero .m-shut').addEventListener('click', function () { if (!flat && got >= slots.length) rowReset(); shoot(true); userAt = clock; nextAt = Math.max(nextAt, clock + 2.2); if (phase === 'hold') phase = 'try'; });

// ---- 3. the day, in depth ----
var track = qs('.m-track'), pin = qs('.m-pin'), posts = api.qa('.m-post'), barEls = api.qa('.m-bars>i'), cnt = qs('.m-cnt'), sun = qs('.m-sun'), moon = qs('.m-moon');
var N = posts.length, C0 = -0.87, C1 = N - 1 + 1.28, F = 1.15, PW = 1200, PH = 800, lane = 300, slim = false, capTop = 150, cam = C0, focus = -9, dark = null;
var meta = api.qa('.m-it').map(function (el) { return { el: el, z: parseFloat(el.getAttribute('data-z')), x: parseFloat(el.getAttribute('data-x')), y: parseFloat(el.getAttribute('data-y')), post: el.classList.contains('m-post'), cap: el.classList.contains('m-cap'), star: el.classList.contains('m-star'), i: parseInt(el.getAttribute('data-i') || '-1', 10), vis: null, on: false, h: 0, v: el.querySelector('video') }; });
var SKY = [[-1.05, [191, 217, 255], [255, 227, 211]], [1.6, [127, 192, 255], [212, 236, 255]], [8.8, [95, 178, 255], [207, 235, 255]], [10, [140, 198, 255], [255, 241, 201]], [11, [142, 124, 216], [255, 179, 184]], [12, [91, 75, 168], [255, 159, 176]], [13, [20, 18, 31], [43, 33, 64]], [16.5, [11, 11, 13], [26, 22, 38]]];
var SUNY = [[-1.05, .44], [3, -.04], [8.5, -.3], [10, -.1], [11, .14], [12.3, .56]];
function key(list, c) { for (var i = 1; i < list.length; i++) if (c <= list[i][0]) { var a = list[i - 1], b = list[i]; return [a, b, clamp((c - a[0]) / (b[0] - a[0]), 0, 1)]; } var l = list[list.length - 1]; return [l, l, 0]; }
function rgb(a, b, t) { return 'rgb(' + Math.round(lerp(a[0], b[0], t)) + ',' + Math.round(lerp(a[1], b[1], t)) + ',' + Math.round(lerp(a[2], b[2], t)) + ')'; }
var dawn2 = qs('.m-dawn2'); if (dawn2) { var ek = key(SKY, C1); dawn2.style.setProperty('--skyE', rgb(ek[0][2], ek[1][2], ek[2])); }
function flyLayout() {
  if (flat) { meta.forEach(function (m) { var s = m.el.style; s.transform = ''; s.opacity = ''; s.visibility = ''; s.zIndex = ''; m.vis = null; if (stat && m.v) api.video(m.v); }); track.style.removeProperty('--travel'); pin.classList.remove('m-dark'); dark = null; return; }
  PW = pin.offsetWidth; PH = pin.offsetHeight; lane = clamp(PW * .25, posts[0].offsetWidth * .5 + 2, 620); slim = 2 * lane - posts[0].offsetWidth < 260; capTop = (parseFloat(W.getComputedStyle(qs('.m-who')).top) || 100) + 52;
  meta.forEach(function (m) { if (m.cap) m.h = m.el.offsetHeight; });
  track.style.setProperty('--travel', Math.round(wh * 6.2) + 'px');
}
function fly() {
  if (flat) return;
  var r = track.getBoundingClientRect();
  if (r.bottom < T - 200 || r.top > T + wh + 200) { for (var q = 0; q < meta.length; q++) if (meta[q].v && !meta[q].v.paused) meta[q].v.pause(); return; }
  var total = r.height - PH, p = total > 0 ? clamp((T - r.top) / total, 0, 1) : 0;
  cam = lerp(C0, C1, p);
  var best = -1, bd = 9;
  for (var k = 0; k < meta.length; k++) {
    var m = meta[k], dz = m.z - cam;
    if (dz > 4.5 || dz < -.46) { if (m.vis !== false) { m.el.style.visibility = 'hidden'; m.vis = false; } if (m.on) { m.on = false; m.el.classList.remove('on'); } if (m.v && !m.v.paused) m.v.pause(); continue; }
    var s = F / (F + dz);
    var o = m.cap ? (dz >= .1 ? clamp(((slim ? .5 : 1.75) - dz) / (slim ? .2 : .6), 0, 1) : clamp(1 - (.1 - dz) / .32, 0, 1)) : (dz >= 0 ? clamp((4.4 - dz) / 1.2, 0, 1) * lerp(1, .55, clamp(dz / 3, 0, 1)) : clamp(1 - (-dz - .06) / .34, 0, 1));
    var x = (m.post ? m.x * lane : m.x * PW) * s, y = slim && m.cap ? capTop - PH / 2 + m.h * s / 2 : m.y * PH * s;
    m.el.style.transform = 'translate3d(calc(-50% + ' + x.toFixed(1) + 'px),calc(-50% + ' + y.toFixed(1) + 'px),0) scale(' + s.toFixed(4) + ')';
    m.el.style.opacity = o.toFixed(3); m.el.style.zIndex = m.star ? '1' : String(600 - Math.round(dz * 100));
    if (m.vis !== true) { m.el.style.visibility = 'visible'; m.vis = true; }
    if (m.post) {
      var on = dz > -.32 && dz < .5; if (on !== m.on) { m.on = on; m.el.classList.toggle('on', on); }
      if (m.v) { var want = dz > -.5 && dz < 1.4; if (!m.v.__src && dz < 2.4) api.video(m.v); else if (want && m.v.paused && m.v.__src && m.v.readyState > 1) { var pr = m.v.play(); if (pr && pr.catch) pr.catch(function () {}); } else if (!want && !m.v.paused) m.v.pause(); }
      var d = Math.abs(dz - .05); if (d < bd) { bd = d; best = m.i; }
    }
  }
  if (bd > .8) best = cam < 0 ? -1 : N;
  if (best !== focus) { focus = best; for (var b = 0; b < barEls.length; b++) barEls[b].classList.toggle('on', b <= best); cnt.textContent = clamp(best + 1, 1, N) + ' / ' + N; }
  var sk = key(SKY, cam); pin.style.setProperty('--skyT', rgb(sk[0][1], sk[1][1], sk[2])); pin.style.setProperty('--skyB', rgb(sk[0][2], sk[1][2], sk[2]));
  var dk = cam > 11.45; if (dk !== dark) { dark = dk; pin.classList.toggle('m-dark', dk); }
  var sy = key(SUNY, cam); sun.style.transform = 'translate3d(-50%,calc(-50% + ' + (lerp(sy[0][1], sy[1][1], sy[2]) * PH).toFixed(1) + 'px),0)'; sun.style.opacity = clamp((12.5 - cam) / .7, 0, 1).toFixed(3);
  var mt = clamp((cam - 12.5) / 2.4, 0, 1); moon.style.transform = 'translate3d(-50%,calc(-50% + ' + (lerp(.34, -.27, cubOut(mt)) * PH).toFixed(1) + 'px),0)'; moon.style.opacity = clamp((cam - 12.5) / .6, 0, 1).toFixed(3);
}
qs('.m-next').addEventListener('click', function () {
  var i = Math.abs(cam - (focus - .05)) < .2 ? focus + 1 : Math.ceil(cam + .05); i = clamp(i, 0, N);
  var c = i >= N ? C1 : i - .05, r = track.getBoundingClientRect();
  again(pin, 'snap');
  glide(scrollPos() + (r.top - T) + (c - C0) / (C1 - C0) * (r.height - PH));
});

// ---- 4. one Vlog, then the calendar ----
var track2 = qs('.m-track2'), pin2 = qs('.m-pin2'), cal = qs('.m-cal'), dks = api.qa('.m-dk'), cellEls = api.qa('.m-cell'), kts = api.qa('.m-kt'), numW = qs('.m-num'), numB = qs('.m-num b'), dbars = api.qa('.m-dbars>i'), dbarW = qs('.m-dbars'), ctag = qs('.m-ctag'), calh = qs('.m-cal-h'), kOn = -1, nNow = -1, sideK = false;
var SRC = dks.map(function (_, i) { var a = i * 2.39996 + .6, d = 800 + (i % 3) * 90; return [Math.cos(a) * d, Math.sin(a) * d, (i * 47) % 70 - 35]; });
var JIT = dks.map(function (_, i) { return [((i * 37) % 23 - 11) * 1.7, ((i * 53) % 19 - 9) * 1.5, ((i * 29) % 15 - 7) * 1.4]; });
var ORD = cellEls.map(function (el) { var k = parseInt(el.getAttribute('data-d'), 10) + 2; return (k % 7) * .6 + Math.floor(k / 7) * 1.5; });
function keepLayout() {
  var box = cal.parentElement, wide = box.parentElement.clientWidth > box.clientWidth * 1.4; sideK = wide;
  var availH = flat ? 9999 : (wide ? wh - 190 : wh - kts[0].parentElement.offsetHeight - 200);
  cal.style.setProperty('--cz', clamp(Math.min(box.clientWidth / 704, availH / 586), .3, 1.5).toFixed(3));
  if (flat) {
    dks.forEach(function (d) { d.style.transform = ''; d.style.opacity = ''; }); cellEls.forEach(function (c) { c.style.transform = ''; }); calh.style.opacity = ''; dbarW.style.opacity = '';
    numB.textContent = '334'; nNow = -1; kOn = -1; kts.forEach(function (k) { k.classList.add('on'); }); numW.classList.add('on'); ctag.classList.add('on'); track2.style.removeProperty('--travel2'); return;
  }
  track2.style.setProperty('--travel2', Math.round(wh * 2.7) + 'px');
}
function keep() {
  if (flat) return;
  var r = track2.getBoundingClientRect(); if (r.bottom < T - 200 || r.top > T + wh + 200) return;
  var total = r.height - pin2.offsetHeight, p = total > 0 ? clamp((T - r.top) / total, 0, 1) : 0;
  var sh = inOut(clamp((p - .4) / .16, 0, 1));
  for (var i = 0; i < dks.length; i++) {
    var a = clamp((p - .015 - i * .019) / .09, 0, 1), e = cubOut(a), st = dks[i].style;
    var x = lerp(lerp(sideK ? Math.abs(SRC[i][0]) : SRC[i][0], JIT[i][0], e), 306, sh), y = lerp(lerp(SRC[i][1], JIT[i][1], e), -188, sh), ro = lerp(lerp(SRC[i][2], JIT[i][2], e), 0, sh);
    st.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) rotate(' + ro.toFixed(2) + 'deg) scale(' + lerp(1, .46, sh).toFixed(3) + ')';
    st.opacity = (clamp(a * 4, 0, 1) * (1 - clamp((sh - .72) / .28, 0, 1))).toFixed(3);
    dbars[i].classList.toggle('on', a >= .98);
  }
  dbarW.style.opacity = (clamp(p / .03, 0, 1) * (1 - clamp(sh / .3, 0, 1))).toFixed(3);
  for (var c = 0; c < cellEls.length; c++) { var t = cellEls[c].classList.contains('m-c4') ? clamp((sh - .7) / .3, 0, 1) : clamp((p - .56 - ORD[c] * .014) / .07, 0, 1); cellEls[c].style.transform = 'scale(' + (t <= 0 ? 0 : backOut(t)).toFixed(3) + ')'; }
  calh.style.opacity = clamp((p - .5) / .07, 0, 1).toFixed(3);
  var n = Math.round(334 * cubOut(clamp((p - .78) / .16, 0, 1))); if (n !== nNow) { nNow = n; numB.textContent = n; }
  numW.classList.toggle('on', p > .77);
  var on = p < .47 ? 0 : 1; if (on !== kOn) { kOn = on; kts[0].classList.toggle('on', on === 0); kts[1].classList.toggle('on', on === 1); }
  ctag.classList.toggle('on', p > .86);
}

// ---- 5. still fun: the app's emoji, with weight ----
var fun = qs('.m-fun'), pit = qs('.m-pit'), words = api.qa('.m-fun-h span'), PB = api.qa('.m-pb').map(function (el, k) { return { el: el, k: k, front: k % 2 === 1, r: 30, x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, live: false }; });
var obst = [], QW = 0, QH = 0, FL = 0, PBN = 36, pitRun = false, pitT = 0, pitClock = 0, grab = null, G = 2500, pitRest = false, still = 0;
function rnd(n) { var v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }
function spawn(b) { var s = rnd(b.k), o = b.front ? null : obst[(b.k >> 1) % (obst.length || 1)]; b.x = o && o.r - o.l > 3 * b.r ? o.l + b.r + s * (o.r - o.l - 2 * b.r) : b.r + s * (QW - 2 * b.r); b.y = -b.r - 20 - (b.k % 6) * 46; b.vx = (rnd(b.k + 40) - .5) * 360; b.vy = 120; b.a = (s - .5) * 2; b.va = (rnd(b.k + 80) - .5) * 7; b.live = true; b.el.classList.add('live'); }
function pitLayout() {
  var a = pit.getBoundingClientRect(), zf = a.width / pit.offsetWidth || 1; QW = pit.offsetWidth; QH = pit.offsetHeight; FL = QH - 50; PBN = clamp(Math.round(QW / 38), 12, PB.length);
  obst = words.map(function (el) { var b = el.getBoundingClientRect(), h = b.height / zf; return { l: (b.left - a.left) / zf + 6, t: (b.top - a.top) / zf + h * .15, r: (b.right - a.left) / zf - 6, b: (b.bottom - a.top) / zf - h * .1 }; });
  PB.forEach(function (b) { b.hw = (b.el.offsetWidth || 60) / 2; b.r = b.hw * .93; if (b.live) { b.x = clamp(b.x, b.r, QW - b.r); b.y = Math.min(b.y, FL - b.r); } });
  fun.classList.add('ready'); pitRest = false;
  if (flat) { PB.forEach(function (b) { if (b.k < PBN) spawn(b); }); for (var i = 0; i < 1500; i++) pitStep(1 / 120); pitDraw(); }
}
function pitStep(dt) {
  var i, j, b, c, o;
  for (i = 0; i < PB.length; i++) {
    b = PB[i]; if (!b.live || b === grab) continue;
    b.vy += G * dt; b.vx *= .9985; b.vy *= .9985; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; b.va *= .992;
    if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * .45; } else if (b.x > QW - b.r) { b.x = QW - b.r; b.vx = -Math.abs(b.vx) * .45; }
    if (b.y > FL - b.r) { b.y = FL - b.r; b.vy = b.vy > 160 ? -b.vy * .32 : 0; b.vx *= .985; b.va = b.vx / b.r; }
    if (b.front) continue;
    for (j = 0; j < obst.length; j++) {
      o = obst[j]; var nx = clamp(b.x, o.l, o.r), ny = clamp(b.y, o.t, o.b), dx = b.x - nx, dy = b.y - ny, d2 = dx * dx + dy * dy;
      if (d2 >= b.r * b.r) continue;
      if (d2 > .0001) { var d = Math.sqrt(d2), ux = dx / d, uy = dy / d, vn = b.vx * ux + b.vy * uy; b.x = nx + ux * b.r; b.y = ny + uy * b.r; if (vn < 0) { var rs = vn < -160 ? 1.3 : 1; b.vx -= rs * vn * ux; b.vy -= rs * vn * uy; b.vx *= .985; b.va = b.vx / b.r * .6; } }
      else { b.y = o.t - b.r; if (b.vy > 0) b.vy = 0; }
    }
  }
  for (i = 0; i < PB.length; i++) {
    b = PB[i]; if (!b.live) continue;
    for (j = i + 1; j < PB.length; j++) {
      c = PB[j]; if (!c.live) continue;
      var ex = c.x - b.x, ey = c.y - b.y, rr = b.r + c.r, e2 = ex * ex + ey * ey;
      if (e2 >= rr * rr || e2 < .0001) continue;
      var e = Math.sqrt(e2), wx = ex / e, wy = ey / e, ov = rr - e, mb = b === grab ? 0 : (c === grab ? 1 : .5), mc = 1 - mb;
      b.x -= wx * ov * mb; b.y -= wy * ov * mb; c.x += wx * ov * mc; c.y += wy * ov * mc;
      var rv = (c.vx - b.vx) * wx + (c.vy - b.vy) * wy;
      if (rv < 0) { var imp = -(rv < -140 ? 1.25 : 1) * rv; if (b !== grab) { b.vx -= imp * mb * wx; b.vy -= imp * mb * wy; } if (c !== grab) { c.vx += imp * mc * wx; c.vy += imp * mc * wy; } }
    }
  }
}
function pitDraw() { var most = 0; for (var i = 0; i < PB.length; i++) { var b = PB[i]; if (!b.live) continue; if (!b.hw) b.hw = b.el.offsetWidth / 2; var d = Math.abs(b.x - (b.lx || 0)) + Math.abs(b.y - (b.ly || 0)); if (d > most) most = d; b.lx = b.x; b.ly = b.y; b.el.style.transform = 'translate3d(' + (b.x - b.hw).toFixed(1) + 'px,' + (b.y - b.hw).toFixed(1) + 'px,0) rotate(' + b.a.toFixed(3) + 'rad)'; } return most; }
function pitFrame(now) {
  if (flat || !seen(fun)) { pitRun = false; return; }
  var dt = Math.min(.2, (now - pitT) / 1000 || .016); pitT = now; pitClock += dt;
  var due = Math.min(PBN, Math.floor(pitClock / .075)); for (var k = 0; k < due; k++) if (!PB[k].live) spawn(PB[k]);
  var n = Math.max(3, Math.ceil(dt / .0085)), h = dt / n; for (var q = 0; q < n; q++) pitStep(h);
  // Once every emoji has landed and stopped, the loop rests until one is touched or shaken.
  still = pitDraw() < .35 && !grab && due >= PBN ? still + dt : 0;
  if (still > 1) { pitRun = false; pitRest = true; still = 0; return; }
  W.requestAnimationFrame(pitFrame);
}
function pitGo() { if (pitRun || flat || !QW) return; pitRun = true; pitRest = false; still = 0; pitT = W.performance.now(); W.requestAnimationFrame(pitFrame); }
PB.forEach(function (b) {
  var el = b.el;
  el.addEventListener('pointerdown', function (e) { if (flat || !b.live) return; grab = b; b.px = b.sx = e.clientX; b.py = b.sy = e.clientY; b.pt = b.st = e.timeStamp; b.vx = b.vy = 0; el.classList.add('grab'); try { el.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); pitGo(); });
  el.addEventListener('pointermove', function (e) { if (grab !== b) return; var a = pit.getBoundingClientRect(), dt = Math.max(8, e.timeStamp - b.pt) / 1000; b.vx = lerp(b.vx, (e.clientX - b.px) / dt, .6); b.vy = lerp(b.vy, (e.clientY - b.py) / dt, .6); b.px = e.clientX; b.py = e.clientY; b.pt = e.timeStamp; b.x = clamp(e.clientX - a.left, b.r, QW - b.r); b.y = clamp(e.clientY - a.top, -200, FL - b.r); });
  var up = function (e) {
    if (grab === b) {
      grab = null; var sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy); if (sp > 3200) { b.vx *= 3200 / sp; b.vy *= 3200 / sp; }
      // A tap (no drag) pops it into the air.
      if (e.type === 'pointerup' && e.timeStamp - b.st < 320 && Math.abs(e.clientX - b.sx) + Math.abs(e.clientY - b.sy) < 10) { b.vy = -1250 - Math.random() * 500; b.vx = (Math.random() - .5) * 900; b.va = (Math.random() - .5) * 18; }
    }
    el.classList.remove('grab');
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
});
qs('.m-shake').addEventListener('click', function () { if (flat) return; PB.forEach(function (b) { if (!b.live) return; b.vy = -900 - rnd(b.k + pitClock) * 1100; b.vx += (rnd(b.k * 3 + pitClock) - .5) * 1400; b.va = (rnd(b.k + 7) - .5) * 16; }); pitGo(); });

// ---- double-tap a photo to like it, as in the app ----
root.addEventListener('dblclick', function (e) {
  var t = e.target && e.target.closest ? e.target.closest('.m-like') : null; if (!t) return;
  var a = root.getBoundingClientRect(), zf = a.width / root.offsetWidth || 1, h = D.createElement('i');
  h.className = 'm-heart'; h.style.left = ((e.clientX - a.left) / zf) + 'px'; h.style.top = ((e.clientY - a.top) / zf) + 'px'; h.innerHTML = HEART; root.appendChild(h);
  W.setTimeout(function () { if (h.parentNode) h.parentNode.removeChild(h); }, 1100);
});

// ---- the last shutter opens the download pill ----
qs('.m-shut2').addEventListener('click', function (e) { e.stopPropagation(); again(qs('.m-end'), 'snap'); var b = qs('.m-end .k-get-btn'); if (b) b.click(); });

function tick() { T = topNow(); if (!flat) { if (!heroRun && seen(hero)) heroGo(); if (!pitRun && !pitRest && seen(fun)) pitGo(); } fly(); keep(); }
function setup() { sizes(); T = topNow(); flyLayout(); keepLayout(); heroLayout(); pitLayout(); tick(); }
api.on(function () { tick(); });
setup();
var rz = 0; W.addEventListener('resize', function () { W.clearTimeout(rz); rz = W.setTimeout(setup, 200); });
[450, 1500, 3300].forEach(function (ms) { W.setTimeout(setup, ms); });
// Headline letters arriving late change every measurement, so measure again once they are in.
if (D.fonts && D.fonts.ready && D.fonts.ready.then) D.fonts.ready.then(function () { setup(); });
// The calendar's pictures are one sheet; it is fetched when the calendar is a couple of screens away.
(function () {
  var k = qs('.m-keep'); if (!k) return;
  if (!W.IntersectionObserver) { k.classList.add('m-near'); return; }
  var io = new W.IntersectionObserver(function (es) { for (var i = 0; i < es.length; i++) if (es[i].isIntersecting) { k.classList.add('m-near'); io.disconnect(); return; } }, { root: api.scroller(), rootMargin: '250% 0px 250% 0px' });
  io.observe(k);
})();

}
kBoot(document.querySelector('.k-root'), { video: function (src) { return Promise.resolve(src); }, page: kPage });
})();
