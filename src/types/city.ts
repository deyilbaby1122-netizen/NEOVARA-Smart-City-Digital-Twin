export type SectionId =
  | 'overview'
  | 'districts'
  | 'traffic'
  | 'energy'
  | 'environment'
  | 'infrastructure'
  | 'emergency'
  | 'analytics';

export type DistrictId =
  | 'central'
  | 'living'
  | 'innovation'
  | 'eco'
  | 'industrial';

export type VisualizationMode =
  | 'standard'
  | 'traffic'
  | 'energy'
  | 'environment'
  | 'infrastructure';

export type TrafficScenario = 'freeflow' | 'moderate' | 'peak' | 'incident';

export type EnergyScenario = 'normal' | 'high_demand' | 'sustainable';

export type TimeFilter = 'daily' | 'weekly' | 'monthly';

export type BuildingStyle =
  | 'supertall'
  | 'stepped'
  | 'twin'
  | 'dome_campus'
  | 'residential'
  | 'solar_eco'
  | 'industrial_plant';

export interface BuildingData {
  id: string;
  name: string;
  category: string;
  districtId: DistrictId;
  style: BuildingStyle;
  position: [number, number]; // x, z in world space
  width: number;
  depth: number;
  height: number;
  rotation?: number;
  energyMW: number;
  occupancyPct: number;
  healthPct: number;
  status: 'Optimal' | 'Elevated Load' | 'Maintenance' | 'Alert';
  floors: number;
  yearBuilt: number;
  summary: string;
}

export interface DistrictData {
  id: DistrictId;
  code: string;
  name: string;
  subtitle: string;
  description: string;
  center: [number, number, number];
  radius: number;
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  accentColor: string;
  population: number;
  activeBuildings: number;
  energyMW: number;
  renewableSharePct: number;
  occupancyPct: number;
  healthPct: number;
  aqi: number;
  highlights: string[];
  hourlyEnergy: { hour: string; demand: number; renewable: number }[];
}

export type CongestionLevel = 'clear' | 'moderate' | 'heavy';

export interface RoadSegmentData {
  id: string;
  name: string;
  corridor: string;
  waypoints: [number, number][];
  width: number;
  lanes: number;
  baseCongestion: CongestionLevel;
  speedLimitKmh: number;
  currentSpeedKmh: number;
  vehiclesPerHour: number;
  districtIds: DistrictId[];
}

export type InfrastructureId =
  | 'buildings'
  | 'roads'
  | 'bridges'
  | 'lighting'
  | 'water'
  | 'electrical';

export interface InfrastructureCategory {
  id: InfrastructureId;
  name: string;
  status: 'Optimal' | 'Watch' | 'Degraded';
  healthPct: number;
  activityLabel: string;
  activityValue: string;
  activeAlerts: number;
  specs: { label: string; value: string }[];
  description: string;
}

export interface EmergencyTimelineStep {
  time: string;
  event: string;
  completed: boolean;
}

export interface EmergencyIncident {
  id: string;
  title: string;
  category: 'Traffic Collision' | 'Grid Surge' | 'Water Main' | 'Thermal Sensor';
  severity: 'High' | 'Medium' | 'Low';
  locationName: string;
  districtId: DistrictId;
  coordinates: [number, number, number];
  status: 'Active Simulation' | 'Responding' | 'Contained' | 'Standby';
  progressPct: number;
  isDemoTrigger?: boolean;
  timeline: EmergencyTimelineStep[];
}

export interface PresentationScene {
  id: number;
  code: string;
  title: string;
  subtitle: string;
  description: string;
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  visualizationMode: VisualizationMode;
  districtFocus: DistrictId | null;
  trafficScenario?: TrafficScenario;
  energyScenario?: EnergyScenario;
  triggerAlert?: boolean;
  metrics: { label: string; value: string; unit?: string }[];
  closingStatement?: string;
}
