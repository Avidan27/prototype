export type MetroLineId = 'purple' | 'aqua' | 'pink';

export type ZoneType = 'high-density' | 'developing';

export interface MetroStation {
  id: string;
  name: string;
  line: MetroLineId;
  lat: number;
  lon: number;
  isInterchange?: boolean;
}

export interface MetroLine {
  id: MetroLineId;
  name: string;
  corridor: string;
  color: string;
  stations: MetroStation[];
}

export interface WardCluster {
  id: string;
  name: string;
  zoneType: ZoneType;
  lat: number;
  lon: number;
  radiusMeters: number;
  population: number;
  areaKm2: number;
  densityPerKm2: number;
  estimatedTwoWheelerShare: number;
  dailyCommuters: number;
  nearestStation: {
    id: string;
    name: string;
    line: MetroLineId;
    distanceKm: number;
    lat: number;
    lon: number;
  };
  priorityScore: number;
}

export interface FeederRouteProposal {
  rank: number;
  routeName: string;
  targetStationName: string;
  targetLine: MetroLineId;
  vehicleType: 'PMPML E-Bus' | 'Mini Electric Shuttle' | 'Peak Express Feeder';
  headwayMinutes: number;
  estimatedTravelMinutes: number;
  distanceKm: number;
  estimatedTwoWheelerReductionPct: number;
  dailyTwoWheelersDisplaced: number;
  impactScore: number;
  stops: string[];
  waypoints: [number, number][];
}

export interface CorridorAnalysisResponse {
  wardId: string;
  wardName: string;
  source: 'gemini' | 'heuristic-fallback';
  generatedAt: string;
  summaryBrief: string;
  keyBottleneck: string;
  routes: FeederRouteProposal[];
}
