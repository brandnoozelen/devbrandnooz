/*
 * brandnooz-product-showcase.js — Pfeile + Dots + Scroll-Sync fuer den
 * Produkt-Showcase-Slider. Dots = Seiten (track.clientWidth), Pfeile scrollen
 * seitenweise und werden an den Enden disabled; ohne Overflow keine Dots.
 * Aktiver Dot/Disabled-State per passivem Scroll-Listener (rAF-gedrosselt).
 * prefers-reduced-motion → sofortiges Scrollen statt smooth.
 *
 * Regel 30 (kein globaler Scope — IIFE), Regel 40 (addEventListener only),
 * Regel 44 (===). Kein Fetch → kein Error-Handling noetig.
 */
(function () {
  'use strict';

  function init(section) {
    var track = section.querySelector('[data-bn-sc-track]');
    if (!track) {
      return;
    }
    var prev = section.querySelector('[data-bn-sc-prev]');
    var next = section.querySelector('[data-bn-sc-next]');
    var dotsWrap = section.querySelector('[data-bn-sc-dots]');
    var cards = Array.prototype.slice.call(
      track.querySelectorAll('.brandnooz-product-showcase__item')
    );
    if (cards.length === 0) {
      return;
    }

    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    var dots = [];

    function pageWidth() {
      return track.clientWidth;
    }
    function maxScroll() {
      return track.scrollWidth - track.clientWidth;
    }
    function currentPage() {
      var pw = pageWidth();
      return pw > 0 ? Math.round(track.scrollLeft / pw) : 0;
    }
    function scrollMode() {
      return reduce.matches ? 'auto' : 'smooth';
    }

    function buildDots() {
      if (!dotsWrap) {
        return;
      }
      var pw = pageWidth();
      var pageCount = pw > 0 ? Math.ceil((maxScroll() + pw) / pw) : 1;
      dotsWrap.textContent = '';
      dots = [];
      if (pageCount <= 1) {
        return;
      }
      var template = dotsWrap.getAttribute('data-dot-label') || '__N__';
      for (var i = 0; i < pageCount; i += 1) {
        var dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'brandnooz-product-showcase__dot';
        dot.setAttribute('role', 'tab');
        dot.setAttribute('aria-label', template.replace('__N__', String(i + 1)));
        dot.addEventListener(
          'click',
          (function (idx) {
            return function () {
              track.scrollTo({ left: idx * pageWidth(), behavior: scrollMode() });
            };
          })(i)
        );
        dotsWrap.appendChild(dot);
        dots.push(dot);
      }
    }

    function update() {
      var hasOverflow = maxScroll() > 2;
      if (prev) {
        prev.disabled = track.scrollLeft <= 2;
      }
      if (next) {
        next.disabled = track.scrollLeft >= maxScroll() - 2;
      }
      var page = currentPage();
      for (var i = 0; i < dots.length; i += 1) {
        var active = i === page;
        dots[i].classList.toggle('is-active', active);
        if (active) {
          dots[i].setAttribute('aria-current', 'true');
        } else {
          dots[i].removeAttribute('aria-current');
        }
      }
      if (!hasOverflow && dotsWrap) {
        dotsWrap.textContent = '';
        dots = [];
      }
    }

    if (prev) {
      prev.addEventListener('click', function () {
        track.scrollBy({ left: -pageWidth(), behavior: scrollMode() });
      });
    }
    if (next) {
      next.addEventListener('click', function () {
        track.scrollBy({ left: pageWidth(), behavior: scrollMode() });
      });
    }

    var ticking = false;
    track.addEventListener(
      'scroll',
      function () {
        if (ticking) {
          return;
        }
        ticking = true;
        window.requestAnimationFrame(function () {
          update();
          ticking = false;
        });
      },
      { passive: true }
    );

    var resizeTimer;
    window.addEventListener('resize', function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () {
        buildDots();
        update();
      }, 150);
    });

    buildDots();
    update();
  }

  var sections = document.querySelectorAll('.brandnooz-product-showcase');
  for (var i = 0; i < sections.length; i += 1) {
    init(sections[i]);
  }
})();
