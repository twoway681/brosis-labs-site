/* Bro&Sis Labs — page behaviour
   1. mount Instagram reels inside .cut[data-embed] (hero first, the wall as it scrolls in)
   2. card captions from data attributes
   3. scroll reveal
   4. brief form: copy to clipboard, then open the Instagram DM
*/
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Instagram embeds ---------- */
  function blockquoteFor(url) {
    var q = document.createElement('blockquote');
    q.className = 'instagram-media';
    q.setAttribute('data-instgrm-permalink', url);
    q.setAttribute('data-instgrm-version', '14');
    var a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = 'View this post on Instagram';
    q.appendChild(a);
    return q;
  }

  function mountCut(cut) {
    if (cut.dataset.mounted) return;
    cut.dataset.mounted = '1';

    var loading = document.createElement('div');
    loading.className = 'frame-loading';
    var play = document.createElement('span');
    play.className = 'ld-play';
    play.textContent = '\u25B6';
    var title = document.createElement('span');
    title.className = 'ld-title';
    title.textContent = cut.dataset.title || 'Bro&Sis Labs';
    var label = document.createElement('span');
    label.className = 'ld-label';
    label.textContent = 'Loading reel';
    loading.appendChild(play);
    loading.appendChild(title);
    loading.appendChild(label);
    cut.appendChild(loading);
    cut.appendChild(blockquoteFor(cut.dataset.embed));

    var frame = cut.closest('.screen') || cut;
    var obs = new MutationObserver(function () {
      if (cut.querySelector('iframe')) {
        frame.classList.add('is-live');
        obs.disconnect();
      }
    });
    obs.observe(cut, { childList: true, subtree: true });
    setTimeout(function () { obs.disconnect(); }, 25000);

    queueProcess();
  }

  function processEmbeds() {
    var api = window.instgrm && window.instgrm.Embeds;
    if (api && typeof api.process === 'function') {
      try { api.process(); } catch (e) { /* embed.js not ready yet */ }
    }
  }

  // embed.js loads async and may initialise before or after our blockquotes exist,
  // so keep asking it to process until every mounted cut has its iframe.
  function queueProcess() {
    var tries = 0;
    var tick = setInterval(function () {
      tries++;
      processEmbeds();
      var pending = document.querySelectorAll('.cut[data-mounted]');
      var done = document.querySelectorAll('.cut[data-mounted] iframe');
      if (done.length >= pending.length || tries > 40) clearInterval(tick);
    }, 500);
    setTimeout(processEmbeds, 0);
  }

  function buildCards() {
    document.querySelectorAll('.card[data-embed]').forEach(function (card) {
      var screen = document.createElement('div');
      screen.className = 'screen';
      var cut = document.createElement('div');
      cut.className = 'cut';
      cut.dataset.embed = card.dataset.embed;
      cut.dataset.title = card.dataset.title || '';
      screen.appendChild(cut);
      card.insertBefore(screen, card.firstChild);

      var meta = document.createElement('div');
      meta.className = 'card-meta';

      var num = document.createElement('span');
      num.className = 'card-num';
      num.textContent = card.dataset.num || '';

      var sub = document.createElement('span');
      sub.className = 'card-sub';
      sub.textContent = card.dataset.meta || '';

      var title = document.createElement('p');
      title.className = 'card-title';
      title.textContent = card.dataset.title || '';

      meta.appendChild(num);
      meta.appendChild(sub);
      card.appendChild(title);
      card.appendChild(meta);
    });
  }

  function fitCuts() {
    document.querySelectorAll('.cut').forEach(function (cut) {
      var screen = cut.closest('.screen');
      if (!screen) return;
      var pad = parseFloat(getComputedStyle(screen).paddingLeft) || 0;
      var avail = screen.clientWidth - pad * 2;
      if (avail <= 0) return;
      var s = Math.min(1, avail / 328);
      cut.style.zoom = s < 0.995 ? String(s) : '';
    });
  }

  function boot() {
    buildCards();
    fitCuts();
    window.addEventListener('resize', function () {
      clearTimeout(window.__fitT);
      window.__fitT = setTimeout(fitCuts, 120);
    });

    var hero = Array.prototype.slice.call(
      document.querySelectorAll('.hero-media .cut, .studio-media .cut')
    );
    hero.forEach(mountCut);

    var rest = Array.prototype.slice.call(document.querySelectorAll('.cut[data-embed]'))
      .filter(function (c) { return hero.indexOf(c) === -1; });

    if (!('IntersectionObserver' in window)) {
      rest.forEach(mountCut);
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            mountCut(e.target);
            io.unobserve(e.target);
          }
        });
      }, { rootMargin: '700px 0px' });
      rest.forEach(function (c) { io.observe(c); });
    }

    queueProcess();
    window.addEventListener('load', processEmbeds);
    document.addEventListener('click', function once() {
      processEmbeds();
      document.removeEventListener('click', once);
    }, { once: true });

    /* ---------- reveal ---------- */
    var targets = document.querySelectorAll('.sec-head, .card, .services li, .quotes blockquote, .ph-strip, .brief, .studio-text > p');
    if (reduce || !('IntersectionObserver' in window)) {
      targets.forEach(function (t) { t.classList.add('in'); });
    } else {
      targets.forEach(function (t) { t.classList.add('reveal'); });
      var ro = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            ro.unobserve(e.target);
          }
        });
      }, { rootMargin: '0px 0px -8% 0px' });
      targets.forEach(function (t) { ro.observe(t); });
    }

    /* ---------- year ---------- */
    var yr = document.getElementById('yr');
    if (yr) yr.textContent = String(new Date().getFullYear());

    /* ---------- brief form ---------- */
    var form = document.getElementById('brief');
    var note = document.getElementById('form-note');
    if (!form) return;

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var get = function (id) {
        var el = document.getElementById(id);
        return el && el.value ? el.value.trim() : '';
      };
      var text = [
        'New project enquiry — Bro&Sis Labs',
        '',
        'Name: ' + (get('name') || '—'),
        'Business: ' + (get('brand') || '—'),
        'Needs: ' + (get('need') || '—'),
        'Footage: ' + (get('footage') || '—'),
        'Notes: ' + (get('note') || '—')
      ].join('\n');

      var open = function () {
        window.open('https://ig.me/m/brosislabs', '_blank', 'noopener');
      };

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          if (note) {
            note.textContent = 'Brief copied. Paste it into the DM that just opened.';
            note.classList.add('ok');
          }
          open();
        }).catch(function () {
          if (note) note.textContent = 'Copy failed — copy your details manually, then open the DM.';
          open();
        });
      } else {
        open();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
