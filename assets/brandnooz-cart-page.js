/* Brandnooz Cart-Page (S6-T02) — discount-code submit handler.
   Shopify accepts /discount/<code>?redirect=/cart to apply a discount via storefront link.
   We capture the form submit, validate non-empty, then navigate. */
(function () {
  'use strict';

  function init() {
    var form = document.querySelector('[data-brandnooz-discount-form]');
    if (!form) return;
    if (form.dataset.brandnoozDiscountBound === '1') return;
    form.dataset.brandnoozDiscountBound = '1';

    var input = form.querySelector('[data-brandnooz-discount-input]');
    var error = form.querySelector('[data-brandnooz-discount-error]');

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!input) return;
      var code = (input.value || '').trim();
      if (!code) {
        if (error) error.classList.add('is-visible');
        input.focus();
        return;
      }
      if (error) error.classList.remove('is-visible');
      var encoded = encodeURIComponent(code);
      window.location.href = '/discount/' + encoded + '?redirect=/cart';
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
