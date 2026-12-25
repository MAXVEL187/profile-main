/* lyrics.js - synced lyrics beside the "Listening to" card, word by word when a source has it.
   Line by line: lrclib.net. Word by word: karalyr.com, then lrcmux.dev (which is also the backup). */
(function () {
  'use strict';
  var cache = new Map(), live = new Map();

  function ms(stamp) { var p = stamp.split(':'); return Math.round((p[0] * 60 + +p[1]) * 1000); }

  /* "[01:02.50] words" -> {t: 62500, s: "words"}
     "[01:02.50]<01:02.50>two <01:02.90>words <01:03.40>" also gets w: [{t, s}, ...] */
  function parse(lrc) {
    var out = [];
    lrc.split('\n').forEach(function (line) {
      var tags = line.match(/^(\s*\[\d+:\d+(\.\d+)?\])+/);
      if (!tags) return;
      var parts = line.slice(tags[0].length).split(/<(\d+:\d+(?:\.\d+)?)>/), words = [];
      for (var k = 1; k < parts.length; k += 2)
        if (parts[k + 1].trim()) words.push({ t: ms(parts[k]), s: parts[k + 1] });
      var text = (words.length ? words.map(function (w) { return w.s; }).join('') : parts.join('')).trim();
      tags[0].match(/\d+:\d+(\.\d+)?/g).forEach(function (x) {
        out.push({ t: ms(x), s: text || '♪', w: words.length ? words : null });
      });
    });
    return finish(out);
  }

  /* lrcmux's own format: {lines: [{text, start, words: [{text, start}]}]} */
  function fromJson(data) {
    return finish((data.lines || []).filter(function (l) { return typeof l.start === 'number'; }).map(function (l) {
      var words = (l.words || []).map(function (w) { return { t: w.start, s: w.text }; });
      return { t: l.start, s: (l.text || '').trim() || '♪', w: words.length ? words : null };
    }));
  }

  function finish(out) {
    out.sort(function (a, b) { return a.t - b.t; });
    if (out.length && out[0].t > 0) out.unshift({ t: 0, s: '♪', w: null });
    return out;
  }

  /* resolves to null when the source doesn't have the song */
  function get(url, query) {
    var opts = window.AbortSignal && AbortSignal.timeout ? { signal: AbortSignal.timeout(20000) } : {};
    return fetch(url + '?' + new URLSearchParams(query), opts).then(function (r) {
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(r.status);
      return r.json();
    });
  }

  /* only a version of about the same length stays in sync */
  function off(secs, duration) { return secs && duration ? Math.abs(duration - secs) : 0; }

  function lrclib(song) {
    return get('https://lrclib.net/api/search', { track_name: song.title, artist_name: song.artist }).then(function (found) {
      var best = [].concat(found).filter(function (x) { return x && x.syncedLyrics && off(song.secs, x.duration) <= 4; })
        .sort(function (a, b) { return off(song.secs, a.duration) - off(song.secs, b.duration); })[0];
      return best ? parse(best.syncedLyrics) : null;
    });
  }

  function karalyr(song) {
    var query = { track_name: song.title, artist_name: song.artist };
    if (song.secs) query.duration = song.secs;
    if (song.spotify) query.spotify_id = song.spotify;
    return get('https://karalyr.com/api/get', query).then(function (x) {
      return x && x.syncedLyrics && off(song.secs, x.duration) <= 4 ? parse(x.syncedLyrics) : null;
    });
  }

  function lrcmux(song, level) {
    var query = { title: song.title, artist: song.artist, level: level, format: 'json' };
    if (song.secs) query.duration = song.secs;
    return get('https://api.lrcmux.dev/get', query).then(function (x) {
      if (!x || off(song.secs, x.track && x.track.duration) > 4) return null;
      var lines = fromJson(x);
      return lines.length ? lines : null;
    });
  }

  function hasWords(lines) { return !!lines && lines.some(function (l) { return l.w; }); }

  function load(song, wordByWord) {
    var key = [song.title, song.artist, song.secs, wordByWord].join('|'), hit = cache.get(key);
    if (hit) return hit;
    hit = { lines: null };
    cache.set(key, hit);
    var failed = false;
    /* show whatever arrives first; word timing replaces line timing, never the other way round */
    function put(lines) {
      if (lines && lines.length && (!hit.lines || (hasWords(lines) && !hasWords(hit.lines)))) hit.lines = lines;
      return lines;
    }
    function miss() { failed = true; return null; }

    var plain = lrclib(song).then(put, miss), jobs = [plain];
    if (wordByWord) jobs.push(karalyr(song).then(put, miss).then(function (lines) {
      /* lrcmux allows each visitor only a few dozen new songs an hour, so it is asked second */
      return hasWords(lines) ? lines : lrcmux(song, 'word').then(put, miss);
    }));
    else jobs.push(plain.then(function (lines) { return lines || lrcmux(song, 'line').then(put, miss); }));

    Promise.all(jobs).then(function () {
      /* nothing found because a source was down: try again later */
      if (!hit.lines && failed) setTimeout(function () { cache.delete(key); }, 30000);
    });
    return hit;
  }

  function build(track, lines) {
    track.textContent = '';
    lines.forEach(function (line) {
      var p = document.createElement('p');
      if (line.w) {
        p.className = 'words';
        line.w.forEach(function (word) {
          var span = document.createElement('span'); span.textContent = word.s; p.appendChild(span);
        });
      } else p.textContent = line.s;
      track.appendChild(p);
    });
  }

  /* light up the words of the current line that have been sung */
  function sing(p, words, now) {
    var n = 0;
    while (n < words.length && words[n].t <= now) n++;
    for (var k = 0; k < p.children.length; k++) p.children[k].classList.toggle('said', k < n);
    /* one-line window: keep the current word in view */
    var at = p.children[Math.max(0, n - 1)];
    if (p.scrollWidth > p.clientWidth) p.scrollLeft = at.offsetLeft - p.clientWidth / 2;
  }

  /* all lines sit on one tall strip; sliding it up brings the next line to the middle */
  function paint(item) {
    var lines = item.data.lines, track = item.box.firstChild;
    if (!lines || !lines.length) return;
    var now = Date.now() - item.start + item.offset, i = 0;
    while (i + 1 < lines.length && lines[i + 1].t <= now) i++;
    item.box.parentNode.classList.add('has-lyr');
    var fresh = item.shown !== lines;
    if (fresh) { build(track, lines); item.shown = lines; item.i = null; }
    var size = item.box.clientWidth + 'x' + item.box.clientHeight;
    if (item.i !== i || item.size !== size) {
      /* jump straight there on first show or resize; slide on every line change */
      var still = fresh || item.size !== size;
      if (item.i !== null) track.children[item.i].classList.remove('on');
      var p = track.children[i];
      p.classList.add('on');
      if (still) track.style.transition = 'none';
      track.style.transform = 'translateY(' + Math.round(item.box.clientHeight / 2 - p.offsetTop - p.offsetHeight / 2) + 'px)';
      if (still) { track.offsetHeight; track.style.transition = ''; }
      item.i = i; item.size = size;
    }
    if (lines[i].w) sing(track.children[i], lines[i].w, now);
  }

  setInterval(function () {
    live.forEach(function (item, key) {
      if (item.box.isConnected) paint(item); else live.delete(key);
    });
  }, 50);

  window.Lyrics = {
    attach: function (card, act, offset, wordByWord) {
      var ts = act.timestamps || {};
      if (act.type !== 2 || !act.details || !act.state || !ts.start) return;
      /* Spotify lists several artists as "A; B" */
      var artist = act.state.split(';')[0].trim(), secs = ts.end ? Math.round((ts.end - ts.start) / 1000) : 0;
      var key = [act.details, artist, ts.start].join('|'), item = live.get(key);
      if (!item) {
        var box = document.createElement('div'), track = document.createElement('div');
        box.className = 'a-lyr'; track.className = 'a-track'; box.appendChild(track);
        item = { box: box, start: ts.start, offset: +offset || 0, i: null, size: '', shown: null };
        live.set(key, item);
      }
      /* Spotify activities carry the track id, which finds the exact recording */
      item.data = load({ title: act.details, artist: artist, secs: secs, spotify: act.name === 'Spotify' && act.sync_id }, wordByWord !== false);
      /* the card is rebuilt on every status update: move the same box over so the scroll carries on */
      card.appendChild(item.box);
      if (item.data.lines && item.data.lines.length) card.classList.add('has-lyr');
    }
  };
})();
