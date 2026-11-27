import { create } from 'zustand';
import { PRESENTATION_SCENES } from '../data/cityData';
import type {
  DistrictId,
  EnergyScenario,
  InfrastructureId,
  SectionId,
  TimeFilter,
  TrafficScenario,
  VisualizationMode,
} from '../types/city';

interface CityStore {
  introComplete: boolean;
  skipIntro: () => void;

  activeSection: SectionId;
  setActiveSection: (section: SectionId) => void;

  selectedDistrictId: DistrictId | null;
  selectDistrict: (id: DistrictId | null) => void;

  selectedBuildingId: string | null;
  hoveredBuildingId: string | null;
  selectBuilding: (id: string | null) => void;
  setHoveredBuilding: (id: string | null) => void;

  selectedRoadId: string | null;
  selectRoad: (id: string | null) => void;

  selectedInfraId: InfrastructureId;
  selectInfra: (id: InfrastructureId) => void;

  visualizationMode: VisualizationMode;
  setVisualizationMode: (mode: VisualizationMode) => void;

  trafficScenario: TrafficScenario;
  setTrafficScenario: (scenario: TrafficScenario) => void;

  energyScenario: EnergyScenario;
  setEnergyScenario: (scenario: EnergyScenario) => void;

  timeFilter: TimeFilter;
  setTimeFilter: (filter: TimeFilter) => void;

  demoAlertActive: boolean;
  selectedIncidentId: string;
  triggerDemoAlert: () => void;
  clearDemoAlert: () => void;
  selectIncident: (id: string) => void;

  presentationMode: boolean;
  presentationSceneIndex: number;
  enterPresentationMode: () => void;
  exitPresentationMode: () => void;
  nextPresentationScene: () => void;
  prevPresentationScene: () => void;
  setPresentationScene: (index: number) => void;

  leftNavOpen: boolean;
  setLeftNavOpen: (open: boolean) => void;
  rightPanelOpen: boolean;
  setRightPanelOpen: (open: boolean) => void;
  bottomBarOpen: boolean;
  setBottomBarOpen: (open: boolean) => void;

  searchQuery: string;
  setSearchQuery: (q: string) => void;

  soundEnabled: boolean;
  toggleSound: () => void;

  cameraResetCounter: number;
  resetCamera: () => void;

  webglAvailable: boolean;
  setWebglAvailable: (available: boolean) => void;
}

function applySceneToState(index: number) {
  const scene = PRESENTATION_SCENES[index] ?? PRESENTATION_SCENES[0];
  return {
    presentationSceneIndex: index,
    visualizationMode: scene.visualizationMode,
    selectedDistrictId: scene.districtFocus,
    selectedBuildingId: null,
    trafficScenario: scene.trafficScenario ?? 'moderate',
    energyScenario: scene.energyScenario ?? 'normal',
    demoAlertActive: Boolean(scene.triggerAlert),
    selectedIncidentId: scene.triggerAlert ? 'inc-demo-alert' : 'inc-standby-01',
  };
}

