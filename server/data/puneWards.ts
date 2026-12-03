import type { MetroLine, MetroStation, WardCluster, ZoneType } from '../../src/shared/types.js';
import { PUNE_METRO_LINES } from './puneMetro.js';

interface RawWard {
  id: string;
  name: string;
  zoneType: ZoneType;
  lat: number;
  lon: number;
  radiusMeters: number;
  population: number;
  areaKm2: number;
  estimatedTwoWheelerShare: number;
}

const RAW_WARDS: RawWard[] = [
  { id: 'sinhagad-road', name: 'Sinhagad Road (Vadgaon Bk)', zoneType: 'high-density', lat: 18.4735, lon: 73.8225, radiusMeters: 1650, population: 192000, areaKm2: 7.4, estimatedTwoWheelerShare: 68 },
  { id: 'kondhwa', name: 'Kondhwa Khurd & Bk', zoneType: 'high-density', lat: 18.4695, lon: 73.8905, radiusMeters: 1800, population: 215000, areaKm2: 9.2, estimatedTwoWheelerShare: 64 },
  { id: 'katraj', name: 'Katraj – Ambegaon', zoneType: 'high-density', lat: 18.4485, lon: 73.8585, radiusMeters: 1750, population: 184000, areaKm2: 8.6, estimatedTwoWheelerShare: 67 },
  { id: 'hadapsar', name: 'Hadapsar – Magarpatta', zoneType: 'high-density', lat: 18.5089, lon: 73.9260, radiusMeters: 1900, population: 248000, areaKm2: 10.5, estimatedTwoWheelerShare: 66 },
  { id: 'kharadi', name: 'Kharadi IT & Residential', zoneType: 'high-density', lat: 18.5515, lon: 73.9465, radiusMeters: 1700, population: 168000, areaKm2: 7.8, estimatedTwoWheelerShare: 62 },
  { id: 'warje', name: 'Warje – Malwadi', zoneType: 'high-density', lat: 18.4865, lon: 73.8025, radiusMeters: 1500, population: 156000, areaKm2: 6.5, estimatedTwoWheelerShare: 69 },
  { id: 'bibwewadi', name: 'Bibwewadi – Upper', zoneType: 'high-density', lat: 18.4775, lon: 73.8645, radiusMeters: 1450, population: 162000, areaKm2: 6.2, estimatedTwoWheelerShare: 65 },
  { id: 'dhankawadi', name: 'Dhankawadi – Balajinagar', zoneType: 'high-density', lat: 18.4625, lon: 73.8505, radiusMeters: 1350, population: 149000, areaKm2: 5.4, estimatedTwoWheelerShare: 70 },
  { id: 'karve-nagar', name: 'Karve Nagar – Hingne', zoneType: 'high-density', lat: 18.4915, lon: 73.8215, radiusMeters: 1300, population: 138000, areaKm2: 5.1, estimatedTwoWheelerShare: 63 },
  { id: 'wanowrie', name: 'Wanowrie – Fatima Nagar', zoneType: 'high-density', lat: 18.4945, lon: 73.9025, radiusMeters: 1400, population: 144000, areaKm2: 6.0, estimatedTwoWheelerShare: 61 },
  { id: 'mundhwa', name: 'Mundhwa – Keshav Nagar', zoneType: 'high-density', lat: 18.5335, lon: 73.9345, radiusMeters: 1550, population: 136000, areaKm2: 6.8, estimatedTwoWheelerShare: 65 },
  { id: 'viman-nagar', name: 'Viman Nagar – Lohegaon', zoneType: 'high-density', lat: 18.5679, lon: 73.9143, radiusMeters: 1600, population: 172000, areaKm2: 7.9, estimatedTwoWheelerShare: 58 },
  { id: 'wakad-west', name: 'Wakad – Bhumkar Chowk', zoneType: 'high-density', lat: 18.5995, lon: 73.7495, radiusMeters: 1650, population: 178000, areaKm2: 8.1, estimatedTwoWheelerShare: 64 },
  { id: 'pimple-saudagar', name: 'Pimple Saudagar – Rahatani', zoneType: 'high-density', lat: 18.5975, lon: 73.7925, radiusMeters: 1500, population: 164000, areaKm2: 6.9, estimatedTwoWheelerShare: 62 },
  { id: 'sangvi', name: 'Sangvi – Pimple Gurav', zoneType: 'high-density', lat: 18.5845, lon: 73.8165, radiusMeters: 1350, population: 142000, areaKm2: 5.7, estimatedTwoWheelerShare: 63 },
  { id: 'kothrud-south', name: 'Kothrud –Paud Road', zoneType: 'high-density', lat: 18.5045, lon: 73.8075, radiusMeters: 1400, population: 151000, areaKm2: 6.4, estimatedTwoWheelerShare: 59 },
  { id: 'aundh', name: 'Aundh – ITI Road', zoneType: 'high-density', lat: 18.5595, lon: 73.8075, radiusMeters: 1350, population: 121000, areaKm2: 5.8, estimatedTwoWheelerShare: 55 },
  { id: 'vishrantwadi', name: 'Vishrantwadi – Tingre Nagar', zoneType: 'high-density', lat: 18.5735, lon: 73.8785, radiusMeters: 1550, population: 158000, areaKm2: 7.2, estimatedTwoWheelerShare: 66 },
  // Lower-density developing growth corridors
  { id: 'wagholi', name: 'Wagholi – Kesnand', zoneType: 'developing', lat: 18.5805, lon: 73.9825, radiusMeters: 2100, population: 112000, areaKm2: 14.5, estimatedTwoWheelerShare: 72 },
  { id: 'bavdhan', name: 'Bavdhan – Chandani Chowk', zoneType: 'developing', lat: 18.5135, lon: 73.7765, radiusMeters: 1850, population: 88000, areaKm2: 11.2, estimatedTwoWheelerShare: 64 },
  { id: 'pashan-sus', name: 'Pashan – Sus – Mahalunge', zoneType: 'developing', lat: 18.5455, lon: 73.7655, radiusMeters: 1950, population: 96000, areaKm2: 12.6, estimatedTwoWheelerShare: 63 },
  { id: 'undri-pisoli', name: 'Undri – Pisoli – NIBM', zoneType: 'developing', lat: 18.4565, lon: 73.9125, radiusMeters: 2000, population: 104000, areaKm2: 13.8, estimatedTwoWheelerShare: 69 },
  { id: 'ravet-kiwale', name: 'Ravet – Kiwale', zoneType: 'developing', lat: 18.6495, lon: 73.7445, radiusMeters: 2050, population: 94000, areaKm2: 13.4, estimatedTwoWheelerShare: 68 },
  { id: 'charholi', name: 'Charholi – Alandi Road', zoneType: 'developing', lat: 18.6365, lon: 73.9045, radiusMeters: 2100, population: 78000, areaKm2: 14.9, estimatedTwoWheelerShare: 71 },
];

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function findNearestStation(
  lat: number,
  lon: number,
  lines: MetroLine[] = PUNE_METRO_LINES,
): { station: MetroStation; distanceKm: number } {
  let bestStation: MetroStation = lines[0].stations[0];
  let bestDist = Number.POSITIVE_INFINITY;

  for (const line of lines) {
    for (const station of line.stations) {
      const d = haversineKm(lat, lon, station.lat, station.lon);
      if (d < bestDist) {
        bestDist = d;
        bestStation = station;
      }
    }
  }

  return { station: bestStation, distanceKm: Number(bestDist.toFixed(2)) };
}

export function computeWardClusters(lines: MetroLine[] = PUNE_METRO_LINES): WardCluster[] {
  return RAW_WARDS.map((ward) => {
    const densityPerKm2 = Math.round(ward.population / ward.areaKm2);
    const dailyCommuters = Math.round(ward.population * 0.44);
    const { station, distanceKm } = findNearestStation(ward.lat, ward.lon, lines);

    // Priority combines population density (up to 30k/km2) and transit gap distance (up to 7km)
    const densityFactor = Math.min(1, densityPerKm2 / 28000);
    const distanceFactor = Math.min(1, distanceKm / 6.5);
    const twoWheelerFactor = ward.estimatedTwoWheelerShare / 100;

    const rawScore = (densityFactor * 0.45 + distanceFactor * 0.4 + twoWheelerFactor * 0.15) * 100;
    const priorityScore = Math.max(15, Math.min(99, Math.round(rawScore)));

    return {
      ...ward,
      densityPerKm2,
      dailyCommuters,
      nearestStation: {
        id: station.id,
        name: station.name,
        line: station.line,
        distanceKm,
        lat: station.lat,
        lon: station.lon,
      },
      priorityScore,
    };
  }).sort((a, b) => b.priorityScore - a.priorityScore);
}
