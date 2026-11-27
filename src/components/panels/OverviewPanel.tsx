import {
  DISTRICTS,
  ENVIRONMENT_METRICS,
  getEnergyScenarioData,
  getTrafficScenarioMetrics,
} from '../../data/cityData';
import { useCityStore } from '../../store/useCityStore';
import { playTone } from '../../utils/sound';
import { AnimatedNumber } from '../common/AnimatedNumber';

export function OverviewPanel() {
  const {
    energyScenario,
    trafficScenario,
    demoAlertActive,
    selectDistrict,
    soundEnabled,
  } = useCityStore();

  const energy = getEnergyScenarioData(energyScenario);
  const roads = getTrafficScenarioMetrics(trafficScenario, demoAlertActive);
  const avgTrafficActivity = Math.round(
    roads.reduce((sum, r) => sum + r.vehiclesPerHour, 0) / 100
  );
  const totalPop = DISTRICTS.reduce((sum, d) => sum + d.population, 0);
  const totalBuildings = DISTRICTS.reduce((sum, d) => sum + d.activeBuildings, 0);

  return (
    <div className="space-y-5">
      <div className="border-b border-white/10 pb-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-[#F4F8FC]">
            City Overview
          </h2>
          <span className="text-[11px] font-mono-tabular text-[#57D9FF]">
            DEMO DATA
          </span>
        </div>
        <p className="mt-1 text-xs text-[#8795A7]">
          Simulated municipal telemetry across five interconnected districts. Click any 3D tower to inspect.
        </p>
      </div>

      {/* 8 Core Urban Metrics */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg border border-white/10 bg-[#121B26] p-3">
          <span className="text-[11px] text-[#8795A7]">Total Population</span>
          <div className="mt-1 text-lg font-semibold text-[#F4F8FC]">
            <AnimatedNumber value={totalPop} />
          </div>
        </div>

        <div className="rounded-lg border border-white/10 bg-[#121B26] p-3">
          <span className="text-[11px] text-[#8795A7]">Active Buildings</span>
          <div className="mt-1 text-lg font-semibold text-[#F4F8FC]">
            <AnimatedNumber value={totalBuildings} />
          </div>
        </div>

        <div className="rounded-lg border border-white/10 bg-[#121B26] p-3">
          <span className="text-[11px] text-[#8795A7]">Energy Demand</span>
          <div className="mt-1 text-lg font-semibold text-[#57D9FF]">
            <AnimatedNumber value={energy.totalConsumptionMW} decimals={1} suffix=" MW" />
          </div>
        </div>

        <div className="rounded-lg border border-white/10 bg-[#121B26] p-3">
          <span className="text-[11px] text-[#8795A7]">Renewable Share</span>
          <div className="mt-1 text-lg font-semibold text-[#42D6A0]">
            <AnimatedNumber value={energy.renewableSharePct} decimals={1} suffix="%" />
          </div>
        </div>

        <div className="rounded-lg border border-white/10 bg-[#121B26] p-3">
          <span className="text-[11px] text-[#8795A7]">Traffic Activity</span>
          <div className="mt-1 text-lg font-semibold text-[#F4F8FC]">
            <AnimatedNumber value={avgTrafficActivity} suffix=" Index" />
          </div>
        </div>

        <div className="rounded-lg border border-white/10 bg-[#121B26] p-3">
          <span className="text-[11px] text-[#8795A7]">Air Quality</span>
          <div className="mt-1 text-lg font-semibold text-[#42D6A0]">
            {ENVIRONMENT_METRICS.aqi} AQI · {ENVIRONMENT_METRICS.aqiLabel}
          </div>
        </div>

        <div className="rounded-lg border border-white/10 bg-[#121B26] p-3">
          <span className="text-[11px] text-[#8795A7]">Infrastructure Health</span>
          <div className="mt-1 text-lg font-semibold text-[#42D6A0]">
            97.2%
          </div>
        </div>

        <div className="rounded-lg border border-white/10 bg-[#121B26] p-3">
          <span className="text-[11px] text-[#8795A7]">System Status</span>
          <div
            className={`mt-1 text-sm font-semibold ${
              demoAlertActive ? 'text-[#FF5B67]' : 'text-[#42D6A0]'
            }`}
          >
            {demoAlertActive ? 'Alert Simulation' : 'Nominal (Demo)'}
          </div>
        </div>
      </div>

      {/* Quick District Navigation */}
      <div className="border-t border-white/10 pt-4">
        <h3 className="text-xs font-semibold text-[#F4F8FC] mb-2.5">
          Explore Districts in 3D
        </h3>
        <div className="space-y-1.5">
          {DISTRICTS.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => {
                playTone(soundEnabled, 'select');
                selectDistrict(d.id);
              }}
              className="flex w-full items-center justify-between rounded-lg border border-white/10 bg-[#121B26] px-3 py-2 text-left hover:border-[#57D9FF]/45 hover:bg-[#172331] transition-colors cursor-pointer"
            >
              <div>
                <p className="text-xs font-medium text-[#F4F8FC]">
                  {d.code}. {d.name}
                </p>
                <p className="text-[11px] text-[#8795A7]">{d.subtitle}</p>
              </div>
              <span className="font-mono-tabular text-xs text-[#57D9FF]">
                {d.energyMW} MW
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
