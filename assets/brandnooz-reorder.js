/* Brandnooz Re-Order (S7-T02) — adds order's line_items back into cart.
   - Reads available items from a <script type="application/json" data-brandnooz-reorder-data="<order_id>">
   - POSTs to /cart/add.js with { items: [{id, quantity}, ...] }
   - On success: navigates to /cart
   - On error: surfaces aria-live message; button re-enabled */
(function () {
  'use strict';

  function getItems(orderId) {
    var node = document.querySelector('[data-brandnooz-reorder-data="' + orderId + '"]');
    if (!node) return null;
    try {
      var data = JSON.parse(node.textContent || '[]');
      if (!Array.isArray(data) || data.length === 0) return [];
      return data;
    } catch (e) {
      return null;
    }
  }

  function showError(button) {
    var holderId = button.getAttribute('data-brandnooz-reorder-error');
    if (!holderId) return;
    var holder = document.getElementById(holderId);
    if (holder) holder.classList.add('is-visible');
  }

  function hideError(button) {
    var holderId = button.getAttribute('data-brandnooz-reorder-error');
    if (!holderId) return;
    var holder = document.getElementById(holderId);
    if (holder) holder.classList.remove('is-visible');
  }

  function handleClick(event) {
    var button = event.currentTarget;
    if (button.disabled) return;
    var orderId = button.getAttribute('data-brandnooz-reorder');
    if (!orderId) return;
    var items = getItems(orderId);
    if (!items || items.length === 0) {
      showError(button);
      return;
    }
    hideError(button);

    var originalLabel = button.dataset.originalLabel || button.textContent;
    button.dataset.originalLabel = originalLabel;
    var loadingLabel = button.getAttribute('data-brandnooz-loading-label') || originalLabel;
    button.disabled = true;
    button.textContent = loadingLabel;

    fetch('/cart/add.js', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify({ items: items })
    })
      .then(function (response) {
        if (!response.ok) throw new Error('reorder-add-failed');
        window.location.href = '/cart';
      })
      .catch(function () {
        button.disabled = false;
        button.textContent = originalLabel;
        showError(button);
      });
  }

  function init() {
    var buttons = document.querySelectorAll('[data-brandnooz-reorder]');
    buttons.forEach(function (button) {
      if (button.dataset.brandnoozReorderBound === '1') return;
      button.dataset.brandnoozReorderBound = '1';
      button.addEventListener('click', handleClick);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
