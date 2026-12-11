/*
 * bn-wordrotator.js — taktet das aktive Wort durch die Liste.
 * Pausiert bei: Pause-Button, Hover/Fokus, Hintergrund-Tab (Page Visibility),
 * ausserhalb des Viewports (IntersectionObserver) und prefers-reduced-motion.
 * setInterval wird bei jeder Pause sauber via clearInterval beendet (kein Leak).
 *
 * Regel 30 (IIFE, kein globaler Scope) · 40 (addEventListener only) · 44 (===).
 */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  function init(root) {
    var words = Array.prototype.slice.call(root.querySelectorAll('[data-bn-wr-word]'));
    if (words.length < 2) {
      return;
    }
    var toggle = root.querySelector('[data-bn-wr-toggle]');
    var seconds = parseFloat(root.getAttribute('data-interval'));
    if (isNaN(seconds) || seconds <= 0) {
      seconds = 1;
    }
    var delay = seconds * 1000;

    var index = 0;
    var timer = null;
    var state = { userPaused: false, hovering: false, focusWithin: false, hidden: false, offscreen: false };

    function canRun() {
      return (
        !reduce.matches &&
        !state.userPaused &&
        !state.hovering &&
        !state.focusWithin &&
        !state.hidden &&
        !state.offscreen
      );
    }

    function step() {
      words[index].classList.remove('is-active');
      index = (index + 1) % words.length;
      words[index].classList.add('is-active');
    }

    function recompute() {
      if (canRun() && timer === null) {
        timer = window.setInterval(step, delay);
      } else if (!canRun() && timer !== null) {
        window.clearInterval(timer);
        timer = null;
      }
    }

    if (toggle) {
      if (reduce.matches) {
        toggle.hidden = true;
      }
      toggle.addEventListener('click', function () {
        state.userPaused = !state.userPaused;
        toggle.setAttribute('aria-pressed', state.userPaused ? 'true' : 'false');
        var label = state.userPaused ? toggle.getAttribute('data-label-play') : toggle.getAttribute('data-label-pause');
        if (label) {
          toggle.setAttribute('aria-label', label);
        }
        recompute();
      });
    }

    root.addEventListener('mouseenter', function () { state.hovering = true; recompute(); });
    root.addEventListener('mouseleave', function () { state.hovering = false; recompute(); });
    root.addEventListener('focusin', function () { state.focusWithin = true; recompute(); });
    root.addEventListener('focusout', function () { state.focusWithin = false; recompute(); });

    document.addEventListener('visibilitychange', function () {
      state.hidden = document.hidden;
      recompute();
    });

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        state.offscreen = !entries[0].isIntersecting;
        recompute();
      }, { threshold: 0.1 });
      io.observe(root);
    }

    reduce.addEventListener('change', function () {
      if (reduce.matches && toggle) {
        toggle.hidden = true;
      }
      recompute();
    });

    recompute();
  }

  var roots = document.querySelectorAll('[data-bn-wr]');
  for (var i = 0; i < roots.length; i += 1) {
    init(roots[i]);
  }
})();
