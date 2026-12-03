import { describe, it, expect } from 'vitest';
import { computeWardClusters, haversineKm } from './puneWards.js';
import { PUNE_METRO_LINES } from './puneMetro.js';
import { buildHeuristicAnalysis } from '../services/geminiPlanner.js';
describe('PunePulse AI Mobility Dataset & Planner', () => {
    it('computes haversine distance accurately', () => {
        const dist = haversineKm(18.5245, 73.8545, 18.5325, 73.8485);
        expect(dist).toBeGreaterThan(0.5);
        expect(dist).toBeLessThan(2.0);
    });
    it('computes priority scores and nearest Metro stations for all Pune wards', () => {
        const wards = computeWardClusters(PUNE_METRO_LINES);
        expect(wards.length).toBeGreaterThan(20);
        for (const w of wards) {
            expect(w.priorityScore).toBeGreaterThanOrEqual(15);
            expect(w.priorityScore).toBeLessThanOrEqual(99);
            expect(w.nearestStation.distanceKm).toBeGreaterThan(0);
        }
        // Sorted descending by priorityScore
        expect(wards[0].priorityScore).toBeGreaterThanOrEqual(wards[wards.length - 1].priorityScore);
    });
    it('generates 3 ranked feeder routes in heuristic fallback mode', () => {
        const wards = computeWardClusters(PUNE_METRO_LINES);
        const analysis = buildHeuristicAnalysis(wards[0], PUNE_METRO_LINES);
        expect(analysis.routes).toHaveLength(3);
        expect(analysis.routes[0].rank).toBe(1);
        expect(analysis.routes[0].waypoints.length).toBeGreaterThanOrEqual(2);
        expect(analysis.summaryBrief.length).toBeGreaterThan(20);
    });
});
