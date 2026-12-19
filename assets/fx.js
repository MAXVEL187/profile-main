/* fx.js - premium effects. Switch them on/off in settings.json -> "effects". */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var cfg = { typewriter: true, scramble: true, reveal: true, spotlight: true, grain: true, progress: true, pageFade: true, speed: 34 };
  var FX = { cfg: cfg, calm: calm };
  var on = function (k) { return !calm && cfg[k] !== false; };
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  FX.sleep = sleep; FX.on = on;

  if (!calm) { root.classList.add('fx-pre'); setTimeout(function () { root.classList.remove('fx-pre'); }, 2500); }

  var css = '' +
    'html.fx-pre .head .lbl,html.fx-pre .head .name{visibility:hidden}' +
    '.fx-caret::after{content:"";display:inline-block;width:.6ch;height:1.05em;margin-left:3px;background:var(--acc2);vertical-align:-.15em;animation:fxc 1.05s steps(1) infinite}' +
    '@keyframes fxc{50%{opacity:0}}' +
    '.tw-ghost{visibility:hidden}.tw-live{position:absolute;left:0;right:0;top:0}' +
    '.fx-on .rv{opacity:0;transform:translateY(22px);filter:blur(8px);transition:opacity .8s cubic-bezier(.2,.7,.2,1),transform .8s cubic-bezier(.2,.7,.2,1),filter .8s;transition-delay:var(--d,0s)}' +
    '.fx-on .rv.in{opacity:1;transform:none;filter:none}' +
    '.fx-grain{position:fixed;inset:0;pointer-events:none;z-index:4;opacity:.055;mix-blend-mode:overlay}' +
    '.fx-spot{position:fixed;inset:0;pointer-events:none;z-index:3;opacity:0;transition:opacity .5s;background:radial-gradient(560px circle at var(--mx,50%) var(--my,30%),color-mix(in srgb,var(--acc) 12%,transparent),transparent 62%)}' +
    '.fx-spot.on{opacity:1}' +
    '.btn,.music,.presence,.gh-box,.grid a{position:relative}' +
    '.btn::after,.music::after,.presence::after,.gh-box::after,.grid a::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:0;transition:opacity .25s;background:radial-gradient(220px circle at var(--px,50%) var(--py,50%),color-mix(in srgb,var(--acc) 17%,transparent),transparent 70%)}' +
    '.btn:hover::after,.music:hover::after,.presence:hover::after,.gh-box:hover::after,.grid a:hover::after{opacity:1}' +
    '#fx-prog{position:fixed;left:0;top:0;height:2px;width:100%;transform:scaleX(0);transform-origin:0 50%;background:linear-gradient(90deg,var(--acc),var(--acc2));z-index:30;pointer-events:none}' +
    '@keyframes fxin{from{opacity:0}}body{animation:fxin .6s both}' +
    'html.fx-leave body{opacity:0;transition:opacity .22s}' +
    '.name-t.sheen{background:linear-gradient(100deg,var(--strong) 38%,color-mix(in srgb,var(--acc2) 70%,#fff) 50%,var(--strong) 62%) 100% 0/260% 100% no-repeat;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;animation:fxsheen 2.4s ease-out 1 forwards}' +
    '@keyframes fxsheen{to{background-position:0 0}}' +
    '.hat{transition:opacity .5s,transform .7s cubic-bezier(.3,1.6,.5,1)}.hat.pre{opacity:0;transform:rotate(-16deg) translateY(-26px)}' +
    '.fx-on .gh-grid b{opacity:0;animation:none}.fx-on .gh.in .gh-grid b{animation:fxcell .5s both}' +
    '@keyframes fxcell{from{opacity:0;transform:scale(.3)}to{opacity:1}}' +
    '.pl.on .cover{box-shadow:4px 4px 0 var(--shadow),0 0 30px color-mix(in srgb,var(--acc) 45%,transparent)}' +
    '#lb.on{animation:fxfade .22s}@keyframes fxfade{from{opacity:0}}' +
    '#lb img.sw{animation:fxzoom .32s cubic-bezier(.2,.8,.2,1)}@keyframes fxzoom{from{opacity:0;transform:scale(.96)}}';

  /* type text out like a typewriter */
  FX.type = function (el, text, o) {
    o = o || {};
    return new Promise(function (res) {
      if (!on('typewriter') || !text) { el.textContent = text || ''; return res(); }
      var i = 0, sp = o.speed || cfg.speed;
      el.textContent = ''; el.classList.add('fx-caret');
      (function step() {
        i++; el.textContent = text.slice(0, i);
        if (i >= text.length) { if (!o.keep) el.classList.remove('fx-caret'); return res(); }
        var c = text[i - 1], t = sp * (.55 + Math.random() * .9);
        if (',;:'.indexOf(c) > -1) t += sp * 4; else if ('.!?'.indexOf(c) > -1) t += sp * 7;
        setTimeout(step, t);
      })();
    });
  };
  /* same, but the final height is reserved so the page never jumps */
  FX.ghostType = function (el, text, o) {
    if (!on('typewriter') || !text) { el.textContent = text || ''; return Promise.resolve(); }
    el.textContent = ''; el.style.position = 'relative';
    var g = d.createElement('span'), l = d.createElement('span');
    g.className = 'tw-ghost'; g.textContent = text; l.className = 'tw-live';
    el.append(g, l); return FX.type(l, text, o);
  };
  /* random characters that settle into the real text */
  FX.scramble = function (el, text, o) {
    return new Promise(function (res) {
      if (!on('scramble')) { el.textContent = text; return res(); }
      var pool = 'abcdefghijklmnopqrstuvwxyz0123456789#$%&@<>/{}[]=+*', n = text.length, lock = [], t0 = performance.now(), dur = (o && o.duration) || 1000;
      for (var i = 0; i < n; i++) lock[i] = .15 + i / n * .6 + Math.random() * .25;
      (function f(now) {
        var p = Math.min(1, (now - t0) / dur), out = '';
        for (var i = 0; i < n; i++) out += (text[i] === ' ' || p >= lock[i]) ? text[i] : pool[Math.floor(Math.random() * pool.length)];
        el.textContent = out;
        if (p < 1) requestAnimationFrame(f); else { el.textContent = text; res(); }
      })(t0);
    });
  };
  FX.countUp = function (el, n) {
    if (calm || !isFinite(n)) { el.textContent = Number(n).toLocaleString(); return; }
    var t0 = performance.now(), dur = 1100;
    (function f(now) {
      var p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(n * e).toLocaleString();
      if (p < 1) requestAnimationFrame(f);
    })(t0);
  };
  /* fade/slide elements in when they scroll into view. cb(el) runs once per element. */
  FX.reveal = function (els, cb, wait) {
    els = Array.prototype.slice.call(els);
    if (!on('reveal') || !('IntersectionObserver' in window)) { els.forEach(function (e) { cb && cb(e); }); return; }
    root.classList.add('fx-on');
    els.forEach(function (e) { e.classList.add('rv'); });
    var io = new IntersectionObserver(function (ents) {
      var k = 0;
      ents.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        var e = en.target, dl = k++ * .12;
        (wait || Promise.resolve()).then(function () {
          e.style.setProperty('--d', dl + 's'); e.classList.add('in'); cb && cb(e);
          setTimeout(function () { e.classList.remove('rv', 'in'); e.style.removeProperty('--d'); }, (dl + 1.1) * 1000);
        });
      });
    }, { threshold: .12, rootMargin: '0px 0px -6% 0px' });
    els.forEach(function (e) { io.observe(e); });
  };

  function init() {
    var s = d.createElement('style'); s.textContent = css; d.head.appendChild(s);
    if (on('grain')) {
      var g = d.createElement('div'); g.className = 'fx-grain'; g.setAttribute('aria-hidden', 'true');
      var svg = "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .7 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>";
      g.style.backgroundImage = 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
      d.body.appendChild(g);
    }
    var hover = window.matchMedia && matchMedia('(hover:hover)').matches;
    if (on('spotlight') && hover) {
      var sp = d.createElement('div'); sp.className = 'fx-spot'; sp.setAttribute('aria-hidden', 'true'); d.body.appendChild(sp);
      var raf = 0, mx = 0, my = 0;
      d.addEventListener('mousemove', function (e) {
        mx = e.clientX; my = e.clientY;
        if (!raf) raf = requestAnimationFrame(function () { raf = 0; sp.style.setProperty('--mx', mx + 'px'); sp.style.setProperty('--my', my + 'px'); sp.classList.add('on'); });
        var c = e.target.closest && e.target.closest('.btn,.music,.presence,.gh-box,.grid a');
        if (c) { var r = c.getBoundingClientRect(); c.style.setProperty('--px', (e.clientX - r.left) + 'px'); c.style.setProperty('--py', (e.clientY - r.top) + 'px'); }
      }, { passive: true });
      d.addEventListener('mouseleave', function () { sp.classList.remove('on'); });
    }
    if (on('progress')) {
      var p = d.createElement('div'); p.id = 'fx-prog'; d.body.appendChild(p);
      var upd = function () { var h = root.scrollHeight - innerHeight; p.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, scrollY / h) : 0) + ')'; };
      addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd();
    }
    if (on('pageFade')) {
      d.addEventListener('click', function (e) {
        var a = e.target.closest && e.target.closest('a[href]');
        if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button || a.target || a.origin !== location.origin || a.hash && a.pathname === location.pathname) return;
        e.preventDefault(); root.classList.add('fx-leave');
        setTimeout(function () { location.href = a.href; }, 220);
      });
      addEventListener('pageshow', function () { root.classList.remove('fx-leave'); });
    }
  }
  FX.init = function (c) {
    if (c) for (var k in c) if (k[0] !== '_') cfg[k] = c[k];
    if (d.body) init(); else d.addEventListener('DOMContentLoaded', init);
  };
  FX.load = function (url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) { return r.json(); })
      .then(function (j) { FX.init(j.effects); }, function () { FX.init(); });
  };
  window.FX = FX;
})();
