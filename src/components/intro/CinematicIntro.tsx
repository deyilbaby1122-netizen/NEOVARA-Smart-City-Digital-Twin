import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { useCityStore } from '../../store/useCityStore';
import { NeovaraLogo } from '../brand/NeovaraLogo';

const INIT_STEPS = [
  'Initializing Spatial Digital Twin',
  'Calibrating Five Urban Districts',
  'Synchronizing Mobility & Energy Grid',
];

export function CinematicIntro() {
  const introComplete = useCityStore((s) => s.introComplete);
  const skipIntro = useCityStore((s) => s.skipIntro);
  const [stepIndex, setStepIndex] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (introComplete) return;

    const start = performance.now();
    const totalMs = 2400;
    let raf = 0;

    const update = (now: number) => {
      const elapsed = now - start;
      const pct = Math.min(100, (elapsed / totalMs) * 100);
      setProgress(pct);
      if (pct > 66) setStepIndex(2);
      else if (pct > 33) setStepIndex(1);

      if (elapsed >= totalMs) {
        skipIntro();
      } else {
        raf = requestAnimationFrame(update);
      }
    };

    raf = requestAnimationFrame(update);
    return () => cancelAnimationFrame(raf);
  }, [introComplete, skipIntro]);

  return (
    <AnimatePresence>
      {!introComplete && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#070B12]/90 px-6 text-center"
        >
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col items-center max-w-lg"
          >
            <NeovaraLogo size={54} showWordmark={false} className="mb-5" />

            <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.28em] text-[#57D9FF]">
              Welcome to Neovara City
            </p>
            <h1 className="mt-2 font-display text-4xl sm:text-5xl font-bold tracking-[0.18em] text-[#F4F8FC]">
              NEOVARA
            </h1>
            <p className="mt-3 text-base sm:text-lg text-[#A9EDFF] font-medium">
              The Intelligence Behind Tomorrow&apos;s Cities.
            </p>
            <p className="mt-1 text-xs tracking-[0.2em] uppercase text-[#8795A7]">
              Explore · Understand · Evolve
            </p>

            {/* Progress bar */}
            <div className="mt-8 w-64 sm:w-80">
              <div className="h-[2px] w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full bg-[#57D9FF] transition-[width] duration-75"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="mt-3 flex items-center justify-between text-xs text-[#8795A7]">
                <span>{INIT_STEPS[stepIndex]}</span>
                <span className="font-mono-tabular text-[#57D9FF]">
                  {Math.round(progress)}%
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={skipIntro}
              className="mt-8 rounded-lg border border-white/15 bg-[#121B26] px-5 py-2 text-xs font-medium text-[#F4F8FC] hover:border-[#57D9FF]/50 hover:text-[#57D9FF] transition-colors cursor-pointer"
            >
              Enter Platform
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
