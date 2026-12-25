/* lyrics.js - synced lyrics beside the "Listening to" card, from https://lrclib.net */
(function () {
  'use strict';
  var cache = new Map(), live = [];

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
    return out.sort(function (a, b) { return a.t - b.t; });
  }

  function load(title, artist, secs) {
    var key = [title, artist, secs].join('|'), hit = cache.get(key);
    if (hit) return hit;
    hit = { lines: null };
    cache.set(key, hit);
    var retry = function () { setTimeout(function () { cache.delete(key); }, 30000); };
    fetch('https://lrclib.net/api/search?' + new URLSearchParams({ track_name: title, artist_name: artist }))
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (list) {
        /* only a version of about the same length stays in sync */
        var off = function (x) { return secs ? Math.abs(x.duration - secs) : 0; };
        var best = list.filter(function (x) { return x.syncedLyrics && off(x) <= 4; })
          .sort(function (a, b) { return off(a) - off(b); })[0];
        hit.lines = best ? parse(best.syncedLyrics) : [];
      })
      .catch(retry);
    return hit;
  }

  function paint(item) {
    var lines = item.data.lines;
    if (!lines || !lines.length) return;
    var now = Date.now() - item.start + item.offset, i = -1;
    while (i + 1 < lines.length && lines[i + 1].t <= now) i++;
    item.card.classList.add('has-lyr');
    if (item.i === i) return;
    item.i = i;
    [i - 1, i, i + 1].forEach(function (n, k) {
      item.box.children[k].textContent = lines[n] ? lines[n].s : (k === 1 ? '♪' : '');
    });
  }

  setInterval(function () {
    live = live.filter(function (item) { return item.card.isConnected; });
    live.forEach(paint);
  }, 200);

  window.Lyrics = {
    attach: function (card, act, offset) {
      var ts = act.timestamps || {};
      if (act.type !== 2 || !act.details || !act.state || !ts.start) return;
      var box = document.createElement('div');
      box.className = 'a-lyr';
      for (var k = 0; k < 3; k++) box.appendChild(document.createElement('p'));
      card.appendChild(box);
      var item = {
        card: card, box: box, start: ts.start, offset: +offset || 0, i: null,
        /* Spotify lists several artists as "A; B" */
        data: load(act.details, act.state.split(';')[0].trim(), ts.end ? Math.round((ts.end - ts.start) / 1000) : 0)
      };
      live.push(item);
      /* wait until the card is on the page, so a refresh does not flicker */
      Promise.resolve().then(function () { paint(item); });
    }
  };
})();
