/*
 * bn-akkordeon.js — „Single-Open"-Verhalten für die Section `bn-akkordeon`.
 *
 * Progressive Enhancement: Das Custom-Element <bn-akkordeon data-single-open>
 * sorgt dafür, dass beim Öffnen eines <details> alle Geschwister geschlossen
 * werden. Ohne JS bleibt das native Akkordeon voll funktionsfähig (Mehrfach-
 * Öffnen). Optionale Arrow-Key-Navigation (Up/Down/Home/End) zwischen den
 * <summary>-Headern gemäß ARIA-APG.
 *
 * Regel 30 (kein globaler Scope), Regel 40 (addEventListener only,
 * kein onclick), Regel 44 (===).
 */
if (!customElements.get('bn-akkordeon')) {
  customElements.define(
    'bn-akkordeon',
    class BnAkkordeon extends HTMLElement {
      connectedCallback() {
        this.items = Array.from(this.querySelectorAll('.bn-akkordeon__item'));
        this.singleOpen = this.hasAttribute('data-single-open');

        this.addEventListener('toggle', this.handleToggle, true);
        this.addEventListener('keydown', this.handleKeydown);
      }

      disconnectedCallback() {
        this.removeEventListener('toggle', this.handleToggle, true);
        this.removeEventListener('keydown', this.handleKeydown);
      }

      handleToggle = (event) => {
        const details = event.target;
        if (!this.singleOpen || !details.open) return;
        this.items.forEach((item) => {
          if (item !== details && item.open) item.open = false;
        });
      };

      handleKeydown = (event) => {
        const summary = event.target.closest('.bn-akkordeon__summary');
        if (!summary || !this.contains(summary)) return;

        const summaries = this.items.map((item) =>
          item.querySelector('.bn-akkordeon__summary')
        );
        const current = summaries.indexOf(summary);
        if (current === -1) return;

        let next = -1;
        if (event.key === 'ArrowDown') next = (current + 1) % summaries.length;
        else if (event.key === 'ArrowUp')
          next = (current - 1 + summaries.length) % summaries.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = summaries.length - 1;

        if (next === -1) return;
        event.preventDefault();
        summaries[next].focus();
      };
    }
  );
}
