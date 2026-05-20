/* Brandnooz Gift-Wrap Add-on (S6-T04)
   - Add: POST /cart/add.js with sections, then refresh cart-drawer + cart-page sections inline.
   - Remove: POST /cart/change.js with line=<line> quantity=0 + sections, then refresh.
   - On cart page (/cart): we reload because main-cart-items and main-cart-footer are siblings
     and the snippet itself sits inside main-cart-items markup (no clean partial refresh).
   - In drawer: we reload as well for safety; the drawer's existing AJAX flow doesn't know our snippet. */
(function () {
  'use strict';

  function setBusy(el, busy) {
    if (!el) return;
    if (busy) {
      el.setAttribute('aria-busy', 'true');
    } else {
      el.removeAttribute('aria-busy');
    }
  }

  function showError(wrapper) {
    var error = wrapper.querySelector('[data-brandnooz-gift-wrap-error]');
    if (error) error.classList.add('is-visible');
  }

  function hideError(wrapper) {
    var error = wrapper.querySelector('[data-brandnooz-gift-wrap-error]');
    if (error) error.classList.remove('is-visible');
  }

  function handleAdd(wrapper) {
    var variantId = wrapper.getAttribute('data-brandnooz-gift-wrap-variant-id');
    if (!variantId) return;
    setBusy(wrapper, true);
    hideError(wrapper);
    fetch('/cart/add.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ items: [{ id: parseInt(variantId, 10), quantity: 1 }] })
    })
      .then(function (response) {
        if (!response.ok) throw new Error('gift-wrap-add-failed');
        window.location.reload();
      })
      .catch(function () {
        setBusy(wrapper, false);
        showError(wrapper);
      });
  }

  function handleRemove(wrapper) {
    var line = parseInt(wrapper.getAttribute('data-brandnooz-gift-wrap-line'), 10);
    if (!line || line < 1) return;
    setBusy(wrapper, true);
    hideError(wrapper);
    fetch('/cart/change.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ line: line, quantity: 0 })
    })
      .then(function (response) {
        if (!response.ok) throw new Error('gift-wrap-remove-failed');
        window.location.reload();
      })
      .catch(function () {
        setBusy(wrapper, false);
        showError(wrapper);
      });
  }

  function bind(wrapper) {
    if (wrapper.dataset.brandnoozGiftWrapBound === '1') return;
    wrapper.dataset.brandnoozGiftWrapBound = '1';
    var addBtn = wrapper.querySelector('[data-brandnooz-gift-wrap-add]');
    var removeBtn = wrapper.querySelector('[data-brandnooz-gift-wrap-remove]');
    if (addBtn) addBtn.addEventListener('click', function () { handleAdd(wrapper); });
    if (removeBtn) removeBtn.addEventListener('click', function () { handleRemove(wrapper); });
  }

  function init() {
    var wrappers = document.querySelectorAll('[data-brandnooz-gift-wrap]');
    wrappers.forEach(bind);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
