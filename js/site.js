(function () {
  'use strict';
  var KEY = 'mindmint_consent';

  function getStored() { try { return window.localStorage.getItem(KEY); } catch (e) { return null; } }
  function store(v) { try { window.localStorage.setItem(KEY, v); } catch (e) {} }

  function applyConsent(choice) {
    if (typeof window.gtag !== 'function') { return; }
    var value = choice === 'all' ? 'granted' : 'denied';
    window.gtag('consent', 'update', {
      ad_storage: value,
      ad_user_data: value,
      ad_personalization: value,
      analytics_storage: value
    });
  }

  function initConsent() {
    var banner = document.getElementById('mm-consent');
    var stored = getStored();
    if (stored === 'all' || stored === 'essential') { applyConsent(stored); }
    if (banner && !stored) { banner.hidden = false; }
    document.addEventListener('click', function (ev) {
      var target = ev.target;
      if (!target || !target.closest) { return; }
      var choiceBtn = target.closest('[data-consent-choice]');
      if (choiceBtn) {
        var choice = choiceBtn.getAttribute('data-consent-choice');
        store(choice);
        applyConsent(choice);
        if (banner) { banner.hidden = true; }
        return;
      }
      var openBtn = target.closest('[data-consent-open]');
      if (openBtn && banner) { banner.hidden = false; }
    });
  }

  function initDrawer() {
    var toggle = document.querySelector('[data-mm-drawer-toggle]');
    var drawer = document.getElementById('mm-drawer');
    if (!toggle || !drawer) { return; }
    function setOpen(open) {
      drawer.hidden = !open;
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }
    toggle.addEventListener('click', function () { setOpen(drawer.hidden); });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && !drawer.hidden) { setOpen(false); toggle.focus(); }
    });
    document.addEventListener('click', function (ev) {
      if (drawer.hidden) { return; }
      var t = ev.target;
      if (!t || !t.closest) { return; }
      if (t.closest('#mm-drawer') || t.closest('[data-mm-drawer-toggle]')) { return; }
      setOpen(false);
    });
  }

  function initGameReload() {
    document.addEventListener('click', function (ev) {
      var target = ev.target;
      if (!target || !target.closest) { return; }
      var btn = target.closest('[data-game-reload]');
      if (!btn) { return; }
      var stage = btn.closest('.game-stage');
      if (!stage) { return; }
      var frame = stage.querySelector('.game-frame iframe');
      if (frame) { frame.src = frame.src; }
    });
  }

  // --- Live "Find a game" search: substring, one-letter typos, transpositions ---
  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function withinOneEdit(a, b) {
    if (a === b) { return true; }
    var la = a.length, lb = b.length;
    if (Math.abs(la - lb) > 1) { return false; }
    if (la === lb) {
      var diff = 0, i;
      for (i = 0; i < la; i++) {
        if (a.charAt(i) !== b.charAt(i)) { diff++; }
        if (diff > 2) { return false; }
      }
      if (diff === 1) { return true; }
      // one adjacent transposition (e.g. "snaek" -> "snake")
      var first = -1;
      for (i = 0; i < la - 1; i++) {
        if (a.charAt(i) === b.charAt(i)) { continue; }
        if (first === -1 && a.charAt(i) === b.charAt(i + 1) && a.charAt(i + 1) === b.charAt(i)) {
          first = i; i++; continue;
        }
        return false;
      }
      return first !== -1;
    }
    var short = la < lb ? a : b, long = la < lb ? b : a, i2 = 0, j2 = 0, skipped = 0;
    while (i2 < short.length && j2 < long.length) {
      if (short.charAt(i2) === long.charAt(j2)) { i2++; j2++; continue; }
      skipped++;
      if (skipped > 1) { return false; }
      j2++;
    }
    return true;
  }
  function tokenMatches(tok, hay) {
    if (hay.indexOf(tok) !== -1) { return true; }
    if (tok.length < 3) { return false; }
    if (hay.split(' ').some(function (w) { return w && withinOneEdit(tok, w); })) { return true; }
    return false;
  }

  function initSearch() {
    var input = document.querySelector('[data-mm-search]');
    var list = document.querySelector('[data-mm-list]');
    if (!input || !list) { return; }
    var cards = Array.prototype.slice.call(list.querySelectorAll('[data-mm-card]'));
    var items = cards.map(function (c) { return { el: c, hay: norm(c.getAttribute('data-search')) }; });
    var countEl = document.querySelector('[data-mm-count]');
    var listTitle = document.querySelector('[data-mm-list-title]');
    var emptyEl = document.querySelector('[data-mm-empty]');
    var clearBtn = document.querySelector('[data-mm-search-clear]');
    var form = document.querySelector('[data-mm-search-form]');
    var chipBar = document.querySelector('[data-mm-home-chips]');
    var chipEls = chipBar ? Array.prototype.slice.call(chipBar.querySelectorAll('[data-mm-chip]')) : [];
    var activeCat = 'all';
    var total = items.length;

    function activeChip() {
      for (var i = 0; i < chipEls.length; i++) {
        if (chipEls[i].getAttribute('data-mm-chip') === activeCat) { return chipEls[i]; }
      }
      return null;
    }

    function apply() {
      var raw = input.value || '';
      var q = norm(raw);
      var tokens = q ? q.split(' ').filter(Boolean) : [];
      var shown = 0;
      items.forEach(function (item) {
        var catOk = activeCat === 'all' || item.el.getAttribute('data-mm-cat') === activeCat;
        var ok = catOk && tokens.every(function (t) { return tokenMatches(t, item.hay); });
        item.el.hidden = !ok;
        item.el.style.display = ok ? '' : 'none';
        if (ok) { shown++; }
      });
      var filtering = tokens.length > 0 || activeCat !== 'all';
      document.body.classList.toggle('mm-home-searching', tokens.length > 0);
      if (clearBtn) { clearBtn.hidden = raw.length === 0; }
      if (emptyEl) { emptyEl.hidden = shown !== 0; }
      if (countEl) {
        countEl.textContent = filtering ? ('Showing ' + shown + ' of ' + total) : (total + ' games');
      }
      if (listTitle) {
        if (tokens.length) {
          listTitle.textContent = 'Search results';
        } else {
          var chip = activeChip();
          var label = chip ? chip.getAttribute('data-mm-label') : '';
          listTitle.textContent = (!label || activeCat === 'all') ? 'All games' : (label + ' games');
        }
      }
    }

    if (chipBar) {
      chipBar.addEventListener('click', function (ev) {
        var t = ev.target;
        var chip = t && t.closest ? t.closest('[data-mm-chip]') : null;
        if (!chip) { return; }
        ev.preventDefault();
        activeCat = chip.getAttribute('data-mm-chip') || 'all';
        chipEls.forEach(function (c) {
          var on = c === chip;
          c.classList.toggle('mm-chip-on', on);
          if (on) { c.setAttribute('aria-current', 'true'); } else { c.removeAttribute('aria-current'); }
        });
        apply();
      });
    }

    input.addEventListener('input', apply);
    if (form) { form.addEventListener('submit', function (ev) { ev.preventDefault(); }); }
    if (clearBtn) {
      clearBtn.addEventListener('click', function () { input.value = ''; apply(); input.focus(); });
    }
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && document.activeElement === input && input.value) {
        input.value = ''; apply();
      }
    });
    function focusFromHash() {
      if (window.location.hash !== '#find') { return; }
      if (document.body.classList.contains('page-home')) {
        if (input.scrollIntoView) { input.scrollIntoView({ block: 'center' }); }
        input.focus();
      }
    }
    window.addEventListener('hashchange', focusFromHash);
    apply();
    focusFromHash();
  }

  function initSurprise() {
    var btn = document.querySelector('[data-mm-surprise]');
    if (!btn) { return; }
    btn.addEventListener('click', function () {
      var cards = Array.prototype.slice.call(document.querySelectorAll('[data-mm-card]'));
      var visible = cards.filter(function (c) { return !c.hidden && c.style.display !== 'none'; });
      if (!visible.length) { visible = cards; }
      if (!visible.length) { return; }
      var pick = visible[Math.floor(Math.random() * visible.length)].querySelector('a');
      if (!pick) { return; }
      var href = pick.getAttribute('href');
      if (href) { window.location.href = href; }
    });
  }

  function init() { initConsent(); initDrawer(); initGameReload(); initSearch(); initSurprise(); }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
