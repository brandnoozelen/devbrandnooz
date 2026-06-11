/**
 * <product-subscriptions> — Custom-Element fuer den Selling-Plans-Picker.
 *
 * Verdrahtet Radio-Buttons (Kaufoption: einmalig vs. Abo-Group) und einen optionalen
 * Lieferrhythmus-Select pro Abo-Group mit einem hidden <input name="selling_plan">.
 *
 * product-form.js liest das via window.getCurrentSellingPlanId() (Bridge bis
 * S8-T02 das product-form direkt verdrahtet).
 */

(function () {
  'use strict';

  class ProductSubscriptions extends HTMLElement {
    constructor() {
      super();
      this.input = this.querySelector('input[name="selling_plan"]');
      this.radios = Array.from(this.querySelectorAll('input[name="purchase_option"]'));
      this.selects = Array.from(this.querySelectorAll('select[data-group-id]'));
      this.summaryPrice = this.querySelector('[data-bn-summary-price]');
      this.attachListeners();
      this.updateSummary();
    }

    updateSummary() {
      if (!this.summaryPrice) return;
      const checked = this.radios.find((radio) => radio.checked);
      if (!checked) return;
      const label = checked.closest('label');
      const price = label && label.getAttribute('data-summary-price');
      if (price) this.summaryPrice.textContent = price;
    }

    attachListeners() {
      this.radios.forEach((radio) => {
        radio.addEventListener('change', this.onRadioChange.bind(this));
      });
      this.selects.forEach((select) => {
        select.addEventListener('change', this.onSelectChange.bind(this));
      });
    }

    onRadioChange(event) {
      const radio = event.target;
      if (!radio.checked) return;
      const selectId = radio.getAttribute('data-select-id');
      if (selectId) {
        const linkedSelect = this.querySelector('#' + CSS.escape(selectId));
        if (linkedSelect && linkedSelect.value) {
          this.setSellingPlan(linkedSelect.value);
          this.updateSummary();
          return;
        }
      }
      this.setSellingPlan(radio.value || '');
      this.updateSummary();
    }

    onSelectChange(event) {
      const select = event.target;
      const groupId = select.getAttribute('data-group-id');
      const linkedRadio = this.querySelector(
        'input[name="purchase_option"][data-group-id="' + CSS.escape(groupId) + '"]'
      );
      if (linkedRadio) {
        linkedRadio.checked = true;
        linkedRadio.setAttribute('data-plan-id', select.value);
      }
      this.setSellingPlan(select.value);
      this.updateSummary();
    }

    setSellingPlan(value) {
      if (!this.input) return;
      this.input.value = value || '';
      this.dispatchEvent(
        new CustomEvent('selling-plan-change', {
          bubbles: true,
          detail: { sellingPlanId: this.input.value },
        })
      );
    }

    getCurrentSellingPlanId() {
      return this.input ? this.input.value : '';
    }
  }

  if (!customElements.get('product-subscriptions')) {
    customElements.define('product-subscriptions', ProductSubscriptions);
  }

  window.getCurrentSellingPlanId = function () {
    const element = document.querySelector('product-subscriptions');
    return element ? element.getCurrentSellingPlanId() : '';
  };
})();
