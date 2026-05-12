/**
 * brandnooz-hero — Slideshow-Custom-Element fuer S4-T03.
 *
 * Features:
 * - Auto-Rotate (data-autorotate-ms, 0 = aus)
 * - Pause-on-Hover / -Focus
 * - Prev/Next-Buttons
 * - Tab-Pager (Dots)
 * - Touch-Swipe
 * - Play/Pause-Button (wenn Auto-Rotate aktiv)
 * - Countdown-Renderer pro Slide
 * - prefers-reduced-motion: kein Auto-Rotate, instant Transitions
 * - aria-live Announcement bei Slide-Wechsel
 *
 * Regel 22: kein innerHTML; Countdown via textContent.
 * Regel 30: ES-Module.
 * Regel 31: Strings kommen von der Section (textContent von data-Attributen
 *   bzw. von schon gerenderten Liquid-Outputs).
 */

class BrandnoozHero extends HTMLElement {
  constructor() {
    super();
    this.currentIndex = 0;
    this.autoRotateTimer = null;
    this.countdownTimers = [];
    this.handleVisibility = this.handleVisibility.bind(this);
    this.handleReducedMotionChange = this.handleReducedMotionChange.bind(this);
  }

  connectedCallback() {
    this.slideCount = parseInt(this.dataset.slideCount, 10) || 0;
    this.autoRotateMs = parseInt(this.dataset.autorotateMs, 10) || 0;

    this.slides = Array.from(this.querySelectorAll('.brandnooz-hero__slide'));
    this.dots = Array.from(this.querySelectorAll('[data-hero-dot]'));
    this.prevButton = this.querySelector('[data-hero-prev]');
    this.nextButton = this.querySelector('[data-hero-next]');
    this.playpauseButton = this.querySelector('[data-hero-playpause]');
    this.playpauseIcon = this.querySelector('[data-hero-playpause-icon]');
    this.liveRegion = this.querySelector('[data-hero-live]');
    this.track = this.querySelector('[data-hero-track]');

    if (this.slideCount <= 1) {
      this.setupCountdowns();
      return;
    }

    if (this.prevButton) this.prevButton.addEventListener('click', () => this.go(this.currentIndex - 1));
    if (this.nextButton) this.nextButton.addEventListener('click', () => this.go(this.currentIndex + 1));

    this.dots.forEach((dot) => {
      dot.addEventListener('click', () => {
        const idx = parseInt(dot.dataset.slideIndex, 10);
        if (Number.isInteger(idx)) this.go(idx);
      });
    });

    if (this.playpauseButton) {
      this.playpauseButton.addEventListener('click', () => this.togglePlayPause());
    }

    this.addEventListener('mouseenter', () => this.pauseAuto());
    this.addEventListener('mouseleave', () => this.resumeAuto());
    this.addEventListener('focusin', () => this.pauseAuto());
    this.addEventListener('focusout', () => this.resumeAuto());

    this.setupSwipe();
    this.setupReducedMotion();

    document.addEventListener('visibilitychange', this.handleVisibility);

    this.setupCountdowns();
    this.startAuto();
  }

  disconnectedCallback() {
    this.stopAuto();
    document.removeEventListener('visibilitychange', this.handleVisibility);
    if (this.motionMedia) this.motionMedia.removeEventListener('change', this.handleReducedMotionChange);
    this.countdownTimers.forEach((t) => clearInterval(t));
  }

