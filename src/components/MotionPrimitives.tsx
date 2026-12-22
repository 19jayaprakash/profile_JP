import React, { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
} from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { Code2 } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

gsap.registerPlugin(ScrollTrigger);

const EXPO_EASE = [0.16, 1, 0.3, 1] as const;

type CursorMode = 'default' | 'pointer' | 'project';

interface CursorContextValue {
  mode: CursorMode;
  setMode: React.Dispatch<React.SetStateAction<CursorMode>>;
}

const CursorContext = createContext<CursorContextValue>({
  mode: 'default',
  setMode: () => {},
});

export function CursorProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<CursorMode>('default');
  return (
    <CursorContext.Provider value={{ mode, setMode }}>
      {children}
    </CursorContext.Provider>
  );
}

export function useBallCursor() {
  return useContext(CursorContext);
}

export function GlobalBallCursor() {
  const { mode, setMode } = useBallCursor();
  const { t } = useLanguage();
  const prefersReduced = useReducedMotion();
  const [finePointer, setFinePointer] = useState(false);
  const [hasMoved, setHasMoved] = useState(false);

  const rawX = useMotionValue(-100);
  const rawY = useMotionValue(-100);
  const x = useSpring(rawX, { stiffness: 420, damping: 30, mass: 0.38 });
  const y = useSpring(rawY, { stiffness: 420, damping: 30, mass: 0.38 });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(pointer: fine)');
    const enabled = mq.matches && !prefersReduced;
    setFinePointer(enabled);
    if (!enabled) return;

    document.documentElement.classList.add('has-ball-cursor');

    const onMove = (e: PointerEvent) => {
      setHasMoved(true);
      rawX.set(e.clientX);
      rawY.set(e.clientY);

      const target = e.target as HTMLElement | null;
      if (target) {
        const interactive = target.closest('a, button, input, textarea, select, [role="button"]');
        setMode((prev) => {
          if (prev === 'project') return prev;
          return interactive ? 'pointer' : 'default';
        });
      }
    };

    const onLeave = () => setHasMoved(false);

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);

    return () => {
      document.documentElement.classList.remove('has-ball-cursor');
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [prefersReduced, rawX, rawY, setMode]);

  if (prefersReduced || !finePointer || !hasMoved) return null;

  const isProject = mode === 'project';
  const isPointer = mode === 'pointer';

  return (
    <motion.div
      aria-hidden="true"
      style={{ x, y, translateX: '-50%', translateY: '-50%' }}
      animate={{
        width: isProject ? 94 : isPointer ? 34 : 22,
        height: isProject ? 94 : isPointer ? 34 : 22,
      }}
      transition={{ type: 'spring', stiffness: 380, damping: 28 }}
      className={`fixed top-0 left-0 z-[90] pointer-events-none rounded-full flex items-center justify-center select-none ${
        isProject
          ? 'bg-white text-neutral-950 border border-neutral-200 shadow-2xl'
          : 'bg-white mix-blend-difference'
      }`}
    >
      <AnimatePresence>
        {isProject && (
          <motion.span
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.6 }}
            transition={{ duration: 0.16 }}
            className="font-mono text-[10px] leading-[1.25] tracking-wider uppercase text-center whitespace-pre-line font-medium"
          >
            {`${t.home.viewLabel}\n${t.home.projectLabel}`}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export function SmoothScrollController({ routeKey }: { routeKey: string }) {
  const prefersReduced = useReducedMotion();
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (prefersReduced) return;

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.4,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };
    rafId = window.requestAnimationFrame(raf);

    return () => {
      window.cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [prefersReduced]);

  useEffect(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo({ top: 0 });
    }
    const timer = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 120);
    return () => window.clearTimeout(timer);
  }, [routeKey]);

  return null;
}

export function PageTransition({
  children,
  routeKey,
}: {
  children: ReactNode;
  routeKey: string;
}) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      key={routeKey}
      initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 18, scale: 0.992 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={prefersReduced ? { opacity: 1 } : { opacity: 0, y: -12, scale: 0.995 }}
      transition={{ duration: prefersReduced ? 0.01 : 0.36, ease: EXPO_EASE }}
      className="w-full"
    >
      {children}
    </motion.div>
  );
}

