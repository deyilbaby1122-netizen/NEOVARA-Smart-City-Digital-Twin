import { ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import {
  ENVIRONMENT_METRICS,
  getEnergyScenarioData,
  getTrafficScenarioMetrics,
} from '../../data/cityData';
import { useCityStore } from '../../store/useCityStore';
import type { VisualizationMode } from '../../types/city';
import { playTone } from '../../utils/sound';
import { AnimatedNumber } from '../common/AnimatedNumber';

const VIZ_MODES: { id: VisualizationMode; label: string }[] = [
  { id: 'standard', label: 'City View' },
  { id: 'traffic', label: 'Traffic' },
  { id: 'energy', label: 'Energy' },
  { id: 'environment', label: 'Environment' },
  { id: 'infrastructure', label: 'Infrastructure' },
];

export function BottomDataBar() {
  const {
    visualizationMode,
    setVisualizationMode,
    trafficScenario,
    energyScenario,
    demoAlertActive,
    bottomBarOpen,
    setBottomBarOpen,
    resetCamera,
    soundEnabled,
  } = useCityStore();

  const energy = getEnergyScenarioData(energyScenario);
  const roads = getTrafficScenarioMetrics(trafficScenario, demoAlertActive);
  const avgSpeed = Math.round(
    roads.reduce((acc, r) => acc + r.currentSpeedKmh, 0) / roads.length
  );

  return (
    <div className="pointer-events-none absolute bottom-3 left-1/2 z-20 -translate-x-1/2 w-[calc(100%-24px)] max-w-[920px] flex flex-col items-center">
      {/* Collapse/Expand Handle */}
      <button
        type="button"
        onClick={() => setBottomBarOpen(!bottomBarOpen)}
        className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 rounded-md border border-white/12 bg-[#0B1421]/95 px-3 py-1 text-[11px] font-medium text-[#8795A7] hover:text-[#F4F8FC] hover:border-[#57D9FF]/40 transition-colors cursor-pointer"
      >
        {bottomBarOpen ? (
          <>
            <ChevronDown className="h-3.5 w-3.5" />
            <span>Hide Controls</span>
          </>
        ) : (
          <>
            <ChevronUp className="h-3.5 w-3.5" />
            <span>City Controls</span>
          </>
        )}
      </button>

      {bottomBarOpen && (
        <div className="pointer-events-auto flex w-full flex-wrap items-center justify-between gap-3 rounded-xl border border-white/12 bg-[#0B1421]/94 px-4 py-2.5 shadow-2xl">
          {/* Compact KPIs */}
          <div className="hidden md:flex items-center gap-5 text-xs">
            <div>
              <span className="block text-[10px] text-[#8795A7]">Grid Demand</span>
              <AnimatedNumber
                value={energy.totalConsumptionMW}
                decimals={1}
                suffix=" MW"
                className="text-xs font-semibold text-[#F4F8FC]"
              />
            </div>
            <div className="h-6 w-px bg-white/10" />
            <div>
              <span className="block text-[10px] text-[#8795A7]">Renewable</span>
              <AnimatedNumber
                value={energy.renewableSharePct}
                decimals={1}
                suffix="%"
                className="text-xs font-semibold text-[#42D6A0]"
              />
            </div>
            <div className="h-6 w-px bg-white/10" />
            <div>
              <span className="block text-[10px] text-[#8795A7]">Avg Flow</span>
              <AnimatedNumber
                value={avgSpeed}
                suffix=" km/h"
                className="text-xs font-semibold text-[#57D9FF]"
              />
            </div>
            <div className="h-6 w-px bg-white/10" />
            <div>
              <span className="block text-[10px] text-[#8795A7]">Air Quality</span>
              <span className="font-mono-tabular text-xs font-semibold text-[#42D6A0]">
                {ENVIRONMENT_METRICS.aqi} AQI
              </span>
            </div>
          </div>

          {/* Visualization Mode Segmented Bar */}
          <div className="flex flex-1 md:flex-initial items-center justify-between sm:justify-center gap-1 rounded-lg bg-[#070B12] p-1 border border-white/10 overflow-x-auto">
            {VIZ_MODES.map((mode) => {
              const active = visualizationMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => {
                    playTone(soundEnabled, 'select');
                    setVisualizationMode(mode.id);
                  }}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#172331] text-[#57D9FF]'
                      : 'text-[#8795A7] hover:text-[#F4F8FC]'
                  }`}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>

          {/* Reset Camera Button */}
          <button
            type="button"
            onClick={() => {
              playTone(soundEnabled, 'select');
              resetCamera();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#121B26] px-3 py-1.5 text-xs font-medium text-[#F4F8FC] hover:border-[#57D9FF]/50 hover:text-[#57D9FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset View</span>
          </button>
        </div>
      )}
    </div>
  );
}
