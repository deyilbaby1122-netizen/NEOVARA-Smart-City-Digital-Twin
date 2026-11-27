import { INFRASTRUCTURE_CATEGORIES } from '../../data/cityData';
import { useCityStore } from '../../store/useCityStore';
import { playTone } from '../../utils/sound';

export function InfrastructurePanel() {
  const { selectedInfraId, selectInfra, soundEnabled } = useCityStore();

  const activeCategory =
    INFRASTRUCTURE_CATEGORIES.find((c) => c.id === selectedInfraId) ??
    INFRASTRUCTURE_CATEGORIES[0];

  return (
    <div className="space-y-5">
      <div className="border-b border-white/10 pb-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-[#F4F8FC]">
            Infrastructure Monitoring
          </h2>
          <span className="text-[11px] font-mono-tabular text-[#57D9FF]">
            SIMULATED
          </span>
        </div>
        <p className="mt-1 text-xs text-[#8795A7]">
          Select an urban system layer to highlight its network across the 3D city model.
        </p>
      </div>

      {/* Category Selector Grid */}
      <div className="space-y-1.5">
        {INFRASTRUCTURE_CATEGORIES.map((cat) => {
          const isSelected = cat.id === activeCategory.id;
          const statusColor =
            cat.status === 'Optimal'
              ? 'text-[#42D6A0]'
              : cat.status === 'Watch'
              ? 'text-[#FFB454]'
              : 'text-[#FF5B67]';

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                playTone(soundEnabled, 'select');
                selectInfra(cat.id);
              }}
              className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                isSelected
                  ? 'border-[#57D9FF] bg-[#172331]'
                  : 'border-white/10 bg-[#121B26] hover:border-white/25'
              }`}
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#F4F8FC]">{cat.name}</p>
                <p className="text-[11px] text-[#8795A7]">
                  {cat.activityLabel}: {cat.activityValue}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="font-mono-tabular text-xs font-semibold text-[#F4F8FC]">
                  {cat.healthPct}%
                </p>
                <p className={`text-[11px] font-medium ${statusColor}`}>
                  {cat.status}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Category Details */}
      <div className="border-t border-white/10 pt-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-semibold text-[#F4F8FC]">
            {activeCategory.name} Diagnostics
          </h3>
          <span className="text-xs font-mono-tabular text-[#57D9FF]">
            {activeCategory.activeAlerts} Active Alerts
          </span>
        </div>
        <p className="text-xs leading-relaxed text-[#8795A7]">
          {activeCategory.description}
        </p>
        <div className="grid grid-cols-3 gap-2">
          {activeCategory.specs.map((spec) => (
            <div
              key={spec.label}
              className="rounded-lg border border-white/10 bg-[#121B26] p-2.5"
            >
              <span className="block text-[10px] text-[#8795A7] leading-tight">
                {spec.label}
              </span>
              <span className="mt-1 block font-mono-tabular text-xs font-semibold text-[#F4F8FC]">
                {spec.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