export function RevealBlock({
  children,
  delay = 0,
  direction = 'up',
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  direction?: 'up' | 'left' | 'right' | 'scale';
  className?: string;
}) {
  const prefersReduced = useReducedMotion();

  const initialVariant =
    direction === 'left'
      ? { opacity: 0, x: -24 }
      : direction === 'right'
        ? { opacity: 0, x: 24 }
        : direction === 'scale'
          ? { opacity: 0, scale: 0.95, y: 14 }
          : { opacity: 0, y: 22 };

  return (
    <motion.div
      initial={prefersReduced ? { opacity: 1 } : initialVariant}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{
        duration: prefersReduced ? 0.01 : 0.52,
        delay: prefersReduced ? 0 : delay,
        ease: EXPO_EASE,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function SectionHeader({
  index,
  eyebrow,
  title,
  description,
  icon,
  action,
}: {
  index: string;
  eyebrow: string;
  title: string;
  description?: string;
  icon: ReactNode;
  action?: ReactNode;
}) {
  const prefersReduced = useReducedMotion();

  return (
    <RevealBlock>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2.5 text-xs font-mono text-blue-600 dark:text-blue-400 mb-2.5">
            <motion.span
              animate={prefersReduced ? undefined : { rotate: [0, 8, -8, 0] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
              className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-gradient-to-br from-blue-600/15 to-cyan-500/15 border border-blue-500/25 text-blue-600 dark:text-blue-400"
            >
              {icon}
            </motion.span>
            <span>{index}.</span>
            <span>{eyebrow}</span>
          </div>
          <h2
            style={{ textWrap: 'balance' }}
            className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50"
          >
            {title}
          </h2>
          {description && (
            <p className="mt-2.5 text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
              {description}
            </p>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    </RevealBlock>
  );
}

export function AnimatedIconBadge({
  icon,
  gradient = 'from-blue-600 via-indigo-600 to-cyan-500',
  floatDelay = 0,
}: {
  icon: ReactNode;
  gradient?: string;
  floatDelay?: number;
}) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      animate={prefersReduced ? undefined : { y: [0, -3, 0] }}
      transition={{
        duration: 3.2,
        repeat: Infinity,
        delay: floatDelay,
        ease: 'easeInOut',
      }}
      whileHover={prefersReduced ? undefined : { scale: 1.08, rotate: 4 }}
      className={`w-11 h-11 rounded-xl bg-gradient-to-br ${gradient} text-white inline-flex items-center justify-center shadow-sm shadow-blue-600/20 shrink-0`}
    >
      {icon}
    </motion.div>
  );
}

export function AnimatedCounter({
  target,
  prefix = '',
  suffix = '',
  decimals = 0,
}: {
  target: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState(prefersReduced ? target.toFixed(decimals) : '0');

  useEffect(() => {
    if (!inView) return;
    if (prefersReduced) {
      setDisplay(target.toFixed(decimals));
      return;
    }

    const state = { val: 0 };
    const tween = gsap.to(state, {
      val: target,
      duration: 1.25,
      ease: 'power3.out',
      onUpdate: () => {
        setDisplay(state.val.toFixed(decimals));
      },
    });

    return () => {
      tween.kill();
    };
  }, [inView, target, decimals, prefersReduced]);

  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {display}
      {suffix}
    </span>
  );
}

export function TopScrollProgressBar() {
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  });

  if (prefersReduced) return null;

  return (
    <motion.div
      style={{ scaleX }}
      className="fixed top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-blue-600 via-indigo-500 to-cyan-400 origin-left z-50 pointer-events-none"
    />
  );
}

export function MarqueeRibbon({ items }: { items: string[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const tweenRef = useRef<gsap.core.Tween | null>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !trackRef.current) return;

    const ctx = gsap.context(() => {
      tweenRef.current = gsap.to(trackRef.current, {
        xPercent: -50,
        duration: 28,
        ease: 'none',
        repeat: -1,
      });
    }, trackRef);

    return () => {
      ctx.revert();
    };
  }, [items]);

  const combined = [...items, ...items];

  return (
    <div
      className="w-full overflow-hidden border-y border-zinc-200/80 dark:border-zinc-800/80 bg-white/80 dark:bg-zinc-900/75 py-3.5 select-none"
      onMouseEnter={() => tweenRef.current?.timeScale(0.25)}
      onMouseLeave={() => tweenRef.current?.timeScale(1)}
    >
      <div ref={trackRef} className="flex w-max items-center gap-8 whitespace-nowrap will-change-transform">
        {combined.map((label, idx) => (
          <div key={`${label}-${idx}`} className="flex items-center gap-8">
            <span className="text-xs font-mono tracking-wide text-zinc-700 dark:text-zinc-300">
              {label}
            </span>
            <span aria-hidden="true" className="text-blue-500/60 text-xs">
              /
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SafeImage({
  src,
  alt,
  titleFallback,
  className = '',
}: {
  src?: string;
  alt: string;
  titleFallback: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-zinc-800 dark:to-zinc-900 p-6 text-center ${className}`}
      >
        <Code2 className="w-7 h-7 text-blue-500 dark:text-blue-400 mb-2" />
        <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300 max-w-xs">
          {titleFallback}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
