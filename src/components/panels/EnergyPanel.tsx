import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DISTRICTS, getEnergyScenarioData } from '../../data/cityData';
import { useCityStore } from '../../store/useCityStore';
import type { EnergyScenario } from '../../types/city';
import { playTone } from '../../utils/sound';
import { AnimatedNumber } from '../common/AnimatedNumber';

const SCENARIOS: { id: EnergyScenario; label: string }[] = [
  { id: 'normal', label: 'Normal Usage' },
  { id: 'high_demand', label: 'High Demand' },
  { id: 'sustainable', label: 'Sustainable City' },
];

export function EnergyPanel() {
  const { energyScenario, setEnergyScenario, selectDistrict, soundEnabled } =
    useCityStore();
  const data = getEnergyScenarioData(energyScenario);

  return (
    <div className="space-y-5">
      <div className="border-b border-white/10 pb-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-[#F4F8FC]">
            Energy & Sustainability
          </h2>
          <span className="text-[11px] font-mono-tabular text-[#57D9FF]">
            SIMULATED
          </span>
        </div>
        <p className="mt-1 text-xs text-[#8795A7]">
          Micro-grid load balancing, solar generation, and district efficiency scenarios.
        </p>
      </div>

      {/* Scenario Switcher */}
      <div>
        <span className="block text-xs font-medium text-[#F4F8FC] mb-2">
          Grid Simulation Scenario
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          {SCENARIOS.map((s) => {
            const active = energyScenario === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  playTone(soundEnabled, 'select');
                  setEnergyScenario(s.id);
                }}
                className={`rounded-lg border px-2 py-2 text-[11px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-[#57D9FF] bg-[#172331] text-[#57D9FF]'
                    : 'border-white/10 bg-[#121B26] text-[#8795A7] hover:text-[#F4F8FC]'
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-lg border border-white/10 bg-[#121B26] p-2.5">
          <span className="text-[11px] text-[#8795A7]">Total Consumption</span>
          <div className="mt-0.5 text-base font-semibold text-[#F4F8FC]">
            <AnimatedNumber value={data.totalConsumptionMW} decimals={1} suffix=" MW" />
          </div>
        </div>
        <div className="rounded-lg border border-white/10 bg-[#121B26] p-2.5">
          <span className="text-[11px] text-[#8795A7]">Renewable Output</span>
          <div className="mt-0.5 text-base font-semibold text-[#42D6A0]">
            <AnimatedNumber value={data.renewableProductionMW} decimals={1} suffix=" MW" />
          </div>
        </div>
        <div className="rounded-lg border border-white/10 bg-[#121B26] p-2.5">
          <span className="text-[11px] text-[#8795A7]">Solar Array Output</span>
          <div className="mt-0.5 text-base font-semibold text-[#57D9FF]">
            <AnimatedNumber value={data.solarProductionMW} decimals={1} suffix=" MW" />
          </div>
        </div>
        <div className="rounded-lg border border-white/10 bg-[#121B26] p-2.5">
          <span className="text-[11px] text-[#8795A7]">Carbon Intensity</span>
          <div className="mt-0.5 text-base font-semibold text-[#F4F8FC]">
            <AnimatedNumber value={data.carbonIntensityG} suffix=" g/kWh" />
          </div>
        </div>
      </div>

      {/* Daily Consumption vs Renewable Chart */}
      <div className="border-t border-white/10 pt-3">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-medium text-[#F4F8FC]">Daily Load vs Renewable</span>
          <span className="font-mono-tabular text-[#42D6A0]">
            {data.efficiencyPct}% Eff.
          </span>
        </div>
        <div className="h-36 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.dailySeries} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
              <XAxis dataKey="time" tick={{ fill: '#8795A7', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#8795A7', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0B1421',
                  borderColor: 'rgba(87, 217, 255, 0.25)',
                  borderRadius: '8px',
                  fontSize: '12px',
                  color: '#F4F8FC',
                }}
              />
              <Area
                type="monotone"
                dataKey="consumption"
                name="Consumption (MW)"
                stroke="#FFB454"
                fill="rgba(255, 180, 84, 0.14)"
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="renewable"
                name="Renewable (MW)"
                stroke="#42D6A0"
                fill="rgba(66, 214, 160, 0.16)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Weekly Renewable vs Non-Renewable */}
      <div className="border-t border-white/10 pt-3">
        <p className="text-xs font-medium text-[#F4F8FC] mb-2">
          Weekly Energy Mix (% Share)
        </p>
        <div className="h-32 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.weeklySeries} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
              <XAxis dataKey="day" tick={{ fill: '#8795A7', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#8795A7', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0B1421',
                  borderColor: 'rgba(87, 217, 255, 0.25)',
                  borderRadius: '8px',
                  fontSize: '12px',
                  color: '#F4F8FC',
                }}
              />
              <Bar dataKey="renewable" stackId="mix" name="Renewable %" fill="#42D6A0" radius={[0, 0, 0, 0]} />
              <Bar dataKey="nonRenewable" stackId="mix" name="Grid Reserve %" fill="#2A3B4E" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* District Energy Breakdown */}
      <div className="border-t border-white/10 pt-3">
        <p className="text-xs font-medium text-[#F4F8FC] mb-2">District Energy Comparison</p>
        <div className="space-y-1.5">
          {DISTRICTS.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => {
                playTone(soundEnabled, 'select');
                selectDistrict(d.id);
              }}
              className="flex w-full items-center justify-between rounded-lg border border-white/10 bg-[#121B26] px-3 py-1.5 text-left hover:border-[#57D9FF]/45 transition-colors cursor-pointer"
            >
              <span className="text-xs text-[#F4F8FC]">{d.name}</span>
              <span className="font-mono-tabular text-xs text-[#42D6A0]">
                {d.energyMW} MW · {d.renewableSharePct}% Clean
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
