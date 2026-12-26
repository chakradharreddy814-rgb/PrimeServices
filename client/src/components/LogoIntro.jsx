import { useCallback, useEffect, useMemo, useState } from 'react';

const WORDMARK = 'Prime Services';
const PHRASES = [
  'Find trusted local help in minutes',
  'Compare verified local pros near you',
  'Send a request in under a minute'
];
const PHRASE_AT = [1250, 1750, 2200];
const SPLIT_MS = 2600;
const SPLIT_ANIM_MS = 520;

// Two-panel curtain intro that opens to show the page underneath.
// It runs on each full page load and can be skipped by click or Escape.
function LogoIntro() {
  const [phase, setPhase] = useState(() => {
    if (typeof window === 'undefined') return 'hidden';
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    return reduce ? 'hidden' : 'playing';
  });
  const [phraseIndex, setPhraseIndex] = useState(-1);
  const specks = useMemo(() => makeSpecks(), []);

  const split = useCallback(() => {
    setPhase((current) => (current === 'playing' ? 'splitting' : current));
  }, []);

  // Timeline: phrases change, then the curtain opens by itself.
  useEffect(() => {
    if (phase !== 'playing') return undefined;
    const timers = PHRASE_AT.map((ms, index) =>
      window.setTimeout(() => setPhraseIndex(index), ms)
    );
    timers.push(window.setTimeout(split, SPLIT_MS));
    const onKey = (event) => {
      if (event.key === 'Escape') split();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      window.removeEventListener('keydown', onKey);
    };
  }, [phase, split]);

  // Remove the curtain after the panels have slid away.
  useEffect(() => {
    if (phase !== 'splitting') return undefined;
    const timer = window.setTimeout(() => setPhase('hidden'), SPLIT_ANIM_MS);
    return () => window.clearTimeout(timer);
  }, [phase]);

  // Keep the page still while the intro is on screen.
  useEffect(() => {
    if (phase === 'hidden') return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [phase]);

  if (phase === 'hidden') return null;
  const splitting = phase === 'splitting';

  return (
    <div
      className={`intro${splitting ? ' is-splitting' : ''}`}
      role="status"
      aria-label="PrimeServices is opening"
      onClick={split}
    >
      <div className="intro-stage">
        <div className="intro-panel intro-panel-left" aria-hidden="true" />
        <div className="intro-panel intro-panel-right" aria-hidden="true" />

        <div className="intro-seam" aria-hidden="true" />

        <div className="intro-specks" aria-hidden="true">
          {specks.map((speck, index) => (
            <span
              key={index}
              className="intro-speck"
              style={{
                left: speck.left,
                top: speck.top,
                width: speck.size,
                height: speck.size,
                '--speck-delay': speck.delay,
                '--speck-dur': speck.dur,
                '--speck-dx': speck.dx
              }}
            />
          ))}
        </div>

        <div className="intro-crest">
          <div className="intro-mark-wrap">
            <span className="intro-mark-glow" aria-hidden="true" />
            <div className="intro-mark-card">
              <img src="/primeservices-mark.webp" alt="" aria-hidden="true" />
            </div>
          </div>

          <div className="intro-wordmark" aria-hidden="true">
            {Array.from(WORDMARK).map((char, index) => (
              <span className="intro-letter-mask" key={index}>
                <span
                  className={`intro-letter${char !== ' ' && index > 5 ? ' is-mint' : ''}`}
                  style={{ animationDelay: `${(0.42 + index * 0.032).toFixed(3)}s` }}
                >
                  {char === ' ' ? '\u00A0' : char}
                </span>
              </span>
            ))}
          </div>

          <p className="intro-subtitle" aria-hidden="true">
            Connect • Book • Get It Done
          </p>

          <div className="intro-phrase-slot" aria-hidden="true">
            {phraseIndex >= 0 && (
              <span key={phraseIndex} className="intro-phrase">
                {PHRASES[phraseIndex]}
              </span>
            )}
          </div>
        </div>
      </div>

      <button
        type="button"
        className="intro-skip"
        onClick={(event) => {
          event.stopPropagation();
          split();
        }}
      >
        Skip intro
      </button>
    </div>
  );
}

// Stable sparkle positions so each render gives the same gentle drift.
function makeSpecks() {
  let seed = 7;
  const random = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  return Array.from({ length: 26 }, () => ({
    left: `${(random() * 92 + 4).toFixed(2)}%`,
    top: `${(random() * 78 + 14).toFixed(2)}%`,
    size: `${(random() * 5 + 3).toFixed(1)}px`,
    delay: `${(0.35 + random() * 1.35).toFixed(2)}s`,
    dur: `${(1.1 + random() * 0.9).toFixed(2)}s`,
    dx: `${((random() - 0.5) * 60).toFixed(0)}px`
  }));
}

export default LogoIntro;
