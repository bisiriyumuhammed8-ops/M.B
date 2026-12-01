import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { BRAND_NAME } from '../data/workstationData';
import { EASE_SETTLE } from './MotionPrimitives';

interface PageLoaderProps {
  onComplete: () => void;
}

export function PageLoader({ onComplete }: PageLoaderProps) {
  const [progress, setProgress] = useState(0);
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setProgress(100);
      setFadingOut(true);
      const quickTimer = window.setTimeout(onComplete, 180);
      return () => window.clearTimeout(quickTimer);
    }

    const startTime = performance.now();
    const duration = 1400;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const ratio = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - ratio, 3);
      setProgress(Math.round(eased * 100));

      if (ratio < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setFadingOut(true);
        window.setTimeout(onComplete, 320);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [onComplete]);

  return (
    <motion.div
      role="status"
      aria-live="polite"
      aria-label={`Loading ${BRAND_NAME}`}
      initial={{ opacity: 1 }}
      animate={{ opacity: fadingOut ? 0 : 1 }}
      transition={{ duration: 0.3, ease: EASE_SETTLE }}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#081226] px-6 text-white ${
        fadingOut ? 'pointer-events-none' : ''
      }`}
    >
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: fadingOut ? 0.98 : 1 }}
        transition={{ duration: 0.36, ease: EASE_SETTLE }}
        className="w-full max-w-xs text-center"
      >
        <motion.div
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.4, ease: EASE_SETTLE }}
          className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#2563EB]/40 bg-[#0E1D3B] shadow-lg shadow-[#2563EB]/10"
        >
          <span className="font-mono text-lg font-bold tracking-tight text-[#60A5FA]">
            MM
          </span>
        </motion.div>

        <h1 className="mt-5 text-2xl font-bold tracking-tight text-white">
          {BRAND_NAME}
        </h1>
        <p className="mt-1.5 text-sm text-[#CBD5E1]">
          Computer Engineering, Laptops &amp; Training
        </p>

        <div className="mt-7 h-1.5 w-full overflow-hidden rounded-full bg-[#1E3A6E]">
          <div
            className="h-full rounded-full bg-[#2563EB] transition-[width] duration-75"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-[#94A3B8]">
          <span>Loading workspace...</span>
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
          className="mt-8 inline-flex min-h-[40px] items-center justify-center rounded-lg border border-[#1E3A6E] bg-[#0E1D3B] px-4 py-1.5 text-xs font-medium text-[#CBD5E1] transition-[transform,color,border-color] duration-150 hover:border-[#2563EB] hover:text-white active:scale-[0.98] cursor-pointer"
        >
          Enter Website
        </button>
      </motion.div>
    </motion.div>
  );
}
