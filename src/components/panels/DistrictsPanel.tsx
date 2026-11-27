import { RotateCcw } from 'lucide-react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BUILDINGS, DISTRICTS } from '../../data/cityData';
import { useCityStore } from '../../store/useCityStore';
import { playTone } from '../../utils/sound';
import { AnimatedNumber } from '../common/AnimatedNumber';

export function DistrictsPanel() {
  const {
    selectedDistrictId,
    selectDistrict,
    selectBuilding,
    resetCamera,
    soundEnabled,
  } = useCityStore();

  const activeDistrict =
    DISTRICTS.find((d) => d.id === selectedDistrictId) ?? DISTRICTS[0];
  const districtBuildings = BUILDINGS.filter(
    (b) => b.districtId === activeDistrict.id
  );

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-3.5">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#F4F8FC]">
            City Districts
          </h2>
          <p className="mt-0.5 text-xs text-[#8795A7]">
            Simulated District Profiles · Select to focus 3D camera
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            playTone(soundEnabled, 'select');
            resetCamera();
          }}
          className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-[#121B26] px-2.5 py-1.5 text-[11px] font-medium text-[#A9EDFF] hover:border-[#57D9FF]/50 transition-colors shrink-0 cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Reset City View</span>
        </button>
      </div>

      {/* 5 District Segmented Selector */}
      <div className="grid grid-cols-5 gap-1 rounded-lg bg-[#070B12] p-1 border border-white/10">
        {DISTRICTS.map((d) => {
          const isSelected = activeDistrict.id === d.id;
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => {
                playTone(soundEnabled, 'select');
                selectDistrict(d.id);
              }}
              className={`rounded-md py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[#172331] text-[#57D9FF]'
                  : 'text-[#8795A7] hover:text-[#F4F8FC]'
              }`}
            >
              {d.code}
            </button>
          );
        })}
      </div>

      {/* Selected District Details */}
      <div>
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-display text-base font-semibold text-[#F4F8FC]">
            {activeDistrict.code}. {activeDistrict.name}
          </h3>
          <span className="text-xs font-mono-tabular text-[#42D6A0]">
            {activeDistrict.aqi} AQI
          </span>
        </div>
        <p className="text-xs text-[#57D9FF]">{activeDistrict.subtitle}</p>
        <p className="mt-2 text-xs leading-relaxed text-[#8795A7]">
          {activeDistrict.description}
        </p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-lg border border-white/10 bg-[#121B26] p-2.5">
          <span className="text-[11px] text-[#8795A7]">Energy Load</span>
          <div className="mt-0.5 text-base font-semibold text-[#57D9FF]">
            <AnimatedNumber value={activeDistrict.energyMW} decimals={1} suffix=" MW" />
          </div>
        </div>
        <div className="rounded-lg border border-white/10 bg-[#121B26] p-2.5">
          <span className="text-[11px] text-[#8795A7]">Occupancy</span>
          <div className="mt-0.5 text-base font-semibold text-[#F4F8FC]">
            <AnimatedNumber value={activeDistrict.occupancyPct} suffix="%" />
          </div>
        </div>
        <div className="rounded-lg border border-white/10 bg-[#121B26] p-2.5">
          <span className="text-[11px] text-[#8795A7]">Infra Health</span>
          <div className="mt-0.5 text-base font-semibold text-[#42D6A0]">
            <AnimatedNumber value={activeDistrict.healthPct} decimals={1} suffix="%" />
          </div>
        </div>
        <div className="rounded-lg border border-white/10 bg-[#121B26] p-2.5">
          <span className="text-[11px] text-[#8795A7]">Population</span>
          <div className="mt-0.5 text-base font-semibold text-[#F4F8FC]">
            <AnimatedNumber value={activeDistrict.population} />
          </div>
        </div>
      </div>

      {/* District Energy Profile Chart */}
      <div className="border-t border-white/10 pt-3">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-medium text-[#F4F8FC]">Demand vs Renewable (MW)</span>
          <span className="text-[11px] text-[#8795A7]">Demo Profile</span>
        </div>
        <div className="h-36 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={activeDistrict.hourlyEnergy} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
              <XAxis dataKey="hour" tick={{ fill: '#8795A7', fontSize: 10 }} axisLine={false} tickLine={false} />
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
                dataKey="demand"
                name="Demand (MW)"
                stroke="#57D9FF"
                fill="rgba(87, 217, 255, 0.16)"
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="renewable"
                name="Renewable (MW)"
                stroke="#42D6A0"
                fill="rgba(66, 214, 160, 0.14)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* District Landmarks */}
      <div className="border-t border-white/10 pt-3">
        <h4 className="text-xs font-semibold text-[#F4F8FC] mb-2">
          Key District Structures
        </h4>
        <div className="space-y-1.5">
          {districtBuildings.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => {
                playTone(soundEnabled, 'select');
                selectBuilding(b.id);
              }}
              className="flex w-full items-center justify-between rounded-lg border border-white/10 bg-[#121B26] px-3 py-2 text-left hover:border-[#57D9FF]/45 transition-colors cursor-pointer"
            >
              <span className="truncate text-xs text-[#F4F8FC]">{b.name}</span>
              <span className="font-mono-tabular text-[11px] text-[#8795A7] shrink-0">
                {b.energyMW} MW
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
