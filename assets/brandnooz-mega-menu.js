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

/* Schließ-Verzögerung beim mouseleave (Flicker-Schutz). Default, falls die
 * CSS-Custom-Property --bn-megamenu-close-delay fehlt (Regel 43). */
const DEFAULT_CLOSE_DELAY_MS = 150;

class BrandnoozMegaMenu extends HTMLElement {
  constructor() {
    super();
    this.releaseFocus = null;
    this.openPanel = null;
    this.hoverTimer = null;
    this.handleResize = this.handleResize.bind(this);
    this.handleDocumentClick = this.handleDocumentClick.bind(this);
    this.handleKeydown = this.handleKeydown.bind(this);
    this.handleFocusOut = this.handleFocusOut.bind(this);
  }

  connectedCallback() {
    this.toggleButton = this.querySelector('[data-mega-toggle]');
    this.closeButton = this.querySelector('[data-mega-close]');
    this.drawer = this.querySelector('[data-mega-drawer]');
    this.itemToggles = Array.from(this.querySelectorAll('[data-mega-item-toggle]'));

    if (!this.toggleButton || !this.drawer) return;

    this.breakpoint = parseInt(this.dataset.breakpoint, 10) || 990;
    this.hoverMql = window.matchMedia('(hover: hover) and (pointer: fine)');
    this.closeDelay = this.readCloseDelay();

    this.toggleButton.addEventListener('click', () => this.toggleDrawer());
    if (this.closeButton) this.closeButton.addEventListener('click', () => this.closeDrawer());

    this.itemToggles.forEach((btn) => {
      btn.addEventListener('click', (event) => this.handleItemToggle(event, btn));

      // Desktop-Maus: Hover öffnet/schließt das Panel (baut auf demselben
      // open/close-Zustand wie der Klick auf → aria-expanded bleibt synchron).
      const panelId = btn.getAttribute('aria-controls');
      const panel = panelId ? document.getElementById(panelId) : null;
      const item = btn.closest('.brandnooz-mega-menu__item');
      if (!panel || !item) return;
      item.addEventListener('mouseenter', () => this.handleHoverEnter(btn, panel));
      item.addEventListener('mouseleave', () => this.handleHoverLeave(btn, panel));
    });

    window.addEventListener('resize', this.handleResize);
    document.addEventListener('click', this.handleDocumentClick);
    this.addEventListener('keydown', this.handleKeydown);
    this.addEventListener('focusout', this.handleFocusOut);
  }

  disconnectedCallback() {
    window.removeEventListener('resize', this.handleResize);
    document.removeEventListener('click', this.handleDocumentClick);
    this.removeEventListener('keydown', this.handleKeydown);
    this.removeEventListener('focusout', this.handleFocusOut);
    if (this.hoverTimer) {
      clearTimeout(this.hoverTimer);
      this.hoverTimer = null;
    }
    if (this.releaseFocus) this.releaseFocus();
  }

  // Liest die Schließ-Verzögerung aus der CSS-Custom-Property (Token, Regel 43).
  readCloseDelay() {
    const raw = getComputedStyle(this).getPropertyValue('--bn-megamenu-close-delay').trim();
    let ms = DEFAULT_CLOSE_DELAY_MS;
    if (raw.endsWith('ms')) {
      ms = parseFloat(raw);
    } else if (raw.endsWith('s')) {
      ms = parseFloat(raw) * 1000;
    }
    return Number.isFinite(ms) && ms >= 0 ? ms : DEFAULT_CLOSE_DELAY_MS;
  }

  // Nur echte Maus-Zeiger auf Desktop-Breite (Touch/Keyboard nutzen den Klick).
  isDesktopHover() {
    return this.hoverMql.matches && !this.isMobile();
  }

  handleHoverEnter(button, panel) {
    if (!this.isDesktopHover()) return;
    if (this.hoverTimer) {
      clearTimeout(this.hoverTimer);
      this.hoverTimer = null;
    }
    this.closeAllPanels();
    this.openPanelFor(button, panel);
  }

  handleHoverLeave(button, panel) {
    if (!this.isDesktopHover()) return;
    if (this.hoverTimer) clearTimeout(this.hoverTimer);
    this.hoverTimer = window.setTimeout(() => {
      this.hoverTimer = null;
      // Nicht schließen, wenn der Fokus per Tastatur im Panel/Trigger liegt.
      if (panel.contains(document.activeElement) || document.activeElement === button) return;
      this.closePanel(button, panel);
    }, this.closeDelay);
  }

  // ESC schließt das offene Panel und gibt den Fokus an den Trigger zurück
  // (Desktop; im Mobile-Drawer erledigt das die Focus-Trap). Regel 37-38.
  handleKeydown(event) {
    if (event.key !== 'Escape') return;
    if (this.isMobile()) return;
    if (!this.openPanel) return;
    const { button, panel } = this.openPanel;
    this.closePanel(button, panel);
    button.focus();
  }

  // Verlässt der Fokus das Menü komplett → offenes Panel schließen. Regel 38.
  handleFocusOut(event) {
    if (this.isMobile()) return;
    if (event.relatedTarget && this.contains(event.relatedTarget)) return;
    if (this.openPanel) this.closePanel(this.openPanel.button, this.openPanel.panel);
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
