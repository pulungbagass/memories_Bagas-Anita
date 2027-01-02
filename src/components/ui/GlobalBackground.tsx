import React, { useEffect, useState, useCallback, useRef } from 'react';

interface ClickRipple {
  id: number;
  x: number;
  y: number;
}

/**
 * Single shared dynamic dark ambient background mounted once at the root of App.tsx.
 * Features:
 * - Soft dark midnight/obsidian gradient base with muted indigo, plum, rose-charcoal & slate orbs
 * - Ultra-slow barely-perceptible organic breathing drift (36s–54s loops)
 * - Interactive fluid click ripple + subtle ambient glow drift toward click coordinates
 * - GPU-accelerated (transform/opacity only) and respects prefers-reduced-motion
 */
export const GlobalBackground: React.FC = () => {
  const [driftTarget, setDriftTarget] = useState<{ x: number; y: number }>({ x: 50, y: 45 });
  const [ripples, setRipples] = useState<ClickRipple[]>([]);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);
  const rippleIdRef = useRef(0);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);

    const handleChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    if (mq.addEventListener) {
      mq.addEventListener('change', handleChange);
      return () => mq.removeEventListener('change', handleChange);
    }
    return undefined;
  }, []);

  const handleGlobalClick = useCallback(
    (e: MouseEvent) => {
      if (reducedMotion) return;
      const vw = window.innerWidth || 1;
      const vh = window.innerHeight || 1;

      // Subtle drift shift toward click (clamped around center so mood stays calm)
      const pctX = Math.max(15, Math.min(85, (e.clientX / vw) * 100));
      const pctY = Math.max(15, Math.min(85, (e.clientY / vh) * 100));
      setDriftTarget({ x: pctX, y: pctY });

      // Spawn a lightweight expanding ambient ripple
      const id = ++rippleIdRef.current;
      setRipples((prev) => [...prev.slice(-3), { id, x: e.clientX, y: e.clientY }]);

      const timer = window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
        timersRef.current = timersRef.current.filter((t) => t !== timer);
      }, 1500);
      timersRef.current.push(timer);
    },
    [reducedMotion]
  );

  useEffect(() => {
    window.addEventListener('click', handleGlobalClick, { passive: true });
    return () => {
      window.removeEventListener('click', handleGlobalClick);
      timersRef.current.forEach((t) => window.clearTimeout(t));
      timersRef.current = [];
    };
  }, [handleGlobalClick]);

  // Translate offset for interactive drift layer (-10vw..+10vw, -8vh..+8vh)
  const shiftX = (driftTarget.x - 50) * 0.28;
  const shiftY = (driftTarget.y - 50) * 0.24;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none"
      style={{
        background:
          'radial-gradient(ellipse 110% 80% at 50% 0%, #121124 0%, #090914 48%, #06060c 100%)',
      }}
    >
      {/* Ultra-slow ambient orb layer */}
      <div className="absolute inset-0">
        {/* Orb 1: Muted Indigo (top-left) */}
        <div
          className="ambient-orb ambient-orb-1"
          style={{
            background:
              'radial-gradient(circle, rgba(79, 70, 148, 0.26) 0%, rgba(55, 48, 108, 0.1) 45%, transparent 72%)',
          }}
        />

        {/* Orb 2: Soft Deep Plum (top-right / mid) */}
        <div
          className="ambient-orb ambient-orb-2"
          style={{
            background:
              'radial-gradient(circle, rgba(118, 62, 112, 0.22) 0%, rgba(78, 40, 82, 0.08) 48%, transparent 74%)',
          }}
        />

        {/* Orb 3: Rose-Charcoal (lower-left) */}
        <div
          className="ambient-orb ambient-orb-3"
          style={{
            background:
              'radial-gradient(circle, rgba(132, 68, 86, 0.19) 0%, rgba(82, 42, 58, 0.07) 48%, transparent 74%)',
          }}
        />

        {/* Orb 4: Muted Slate Glow (bottom-right) */}
        <div
          className="ambient-orb ambient-orb-4"
          style={{
            background:
              'radial-gradient(circle, rgba(64, 82, 118, 0.22) 0%, rgba(40, 52, 78, 0.08) 50%, transparent 74%)',
          }}
        />
      </div>

      {/* Subtle Interactive Drift Spotlight responding gently to click coordinates */}
      <div
        className="absolute inset-0 will-change-transform"
        style={{
          transform: `translate3d(${shiftX}vw, ${shiftY}vh, 0)`,
          transition: reducedMotion ? 'none' : 'transform 2.4s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[62vmax] h-[62vmax] rounded-full opacity-80"
          style={{
            background:
              'radial-gradient(circle, rgba(168, 118, 158, 0.11) 0%, rgba(88, 76, 134, 0.06) 38%, transparent 68%)',
          }}
        />
      </div>

      {/* Subtle Fluid Click Ripples */}
      {!reducedMotion &&
        ripples.map((ripple) => (
          <span
            key={ripple.id}
            className="ambient-click-ripple"
            style={{
              left: ripple.x,
              top: ripple.y,
            }}
          />
        ))}

      {/* Ultra-fine matte vignette to keep depth calm and text razor-sharp */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, transparent 35%, rgba(4, 4, 10, 0.55) 100%)',
        }}
      />
    </div>
  );
};
