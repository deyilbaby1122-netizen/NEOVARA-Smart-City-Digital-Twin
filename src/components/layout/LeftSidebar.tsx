import {
  Activity,
  BarChart3,
  Building2,
  Car,
  Compass,
  Cpu,
  Leaf,
  ShieldAlert,
  Zap,
} from 'lucide-react';
import type { ComponentType } from 'react';
import { useCityStore } from '../../store/useCityStore';
import type { SectionId } from '../../types/city';
import { playTone } from '../../utils/sound';

const NAV_ITEMS: {
  id: SectionId;
  label: string;
  icon: ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', label: 'Overview', icon: Compass },
  { id: 'districts', label: 'City Districts', icon: Building2 },
  { id: 'traffic', label: 'Traffic', icon: Car },
  { id: 'energy', label: 'Energy', icon: Zap },
  { id: 'environment', label: 'Environment', icon: Leaf },
  { id: 'infrastructure', label: 'Infrastructure', icon: Cpu },
  { id: 'emergency', label: 'Emergency Center', icon: ShieldAlert },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
];

export function LeftSidebar() {
  const {
    activeSection,
    setActiveSection,
    leftNavOpen,
    setLeftNavOpen,
    demoAlertActive,
    soundEnabled,
  } = useCityStore();

  const handleSelect = (id: SectionId) => {
    playTone(soundEnabled, 'select');
    setActiveSection(id);
    if (window.innerWidth < 1024) {
      setLeftNavOpen(false);
    }
  };

  return (
    <>
      {/* Desktop Left Sidebar */}
      {leftNavOpen && (
        <aside
          aria-label="Urban systems navigation"
          className="hidden lg:flex w-52 shrink-0 flex-col justify-between border-r border-white/10 bg-[#0B1421]/92 px-3 py-4 z-20"
        >
          <div className="space-y-1">
            <p className="px-3 pb-2 text-[11px] font-medium tracking-wider text-[#8795A7]">
              Systems
            </p>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              const isEmergencyAlert = item.id === 'emergency' && demoAlertActive;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`flex w-full items-center justify-between gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#172331] text-[#57D9FF] border border-[#57D9FF]/30'
                      : isEmergencyAlert
                      ? 'text-[#FF5B67] hover:bg-[#172331]/70 border border-transparent'
                      : 'text-[#8795A7] hover:bg-[#121B26] hover:text-[#F4F8FC] border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate whitespace-nowrap">{item.label}</span>
                  </span>
                  {isEmergencyAlert && (
                    <span className="text-[10px] font-mono-tabular text-[#FF5B67]">
                      1
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="border-t border-white/10 pt-3 px-2">
            <div className="flex items-center gap-2 text-xs text-[#8795A7]">
              <Activity className="h-3.5 w-3.5 text-[#57D9FF] shrink-0" />
              <span className="truncate">Simulated Twin · 5 Districts</span>
            </div>
          </div>
        </aside>
      )}

      {/* Mobile / Tablet Slide-Over Drawer */}
      {leftNavOpen && (
        <div className="fixed inset-0 top-14 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 top-14 bg-black/60"
            onClick={() => setLeftNavOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col justify-between border-r border-white/10 bg-[#0B1421] p-4">
            <div className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#172331] text-[#57D9FF] border border-[#57D9FF]/30'
                        : 'text-[#8795A7] hover:bg-[#121B26] hover:text-[#F4F8FC]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
