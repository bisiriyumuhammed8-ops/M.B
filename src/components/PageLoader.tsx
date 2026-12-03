import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { COMPANY_LEGAL_NAME } from '../data/workstationData';
import { BrandLogo } from './BrandLogo';
import { EASE_SETTLE } from './MotionPrimitives';

interface PageLoaderProps {
  onComplete: () => void;
}

const LOADER_PHRASES = [
  'Computer Engineering & Workstations',
  'HP, Dell, Lenovo & Apple Laptops',
  'Youth Tech Training & Doorstep Delivery',
];

const BRAND_WORDS = COMPANY_LEGAL_NAME.split(' ');

export function PageLoader({ onComplete }: PageLoaderProps) {
  const shouldReduceMotion = useReducedMotion();
  const [progress, setProgress] = useState(0);
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    let completed = false;
    const finish = () => {
      if (completed) return;
      completed = true;
      onComplete();
    };

    if (shouldReduceMotion) {
      setProgress(100);
      setFadingOut(true);
      const quickTimer = window.setTimeout(finish, 200);
      return () => window.clearTimeout(quickTimer);
    }

    const startTime = performance.now();
    const duration = 1150;
    let rafId = 0;
    let fadeTimer = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const ratio = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - ratio, 3);
      setProgress(Math.round(eased * 100));

      if (ratio < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setFadingOut(true);
        fadeTimer = window.setTimeout(finish, 240);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    const phraseTimer = window.setInterval(() => {
      setPhraseIndex((prev) => (prev + 1) % LOADER_PHRASES.length);
    }, 480);
    // Fallback in case a mobile browser throttles requestAnimationFrame
    const safetyTimer = window.setTimeout(() => {
      setProgress(100);
      setFadingOut(true);
      fadeTimer = window.setTimeout(finish, 200);
    }, 1500);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearInterval(phraseTimer);
      window.clearTimeout(safetyTimer);
      window.clearTimeout(fadeTimer);
    };
  }, [onComplete, shouldReduceMotion]);

  return (
    <motion.div
      role="status"
      aria-live="polite"
      aria-label={`Loading ${COMPANY_LEGAL_NAME}`}
      initial={{ opacity: 1 }}
      animate={{ opacity: fadingOut ? 0 : 1 }}
      transition={{ duration: 0.34, ease: EASE_SETTLE }}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-y-auto bg-[#081226] bg-[radial-gradient(ellipse_at_top,_rgba(37,99,235,0.22),_transparent_60%)] px-6 py-6 text-white ${
        fadingOut ? 'pointer-events-none' : ''
      }`}
    >
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: fadingOut ? 0.98 : 1 }}
        transition={{ duration: 0.4, ease: EASE_SETTLE }}
        className="w-full max-w-sm text-center"
      >
        {/* Brand Logo Visual Showcase */}
        <div className="relative mx-auto flex h-28 w-28 items-center justify-center sm:h-32 sm:w-32">
          {!shouldReduceMotion && (
            <motion.div
              aria-hidden="true"
              animate={{ rotate: 360 }}
              transition={{ duration: 5, repeat: Infinity, ease: 'linear' }}
              className="absolute inset-0 rounded-3xl border-2 border-transparent border-t-[#2563EB] border-r-[#60A5FA]/50"
            />
          )}
          <motion.div
            initial={{ scale: 0.84, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.45, ease: EASE_SETTLE }}
            className="relative h-24 w-24 overflow-hidden rounded-2xl border border-[#2F81F7]/45 bg-[#0E1D3B] p-1 shadow-2xl shadow-[#2563EB]/20 sm:h-28 sm:w-28"
          >
            <BrandLogo
              className="h-full w-full rounded-xl object-cover"
              alt={`${COMPANY_LEGAL_NAME} official logo`}
            />
          </motion.div>
        </div>

        {/* Staggered Animated Brand Title */}
        <h1 className="mt-6 flex flex-wrap items-center justify-center gap-x-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
          {BRAND_WORDS.map((word, index) => (
            <motion.span
              key={word}
              initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.42,
                delay: 0.12 + index * 0.11,
                ease: EASE_SETTLE,
              }}
              className={index === BRAND_WORDS.length - 1 ? 'text-[#60A5FA]' : 'text-white'}
            >
              {word}
            </motion.span>
          ))}
        </h1>

        {/* Animated Cycling Tagline Text */}
        <div className="mt-2.5 flex h-7 items-center justify-center overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.p
              key={LOADER_PHRASES[phraseIndex]}
              initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: EASE_SETTLE }}
              className="text-sm font-medium text-[#CBD5E1]"
            >
              {LOADER_PHRASES[phraseIndex]}
            </motion.p>
          </AnimatePresence>
        </div>

        {/* Progress Bar */}
        <div className="mt-7 h-1.5 w-full overflow-hidden rounded-full bg-[#1E3A6E]">
          <div
            className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#2563EB] to-[#60A5FA] transition-transform duration-75 will-change-transform"
            style={{ transform: `scaleX(${progress / 100})` }}
          />
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-[#94A3B8]">
          <span>Preparing catalog &amp; workspace...</span>
          <span className="font-mono font-semibold text-white tabular-nums">
            {progress}%
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            setFadingOut(true);
            window.setTimeout(onComplete, 180);
          }}
          className="mt-8 inline-flex min-h-[42px] items-center justify-center rounded-xl border border-[#2F81F7]/40 bg-[#0E1D3B] px-5 py-2 text-xs font-semibold text-[#E2E8F0] transition-[transform,color,border-color] duration-150 hover:border-[#60A5FA] hover:text-white active:scale-[0.98] cursor-pointer"
        >
          Enter Website
        </button>
      </motion.div>
    </motion.div>
  );
}
