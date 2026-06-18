/**
 * brandnooz-account-points — Interaktion fuer das Account-Dashboard.
 *
 * ES-Module (Regel 30). Kein globales JS, keine onclick-Handler (Regel 40).
 *
 * Aufgaben:
 *   1. Mobile Sidebar-Disclosure (Toggle, ESC, aria-expanded).
 *   2. Fortschrittsbalken: % aus data-bn-current/target -> CSS-Var --bn-progress.
 *   3. Status-Ring: exakten Umfang aus r berechnen.
 *   4. Aktivitaets-Tabs (aria-selected, Pfeiltasten/Home/End — Regel 38).
 *   5. Loyalty-Hook: spaeteres JS-SDK kann data-loyalty-target-Container
 *      ueberschreiben — via window.brandnoozAccount.applyLoyaltyData(data)
 *      oder CustomEvent 'brandnooz:loyalty'.
 *
 * Werte sind serverseitig aus Metafeldern gerendert; dieses Modul ist reine
 * Progressive Enhancement. Tier-Schwellen = benannte Konstanten, synchron zu
 * snippets/account-points-hero.liquid halten.
 */

const MOBILE_QUERY = '(max-width: 989px)';

// Benannte Konstanten (Regel 43) — Spiegel der Liquid-Schwellen.
const TIER_BRONZE = 500;
const TIER_SILBER = 1500;
const TIER_GOLD = 3000;
const FREE_BOX_THRESHOLD = 1500;

const TIER_LADDER = [
  { key: 'bronze', threshold: TIER_BRONZE },
  { key: 'silber', threshold: TIER_SILBER },
  { key: 'gold', threshold: TIER_GOLD },
];

function clampPercent(current, target) {
  if (!target || target <= 0) return 0;
  const pct = Math.round((current / target) * 100);
  return Math.min(100, Math.max(0, pct));
}

/* ---------------------------------------------------------------
   Fortschrittsbalken
   --------------------------------------------------------------- */
function paintBar(bar) {
  const current = Number(bar.getAttribute('data-bn-current'));
  const target = Number(bar.getAttribute('data-bn-target'));
  if (Number.isNaN(current) || Number.isNaN(target)) return;
  const fill = bar.querySelector('.bn-progress__fill');
  if (fill) fill.style.setProperty('--bn-progress', `${clampPercent(current, target)}%`);
  bar.setAttribute('aria-valuenow', String(current));
  bar.setAttribute('aria-valuemax', String(target));
}

function initBars(root) {
  root.querySelectorAll('[data-bn-progress]').forEach(paintBar);
}

/* ---------------------------------------------------------------
   Status-Ring
   --------------------------------------------------------------- */
function initRing(root) {
  const ring = root.querySelector('[data-bn-ring]');
  if (!ring) return;
  const circle = ring.querySelector('.bn-points-hero__ring-fill');
  const radius = circle ? Number(circle.getAttribute('r')) : 45;
  if (!Number.isNaN(radius) && radius > 0) {
    ring.style.setProperty('--bn-ring-circumference', String(2 * Math.PI * radius));
  }
}

/* ---------------------------------------------------------------
   Mobile Sidebar (Disclosure)
   --------------------------------------------------------------- */
function initSidebar(root) {
  const toggle = root.querySelector('[data-bn-sidebar-toggle]');
  const nav = root.querySelector('#bn-sidebar-nav');
  if (!toggle || !nav) return;

  const mq = window.matchMedia(MOBILE_QUERY);

  const setOpen = (open) => {
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    nav.hidden = !open;
  };

  const syncToMode = () => {
    if (mq.matches) {
      setOpen(false); // Mobil: eingeklappt starten
    } else {
      nav.hidden = false; // Desktop: immer sichtbar
      toggle.setAttribute('aria-expanded', 'false');
    }
  };

  syncToMode();
  mq.addEventListener('change', syncToMode);

  toggle.addEventListener('click', () => {
    setOpen(toggle.getAttribute('aria-expanded') !== 'true');
  });

  nav.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && mq.matches) {
      setOpen(false);
      toggle.focus();
    }
  });
}

/* ---------------------------------------------------------------
   Aktivitaets-Tabs
   --------------------------------------------------------------- */
