/*
 * brandnooz-marquee.js — Pause/Play-Steuerung für die Laufschrift.
 *
 * WCAG 2.2.2: automatisch bewegter Inhalt > 5s muss pausierbar sein. Der Toggle
 * schaltet die CSS-Klasse `is-paused` (steuert `animation-play-state`) und
 * synchronisiert `aria-pressed` + `aria-label`. `prefers-reduced-motion` wird
 * zusätzlich berücksichtigt (Animation ist per CSS bereits deaktiviert).
 *
 * Regel 30 (kein globaler Scope — IIFE), Regel 40 (addEventListener only,
 * kein onclick), Regel 44 (===). Kein Fetch → kein Error-Handling nötig.
 */
(function () {
  'use strict';

  var PAUSED_CLASS = 'is-paused';

  function setPaused(marquee, toggle, paused) {
    marquee.classList.toggle(PAUSED_CLASS, paused);
    toggle.setAttribute('aria-pressed', paused ? 'true' : 'false');
    var label = paused
      ? toggle.getAttribute('data-label-play')
      : toggle.getAttribute('data-label-pause');
    if (label) {
      toggle.setAttribute('aria-label', label);
    }
  }

  function init(marquee) {
    var toggle = marquee.querySelector('[data-bn-marquee-toggle]');
    if (!toggle) {
      return;
    }

    toggle.addEventListener('click', function () {
      var isPaused = marquee.classList.contains(PAUSED_CLASS);
      setPaused(marquee, toggle, !isPaused);
    });

    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduced.matches) {
      setPaused(marquee, toggle, true);
    }
  }

  var marquees = document.querySelectorAll('[data-bn-marquee]');
  for (var i = 0; i < marquees.length; i += 1) {
    init(marquees[i]);
  }
})();
