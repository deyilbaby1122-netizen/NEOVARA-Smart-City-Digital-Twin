import { PanelRightClose, PanelRightOpen } from 'lucide-react';
import { useCityStore } from '../../store/useCityStore';
import { BuildingDetailView } from './BuildingDetailView';
import { DistrictsPanel } from './DistrictsPanel';
import { EmergencyPanel } from './EmergencyPanel';
import { EnergyPanel } from './EnergyPanel';
import { EnvironmentPanel } from './EnvironmentPanel';
import { InfrastructurePanel } from './InfrastructurePanel';
import { OverviewPanel } from './OverviewPanel';
import { TrafficPanel } from './TrafficPanel';

export function RightPanel() {
  const {
    activeSection,
    selectedBuildingId,
    rightPanelOpen,
    setRightPanelOpen,
  } = useCityStore();

  if (activeSection === 'analytics') {
    return null;
  }

  return (
    <>
      {!rightPanelOpen && (
        <button
          type="button"
          onClick={() => setRightPanelOpen(true)}
          aria-label="Open telemetry inspector panel"
          className="absolute right-4 top-4 z-20 inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#0B1421]/95 px-3 py-2 text-xs font-medium text-[#F4F8FC] hover:border-[#57D9FF]/50 hover:text-[#57D9FF] transition-colors shadow-lg cursor-pointer"
        >
          <PanelRightOpen className="h-4 w-4" />
          <span>Inspector</span>
        </button>
      )}

      {rightPanelOpen && (
        <aside
          aria-label="City telemetry and context panel"
          className="fixed inset-0 top-14 z-30 flex flex-col border-l border-white/10 bg-[#0B1421]/96 sm:static sm:inset-auto sm:z-20 sm:h-full sm:w-[352px] lg:w-[372px] shrink-0"
        >
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
            <span className="text-[11px] font-medium tracking-wider text-[#8795A7]">
              {selectedBuildingId ? 'Building Telemetry' : 'Urban Inspector'}
            </span>
            <button
              type="button"
              onClick={() => setRightPanelOpen(false)}
              aria-label="Collapse inspector panel"
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-[#8795A7] hover:bg-[#172331] hover:text-[#F4F8FC] transition-colors cursor-pointer"
            >
              <span>Collapse</span>
              <PanelRightClose className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 pb-24 sm:pb-6">
            {selectedBuildingId ? (
              <BuildingDetailView buildingId={selectedBuildingId} />
            ) : activeSection === 'districts' ? (
              <DistrictsPanel />
            ) : activeSection === 'traffic' ? (
              <TrafficPanel />
            ) : activeSection === 'energy' ? (
              <EnergyPanel />
            ) : activeSection === 'environment' ? (
              <EnvironmentPanel />
            ) : activeSection === 'infrastructure' ? (
              <InfrastructurePanel />
            ) : activeSection === 'emergency' ? (
              <EmergencyPanel />
            ) : (
              <OverviewPanel />
            )}
          </div>
        </aside>
      )}
    </>
  );
}
