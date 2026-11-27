import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect } from 'react';
import { PRESENTATION_SCENES } from '../../data/cityData';
import { useCityStore } from '../../store/useCityStore';
import { playTone } from '../../utils/sound';
import { NeovaraLogo } from '../brand/NeovaraLogo';

export function PresentationOverlay() {
  const {
    presentationMode,
    presentationSceneIndex,
    nextPresentationScene,
    prevPresentationScene,
    setPresentationScene,
    exitPresentationMode,
    soundEnabled,
  } = useCityStore();

  useEffect(() => {
    if (!presentationMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        playTone(soundEnabled, 'step');
        nextPresentationScene();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        playTone(soundEnabled, 'step');
        prevPresentationScene();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        exitPresentationMode();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    presentationMode,
    nextPresentationScene,
    prevPresentationScene,
    exitPresentationMode,
    soundEnabled,
  ]);

  if (!presentationMode) return null;

  const scene =
    PRESENTATION_SCENES[presentationSceneIndex] ?? PRESENTATION_SCENES[0];
  const isFirst = presentationSceneIndex === 0;
  const isLast = presentationSceneIndex === PRESENTATION_SCENES.length - 1;

  return (
    <div className="pointer-events-none fixed inset-0 z-40 flex flex-col justify-between p-6 sm:p-10">
      {/* Subtle Top Scrim & Bar */}
      <div className="flex items-start justify-between gap-4">
        <div className="pointer-events-auto rounded-xl border border-white/12 bg-[#070B12]/90 px-4 py-2.5">
          <NeovaraLogo size={26} />
        </div>

        <div className="pointer-events-auto flex items-center gap-3">
          <span className="hidden sm:inline text-xs font-mono-tabular text-[#A9EDFF] bg-[#070B12]/90 border border-white/12 rounded-lg px-3 py-2">
            {scene.code} of 0{PRESENTATION_SCENES.length} · Simulated Demo
          </span>
          <button
            type="button"
            onClick={exitPresentationMode}
            className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#070B12]/92 px-4 py-2 text-xs font-semibold text-[#F4F8FC] hover:border-[#57D9FF]/60 hover:text-[#57D9FF] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
            <span>Exit Presentation</span>
          </button>
        </div>
      </div>

      {/* Bottom Cinematic Storytelling Band */}
      <div className="flex flex-col gap-5">
        <AnimatePresence mode="wait">
          <motion.div
            key={scene.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto grid grid-cols-1 lg:grid-cols-12 items-end gap-6 rounded-2xl border border-[#57D9FF]/22 bg-[#070B12]/92 p-6 sm:p-8 shadow-2xl"
          >
            {/* Narrative Copy */}
            <div className="lg:col-span-7 space-y-2.5">
              <p className="text-xs sm:text-sm font-mono-tabular tracking-wider text-[#57D9FF]">
                {scene.code} · {scene.subtitle}
              </p>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#F4F8FC] tracking-tight text-balance">
                {scene.title}
              </h1>
              <p className="max-w-2xl text-sm sm:text-base leading-relaxed text-[#A9EDFF]/85">
                {scene.description}
              </p>
              {scene.closingStatement && (
                <p className="pt-2 font-display text-lg sm:text-2xl font-semibold text-[#57D9FF]">
                  &ldquo;{scene.closingStatement}&rdquo;
                </p>
              )}
            </div>

            {/* Large High-Contrast Projector Metrics */}
            <div className="lg:col-span-5 grid grid-cols-3 gap-3 sm:gap-4 border-t lg:border-t-0 lg:border-l border-white/10 pt-4 lg:pt-0 lg:pl-6">
              {scene.metrics.map((m) => (
                <div key={m.label}>
                  <span className="block text-[11px] sm:text-xs text-[#8795A7]">
                    {m.label}
                  </span>
                  <span className="mt-1 block font-mono-tabular text-xl sm:text-2xl lg:text-3xl font-bold text-[#F4F8FC]">
                    {m.value}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Controls & Progress Indicator */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/12 bg-[#070B12]/92 px-4 py-3">
          {/* Progress Steps */}
          <div className="flex items-center gap-2">
            {PRESENTATION_SCENES.map((s, idx) => {
              const active = idx === presentationSceneIndex;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    playTone(soundEnabled, 'step');
                    setPresentationScene(idx);
                  }}
                  aria-label={`Go to ${s.code}: ${s.title}`}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    active
                      ? 'w-10 bg-[#57D9FF]'
                      : 'w-4 bg-white/20 hover:bg-white/40'
                  }`}
                />
              );
            })}
          </div>

          {/* Prev / Next Navigation */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                playTone(soundEnabled, 'step');
                prevPresentationScene();
              }}
              disabled={isFirst}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#121B26] px-4 py-2 text-xs sm:text-sm font-medium text-[#F4F8FC] hover:border-[#57D9FF]/50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Previous Scene</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playTone(soundEnabled, 'step');
                if (isLast) {
                  exitPresentationMode();
                } else {
                  nextPresentationScene();
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#57D9FF] px-4 py-2 text-xs sm:text-sm font-semibold text-[#070B12] hover:bg-[#A9EDFF] transition-colors cursor-pointer"
            >
              <span>{isLast ? 'Finish Presentation' : 'Next Scene'}</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
