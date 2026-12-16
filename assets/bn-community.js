/*
 * bn-community.js — reduced-motion-bewusstes Video-Autoplay + Facade fuer
 * externe Videos (Klick laedt erst den iFrame). IIFE (Regel 30),
 * addEventListener only (Regel 40), === (Regel 44). Kein Fetch.
 */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  // BR-54: Das Video wird erst geladen, wenn es in die Nähe des Sichtbereichs kommt (preload="none" im Markup),
  // und pausiert ausserhalb. Spart auf der Startseite mehrere MB beim ersten Laden.
  var VIEWPORT_MARGIN = '200px 0px';

  function tryPlay(video) {
    var played = video.play();
    if (played && typeof played.catch === 'function') {
      played.catch(function () {
        // Autoplay vom Browser blockiert: Steuerelemente einblenden, damit man selbst starten kann.
        video.controls = true;
      });
    }
  }

  function initNative(video) {
    if (video.getAttribute('data-bn-autoplay') !== 'true') {
      return;
    }
    if (reduce.matches) {
      return; // reduzierte Bewegung → kein Autoplay, Poster bleibt sichtbar.
    }
    video.muted = true;
    if (!('IntersectionObserver' in window)) {
      tryPlay(video);
      return;
    }
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            tryPlay(video);
          } else if (!video.paused) {
            video.pause();
          }
        });
      },
      { rootMargin: VIEWPORT_MARGIN }
    );
    observer.observe(video);
  }

  function initFacade(btn) {
    btn.addEventListener('click', function () {
      var src = btn.getAttribute('data-src');
      if (!src) {
        return;
      }
      var sep = src.indexOf('?') === -1 ? '?' : '&';
      var iframe = document.createElement('iframe');
      iframe.src = src + sep + 'autoplay=1';
      iframe.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture');
      iframe.setAttribute('allowfullscreen', '');
      iframe.setAttribute('title', btn.getAttribute('aria-label') || '');
      btn.replaceWith(iframe);
    });
  }

  var natives = document.querySelectorAll('.bn-community__video-el[data-bn-autoplay]');
  for (var i = 0; i < natives.length; i += 1) {
    initNative(natives[i]);
  }
  var facades = document.querySelectorAll('[data-bn-facade]');
  for (var j = 0; j < facades.length; j += 1) {
    initFacade(facades[j]);
  }
})();
