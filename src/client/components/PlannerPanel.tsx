import React, { useState } from 'react';
import {
  Sparkles,
  Bus,
  MapPin,
  Copy,
  Check,
  TrendingDown,
  Clock,
  Navigation,
  AlertTriangle,
} from 'lucide-react';
import type { CorridorAnalysisResponse, WardCluster } from '@shared/types';

interface PlannerPanelProps {
  selectedWard: WardCluster | null;
  analysis: CorridorAnalysisResponse | null;
  isAnalyzing: boolean;
  error: string | null;
  highlightedRouteRank: number | null;
  onHighlightRoute: (rank: number | null) => void;
  onAnalyze: (wardId: string, customFocus?: string) => void;
}

const LINE_BADGE: Record<string, string> = {
  purple: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
  aqua: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
  pink: 'bg-pink-500/20 text-pink-300 border-pink-500/40',
};

export const PlannerPanel: React.FC<PlannerPanelProps> = ({
  selectedWard,
  analysis,
  isAnalyzing,
  error,
  highlightedRouteRank,
  onHighlightRoute,
  onAnalyze,
}) => {
  const [customFocus, setCustomFocus] = useState('');
  const [copied, setCopied] = useState(false);

  const handleCopyBrief = async () => {
    if (!analysis) return;
    const text = `PunePulse AI Brief — ${analysis.wardName}\n\nBottleneck: ${analysis.keyBottleneck}\n\nPlanner Brief:\n${analysis.summaryBrief}\n\nRanked Feeder Corridors:\n${analysis.routes
      .map(
        (r) =>
          `${r.rank}. ${r.routeName} (${r.vehicleType}, every ${r.headwayMinutes}m) -> ${r.targetStationName} (${r.targetLine.toUpperCase()} Line) | -${r.estimatedTwoWheelerReductionPct}% 2W congestion (~${r.dailyTwoWheelersDisplaced.toLocaleString()} trips/day)`,
      )
      .join('\n')}`;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!selectedWard) {
    return (
      <aside className="flex h-full w-full flex-col items-center justify-center border-l border-slate-800 bg-slate-950 p-6 text-center">
        <div className="mb-3 rounded-2xl border border-slate-800 bg-slate-900 p-4 text-cyan-400">
          <MapPin className="h-7 w-7" />
        </div>
        <h2 className="text-base font-semibold text-white">Select a Pune Commuter Cluster</h2>
        <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-slate-400">
          Click any priority heatmap zone on the map to inspect population density, distance to the
          nearest Metro station, and generate Gemini-backed last-mile feeder routes.
        </p>
      </aside>
    );
  }

  return (
    <aside className="flex h-full w-full flex-col border-l border-slate-800 bg-slate-950 text-slate-100 overflow-hidden">
      {/* Ward Header */}
      <div className="border-b border-slate-800 p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span
                className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                  selectedWard.zoneType === 'high-density'
                    ? 'border-red-500/40 bg-red-500/15 text-red-300'
                    : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                }`}
              >
                {selectedWard.zoneType === 'high-density' ? 'High-Density Pocket' : 'Developing Zone'}
              </span>
              <span className="text-xs font-mono text-slate-400">
                Priority {selectedWard.priorityScore}/100
              </span>
            </div>
            <h2 className="mt-1.5 text-lg font-bold text-white">{selectedWard.name}</h2>
          </div>
        </div>

        {/* Key Metrics Grid */}
        <div className="mt-3 grid grid-cols-3 gap-2">
          <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Density</div>
            <div className="mt-0.5 text-sm font-bold text-white">
              {(selectedWard.densityPerKm2 / 1000).toFixed(1)}k
              <span className="text-[10px] font-normal text-slate-400"> /km²</span>
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">2W Share</div>
            <div className="mt-0.5 text-sm font-bold text-amber-300">
              {selectedWard.estimatedTwoWheelerShare}%
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Metro Gap</div>
            <div className="mt-0.5 text-sm font-bold text-cyan-300">
              {selectedWard.nearestStation.distanceKm} km
            </div>
          </div>
        </div>

        <div className="mt-2.5 flex items-center justify-between rounded-lg border border-slate-800/80 bg-slate-900/40 px-3 py-2 text-xs">
          <span className="text-slate-400">Nearest Metro:</span>
          <span className="font-medium text-slate-200">
            {selectedWard.nearestStation.name}{' '}
            <span
              className={`ml-1 rounded border px-1.5 py-0.5 text-[10px] uppercase ${
                LINE_BADGE[selectedWard.nearestStation.line]
              }`}
            >
              {selectedWard.nearestStation.line}
            </span>
          </span>
        </div>

        {/* Optional Planner Focus + Generate Button */}
        <div className="mt-3 space-y-2">
          <input
            type="text"
            value={customFocus}
            onChange={(e) => setCustomFocus(e.target.value)}
            placeholder="Optional focus (e.g., IT park peak hours, narrow roads)..."
            className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
          />
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={() => onAnalyze(selectedWard.id, customFocus.trim() || undefined)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-cyan-500/20 transition hover:from-cyan-400 hover:to-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" />
            {isAnalyzing ? 'Generating Feeder Routes with Gemini...' : 'Generate Optimal Feeder Routes'}
          </button>
        </div>
      </div>

      {/* Scrollable Results Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {analysis && analysis.wardId === selectedWard.id && (
          <>
            {/* Source Badge & Copy Brief */}
            <div className="flex items-center justify-between">
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                  analysis.source === 'gemini'
                    ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
                    : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                }`}
              >
                {analysis.source === 'gemini'
                  ? 'Gemini 2.5 Flash Live'
                  : 'Heuristic Preview (Set GEMINI_API_KEY)'}
              </span>
              <button
                type="button"
                onClick={handleCopyBrief}
                className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-300 hover:bg-slate-800"
              >
                {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                {copied ? 'Copied Brief' : 'Copy Brief'}
              </button>
            </div>

            {/* Plain-Language Justification Brief */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-cyan-400">
                Planner Justification Brief
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-200">{analysis.summaryBrief}</p>
              <div className="mt-2.5 border-t border-slate-800 pt-2 text-[11px] text-slate-400">
                <strong className="text-slate-300">Key Bottleneck:</strong> {analysis.keyBottleneck}
              </div>
            </div>

            {/* Ranked Feeder Corridors */}
            <div className="space-y-2.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Ranked Feeder Corridors (2W Congestion Impact)
              </div>

              {analysis.routes.map((route) => {
                const active = highlightedRouteRank === route.rank;
                return (
                  <div
                    key={route.rank}
                    onMouseEnter={() => onHighlightRoute(route.rank)}
                    onMouseLeave={() => onHighlightRoute(null)}
                    className={`rounded-xl border p-3 transition cursor-pointer ${
                      active
                        ? 'border-cyan-500/70 bg-slate-900'
                        : 'border-slate-800 bg-slate-900/50 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-cyan-500/20 text-[11px] font-bold text-cyan-300">
                          {route.rank}
                        </span>
                        <span className="text-xs font-bold text-white">{route.routeName}</span>
                      </div>
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[10px] uppercase ${
                          LINE_BADGE[route.targetLine]
                        }`}
                      >
                        {route.targetLine}
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
                      <span className="inline-flex items-center gap-1">
                        <Bus className="h-3 w-3 text-cyan-400" /> {route.vehicleType}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3 text-slate-400" /> {route.headwayMinutes}m headway
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Navigation className="h-3 w-3 text-slate-400" /> {route.distanceKm} km (
                        {route.estimatedTravelMinutes} min)
                      </span>
                    </div>

                    {/* 2-Wheeler Reduction Bar */}
                    <div className="mt-2.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="inline-flex items-center gap-1 text-emerald-300 font-medium">
                          <TrendingDown className="h-3 w-3" /> -{route.estimatedTwoWheelerReductionPct}%
                          Two-Wheeler Congestion
                        </span>
                        <span className="text-slate-400">
                          ~{route.dailyTwoWheelersDisplaced.toLocaleString()} trips/day
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400"
                          style={{ width: `${Math.min(100, route.estimatedTwoWheelerReductionPct * 2.5)}%` }}
                        />
                      </div>
                    </div>

                    {/* Stops */}
                    <div className="mt-2 text-[10px] text-slate-400">
                      Stops: {route.stops.join(' → ')}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </aside>
  );
};
