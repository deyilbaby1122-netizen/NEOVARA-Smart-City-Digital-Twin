import { ArrowLeft, Building2, X } from 'lucide-react';
import { BUILDINGS, DISTRICTS } from '../../data/cityData';
import { useCityStore } from '../../store/useCityStore';
import { playTone } from '../../utils/sound';
import { AnimatedNumber } from '../common/AnimatedNumber';

export function BuildingDetailView({ buildingId }: { buildingId: string }) {
  const { selectBuilding, selectDistrict, soundEnabled } = useCityStore();

  const building = BUILDINGS.find((b) => b.id === buildingId);
  if (!building) return null;

  const district = DISTRICTS.find((d) => d.id === building.districtId);

  const statusColor =
    building.status === 'Optimal'
      ? 'text-[#42D6A0]'
      : building.status === 'Elevated Load'
      ? 'text-[#FFB454]'
      : 'text-[#FF5B67]';

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <p className="text-xs text-[#57D9FF]">
            {district?.name ?? 'District'} · {building.category}
          </p>
          <h2 className="mt-1 font-display text-lg font-semibold text-[#F4F8FC]">
            {building.name}
          </h2>
          <p className="mt-1 text-xs text-[#8795A7]">
            Simulated Structure Telemetry · {building.floors} Floors · Built {building.yearBuilt}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            playTone(soundEnabled, 'select');
            selectBuilding(null);
          }}
          aria-label="Close building details"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#121B26] text-[#8795A7] hover:text-[#F4F8FC] hover:border-[#57D9FF]/40 transition-colors shrink-0 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <p className="text-xs leading-relaxed text-[#8795A7]">{building.summary}</p>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg border border-white/10 bg-[#121B26] p-3">
          <span className="text-[11px] text-[#8795A7]">Energy Demand</span>
          <div className="mt-1 text-lg font-semibold text-[#F4F8FC]">
            <AnimatedNumber value={building.energyMW} decimals={1} suffix=" MW" />
          </div>
        </div>

        <div className="rounded-lg border border-white/10 bg-[#121B26] p-3">
          <span className="text-[11px] text-[#8795A7]">Occupancy Rate</span>
          <div className="mt-1 text-lg font-semibold text-[#57D9FF]">
            <AnimatedNumber value={building.occupancyPct} suffix="%" />
          </div>
        </div>

        <div className="rounded-lg border border-white/10 bg-[#121B26] p-3">
          <span className="text-[11px] text-[#8795A7]">Structural Health</span>
          <div className="mt-1 text-lg font-semibold text-[#42D6A0]">
            <AnimatedNumber value={building.healthPct} decimals={1} suffix="%" />
          </div>
        </div>

        <div className="rounded-lg border border-white/10 bg-[#121B26] p-3">
          <span className="text-[11px] text-[#8795A7]">System Status</span>
          <div className={`mt-1 text-sm font-semibold ${statusColor}`}>
            {building.status}
          </div>
        </div>
      </div>

      {/* Occupancy Progress Bar */}
      <div className="space-y-2 border-t border-white/10 pt-4">
        <div className="flex items-center justify-between text-xs">
          <span className="text-[#8795A7]">Current Capacity Utilization</span>
          <span className="font-mono-tabular text-[#F4F8FC]">{building.occupancyPct}%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full bg-[#57D9FF] transition-all duration-500"
            style={{ width: `${building.occupancyPct}%` }}
          />
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2.5 pt-2">
        {district && (
          <button
            type="button"
            onClick={() => {
              playTone(soundEnabled, 'select');
              selectDistrict(district.id);
            }}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#57D9FF]/35 bg-[#121B26] px-3 py-2 text-xs font-medium text-[#A9EDFF] hover:bg-[#172331] transition-colors cursor-pointer"
          >
            <Building2 className="h-3.5 w-3.5" />
            <span>Inspect {district.name}</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            playTone(soundEnabled, 'select');
            selectBuilding(null);
          }}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#57D9FF] px-3 py-2 text-xs font-semibold text-[#070B12] hover:bg-[#A9EDFF] transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Return to City</span>
        </button>
      </div>
    </div>
  );
}
