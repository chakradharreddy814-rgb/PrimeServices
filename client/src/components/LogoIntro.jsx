import { useCallback, useEffect, useState } from 'react';

const SEEN_KEY = 'ps-intro-seen';

// Full-screen logo animation shown when the site first opens in a tab.
// It hides itself after a short hold, or at once when the user clicks or
// presses Escape. The flag is kept in sessionStorage so refreshes are fast.
function LogoIntro() {
  const [phase, setPhase] = useState(() => {
    try {
      if (window.sessionStorage.getItem(SEEN_KEY)) return 'hidden';
    } catch {
      // Private mode can block storage; show the intro anyway.
    }
    return 'showing';
  });

  const finish = useCallback(() => {
    setPhase((current) => (current === 'showing' ? 'leaving' : current));
  }, []);

  useEffect(() => {
    if (phase !== 'showing') return undefined;
    try {
      window.sessionStorage.setItem(SEEN_KEY, '1');
    } catch {
      // Storage is optional.
    }
    const reduce = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    const holdMs = reduce ? 600 : 2100;
    const holdTimer = window.setTimeout(finish, holdMs);
    const onKey = (event) => {
      if (event.key === 'Escape') finish();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(holdTimer);
      window.removeEventListener('keydown', onKey);
    };
  }, [phase, finish]);

  useEffect(() => {
    if (phase !== 'leaving') return undefined;
    const leaveTimer = window.setTimeout(() => setPhase('hidden'), 650);
    return () => window.clearTimeout(leaveTimer);
  }, [phase]);

  // Keep the page still while the logo is on screen.
  useEffect(() => {
    if (phase === 'hidden') return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [phase]);

  if (phase === 'hidden') return null;

  return (
    <div
      className={`logo-intro${phase === 'leaving' ? ' is-leaving' : ''}`}
      role="status"
      aria-label="PrimeServices is opening"
      onClick={finish}
    >
      <div className="logo-intro-glow" aria-hidden="true" />
      <div className="logo-intro-stage">
        <div className="logo-intro-logo">
          <span className="logo-intro-ring" aria-hidden="true" />
          <div className="logo-intro-card">
            <img src="/primeservices-logo.webp" alt="PrimeServices — Connect, Book, Get It Done" />
          </div>
        </div>
        <p className="logo-intro-caption">Find trusted local help in minutes</p>
        <div className="logo-intro-bar" aria-hidden="true">
          <span />
        </div>
      </div>
    </div>
  );
}

export default LogoIntro;
