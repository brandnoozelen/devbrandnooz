/* Brandnooz Testimonials — Quote-Carousel (BR-06)
 *
 * Auto-rotiert durch alle [data-quote-item] in einer Testimonials-Section
 * im Intervall, der per data-rotate-interval (ms) am Section-Root steht.
 * Pausiert auf Hover/Focus innerhalb der Section. Dots erlauben manuelle
 * Auswahl. prefers-reduced-motion deaktiviert Auto-Rotate.
 *
 * Regel 22: kein innerHTML. Regel 26: keine eval/new Function.
 */

(function () {
  'use strict';

  var SECTION_SELECTOR = '.brandnooz-testimonials';
  var ITEM_SELECTOR = '[data-quote-item]';
  var DOT_SELECTOR = '[data-quote-dot]';
  var ACTIVE_CLASS = 'is-active';

  function activate(items, dots, index) {
    items.forEach(function (item, i) {
      var isActive = i === index;
      item.classList.toggle(ACTIVE_CLASS, isActive);
      if (isActive) {
        item.removeAttribute('aria-hidden');
      } else {
        item.setAttribute('aria-hidden', 'true');
      }
    });

    dots.forEach(function (dot, i) {
      var isActive = i === index;
      dot.classList.toggle(ACTIVE_CLASS, isActive);
      if (isActive) {
        dot.setAttribute('aria-current', 'true');
      } else {
        dot.removeAttribute('aria-current');
      }
    });
  }

  function init(section) {
    var items = Array.prototype.slice.call(section.querySelectorAll(ITEM_SELECTOR));
    var dots = Array.prototype.slice.call(section.querySelectorAll(DOT_SELECTOR));
    if (items.length < 2) {
      return;
    }

    var interval = parseInt(section.getAttribute('data-rotate-interval'), 10);
    if (isNaN(interval) || interval < 1000) {
      interval = 6000;
    }

    var index = 0;
    var timer = null;
    var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function next() {
      index = (index + 1) % items.length;
      activate(items, dots, index);
    }

    function start() {
      if (prefersReducedMotion || timer) {
        return;
      }
      timer = window.setInterval(next, interval);
    }

    function stop() {
      if (timer) {
        window.clearInterval(timer);
        timer = null;
      }
    }

    dots.forEach(function (dot) {
      dot.addEventListener('click', function () {
        var target = parseInt(dot.getAttribute('data-quote-target'), 10);
        if (isNaN(target)) {
          return;
        }
        index = target;
        activate(items, dots, index);
        stop();
        start();
      });
    });

    section.addEventListener('mouseenter', stop);
    section.addEventListener('mouseleave', start);
    section.addEventListener('focusin', stop);
    section.addEventListener('focusout', start);

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        stop();
      } else {
        start();
      }
    });

    start();
  }

  function initAll() {
    var sections = document.querySelectorAll(SECTION_SELECTOR);
    sections.forEach(init);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }

  document.addEventListener('shopify:section:load', function (event) {
    var section = event.target.querySelector(SECTION_SELECTOR);
    if (section) {
      init(section);
    }
  });
})();
