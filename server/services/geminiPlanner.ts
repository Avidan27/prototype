import { GoogleGenAI, Type } from '@google/genai';
import type {
  CorridorAnalysisResponse,
  FeederRouteProposal,
  MetroLine,
  WardCluster,
} from '../../src/shared/types.js';
import { buildHeuristicAnalysis, getTopNearbyStations } from '../../src/shared/heuristicPlanner.js';

export { buildHeuristicAnalysis };

export async function analyzeWardWithGemini(
  ward: WardCluster,
  lines: MetroLine[],
  customFocus?: string,
): Promise<CorridorAnalysisResponse> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'your_google_ai_studio_api_key_here') {
    return buildHeuristicAnalysis(ward, lines);
  }

  const nearby = getTopNearbyStations(ward, lines, 3);
  const ai = new GoogleGenAI({ apiKey });

  const prompt = `You are an urban mobility planner for Maha Metro and PMPML in Pune, India.
Analyze this Pune commuter cluster and propose 3 ranked first-/last-mile feeder routes to nearby Pune Metro stations.

Cluster:
- Name: ${ward.name}
- Zone Type: ${ward.zoneType}
- Coordinates: [${ward.lat}, ${ward.lon}]
- Population: ${ward.population.toLocaleString()} (${ward.densityPerKm2.toLocaleString()} / km²)
- Estimated Daily Commuters: ${ward.dailyCommuters.toLocaleString()}
- Two-Wheeler Mode Share: ${ward.estimatedTwoWheelerShare}%
- Priority Transit Gap Score: ${ward.priorityScore}/100

Nearest Pune Metro Stations:
${nearby
  .map(
    (s, i) =>
      `${i + 1}. ${s.station.name} (${s.station.line.toUpperCase()} Line) — ${s.distanceKm} km straight-line, coords [${s.station.lat}, ${s.station.lon}]`,
  )
  .join('\n')}

${customFocus ? `Planner Focus Note: ${customFocus}` : ''}

Return 3 feeder routes ranked 1 (highest two-wheeler congestion reduction) to 3.
For each route, provide realistic Pune road-aligned waypoints (3 to 4 [lat, lon] points starting near [${ward.lat}, ${ward.lon}] and ending at the target station coordinates), realistic stops, headwayMinutes (5-15), estimatedTravelMinutes, distanceKm, estimatedTwoWheelerReductionPct (8-35), dailyTwoWheelersDisplaced, and impactScore (40-99).
Write a concise, plain-language summaryBrief and keyBottleneck for municipal transit planners.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            keyBottleneck: { type: Type.STRING },
            summaryBrief: { type: Type.STRING },
            routes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  rank: { type: Type.INTEGER },
                  routeName: { type: Type.STRING },
                  targetStationName: { type: Type.STRING },
                  targetLine: { type: Type.STRING },
                  vehicleType: { type: Type.STRING },
                  headwayMinutes: { type: Type.INTEGER },
                  estimatedTravelMinutes: { type: Type.INTEGER },
                  distanceKm: { type: Type.NUMBER },
                  estimatedTwoWheelerReductionPct: { type: Type.NUMBER },
                  dailyTwoWheelersDisplaced: { type: Type.INTEGER },
                  impactScore: { type: Type.INTEGER },
                  stops: { type: Type.ARRAY, items: { type: Type.STRING } },
                  waypoints: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.ARRAY,
                      items: { type: Type.NUMBER },
                    },
                  },
                },
                required: [
                  'rank',
                  'routeName',
                  'targetStationName',
                  'targetLine',
                  'vehicleType',
                  'headwayMinutes',
                  'estimatedTravelMinutes',
                  'distanceKm',
                  'estimatedTwoWheelerReductionPct',
                  'dailyTwoWheelersDisplaced',
                  'impactScore',
                  'stops',
                  'waypoints',
                ],
              },
            },
          },
          required: ['keyBottleneck', 'summaryBrief', 'routes'],
        },
      },
    });

    const text = response.text;
    if (!text) {
      return buildHeuristicAnalysis(ward, lines);
    }

    const parsed = JSON.parse(text) as {
      keyBottleneck: string;
      summaryBrief: string;
      routes: FeederRouteProposal[];
    };

    const normalizedRoutes = (parsed.routes ?? []).slice(0, 3).map((r, idx) => ({
      ...r,
      rank: idx + 1,
      targetLine: (['purple', 'aqua', 'pink'].includes(r.targetLine)
        ? r.targetLine
        : nearby[idx]?.station.line ?? 'purple') as FeederRouteProposal['targetLine'],
      vehicleType: (['PMPML E-Bus', 'Mini Electric Shuttle', 'Peak Express Feeder'].includes(
        r.vehicleType,
      )
        ? r.vehicleType
        : 'PMPML E-Bus') as FeederRouteProposal['vehicleType'],
      waypoints:
        Array.isArray(r.waypoints) && r.waypoints.length >= 2
          ? (r.waypoints.map((pt) => [Number(pt[0]), Number(pt[1])]) as [number, number][])
          : ([
              [ward.lat, ward.lon],
              [
                nearby[idx]?.station.lat ?? ward.nearestStation.lat,
                nearby[idx]?.station.lon ?? ward.nearestStation.lon,
              ],
            ] as [number, number][]),
    }));

    return {
      wardId: ward.id,
      wardName: ward.name,
      source: 'gemini',
      generatedAt: new Date().toISOString(),
      keyBottleneck: parsed.keyBottleneck,
      summaryBrief: parsed.summaryBrief,
      routes: normalizedRoutes,
    };
  } catch (err) {
    console.error('Gemini API error, falling back to heuristic analysis:', err);
    return buildHeuristicAnalysis(ward, lines);
  }
}