function initTabs(root) {
  root.querySelectorAll('[data-bn-activity]').forEach((widget) => {
    const tabs = Array.from(widget.querySelectorAll('[role="tab"]'));
    if (tabs.length === 0) return;

    const select = (tab) => {
      tabs.forEach((item) => {
        const isActive = item === tab;
        item.setAttribute('aria-selected', isActive ? 'true' : 'false');
        item.tabIndex = isActive ? 0 : -1;
        const panel = widget.querySelector(`#${item.getAttribute('aria-controls')}`);
        if (panel) panel.hidden = !isActive;
      });
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => select(tab));
      tab.addEventListener('keydown', (event) => {
        let nextIndex = null;
        if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') nextIndex = 0;
        else if (event.key === 'End') nextIndex = tabs.length - 1;
        if (nextIndex !== null) {
          event.preventDefault();
          tabs[nextIndex].focus();
          select(tabs[nextIndex]);
        }
      });
    });
  });
}

/* ---------------------------------------------------------------
   Loyalty-Hook (Progressive Enhancement fuer spaeteres JS-SDK)
   --------------------------------------------------------------- */
function tierForPoints(points) {
  let current = 'starter';
  for (const step of TIER_LADDER) {
    if (points >= step.threshold) current = step.key;
  }
  return current;
}

function nextThresholdForPoints(points) {
  for (const step of TIER_LADDER) {
    if (points < step.threshold) return step.threshold;
  }
  return 0; // hoechste Stufe erreicht
}

function updateTextTargets(root, key, value) {
  root.querySelectorAll(`[data-loyalty-target="${key}"]`).forEach((el) => {
    el.textContent = String(value); // kein innerHTML (Regel 22)
  });
}

function applyLoyaltyData(data) {
  try {
    if (!data || typeof data !== 'object') return;
    const root = document.querySelector('.bn-account');
    if (!root) return;

    if (typeof data.nooziePoints === 'number') {
      updateTextTargets(root, 'noozie-points', data.nooziePoints);
      const freeboxBar = root.querySelector('[data-loyalty-target="noozie-points-bar"] [data-bn-progress]');
      if (freeboxBar) {
        freeboxBar.setAttribute('data-bn-current', String(data.nooziePoints));
        freeboxBar.setAttribute('data-bn-target', String(FREE_BOX_THRESHOLD));
        paintBar(freeboxBar);
      }
    }

    if (typeof data.statusPoints === 'number') {
      const target = nextThresholdForPoints(data.statusPoints) || data.statusPoints;
      const statusBar = root.querySelector('[data-loyalty-target="status-points"] [data-bn-progress]');
      if (statusBar) {
        statusBar.setAttribute('data-bn-current', String(data.statusPoints));
        statusBar.setAttribute('data-bn-target', String(target));
        paintBar(statusBar);
      }
      updateTextTargets(root, 'tier', tierForPoints(data.statusPoints));
    }

    if (typeof data.reviewsCount === 'number') {
      updateTextTargets(root, 'reviews-count', data.reviewsCount);
    }
  } catch (error) {
    // Kein leerer catch (Regel 36) — Hook ist optional, daher nur Log.
    console.error('brandnoozAccount.applyLoyaltyData:', error);
  }
}

/* ---------------------------------------------------------------
   Referral-Link kopieren (Inline-Feedback, kein Cross-Asset-Import)
   --------------------------------------------------------------- */
function flashLabel(button, message) {
  const label = button.querySelector('[data-bn-copy-label]');
  if (!label) return;
  const previous = label.textContent;
  label.textContent = message;
  setTimeout(() => {
    label.textContent = previous;
  }, 2000);
}

function initCopy(root) {
  root.querySelectorAll('[data-bn-copy]').forEach((button) => {
    button.addEventListener('click', () => {
      const text = button.getAttribute('data-bn-copy-target') || '';
      const successMsg = button.getAttribute('data-bn-copy-success') || '';
      const errorMsg = button.getAttribute('data-bn-copy-error') || '';
      if (!navigator.clipboard) {
        flashLabel(button, errorMsg);
        return;
      }
      navigator.clipboard.writeText(text).then(
        () => flashLabel(button, successMsg),
        (error) => {
          console.error('brandnoozAccount: copy failed', error);
          flashLabel(button, errorMsg);
        },
      );
    });
  });
}

/* ---------------------------------------------------------------
   Init
   --------------------------------------------------------------- */
function init() {
  const root = document.querySelector('.bn-account');
  if (!root) return;
  initSidebar(root);
  initBars(root);
  initRing(root);
  initTabs(root);
  initCopy(root);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

document.addEventListener('brandnooz:loyalty', (event) => applyLoyaltyData(event.detail));

window.brandnoozAccount = { applyLoyaltyData };
