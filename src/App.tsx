import { lazy, Suspense } from 'react';
import { CinematicIntro } from './components/intro/CinematicIntro';
import { BottomDataBar } from './components/layout/BottomDataBar';
import { LeftSidebar } from './components/layout/LeftSidebar';
import { TopNav } from './components/layout/TopNav';
import { RightPanel } from './components/panels/RightPanel';
import { PresentationOverlay } from './components/presentation/PresentationOverlay';
import { CityViewport } from './components/three/CityViewport';
import { useCityStore } from './store/useCityStore';

const AnalyticsCenter = lazy(() =>
  import('./components/analytics/AnalyticsCenter').then((m) => ({
    default: m.AnalyticsCenter,
  }))
);

export default function App() {
  const activeSection = useCityStore((s) => s.activeSection);
  const presentationMode = useCityStore((s) => s.presentationMode);

  return (
    <div className="relative flex h-screen w-screen flex-col overflow-hidden bg-[#070B12] text-[#F4F8FC]">
      {/* Opening Sequence */}
      <CinematicIntro />

      {/* Top Navigation (hidden in full-screen Presentation Mode) */}
      {!presentationMode && <TopNav />}

      {/* Main Workspace */}
      <div className="relative flex flex-1 min-h-0 w-full overflow-hidden">
        {!presentationMode && <LeftSidebar />}

        {/* Central Stage: 3D Smart City or Analytics Center */}
        <main className="relative flex-1 min-w-0 min-h-0 flex flex-col">
          <div
            className={`relative flex-1 min-h-0 w-full ${
              activeSection === 'analytics' && !presentationMode ? 'hidden' : 'block'
            }`}
          >
            <CityViewport />
            {!presentationMode && <BottomDataBar />}
          </div>

          {activeSection === 'analytics' && !presentationMode && (
            <Suspense
              fallback={
                <div className="flex flex-1 items-center justify-center bg-[#070B12] text-sm text-[#8795A7]">
                  Loading Analytics Center...
                </div>
              }
            >
              <AnalyticsCenter />
            </Suspense>
          )}
        </main>

        {!presentationMode && <RightPanel />}
      </div>

      {/* Live Presentation Mode Overlay */}
      <PresentationOverlay />
    </div>
  );
}
