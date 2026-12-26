import { useEffect } from 'react';

// Boxes that tilt a little toward the pointer.
const TILT_TARGETS = [
  '.provider-card',
  '.category-card',
  '.step',
  '.trust-item',
  '.stat',
  '.home-cta',
  '.detail-head'
];
// Boxes that only need the pointer position for their own glow effect.
const SPOT_TARGETS = ['.hero-search', '.filters', '.auth-card', '.chip'];
const TILT_SELECTOR = TILT_TARGETS.join(',');
const TARGETS = [...TILT_TARGETS, ...SPOT_TARGETS].join(',');
const MAX_TILT = 5;
const VARS = ['--mx', '--my', '--rx', '--ry'];

function clearVars(element) {
  if (!element) return;
  VARS.forEach((name) => element.style.removeProperty(name));
}

// Runs once for the whole app. It only switches on for a mouse or trackpad
// and stays off for touch screens and reduced-motion settings.
function HoverFX() {
  useEffect(() => {
    const fine = window.matchMedia?.('(hover: hover) and (pointer: fine)');
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!fine?.matches || reduce?.matches) return undefined;

    let frame = 0;
    let active = null;
    let pending = null;

    const apply = () => {
      frame = 0;
      if (!pending) return;
      const { element, x, y } = pending;
      const rect = element.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = Math.min(1, Math.max(0, (x - rect.left) / rect.width));
      const py = Math.min(1, Math.max(0, (y - rect.top) / rect.height));
      element.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      element.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      if (element.matches(TILT_SELECTOR)) {
        element.style.setProperty('--ry', `${((px - 0.5) * MAX_TILT * 2).toFixed(2)}deg`);
        element.style.setProperty('--rx', `${((0.5 - py) * MAX_TILT * 2).toFixed(2)}deg`);
      } else {
        element.style.removeProperty('--rx');
        element.style.removeProperty('--ry');
      }
    };

    const onMove = (event) => {
      const target = event.target instanceof Element ? event.target.closest(TARGETS) : null;
      if (target !== active) {
        clearVars(active);
        active = target;
        if (!active) {
          pending = null;
          return;
        }
      }
      pending = { element: active, x: event.clientX, y: event.clientY };
      if (!frame) frame = window.requestAnimationFrame(apply);
    };

    const reset = () => {
      clearVars(active);
      active = null;
      pending = null;
    };

    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', reset, { passive: true });
    window.addEventListener('blur', reset);
    return () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', reset);
      window.removeEventListener('blur', reset);
      if (frame) window.cancelAnimationFrame(frame);
      clearVars(active);
    };
  }, []);

  return null;
}

export default HoverFX;
