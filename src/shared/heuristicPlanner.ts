import type {
  CorridorAnalysisResponse,
  FeederRouteProposal,
  MetroLine,
  MetroStation,
  WardCluster,
} from './types.js';
import { haversineKm } from './puneWards.js';

export function getTopNearbyStations(
  ward: WardCluster,
  lines: MetroLine[],
  count = 3,
): Array<{ station: MetroStation; distanceKm: number }> {
  const all: Array<{ station: MetroStation; distanceKm: number }> = [];
  for (const line of lines) {
    for (const station of line.stations) {
      all.push({
        station,
        distanceKm: Number(haversineKm(ward.lat, ward.lon, station.lat, station.lon).toFixed(2)),
      });
    }
  }
  all.sort((a, b) => a.distanceKm - b.distanceKm);

  const picked: Array<{ station: MetroStation; distanceKm: number }> = [];
  const seenNames = new Set<string>();
  for (const item of all) {
    if (seenNames.has(item.station.name)) continue;
    seenNames.add(item.station.name);
    picked.push(item);
    if (picked.length >= count) break;
  }
  return picked;
}

function buildMidpoint(
  a: [number, number],
  b: [number, number],
  latOffset = 0.0025,
  lonOffset = -0.002,
): [number, number] {
  return [
    Number(((a[0] + b[0]) / 2 + latOffset).toFixed(5)),
    Number(((a[1] + b[1]) / 2 + lonOffset).toFixed(5)),
  ];
}

export function buildHeuristicAnalysis(
  ward: WardCluster,
  lines: MetroLine[],
): CorridorAnalysisResponse {
  const nearby = getTopNearbyStations(ward, lines, 3);

  const routes: FeederRouteProposal[] = nearby.map((target, idx) => {
    const rank = idx + 1;
    const roadFactor = 1.28 + idx * 0.06;
    const distanceKm = Number((target.distanceKm * roadFactor).toFixed(1));
    const speedKmh = idx === 0 ? 19 : idx === 1 ? 17 : 21;
    const estimatedTravelMinutes = Math.max(8, Math.round((distanceKm / speedKmh) * 60));
    const headwayMinutes = rank === 1 ? 6 : rank === 2 ? 10 : 12;

    const baseReduction = Math.max(
      9,
      Math.min(34, Math.round((ward.estimatedTwoWheelerShare * 0.42) / (1 + idx * 0.35))),
    );
    const twoWheelerCommuters = Math.round(
      ward.dailyCommuters * (ward.estimatedTwoWheelerShare / 100),
    );
    const dailyTwoWheelersDisplaced = Math.round(twoWheelerCommuters * (baseReduction / 100));
    const impactScore = Math.max(45, Math.min(98, Math.round(ward.priorityScore - idx * 11)));

    const vehicleType: FeederRouteProposal['vehicleType'] =
      rank === 1 ? 'Peak Express Feeder' : rank === 2 ? 'PMPML E-Bus' : 'Mini Electric Shuttle';

    const start: [number, number] = [ward.lat, ward.lon];
    const end: [number, number] = [target.station.lat, target.station.lon];
    const mid = buildMidpoint(start, end, (idx - 1) * 0.0022, (1 - idx) * 0.002);

    return {
      rank,
      routeName: `${ward.name.split(' ')[0]} – ${target.station.name} Feeder ${rank}`,
      targetStationName: target.station.name,
      targetLine: target.station.line,
      vehicleType,
      headwayMinutes,
      estimatedTravelMinutes,
      distanceKm,
      estimatedTwoWheelerReductionPct: baseReduction,
      dailyTwoWheelersDisplaced,
      impactScore,
      stops: [
        `${ward.name} Core Hub`,
        `${ward.name.split(' ')[0]} Main Chowk`,
        `${target.station.name} Metro Gate`,
      ],
      waypoints: [start, mid, end],
    };
  });

  return {
    wardId: ward.id,
    wardName: ward.name,
    source: 'heuristic-fallback',
    generatedAt: new Date().toISOString(),
    keyBottleneck: `${ward.name} has ${ward.densityPerKm2.toLocaleString()} residents/km² with its nearest Metro access (${ward.nearestStation.name}) ${ward.nearestStation.distanceKm} km away, driving ${ward.estimatedTwoWheelerShare}% two-wheeler reliance.`,
    summaryBrief: `Deploying a ${routes[0].headwayMinutes}-minute ${routes[0].vehicleType} link between ${ward.name} and ${routes[0].targetStationName} (${routes[0].targetLine.toUpperCase()} Line) can displace ~${routes[0].dailyTwoWheelersDisplaced.toLocaleString()} daily two-wheeler trips (${routes[0].estimatedTwoWheelerReductionPct}% corridor reduction). Secondary connectivity to ${routes[1]?.targetStationName ?? 'adjacent stations'} relieves peak arterial bottlenecks.`,
    routes,
  };
}
