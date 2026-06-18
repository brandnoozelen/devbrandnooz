/**
 * brandnooz-mega-menu — Custom-Element fuer Mega-Menu mit Mobile-Drawer.
 *
 * Verbindet:
 * - Burger-Toggle (oeffnet/schliesst Drawer)
 * - Pro Kategorie: Toggle fuer Mega-Panel (Desktop hover + Click, Mobile Akkordeon)
 * - ESC-Key: schliesst Drawer und/oder geoeffnetes Panel
 * - Focus-Trap im offenen Drawer via brandnooz-focus-trap
 *
 * Regel 30: ES-Module, kein impliziter Global.
 * Regel 22: kein innerHTML — DOM-Mutation nur via classList / attribute.
 * Regel 37-40: aria-expanded + aria-hidden + Tab/ESC/Focus-Trap.
 * Regel 41: ESLint 0 Errors (Override assets/brandnooz-*.js mit strikten Rules).
 */

import { trapFocusIn } from './brandnooz-focus-trap.js';

class BrandnoozMegaMenu extends HTMLElement {
  constructor() {
    super();
    this.releaseFocus = null;
    this.openPanel = null;
    this.handleResize = this.handleResize.bind(this);
    this.handleDocumentClick = this.handleDocumentClick.bind(this);
    this.handleKeydown = this.handleKeydown.bind(this);
  }

  connectedCallback() {
    this.toggleButton = this.querySelector('[data-mega-toggle]');
    this.closeButton = this.querySelector('[data-mega-close]');
    this.drawer = this.querySelector('[data-mega-drawer]');
    this.itemToggles = Array.from(this.querySelectorAll('[data-mega-item-toggle]'));

    if (!this.toggleButton || !this.drawer) return;

    this.breakpoint = parseInt(this.dataset.breakpoint, 10) || 990;

    this.toggleButton.addEventListener('click', () => this.toggleDrawer());
    if (this.closeButton) this.closeButton.addEventListener('click', () => this.closeDrawer());

    this.itemToggles.forEach((btn) => {
      btn.addEventListener('click', (event) => this.handleItemToggle(event, btn));

      // Desktop: Hover und Tastatur-Fokus öffnen das Panel (aria-synchron).
      const item = btn.closest('.brandnooz-mega-menu__item');
      if (!item) return;
      item.addEventListener('mouseenter', () => this.openOnHover(btn));
      item.addEventListener('mouseleave', () => this.closeOnHover(btn));
      item.addEventListener('focusin', () => this.openOnHover(btn));
      item.addEventListener('focusout', (event) => {
        if (this.isMobile() || item.contains(event.relatedTarget)) return;
        this.closeOnHover(btn);
      });
    });

    window.addEventListener('resize', this.handleResize);
    document.addEventListener('click', this.handleDocumentClick);
    document.addEventListener('keydown', this.handleKeydown);
  }

  disconnectedCallback() {
    window.removeEventListener('resize', this.handleResize);
    document.removeEventListener('click', this.handleDocumentClick);
    document.removeEventListener('keydown', this.handleKeydown);
    if (this.releaseFocus) this.releaseFocus();
  }

  panelFor(button) {
    const panelId = button.getAttribute('aria-controls');
    return panelId ? document.getElementById(panelId) : null;
  }

  openOnHover(button) {
    if (this.isMobile()) return;
    const panel = this.panelFor(button);
    if (!panel) return;
    this.closeAllPanels();
    this.openPanelFor(button, panel);
  }

  closeOnHover(button) {
    if (this.isMobile()) return;
    const panel = this.panelFor(button);
    if (panel) this.closePanel(button, panel);
  }

  handleKeydown(event) {
    if (event.key !== 'Escape' || this.isMobile() || !this.openPanel) return;
    const { button, panel } = this.openPanel;
    this.closePanel(button, panel);
    button.focus();
  }

  isMobile() {
    return window.innerWidth < this.breakpoint;
  }

  toggleDrawer() {
    const isOpen = this.toggleButton.getAttribute('aria-expanded') === 'true';
    if (isOpen) this.closeDrawer();
    else this.openDrawer();
  }

  openDrawer() {
    this.toggleButton.setAttribute('aria-expanded', 'true');
    this.drawer.setAttribute('aria-hidden', 'false');
    this.classList.add('is-open');
    document.body.classList.add('brandnooz-mega-menu-is-open');

    if (this.isMobile()) {
      this.releaseFocus = trapFocusIn(this.drawer, {
        onEscape: () => this.closeDrawer(),
      });
    }
  }

  closeDrawer() {
    this.toggleButton.setAttribute('aria-expanded', 'false');
    this.drawer.setAttribute('aria-hidden', 'true');
    this.classList.remove('is-open');
    document.body.classList.remove('brandnooz-mega-menu-is-open');

    if (this.releaseFocus) {
      this.releaseFocus();
      this.releaseFocus = null;
    }
    this.closeAllPanels();
  }

  handleItemToggle(event, button) {
    event.preventDefault();
    const panelId = button.getAttribute('aria-controls');
    const panel = panelId ? document.getElementById(panelId) : null;
    if (!panel) return;

    const isOpen = button.getAttribute('aria-expanded') === 'true';
    if (isOpen) {
      this.closePanel(button, panel);
    } else {
      if (!this.isMobile()) this.closeAllPanels();
      this.openPanelFor(button, panel);
    }
  }

  openPanelFor(button, panel) {
    button.setAttribute('aria-expanded', 'true');
    panel.setAttribute('aria-hidden', 'false');
    panel.classList.add('is-open');
    this.openPanel = { button, panel };
  }

  closePanel(button, panel) {
    button.setAttribute('aria-expanded', 'false');
    panel.setAttribute('aria-hidden', 'true');
    panel.classList.remove('is-open');
    if (this.openPanel && this.openPanel.button === button) this.openPanel = null;
  }

  closeAllPanels() {
    this.itemToggles.forEach((btn) => {
      const panelId = btn.getAttribute('aria-controls');
      const panel = panelId ? document.getElementById(panelId) : null;
      if (panel) this.closePanel(btn, panel);
    });
  }

  handleResize() {
    if (this.isMobile()) return;
    if (this.toggleButton.getAttribute('aria-expanded') === 'true') {
      this.closeDrawer();
    }
  }

  handleDocumentClick(event) {
    if (this.isMobile()) return;
    if (this.contains(event.target)) return;
    if (this.openPanel) this.closePanel(this.openPanel.button, this.openPanel.panel);
  }
}

if (!customElements.get('brandnooz-mega-menu')) {
  customElements.define('brandnooz-mega-menu', BrandnoozMegaMenu);
}
