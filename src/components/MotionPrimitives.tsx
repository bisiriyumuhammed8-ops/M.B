import { motion, useScroll, useSpring } from 'motion/react';
import type { ReactNode } from 'react';

export const EASE_SETTLE: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface RevealBlockProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}

export function RevealBlock({
  children,
  className,
  delay = 0,
  y = 10,
}: RevealBlockProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.02 }}
      transition={{ duration: 0.32, delay, ease: EASE_SETTLE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface StaggerCardProps {
  children: ReactNode;
  index: number;
  className?: string;
}

export function StaggerCard({ children, index, className }: StaggerCardProps) {
  const delay = Math.min(index * 0.045, 0.15);
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.02 }}
      transition={{ duration: 0.3, delay, ease: EASE_SETTLE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function ScrollProgressRule() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="h-[2px] w-full origin-left bg-[#2563EB]"
    />
  );
}