export const useCityStore = create<CityStore>((set, get) => ({
  introComplete: false,
  skipIntro: () => set({ introComplete: true }),

  activeSection: 'overview',
  setActiveSection: (section) => {
    const modeMap: Partial<Record<SectionId, VisualizationMode>> = {
      overview: 'standard',
      districts: 'standard',
      traffic: 'traffic',
      energy: 'energy',
      environment: 'environment',
      infrastructure: 'infrastructure',
      emergency: 'infrastructure',
    };
    const nextMode = modeMap[section];
    set((state) => ({
      activeSection: section,
      rightPanelOpen: section === 'analytics' ? state.rightPanelOpen : true,
      visualizationMode: nextMode ?? state.visualizationMode,
      selectedBuildingId: section === 'analytics' ? null : state.selectedBuildingId,
    }));
  },

  selectedDistrictId: null,
  selectDistrict: (id) =>
    set((state) => ({
      selectedDistrictId: id,
      selectedBuildingId: null,
      rightPanelOpen: true,
      activeSection: id ? 'districts' : state.activeSection === 'districts' ? 'overview' : state.activeSection,
    })),

  selectedBuildingId: null,
  hoveredBuildingId: null,
  selectBuilding: (id) =>
    set({
      selectedBuildingId: id,
      rightPanelOpen: true,
    }),
  setHoveredBuilding: (id) => set({ hoveredBuildingId: id }),

  selectedRoadId: 'r-central-ring-north',
  selectRoad: (id) =>
    set({
      selectedRoadId: id,
      activeSection: 'traffic',
      visualizationMode: 'traffic',
      rightPanelOpen: true,
    }),

  selectedInfraId: 'buildings',
  selectInfra: (id) =>
    set({
      selectedInfraId: id,
      visualizationMode: 'infrastructure',
    }),

  visualizationMode: 'standard',
  setVisualizationMode: (mode) => set({ visualizationMode: mode }),

  trafficScenario: 'moderate',
  setTrafficScenario: (scenario) =>
    set({
      trafficScenario: scenario,
      visualizationMode: 'traffic',
    }),

  energyScenario: 'normal',
  setEnergyScenario: (scenario) =>
    set({
      energyScenario: scenario,
      visualizationMode: 'energy',
    }),

  timeFilter: 'weekly',
  setTimeFilter: (filter) => set({ timeFilter: filter }),

  demoAlertActive: false,
  selectedIncidentId: 'inc-standby-01',
  triggerDemoAlert: () =>
    set({
      demoAlertActive: true,
      selectedIncidentId: 'inc-demo-alert',
      selectedBuildingId: null,
      selectedDistrictId: 'industrial',
      activeSection: 'emergency',
      visualizationMode: 'infrastructure',
      rightPanelOpen: true,
    }),
  clearDemoAlert: () =>
    set({
      demoAlertActive: false,
      selectedIncidentId: 'inc-standby-01',
      selectedDistrictId: null,
    }),
  selectIncident: (id) => set({ selectedIncidentId: id }),

  presentationMode: false,
  presentationSceneIndex: 0,
  enterPresentationMode: () =>
    set({
      introComplete: true,
      presentationMode: true,
      activeSection: 'overview',
      ...applySceneToState(0),
    }),
  exitPresentationMode: () =>
    set((state) => ({
      presentationMode: false,
      demoAlertActive: false,
      selectedDistrictId: null,
      selectedBuildingId: null,
      visualizationMode: 'standard',
      trafficScenario: 'moderate',
      energyScenario: 'normal',
      cameraResetCounter: state.cameraResetCounter + 1,
    })),
  nextPresentationScene: () => {
    const next = Math.min(PRESENTATION_SCENES.length - 1, get().presentationSceneIndex + 1);
    set(applySceneToState(next));
  },
  prevPresentationScene: () => {
    const prev = Math.max(0, get().presentationSceneIndex - 1);
    set(applySceneToState(prev));
  },
  setPresentationScene: (index) => {
    const clamped = Math.max(0, Math.min(PRESENTATION_SCENES.length - 1, index));
    set(applySceneToState(clamped));
  },

  leftNavOpen: typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  setLeftNavOpen: (open) => set({ leftNavOpen: open }),
  rightPanelOpen: typeof window !== 'undefined' ? window.innerWidth >= 768 : true,
  setRightPanelOpen: (open) => set({ rightPanelOpen: open }),
  bottomBarOpen: true,
  setBottomBarOpen: (open) => set({ bottomBarOpen: open }),

  searchQuery: '',
  setSearchQuery: (q) => set({ searchQuery: q }),

  soundEnabled: false,
  toggleSound: () => set((state) => ({ soundEnabled: !state.soundEnabled })),

  cameraResetCounter: 0,
  resetCamera: () =>
    set((state) => ({
      selectedBuildingId: null,
      selectedDistrictId: null,
      cameraResetCounter: state.cameraResetCounter + 1,
    })),

  webglAvailable: true,
  setWebglAvailable: (available) => set({ webglAvailable: available }),
}));
