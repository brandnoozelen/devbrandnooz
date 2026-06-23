/*
 * bn-boxen.js — Dot-Indikator des mobilen Box-Sliders.
 *
 * Synchronisiert die Dots mit der sichtbaren Kachel (IntersectionObserver) und
 * scrollt bei Klick zur Kachel. Add-to-Cart läuft über das Theme-Pattern
 * <product-form> + product-form.js — hier KEIN eigener Fetch nötig.
 *
 * Regel 30 (kein globaler Scope — IIFE), Regel 40 (addEventListener only,
 * kein onclick), Regel 44 (===).
 */
(function () {
  'use strict';

  function initBoxen(section) {
    var grid = section.querySelector('[data-bn-boxen-grid]');
    var dotsWrap = section.querySelector('[data-bn-boxen-dots]');
    if (!grid || !dotsWrap) {
      return;
    }

    var tiles = Array.prototype.slice.call(grid.querySelectorAll('.bn-boxen__tile'));
    var dots = Array.prototype.slice.call(dotsWrap.querySelectorAll('[data-bn-boxen-dot]'));
    if (tiles.length === 0 || dots.length === 0) {
      return;
    }

    function setActive(activeIndex) {
      for (var i = 0; i < dots.length; i += 1) {
        var isActive = i === activeIndex;
        dots[i].classList.toggle('is-active', isActive);
        if (isActive) {
          dots[i].setAttribute('aria-current', 'true');
        } else {
          dots[i].removeAttribute('aria-current');
        }
      }
    }

    dots.forEach(function (dot) {
      dot.addEventListener('click', function () {
        var idx = parseInt(dot.getAttribute('data-index'), 10);
        var tile = tiles[idx];
        if (!tile) {
          return;
        }
        var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        tile.scrollIntoView({
          behavior: reduce ? 'auto' : 'smooth',
          inline: 'center',
          block: 'nearest',
        });
      });
    });

    if ('IntersectionObserver' in window) {
      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
              var idx = tiles.indexOf(entry.target);
              if (idx !== -1) {
                setActive(idx);
              }
            }
          });
        },
        { root: grid, threshold: [0.6] }
      );
      tiles.forEach(function (tile) {
        observer.observe(tile);
      });
    }
  }

  var sections = document.querySelectorAll('.bn-boxen');
  for (var i = 0; i < sections.length; i += 1) {
    initBoxen(sections[i]);
  }
})();
