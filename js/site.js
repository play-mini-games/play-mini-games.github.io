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
    drawer.addEventListener('click', function (ev) {
      var t = ev.target;
      if (t && t.closest && t.closest('a')) { setOpen(false); }
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && !drawer.hidden) { setOpen(false); toggle.focus(); }
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth >= 900 && !drawer.hidden) { setOpen(false); }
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
  function init() { initConsent(); initDrawer(); initGameReload(); }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
