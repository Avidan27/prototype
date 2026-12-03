import { useEffect, useMemo, useState } from 'react';
import { Train, Layers, Activity } from 'lucide-react';
import type {
  CorridorAnalysisResponse,
  MetroLine,
  MetroLineId,
  WardCluster,
} from '@shared/types';
import { PUNE_METRO_LINES } from '@shared/puneMetro';
import { computeWardClusters } from '@shared/puneWards';
import { buildHeuristicAnalysis } from '@shared/heuristicPlanner';
import { PriorityMap } from './components/PriorityMap';
import { PlannerPanel } from './components/PlannerPanel';

export default function App() {
  const [wards, setWards] = useState<WardCluster[]>([]);
  const [metroLines, setMetroLines] = useState<MetroLine[]>([]);
  const [includeDeveloping, setIncludeDeveloping] = useState(false);
  const [visibleLines, setVisibleLines] = useState<Record<MetroLineId, boolean>>({
    purple: true,
    aqua: true,
    pink: true,
  });
  const [selectedWard, setSelectedWard] = useState<WardCluster | null>(null);
  const [analysis, setAnalysis] = useState<CorridorAnalysisResponse | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [highlightedRouteRank, setHighlightedRouteRank] = useState<number | null>(null);
  const [geminiReady, setGeminiReady] = useState<boolean | null>(null);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => {
        if (!r.ok) throw new Error('Health check unavailable');
        return r.json();
      })
      .then((d) => setGeminiReady(Boolean(d.geminiConfigured)))
      .catch(() => setGeminiReady(false));

    fetch('/api/mobility-data')
      .then((r) => {
        if (!r.ok) throw new Error('API unavailable');
        return r.json();
      })
      .then((data: { wards: WardCluster[]; metroLines: MetroLine[] }) => {
        setWards(data.wards);
        setMetroLines(data.metroLines);
        if (data.wards.length > 0) {
          setSelectedWard(data.wards[0]);
        }
      })
      .catch(() => {
        // Static hosting fallback (e.g. GitHub Pages)
        const localWards = computeWardClusters(PUNE_METRO_LINES);
        setWards(localWards);
        setMetroLines(PUNE_METRO_LINES);
        if (localWards.length > 0) {
          setSelectedWard(localWards[0]);
        }
      });
  }, []);

  const filteredWards = useMemo(() => {
    if (includeDeveloping) return wards;
    return wards.filter((w) => w.zoneType === 'high-density');
  }, [wards, includeDeveloping]);

  const handleSelectWard = (ward: WardCluster) => {
    setSelectedWard(ward);
    setError(null);
    if (analysis && analysis.wardId !== ward.id) {
      setAnalysis(null);
    }
  };

  const handleAnalyze = async (wardId: string, customFocus?: string) => {
    setIsAnalyzing(true);
    setError(null);
    try {
      const res = await fetch('/api/analyze-cluster', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ wardId, customFocus }),
      });
      if (!res.ok) {
        throw new Error(`Server returned ${res.status}`);
      }
      const data = (await res.json()) as CorridorAnalysisResponse;
      setAnalysis(data);
    } catch {
      const ward = wards.find((w) => w.id === wardId);
      if (ward) {
        setAnalysis(buildHeuristicAnalysis(ward, metroLines));
      } else {
        setError(`Ward '${wardId}' not found`);
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  const toggleLine = (id: MetroLineId) => {
    setVisibleLines((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-slate-950 text-slate-100">
      {/* Top Command Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-950 px-4 py-2.5">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-md shadow-cyan-500/20">
            <Train className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold tracking-tight text-white">PunePulse AI</h1>
              <span className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">
                Maha Metro • PMPML
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Last-Mile Feeder Route &amp; Two-Wheeler Congestion Planner
            </p>
          </div>
        </div>

        {/* Controls: Zone Filter + Metro Line Toggles + Gemini Status */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setIncludeDeveloping((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              includeDeveloping
                ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-600'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            {includeDeveloping ? 'Showing: High-Density + Developing' : 'Filter: High-Density Only'}
          </button>

          <div className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/70 p-1">
            {(
              [
                { id: 'purple', label: 'Purple', dot: 'bg-purple-500' },
                { id: 'aqua', label: 'Aqua', dot: 'bg-cyan-500' },
                { id: 'pink', label: 'Pink', dot: 'bg-pink-500' },
              ] as const
            ).map((line) => (
              <button
                key={line.id}
                type="button"
                onClick={() => toggleLine(line.id)}
                className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium transition ${
                  visibleLines[line.id]
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${line.dot}`} />
                {line.label}
              </button>
            ))}
          </div>

          <div
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] ${
              geminiReady
                ? 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300'
                : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
            }`}
          >
            <Activity className="h-3 w-3" />
            {geminiReady ? 'Gemini API Ready' : 'Heuristic Mode'}
          </div>
        </div>
      </header>

      {/* Single-Screen Split Workspace */}
      <main className="flex flex-1 overflow-hidden">
        <div className="flex-1 min-w-0">
          <PriorityMap
            wards={filteredWards}
            metroLines={metroLines}
            visibleLines={visibleLines}
            selectedWard={selectedWard}
            analysis={analysis}
            highlightedRouteRank={highlightedRouteRank}
            onSelectWard={handleSelectWard}
          />
        </div>
        <div className="w-[340px] lg:w-[400px] xl:w-[430px] shrink-0">
          <PlannerPanel
            selectedWard={selectedWard}
            analysis={analysis}
            isAnalyzing={isAnalyzing}
            error={error}
            highlightedRouteRank={highlightedRouteRank}
            onHighlightRoute={setHighlightedRouteRank}
            onAnalyze={handleAnalyze}
          />
        </div>
      </main>
    </div>
  );
}
