import { AlertTriangle, CheckCircle2, RotateCcw } from 'lucide-react';
import {
  DEMO_EMERGENCY_INCIDENT,
  INITIAL_INCIDENTS,
} from '../../data/cityData';
import { useCityStore } from '../../store/useCityStore';
import { playTone } from '../../utils/sound';

export function EmergencyPanel() {
  const {
    demoAlertActive,
    triggerDemoAlert,
    clearDemoAlert,
    selectedIncidentId,
    selectIncident,
    soundEnabled,
  } = useCityStore();

  const incidents = demoAlertActive
    ? [DEMO_EMERGENCY_INCIDENT, ...INITIAL_INCIDENTS]
    : INITIAL_INCIDENTS;

  const activeIncident =
    incidents.find((i) => i.id === selectedIncidentId) ?? incidents[0];

  return (
    <div className="space-y-5">
      <div className="border-b border-white/10 pb-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-[#F4F8FC]">
            Emergency Center
          </h2>
          <span className="text-[11px] font-mono-tabular text-[#FFB454]">
            FICTIONAL DEMO
          </span>
        </div>
        <p className="mt-1 text-xs text-[#8795A7]">
          Simulated urban incident coordination drill. Not connected to external emergency services.
        </p>
      </div>

      {/* Demo Alert Simulation Controls */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            playTone(soundEnabled, 'alert');
            triggerDemoAlert();
          }}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#FF5B67] px-3 py-2 text-xs font-semibold text-[#070B12] hover:bg-[#ff7882] transition-colors cursor-pointer"
        >
          <AlertTriangle className="h-3.5 w-3.5" />
          <span>DEMO ALERT</span>
        </button>

        <button
          type="button"
          onClick={() => {
            playTone(soundEnabled, 'select');
            clearDemoAlert();
          }}
          disabled={!demoAlertActive}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-[#121B26] px-3 py-2 text-xs font-medium text-[#F4F8FC] hover:border-[#57D9FF]/45 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>CLEAR DEMO</span>
        </button>
      </div>

      {/* Prominent Alert Banner when active */}
      {demoAlertActive && (
        <div className="rounded-lg border border-[#FF5B67]/60 bg-[#FF5B67]/12 p-3">
          <div className="flex items-center justify-between text-xs font-semibold text-[#FF5B67]">
            <span>Simulated Alert Triggered</span>
            <span className="font-mono-tabular">SECTOR 05</span>
          </div>
          <p className="mt-1 text-xs text-[#F4F8FC]">
            3D perimeter beacon highlighted at Central–Industrial Substation Junction. Traffic corridor rerouted.
          </p>
        </div>
      )}

      {/* Incident List */}
      <div className="space-y-1.5">
        <p className="text-xs font-medium text-[#F4F8FC]">Simulated Incident Feed</p>
        {incidents.map((inc) => {
          const isSelected = inc.id === activeIncident.id;
          const sevColor =
            inc.severity === 'High'
              ? 'text-[#FF5B67]'
              : inc.severity === 'Medium'
              ? 'text-[#FFB454]'
              : 'text-[#57D9FF]';

          return (
            <button
              key={inc.id}
              type="button"
              onClick={() => {
                playTone(soundEnabled, 'select');
                selectIncident(inc.id);
              }}
              className={`w-full rounded-lg border p-2.5 text-left transition-colors cursor-pointer ${
                isSelected
                  ? 'border-[#57D9FF]/60 bg-[#172331]'
                  : 'border-white/10 bg-[#121B26] hover:border-white/25'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className={`font-semibold ${sevColor}`}>
                  {inc.severity} · {inc.category}
                </span>
                <span className="text-[#8795A7]">{inc.status}</span>
              </div>
              <p className="mt-1 text-xs font-medium text-[#F4F8FC]">{inc.title}</p>
              <p className="mt-0.5 text-[11px] text-[#8795A7]">{inc.locationName}</p>
            </button>
          );
        })}
      </div>

      {/* Response Progress & Timeline */}
      <div className="border-t border-white/10 pt-3 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-[#F4F8FC]">Simulated Response Progress</span>
          <span className="font-mono-tabular text-[#57D9FF]">
            {activeIncident.progressPct}%
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className={`h-full transition-all duration-500 ${
              activeIncident.severity === 'High' ? 'bg-[#FF5B67]' : 'bg-[#42D6A0]'
            }`}
            style={{ width: `${activeIncident.progressPct}%` }}
          />
        </div>

        <div className="space-y-2 pt-1">
          <p className="text-xs font-medium text-[#F4F8FC]">Incident Timeline</p>
          {activeIncident.timeline.map((step, idx) => (
            <div key={idx} className="flex items-start gap-2.5 text-xs">
              <CheckCircle2
                className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                  step.completed ? 'text-[#42D6A0]' : 'text-[#8795A7]/50'
                }`}
              />
              <div className="min-w-0">
                <span className="font-mono-tabular text-[11px] text-[#57D9FF]">
                  {step.time}
                </span>
                <p className="text-xs text-[#F4F8FC]/90 leading-snug">{step.event}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
