import { GoogleGenAI, Type } from '@google/genai';
import { haversineKm } from '../data/puneWards.js';
function getTopNearbyStations(ward, lines, count = 3) {
    const all = [];
    for (const line of lines) {
        for (const station of line.stations) {
            all.push({
                station,
                distanceKm: Number(haversineKm(ward.lat, ward.lon, station.lat, station.lon).toFixed(2)),
            });
        }
    }
    all.sort((a, b) => a.distanceKm - b.distanceKm);
    // Pick distinct station names/lines where possible
    const picked = [];
    const seenNames = new Set();
    for (const item of all) {
        if (seenNames.has(item.station.name))
            continue;
        seenNames.add(item.station.name);
        picked.push(item);
        if (picked.length >= count)
            break;
    }
    return picked;
}
function buildMidpoint(a, b, latOffset = 0.0025, lonOffset = -0.002) {
    return [
        Number(((a[0] + b[0]) / 2 + latOffset).toFixed(5)),
        Number(((a[1] + b[1]) / 2 + lonOffset).toFixed(5)),
    ];
}
export function buildHeuristicAnalysis(ward, lines) {
    const nearby = getTopNearbyStations(ward, lines, 3);
    const routes = nearby.map((target, idx) => {
        const rank = idx + 1;
        const roadFactor = 1.28 + idx * 0.06;
        const distanceKm = Number((target.distanceKm * roadFactor).toFixed(1));
        const speedKmh = idx === 0 ? 19 : idx === 1 ? 17 : 21;
        const estimatedTravelMinutes = Math.max(8, Math.round((distanceKm / speedKmh) * 60));
        const headwayMinutes = rank === 1 ? 6 : rank === 2 ? 10 : 12;
        const baseReduction = Math.max(9, Math.min(34, Math.round((ward.estimatedTwoWheelerShare * 0.42) / (1 + idx * 0.35))));
        const twoWheelerCommuters = Math.round(ward.dailyCommuters * (ward.estimatedTwoWheelerShare / 100));
        const dailyTwoWheelersDisplaced = Math.round(twoWheelerCommuters * (baseReduction / 100));
        const impactScore = Math.max(45, Math.min(98, Math.round(ward.priorityScore - idx * 11)));
        const vehicleType = rank === 1 ? 'Peak Express Feeder' : rank === 2 ? 'PMPML E-Bus' : 'Mini Electric Shuttle';
        const start = [ward.lat, ward.lon];
        const end = [target.station.lat, target.station.lon];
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
export async function analyzeWardWithGemini(ward, lines, customFocus) {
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
        .map((s, i) => `${i + 1}. ${s.station.name} (${s.station.line.toUpperCase()} Line) — ${s.distanceKm} km straight-line, coords [${s.station.lat}, ${s.station.lon}]`)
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
        const parsed = JSON.parse(text);
        const normalizedRoutes = (parsed.routes ?? []).slice(0, 3).map((r, idx) => ({
            ...r,
            rank: idx + 1,
            targetLine: (['purple', 'aqua', 'pink'].includes(r.targetLine)
                ? r.targetLine
                : nearby[idx]?.station.line ?? 'purple'),
            vehicleType: (['PMPML E-Bus', 'Mini Electric Shuttle', 'Peak Express Feeder'].includes(r.vehicleType)
                ? r.vehicleType
                : 'PMPML E-Bus'),
            waypoints: Array.isArray(r.waypoints) && r.waypoints.length >= 2
                ? r.waypoints.map((pt) => [Number(pt[0]), Number(pt[1])])
                : [
                    [ward.lat, ward.lon],
                    [
                        nearby[idx]?.station.lat ?? ward.nearestStation.lat,
                        nearby[idx]?.station.lon ?? ward.nearestStation.lon,
                    ],
                ],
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
    }
    catch (err) {
        console.error('Gemini API error, falling back to heuristic analysis:', err);
        return buildHeuristicAnalysis(ward, lines);
    }
}
