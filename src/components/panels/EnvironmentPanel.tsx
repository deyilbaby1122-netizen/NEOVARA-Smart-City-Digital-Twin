import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DISTRICTS, ENVIRONMENT_METRICS } from '../../data/cityData';
import { useCityStore } from '../../store/useCityStore';
import { playTone } from '../../utils/sound';
import { AnimatedNumber } from '../common/AnimatedNumber';

export function EnvironmentPanel() {
  const { selectDistrict, soundEnabled } = useCityStore();

  return (
    <div className="space-y-5">
      <div className="border-b border-white/10 pb-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-[#F4F8FC]">
            Environmental Intelligence
          </h2>
          <span className="text-[11px] font-mono-tabular text-[#42D6A0]">
            SIMULATED
          </span>
        </div>
        <p className="mt-1 text-xs text-[#8795A7]">
          Simulated urban atmospheric telemetry, green canopy index, and watershed sustainability model.
        </p>
      </div>

      {/* Environmental Metrics */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-lg border border-white/10 bg-[#121B26] p-3">
          <span className="text-[11px] text-[#8795A7]">Air Quality Index</span>
          <div className="mt-1 text-lg font-semibold text-[#42D6A0]">
            <AnimatedNumber value={ENVIRONMENT_METRICS.aqi} /> · {ENVIRONMENT_METRICS.aqiLabel}
          </div>
        </div>

        <div className="rounded-lg border border-white/10 bg-[#121B26] p-3">
          <span className="text-[11px] text-[#8795A7]">Sustainability Score</span>
          <div className="mt-1 text-lg font-semibold text-[#57D9FF]">
            <AnimatedNumber value={ENVIRONMENT_METRICS.sustainabilityScore} suffix=" / 100" />
          </div>
        </div>

        <div className="rounded-lg border border-white/10 bg-[#121B26] p-3">
          <span className="text-[11px] text-[#8795A7]">Ambient Temp</span>
          <div className="mt-1 text-base font-semibold text-[#F4F8FC]">
            <AnimatedNumber value={ENVIRONMENT_METRICS.temperatureC} decimals={1} suffix=" °C" />
          </div>
        </div>

        <div className="rounded-lg border border-white/10 bg-[#121B26] p-3">
          <span className="text-[11px] text-[#8795A7]">Relative Humidity</span>
          <div className="mt-1 text-base font-semibold text-[#F4F8FC]">
            <AnimatedNumber value={ENVIRONMENT_METRICS.humidityPct} suffix="%" />
          </div>
        </div>

        <div className="rounded-lg border border-white/10 bg-[#121B26] p-3">
          <span className="text-[11px] text-[#8795A7]">Daily Carbon Output</span>
          <div className="mt-1 text-base font-semibold text-[#F4F8FC]">
            <AnimatedNumber value={ENVIRONMENT_METRICS.carbonEmissionsKt} decimals={2} suffix=" kt" />
          </div>
        </div>

        <div className="rounded-lg border border-white/10 bg-[#121B26] p-3">
          <span className="text-[11px] text-[#8795A7]">Green Coverage</span>
          <div className="mt-1 text-base font-semibold text-[#42D6A0]">
            <AnimatedNumber value={ENVIRONMENT_METRICS.greenCoveragePct} decimals={1} suffix="%" />
          </div>
        </div>
      </div>

      {/* AQI Trend Graph */}
      <div className="border-t border-white/10 pt-3">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-medium text-[#F4F8FC]">24h Air Quality Trend (AQI)</span>
          <span className="text-[11px] text-[#8795A7]">Lower is cleaner</span>
        </div>
        <div className="h-36 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={ENVIRONMENT_METRICS.trendSeries}
              margin={{ top: 4, right: 4, left: -24, bottom: 0 }}
            >
              <XAxis dataKey="hour" tick={{ fill: '#8795A7', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#8795A7', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0B1421',
                  borderColor: 'rgba(66, 214, 160, 0.35)',
                  borderRadius: '8px',
                  fontSize: '12px',
                  color: '#F4F8FC',
                }}
              />
              <Area
                type="monotone"
                dataKey="aqi"
                name="AQI Index"
                stroke="#42D6A0"
                fill="rgba(66, 214, 160, 0.18)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* District AQI Ranking */}
      <div className="border-t border-white/10 pt-3">
        <p className="text-xs font-medium text-[#F4F8FC] mb-2">
          District Environmental Readings (Demo)
        </p>
        <div className="space-y-1.5">
          {DISTRICTS.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => {
                playTone(soundEnabled, 'select');
                selectDistrict(d.id);
              }}
              className="flex w-full items-center justify-between rounded-lg border border-white/10 bg-[#121B26] px-3 py-2 text-left hover:border-[#42D6A0]/45 transition-colors cursor-pointer"
            >
              <span className="text-xs text-[#F4F8FC]">{d.name}</span>
              <span
                className={`font-mono-tabular text-xs font-medium ${
                  d.aqi <= 25
                    ? 'text-[#42D6A0]'
                    : d.aqi <= 38
                    ? 'text-[#57D9FF]'
                    : 'text-[#FFB454]'
                }`}
              >
                {d.aqi} AQI
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
