import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getTrafficScenarioMetrics } from '../../data/cityData';
import { useCityStore } from '../../store/useCityStore';
import type { TrafficScenario } from '../../types/city';
import { playTone } from '../../utils/sound';
import { AnimatedNumber } from '../common/AnimatedNumber';

const SCENARIOS: { id: TrafficScenario; label: string }[] = [
  { id: 'freeflow', label: 'Free Flow' },
  { id: 'moderate', label: 'Balanced' },
  { id: 'peak', label: 'Peak Hour' },
  { id: 'incident', label: 'Incident' },
];

export function TrafficPanel() {
  const {
    trafficScenario,
    setTrafficScenario,
    selectedRoadId,
    selectRoad,
    demoAlertActive,
    soundEnabled,
  } = useCityStore();

  const roads = getTrafficScenarioMetrics(trafficScenario, demoAlertActive);
  const selectedRoad = roads.find((r) => r.id === selectedRoadId) ?? roads[0];
  const avgSpeed = Math.round(
    roads.reduce((acc, r) => acc + r.currentSpeedKmh, 0) / roads.length
  );
  const totalVehicles = roads.reduce((acc, r) => acc + r.vehiclesPerHour, 0);

  const chartData = roads.map((r) => ({
    name: r.name.split(' ').slice(0, 2).join(' '),
    speed: r.currentSpeedKmh,
    congestion: r.congestion,
  }));

  return (
    <div className="space-y-5">
      <div className="border-b border-white/10 pb-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-[#F4F8FC]">
            Traffic Intelligence
          </h2>
          <span className="text-[11px] font-mono-tabular text-[#57D9FF]">
            SIMULATED
          </span>
        </div>
        <p className="mt-1 text-xs text-[#8795A7]">
          Real-time simulated corridor velocity & 3D congestion visualization.
        </p>
      </div>

      {/* Simulation Scenario Controls */}
      <div>
        <span className="block text-xs font-medium text-[#F4F8FC] mb-2">
          Traffic Simulation Scenario
        </span>
        <div className="grid grid-cols-2 gap-1.5">
          {SCENARIOS.map((sc) => {
            const active = trafficScenario === sc.id;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => {
                  playTone(soundEnabled, 'select');
                  setTrafficScenario(sc.id);
                }}
                className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-[#57D9FF] bg-[#172331] text-[#57D9FF]'
                    : 'border-white/10 bg-[#121B26] text-[#8795A7] hover:text-[#F4F8FC]'
                }`}
              >
                {sc.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg border border-white/10 bg-[#121B26] p-3">
          <span className="text-[11px] text-[#8795A7]">Avg Corridor Speed</span>
          <div className="mt-1 text-lg font-semibold text-[#57D9FF]">
            <AnimatedNumber value={avgSpeed} suffix=" km/h" />
          </div>
        </div>
        <div className="rounded-lg border border-white/10 bg-[#121B26] p-3">
          <span className="text-[11px] text-[#8795A7]">Simulated Flow</span>
          <div className="mt-1 text-lg font-semibold text-[#F4F8FC]">
            <AnimatedNumber value={totalVehicles} suffix=" /hr" />
          </div>
        </div>
      </div>

      {/* Road Segment Selector */}
      <div className="border-t border-white/10 pt-3">
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="font-medium text-[#F4F8FC]">Selectable Road Segments</span>
          <span className="text-[11px] text-[#8795A7]">
            Clear / Moderate / Heavy
          </span>
        </div>
        <div className="space-y-1.5">
          {roads.map((road) => {
            const isSel = selectedRoad.id === road.id;
            const statusText =
              road.congestion === 'clear'
                ? 'Clear'
                : road.congestion === 'moderate'
                ? 'Moderate'
                : 'Heavy';
            const statusColor =
              road.congestion === 'clear'
                ? 'text-[#42D6A0]'
                : road.congestion === 'moderate'
                ? 'text-[#FFB454]'
                : 'text-[#FF5B67]';

            return (
              <button
                key={road.id}
                type="button"
                onClick={() => {
                  playTone(soundEnabled, 'select');
                  selectRoad(road.id);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                  isSel
                    ? 'border-[#57D9FF]/60 bg-[#172331]'
                    : 'border-white/10 bg-[#121B26] hover:border-white/25'
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-[#F4F8FC]">
                    {road.name}
                  </p>
                  <p className="text-[11px] text-[#8795A7]">
                    {road.currentSpeedKmh} km/h · {road.vehiclesPerHour} veh/hr
                  </p>
                </div>
                <span className={`text-xs font-semibold shrink-0 ${statusColor}`}>
                  {statusText}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Corridor Speed Chart */}
      <div className="border-t border-white/10 pt-3">
        <p className="text-xs font-medium text-[#F4F8FC] mb-2">
          Corridor Velocity Comparison (km/h)
        </p>
        <div className="h-36 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
              <XAxis dataKey="name" tick={{ fill: '#8795A7', fontSize: 9 }} axisLine={false} tickLine={false} />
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
              <Bar dataKey="speed" name="Speed (km/h)" radius={[4, 4, 0, 0]}>
                {chartData.map((entry, idx) => (
                  <Cell
                    key={`cell-${idx}`}
                    fill={
                      entry.congestion === 'clear'
                        ? '#42D6A0'
                        : entry.congestion === 'moderate'
                        ? '#FFB454'
                        : '#FF5B67'
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
