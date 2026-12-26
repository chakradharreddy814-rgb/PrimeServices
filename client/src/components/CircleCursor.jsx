import { useEffect, useRef } from 'react';

const TEXT_SELECTOR =
  'textarea, select, input:not([type="checkbox"]):not([type="radio"]):not([type="file"]):not([type="range"])';
const CARD_SELECTOR = [
  '.provider-card',
  '.category-card',
  '.step',
  '.trust-item',
  '.stat',
  '.home-cta',
  '.detail-head',
  '.auth-card',
  '.empty-state',
  '.intro',
  '.gallery-shot'
].join(',');
const LINK_SELECTOR = 'a, button, label, summary, [role="button"], .chip';
const MODES = ['is-text', 'is-card', 'is-link'];

// Circle pointer for mouse and trackpad users. It stays off on touch screens
// and when reduced motion is requested, so the normal arrow stays in use.
function CircleCursor() {
  const ringRef = useRef(null);
  const dotRef = useRef(null);

  useEffect(() => {
    const fine = window.matchMedia?.('(hover: hover) and (pointer: fine)');
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!fine?.matches || reduce?.matches) return undefined;

    const root = document.documentElement;
    const ring = ringRef.current;
    const dot = dotRef.current;
    if (!ring || !dot) return undefined;

    let x = -100;
    let y = -100;
    let rx = -100;
    let ry = -100;
    let frame = 0;
    let running = false;
    let visible = false;

    const paint = () => {
      dot.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%)`;
    };

    const tick = () => {
      // Tight follow so the ring never feels like it lags behind the pointer.
      rx += (x - rx) * 0.55;
      ry += (y - ry) * 0.55;
      if (Math.abs(x - rx) < 0.3 && Math.abs(y - ry) < 0.3) {
        rx = x;
        ry = y;
        running = false;
      }
      paint();
      if (running) frame = window.requestAnimationFrame(tick);
    };

    const kick = () => {
      if (running) return;
      running = true;
      frame = window.requestAnimationFrame(tick);
    };

    const setMode = (target) => {
      const element = target instanceof Element ? target : null;
      // Text first, then links and buttons (even inside a card), then cards.
      const mode = element?.closest(TEXT_SELECTOR)
        ? 'is-text'
        : element?.closest(LINK_SELECTOR)
          ? 'is-link'
          : element?.closest(CARD_SELECTOR)
            ? 'is-card'
            : '';
      MODES.forEach((name) => {
        const on = name === mode;
        ring.classList.toggle(name, on);
        dot.classList.toggle(name, on);
      });
    };

    const onMove = (event) => {
      x = event.clientX;
      y = event.clientY;
      if (!visible) {
        visible = true;
        rx = x;
        ry = y;
        // Hide the arrow only once the circle is on screen, so it never vanishes
        // before the pointer has moved.
        root.classList.add('has-circle-cursor');
        ring.classList.add('is-visible');
        dot.classList.add('is-visible');
        paint();
      }
      setMode(event.target);
      kick();
    };

    const onDown = () => ring.classList.add('is-down');
    const onUp = () => ring.classList.remove('is-down');
    const hide = () => {
      visible = false;
      ring.classList.remove('is-visible', 'is-down');
      dot.classList.remove('is-visible');
    };

    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerdown', onDown, { passive: true });
    document.addEventListener('pointerup', onUp, { passive: true });
    document.addEventListener('pointercancel', onUp, { passive: true });
    document.addEventListener('mouseleave', hide);
    window.addEventListener('blur', hide);

    return () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', onUp);
      document.removeEventListener('mouseleave', hide);
      window.removeEventListener('blur', hide);
      if (frame) window.cancelAnimationFrame(frame);
      root.classList.remove('has-circle-cursor');
    };
  }, []);

  return (
    <>
      <div ref={ringRef} className="circle-cursor circle-cursor-ring" aria-hidden="true" />
      <div ref={dotRef} className="circle-cursor circle-cursor-dot" aria-hidden="true" />
    </>
  );
}

export default CircleCursor;
