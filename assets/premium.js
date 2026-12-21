/* premium.js - switch each effect on/off in settings.json -> "effects" */
(function () {
  var d = document, root = d.documentElement;
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var sub = location.pathname.indexOf('/skills/') > -1;
  function style(css) { var s = d.createElement('style'); s.textContent = css; d.head.appendChild(s); return s; }
  var vt = style('@media (prefers-reduced-motion:no-preference){@view-transition{navigation:auto}}');
  var hide = calm ? null : style('.name .name-t,.name .hat{opacity:0}');

  var CSS = {
    buildPlate: 'body{background:transparent!important}.bp,.bp-l{position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden}' +
      '.bp::before{content:"";position:absolute;left:-50%;right:-50%;bottom:0;height:75vh;background:linear-gradient(var(--line) 1px,transparent 1px) 0 0/100% 48px,linear-gradient(90deg,var(--line) 1px,transparent 1px) 0 0/48px 100%;transform:perspective(500px) rotateX(58deg);transform-origin:bottom;-webkit-mask:linear-gradient(transparent,#000);mask:linear-gradient(transparent,#000);opacity:.8}' +
      '.bp-l{background:radial-gradient(480px circle at var(--mx,50%) var(--my,20%),rgba(155,140,255,.13),transparent 70%)}',
    newFonts: '.name,.lbl+.hi,.about .hi,.pl-title,.files a,.gh-sum,.a-title{font-family:"Space Grotesk",system-ui,sans-serif}.name{letter-spacing:-.05em}' +
      '.music,.presence,.gh-box,.btn{background:linear-gradient(145deg,rgba(155,140,255,.09),rgba(15,18,25,.7) 45%,rgba(86,212,240,.06));border-color:rgba(155,140,255,.25);border-radius:14px;box-shadow:inset 0 1px 0 rgba(255,255,255,.07),0 18px 40px -22px #000;backdrop-filter:blur(10px)}' +
      '.btn:hover{box-shadow:0 0 24px -4px var(--acc);transform:translateY(-2px)}',
    skillRows: '.files{gap:12px}.files li{position:relative;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:86px;padding:14px 18px;border:1px solid var(--line);border-radius:14px;background:rgba(19,24,38,.6);transition:border-color .25s,box-shadow .25s}' +
      '.files li:hover,.files li:focus-within{border-color:var(--acc);box-shadow:0 0 30px -10px var(--acc)}.files li::before{display:none}.files li a,.files li:hover a{transform:none}.files a::after{content:"";position:absolute;inset:0}' +
      '.demo{width:76px;height:52px;flex:none;display:grid;place-items:center;opacity:.45;transition:opacity .25s;color:var(--acc2)}li:hover .demo,li:focus-within .demo{opacity:1}' +
      '.demo svg{width:64px;height:52px;fill:none;stroke:currentColor;stroke-width:2}.demo b{font:12px var(--mono);white-space:nowrap;overflow:hidden;width:9ch;border-right:2px solid}' +
      'li:hover .demo b{animation:ty 1.4s steps(9) infinite}@keyframes ty{from{width:0}70%,to{width:9ch}}' +
      'li:hover .cube{animation:layers 1.6s steps(12) infinite}li:hover .drone{animation:hov 1s ease-in-out infinite alternate}@keyframes hov{to{transform:translateY(-6px)}}' +
      'li:hover .rotor{animation:spin .25s linear infinite;transform-box:fill-box;transform-origin:center}@keyframes spin{50%{transform:scaleX(.15)}}',
    scrollFx: '@supports (animation-timeline:view()){.find,.rows,.live,.gh{position:relative;border-top-color:transparent}' +
      '.find::before,.rows::before,.live::before,.gh::before{content:"";position:absolute;left:0;right:0;top:-1px;height:1px;background:linear-gradient(90deg,var(--acc),var(--acc2),transparent);transform-origin:left;animation:draw linear both;animation-timeline:view();animation-range:entry 0% cover 30%}' +
      '.intro{animation:away linear both;animation-timeline:scroll();animation-range:0 600px}}@keyframes draw{from{transform:scaleX(0)}}@keyframes away{to{opacity:.35;transform:translateY(40px)}}',
    galleryFx: '.grid a,.mq a{position:relative}img.pr{animation:layers 1.1s steps(22) both}' +
      (location.pathname.indexOf('drone') > -1
        ? '.grid a::after,.mq a::after{--c:linear-gradient(#fff,#fff);content:"";position:absolute;inset:10px;pointer-events:none;opacity:0;transform:scale(1.08);transition:.25s;background:var(--c) 0 0/22px 2px,var(--c) 0 0/2px 22px,var(--c) 100% 0/22px 2px,var(--c) 100% 0/2px 22px,var(--c) 0 100%/22px 2px,var(--c) 0 100%/2px 22px,var(--c) 100% 100%/22px 2px,var(--c) 100% 100%/2px 22px,var(--c) 50% 50%/14px 1px,var(--c) 50% 50%/1px 14px;background-repeat:no-repeat}.grid a:hover::after,.mq a:hover::after{opacity:.9;transform:none}'
        : '.grid a:hover img,.mq a:hover img{animation:layers 1.1s steps(22)}')
  };
  var ICON = {
    code: '<b>&gt; run.py</b>',
    cube: '<svg class="cube" viewBox="0 0 64 52"><path d="M32 4l22 11v22L32 48 10 37V15zM10 15l22 11 22-11M32 26v22"/></svg>',
    drone: '<svg class="drone" viewBox="0 0 64 52"><path d="M14 18l18 10 18-10M26 26h12v10H26z"/><ellipse class="rotor" cx="14" cy="16" rx="11" ry="3"/><ellipse class="rotor" cx="50" cy="16" rx="11" ry="3"/></svg>'
  };

  /* name is printed bottom-up with a glowing nozzle line, then the hat drops on */
  function print3d() {
    var t = d.querySelector('.name-t'), hat = d.querySelector('.hat');
    if (!t) return hide.remove();
    function go() {
      var h = t.parentNode, n = d.createElement('i'), dur = 1600, t0;
      t.style.display = 'inline-block'; t.style.clipPath = 'inset(100% -5% -10% -5%)';
      n.style.cssText = 'position:absolute;left:-2%;width:104%;height:3px;border-radius:3px;background:var(--acc2);box-shadow:0 0 18px 4px var(--acc2);pointer-events:none';
      h.appendChild(n); if (hat) hat.style.visibility = 'hidden'; hide.remove();
      requestAnimationFrame(function f(now) {
        t0 = t0 || now;
        var p = Math.min(1, (now - t0) / dur), q = Math.floor(p * 32) / 32, y = (1 - q) * t.offsetHeight;
        t.style.clipPath = 'inset(' + (1 - q) * 100 + '% -5% -10% -5%)';
        n.style.top = (t.offsetTop + y) + 'px';
        if (p < 1) return requestAnimationFrame(f);
        n.remove(); t.style.clipPath = '';
        if (hat) { hat.style.visibility = ''; hat.animate([{ translate: '0 -90px', opacity: 0 }, { translate: '0 6px', opacity: 1, offset: .75 }, { translate: '0 0' }], { duration: 600, easing: 'ease-in' }); }
      });
    }
    if (!root.classList.contains('loading')) return go();
    var mo = new MutationObserver(function () { if (!root.classList.contains('loading')) { mo.disconnect(); go(); } });
    mo.observe(root, { attributes: true, attributeFilter: ['class'] });
  }

  function start(fx) {
    var on = function (k) { return fx[k] !== false; };
    if (!on('viewTransitions')) vt.remove();
    else if ('CSSViewTransitionRule' in window) style('html.fx-leave body{opacity:1!important}');
    if (calm) style('.demo{display:none}');
    style('@keyframes layers{from{clip-path:inset(100% 0 0 0)}to{clip-path:inset(0)}}');
    Object.keys(CSS).forEach(function (k) {
      if (on(k) && !(calm && (k === 'scrollFx' || k === 'galleryFx'))) style(CSS[k]);
    });
    if (on('newFonts')) { var l = d.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&display=swap'; d.head.appendChild(l); }
    if (on('buildPlate')) {
      ['bp', 'bp-l'].forEach(function (c) { var e = d.createElement('div'); e.className = c; e.setAttribute('aria-hidden', 'true'); d.body.appendChild(e); });
      addEventListener('pointermove', function (e) { root.style.setProperty('--mx', e.clientX + 'px'); root.style.setProperty('--my', e.clientY + 'px'); }, { passive: true });
    }
    if (hide) { if (on('print3d') && !sub) print3d(); else hide.remove(); }
    if (on('skillRows')) {
      var add = function () {
        d.querySelectorAll('.files li:not([data-demo])').forEach(function (li) {
          var x = li.textContent.toLowerCase(), s = d.createElement('span');
          li.dataset.demo = 1; s.className = 'demo'; s.setAttribute('aria-hidden', 'true');
          s.innerHTML = ICON[x.indexOf('drone') > -1 ? 'drone' : x.indexOf('3d') > -1 ? 'cube' : 'code'];
          li.appendChild(s);
        });
      };
      add(); var ul = d.querySelector('.files'); if (ul) new MutationObserver(add).observe(ul, { childList: true });
    }
    if (on('galleryFx') && !calm && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); e.target.classList.add('pr'); e.target.addEventListener('animationend', function () { e.target.classList.remove('pr'); }, { once: true }); } }); });
      d.addEventListener('load', function (e) { if (e.target.matches && e.target.matches('.grid img,.mq img')) io.observe(e.target); }, true);
    }
  }
  fetch(sub ? '/settings.json' : 'settings.json', { cache: 'no-cache' }).then(function (r) { return r.json(); })
    .then(function (j) { start(j.effects || {}); }, function () { start({}); });
})();