  go(targetIndex) {
    const normalized = ((targetIndex % this.slideCount) + this.slideCount) % this.slideCount;
    if (normalized === this.currentIndex) return;

    this.slides.forEach((slide, idx) => {
      const active = idx === normalized;
      slide.classList.toggle('is-active', active);
      slide.setAttribute('aria-hidden', active ? 'false' : 'true');
    });

    this.dots.forEach((dot, idx) => {
      const active = idx === normalized;
      dot.classList.toggle('is-active', active);
      dot.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    this.currentIndex = normalized;
    this.announceSlide();
    this.restartAuto();
  }

  announceSlide() {
    if (!this.liveRegion) return;
    const slide = this.slides[this.currentIndex];
    const label = slide.getAttribute('aria-label') || '';
    this.liveRegion.textContent = label;
  }

  startAuto() {
    if (this.autoRotateMs <= 0) return;
    if (this.prefersReducedMotion()) return;
    this.stopAuto();
    this.autoRotateTimer = setInterval(() => this.go(this.currentIndex + 1), this.autoRotateMs);
    if (this.playpauseButton) {
      this.playpauseButton.setAttribute('aria-pressed', 'false');
      if (this.playpauseIcon) this.playpauseIcon.textContent = '⏸';
    }
  }

  stopAuto() {
    if (this.autoRotateTimer) {
      clearInterval(this.autoRotateTimer);
      this.autoRotateTimer = null;
    }
  }

  pauseAuto() {
    if (this.autoRotateTimer) this.stopAuto();
  }

  resumeAuto() {
    if (!this.autoRotateTimer && this.autoRotateMs > 0 && !this.userPaused) {
      this.startAuto();
    }
  }

  restartAuto() {
    if (this.userPaused) return;
    this.pauseAuto();
    this.resumeAuto();
  }

  togglePlayPause() {
    this.userPaused = !this.userPaused;
    if (this.userPaused) {
      this.stopAuto();
      if (this.playpauseButton) {
        this.playpauseButton.setAttribute('aria-pressed', 'true');
        if (this.playpauseIcon) this.playpauseIcon.textContent = '▶';
      }
    } else {
      this.startAuto();
    }
  }

  setupSwipe() {
    let startX = 0;
    let endX = 0;
    const threshold = 40;
    this.track.addEventListener('touchstart', (e) => {
      startX = e.touches[0].clientX;
      endX = startX;
    }, { passive: true });
    this.track.addEventListener('touchmove', (e) => {
      endX = e.touches[0].clientX;
    }, { passive: true });
    this.track.addEventListener('touchend', () => {
      const delta = endX - startX;
      if (Math.abs(delta) > threshold) {
        this.go(this.currentIndex + (delta < 0 ? 1 : -1));
      }
    });
  }

  setupReducedMotion() {
    if (typeof window.matchMedia !== 'function') return;
    this.motionMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.motionMedia.addEventListener('change', this.handleReducedMotionChange);
  }

  prefersReducedMotion() {
    return this.motionMedia && this.motionMedia.matches;
  }

  handleReducedMotionChange() {
    if (this.prefersReducedMotion()) this.stopAuto();
    else this.startAuto();
  }

  handleVisibility() {
    if (document.hidden) this.stopAuto();
    else this.resumeAuto();
  }

  setupCountdowns() {
    const countdowns = Array.from(this.querySelectorAll('[data-hero-countdown]'));
    countdowns.forEach((cd) => {
      const targetStr = cd.dataset.target;
      const timeEl = cd.querySelector('[data-hero-countdown-time]');
      if (!targetStr || !timeEl) return;
      const target = new Date(targetStr).getTime();
      if (Number.isNaN(target)) return;

      const render = () => {
        const now = Date.now();
        const remaining = target - now;
        if (remaining <= 0) {
          timeEl.textContent = '00:00:00';
          cd.setAttribute('data-expired', 'true');
          return false;
        }
        const totalSeconds = Math.floor(remaining / 1000);
        const days = Math.floor(totalSeconds / 86400);
        const hours = Math.floor((totalSeconds % 86400) / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;
        const parts = [];
        if (days > 0) parts.push(String(days) + 'd');
        parts.push(String(hours).padStart(2, '0'));
        parts.push(String(minutes).padStart(2, '0'));
        parts.push(String(seconds).padStart(2, '0'));
        timeEl.textContent = parts.join(' ');
        return true;
      };

      if (!render()) return;
      const timer = setInterval(() => {
        if (!render()) clearInterval(timer);
      }, 1000);
      this.countdownTimers.push(timer);
    });
  }
}

if (!customElements.get('brandnooz-hero')) {
  customElements.define('brandnooz-hero', BrandnoozHero);
}
