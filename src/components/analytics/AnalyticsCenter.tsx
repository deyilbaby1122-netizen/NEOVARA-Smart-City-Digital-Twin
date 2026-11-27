import { ArrowLeft } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  DISTRICTS,
  INFRASTRUCTURE_CATEGORIES,
  getAnalyticsDataset,
} from '../../data/cityData';
import { useCityStore } from '../../store/useCityStore';
import type { TimeFilter } from '../../types/city';
import { playTone } from '../../utils/sound';

const TIME_FILTERS: { id: TimeFilter; label: string }[] = [
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
];

const TOOLTIP_STYLE = {
  backgroundColor: '#0B1421',
  borderColor: 'rgba(87, 217, 255, 0.25)',
  borderRadius: '8px',
  fontSize: '12px',
  color: '#F4F8FC',
};

export function AnalyticsCenter() {
  const { timeFilter, setTimeFilter, setActiveSection, soundEnabled } =
    useCityStore();

  const dataset = getAnalyticsDataset(timeFilter);

  const districtComparison = DISTRICTS.map((d) => ({
    name: d.name.replace(' District', ''),
    energyMW: d.energyMW,
    renewablePct: d.renewableSharePct,
    healthPct: d.healthPct,
  }));

  return (
    <div className="relative z-20 flex-1 overflow-y-auto bg-[#070B12] bg-urban-grid p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-6xl space-y-6 pb-12">
        {/* Header Row */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <p className="text-xs font-mono-tabular text-[#57D9FF]">
              NEOVARA ANALYTICS CENTER · {dataset.periodLabel}
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#F4F8FC]">
              Urban Performance & Systems Intelligence
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Time Filter Segmented Control */}
            <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#0B1421] p-1">
              {TIME_FILTERS.map((tf) => {
                const active = timeFilter === tf.id;
                return (
                  <button
                    key={tf.id}
                    type="button"
                    onClick={() => {
                      playTone(soundEnabled, 'select');
                      setTimeFilter(tf.id);
                    }}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#172331] text-[#57D9FF]'
                        : 'text-[#8795A7] hover:text-[#F4F8FC]'
                    }`}
                  >
                    {tf.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                playTone(soundEnabled, 'select');
                setActiveSection('overview');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#121B26] px-3.5 py-2 text-xs font-medium text-[#F4F8FC] hover:border-[#57D9FF]/50 hover:text-[#57D9FF] transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Return to 3D City</span>
            </button>
          </div>
        </div>

        {/* Chart Grid Row 1 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Population & Transit Load */}
          <section className="rounded-xl border border-white/10 bg-[#0B1421] p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-semibold text-[#F4F8FC]">
                  Population & Transit Activity
                </h2>
                <p className="text-xs text-[#8795A7]">
                  Active urban population (thousands) vs transit load index
                </p>
              </div>
              <span className="text-[11px] font-mono-tabular text-[#8795A7]">
                DEMO DATA
              </span>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dataset.populationTrend} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: '#8795A7', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#8795A7', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                  <Area
                    type="monotone"
                    dataKey="activePop"
                    name="Active Population (k)"
                    stroke="#57D9FF"
                    fill="rgba(87, 217, 255, 0.16)"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="transitLoad"
                    name="Transit Load (%)"
                    stroke="#42D6A0"
                    fill="rgba(66, 214, 160, 0.14)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Energy Consumption vs Traffic Flow */}
          <section className="rounded-xl border border-white/10 bg-[#0B1421] p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-semibold text-[#F4F8FC]">
                  Energy Demand & Traffic Flow
                </h2>
                <p className="text-xs text-[#8795A7]">
                  Grid consumption (MW) correlated with arterial traffic index
                </p>
              </div>
              <span className="text-[11px] font-mono-tabular text-[#8795A7]">
                DEMO DATA
              </span>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={dataset.energyVsTraffic} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: '#8795A7', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#8795A7', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                  <Line
                    type="monotone"
                    dataKey="energyMW"
                    name="Energy Load (MW)"
                    stroke="#FFB454"
                    strokeWidth={2.2}
                    dot={{ r: 3, fill: '#FFB454' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="trafficFlow"
                    name="Traffic Index"
                    stroke="#57D9FF"
                    strokeWidth={2.2}
                    dot={{ r: 3, fill: '#57D9FF' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>

        {/* Chart Grid Row 2 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Environmental Statistics */}
          <section className="rounded-xl border border-white/10 bg-[#0B1421] p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-semibold text-[#F4F8FC]">
                  Environmental & Clean Energy Trend
                </h2>
                <p className="text-xs text-[#8795A7]">
                  Air Quality Index (AQI) alongside renewable energy share (%)
                </p>
              </div>
              <span className="text-[11px] font-mono-tabular text-[#8795A7]">
                DEMO DATA
              </span>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dataset.environmentSeries} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: '#8795A7', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#8795A7', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                  <Bar dataKey="renewablePct" name="Renewable Share (%)" fill="#42D6A0" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="aqi" name="Air Quality Index" fill="#57D9FF" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* District Comparison */}
          <section className="rounded-xl border border-white/10 bg-[#0B1421] p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-semibold text-[#F4F8FC]">
                  Five-District Resource Comparison
                </h2>
                <p className="text-xs text-[#8795A7]">
                  Energy demand (MW) vs renewable share (%) by district
                </p>
              </div>
              <span className="text-[11px] font-mono-tabular text-[#8795A7]">
                DEMO DATA
              </span>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={districtComparison} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: '#8795A7', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#8795A7', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                  <Bar dataKey="energyMW" name="Energy Demand (MW)" fill="#57D9FF" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="renewablePct" name="Renewable Share (%)" fill="#42D6A0" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>

        {/* Infrastructure Performance Table */}
        <section className="rounded-xl border border-white/10 bg-[#0B1421] p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-[#F4F8FC]">
                Infrastructure Performance Summary
              </h2>
              <p className="text-xs text-[#8795A7]">
                Simulated operational health across all six urban infrastructure subsystems
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[#8795A7]">
                  <th className="py-2.5 pr-4 font-medium">Subsystem</th>
                  <th className="py-2.5 px-4 font-medium">Activity Metric</th>
                  <th className="py-2.5 px-4 font-medium">Status</th>
                  <th className="py-2.5 pl-4 text-right font-medium">Health Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {INFRASTRUCTURE_CATEGORIES.map((cat) => (
                  <tr key={cat.id} className="hover:bg-[#121B26]/70 transition-colors">
                    <td className="py-3 pr-4 font-medium text-[#F4F8FC]">{cat.name}</td>
                    <td className="py-3 px-4 text-[#8795A7]">
                      {cat.activityLabel}: <span className="text-[#F4F8FC] font-mono-tabular">{cat.activityValue}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={
                          cat.status === 'Optimal'
                            ? 'text-[#42D6A0]'
                            : cat.status === 'Watch'
                            ? 'text-[#FFB454]'
                            : 'text-[#FF5B67]'
                        }
                      >
                        {cat.status}
                      </span>
                    </td>
                    <td className="py-3 pl-4 text-right font-mono-tabular font-semibold text-[#57D9FF]">
                      {cat.healthPct.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
