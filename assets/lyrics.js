/* lyrics.js - synced lyrics beside the "Listening to" card, from lrclib.net, with lrcmux.dev as backup */
(function () {
  'use strict';
  var cache = new Map(), live = new Map();

  /* "[01:02.50] words" -> {t: 62500, s: "words"} */
  function parse(lrc) {
    var out = [];
    lrc.split('\n').forEach(function (line) {
      var tags = line.match(/^(\s*\[\d+:\d+(\.\d+)?\])+/);
      if (!tags) return;
      var text = line.slice(tags[0].length).trim();
      tags[0].match(/\d+:\d+(\.\d+)?/g).forEach(function (x) {
        var p = x.split(':');
        out.push({ t: (p[0] * 60 + +p[1]) * 1000, s: text || '♪' });
      });
    });
    out.sort(function (a, b) { return a.t - b.t; });
    if (out.length && out[0].t > 0) out.unshift({ t: 0, s: '♪' });
    return out;
  }

  /* asked in this order; both answer in LRCLIB's format */
  var SOURCES = [
    'https://lrclib.net/api/search',
    'https://lrcmux.dev/api/get'   /* backup: gathers from several other providers */
  ];

  function ask(n, title, artist, secs) {
    var next = function (err) {
      if (n + 1 < SOURCES.length) return ask(n + 1, title, artist, secs);
      if (err) throw err;
      return [];
    };
    var query = { track_name: title, artist_name: artist };
    if (secs && /\/get$/.test(SOURCES[n])) query.duration = secs;
    return fetch(SOURCES[n] + '?' + new URLSearchParams(query))
      .then(function (r) {
        if (r.status === 404) return [];
        if (!r.ok) throw new Error(r.status);
        return r.json();
      })
      .then(function (found) {
        /* only a version of about the same length stays in sync */
        var off = function (x) { return secs && x.duration ? Math.abs(x.duration - secs) : 0; };
        var best = [].concat(found).filter(function (x) { return x && x.syncedLyrics && off(x) <= 4; })
          .sort(function (a, b) { return off(a) - off(b); })[0];
        return best ? parse(best.syncedLyrics) : next();
      }, next);
  }

  function load(title, artist, secs) {
    var key = [title, artist, secs].join('|'), hit = cache.get(key);
    if (hit) return hit;
    hit = { lines: null };
    cache.set(key, hit);
    ask(0, title, artist, secs)
      .then(function (lines) { hit.lines = lines; })
      .catch(function () { setTimeout(function () { cache.delete(key); }, 30000); });
    return hit;
  }

  /* all lines sit on one tall strip; sliding it up brings the next line to the middle */
  function paint(item) {
    var lines = item.data.lines, track = item.box.firstChild;
    if (!lines || !lines.length) return;
    var now = Date.now() - item.start + item.offset, i = 0;
    while (i + 1 < lines.length && lines[i + 1].t <= now) i++;
    item.box.parentNode.classList.add('has-lyr');
    if (!track.children.length) lines.forEach(function (line) {
      var p = document.createElement('p'); p.textContent = line.s; track.appendChild(p);
    });
    var size = item.box.clientWidth + 'x' + item.box.clientHeight;
    if (item.i === i && item.size === size) return;
    /* jump straight there on first show or resize; slide on every line change */
    var still = item.size !== size;
    if (item.i !== null) track.children[item.i].classList.remove('on');
    var p = track.children[i];
    p.classList.add('on');
    if (still) track.style.transition = 'none';
    track.style.transform = 'translateY(' + Math.round(item.box.clientHeight / 2 - p.offsetTop - p.offsetHeight / 2) + 'px)';
    if (still) { track.offsetHeight; track.style.transition = ''; }
    item.i = i; item.size = size;
  }

  setInterval(function () {
    live.forEach(function (item, key) {
      if (item.box.isConnected) paint(item); else live.delete(key);
    });
  }, 100);

  window.Lyrics = {
    attach: function (card, act, offset) {
      var ts = act.timestamps || {};
      if (act.type !== 2 || !act.details || !act.state || !ts.start) return;
      /* Spotify lists several artists as "A; B" */
      var artist = act.state.split(';')[0].trim(), secs = ts.end ? Math.round((ts.end - ts.start) / 1000) : 0;
      var key = [act.details, artist, ts.start].join('|'), item = live.get(key);
      if (!item) {
        var box = document.createElement('div'), track = document.createElement('div');
        box.className = 'a-lyr'; track.className = 'a-track'; box.appendChild(track);
        item = { box: box, start: ts.start, offset: +offset || 0, i: null, size: '' };
        live.set(key, item);
      }
      item.data = load(act.details, artist, secs);
      /* the card is rebuilt on every status update: move the same box over so the scroll carries on */
      card.appendChild(item.box);
      if (item.data.lines && item.data.lines.length) card.classList.add('has-lyr');
    }
  };
})();
