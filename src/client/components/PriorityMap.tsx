import React, { useEffect } from 'react';
import {
  Circle,
  CircleMarker,
  MapContainer,
  Polyline,
  Popup,
  TileLayer,
  Tooltip,
  useMap,
} from 'react-leaflet';
import type {
  CorridorAnalysisResponse,
  MetroLine,
  MetroLineId,
  WardCluster,
} from '@shared/types';

interface PriorityMapProps {
  wards: WardCluster[];
  metroLines: MetroLine[];
  visibleLines: Record<MetroLineId, boolean>;
  selectedWard: WardCluster | null;
  analysis: CorridorAnalysisResponse | null;
  highlightedRouteRank: number | null;
  onSelectWard: (ward: WardCluster) => void;
}

function priorityColor(score: number): string {
  if (score >= 78) return '#ef4444'; // Critical underserved
  if (score >= 62) return '#f97316'; // High priority
  if (score >= 46) return '#eab308'; // Moderate
  return '#22c55e'; // Lower / developing
}

const MapFocusController: React.FC<{ selectedWard: WardCluster | null }> = ({ selectedWard }) => {
  const map = useMap();
  useEffect(() => {
    if (selectedWard) {
      map.flyTo([selectedWard.lat, selectedWard.lon], 13, { duration: 0.7 });
    }
  }, [selectedWard, map]);
  return null;
};

export const PriorityMap: React.FC<PriorityMapProps> = ({
  wards,
  metroLines,
  visibleLines,
  selectedWard,
  analysis,
  highlightedRouteRank,
  onSelectWard,
}) => {
  return (
    <div className="relative h-full w-full">
      <MapContainer
        center={[18.528, 73.848]}
        zoom={12}
        className="h-full w-full z-0"
        zoomControl={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapFocusController selectedWard={selectedWard} />

        {/* Priority Heatmap Clusters */}
        {wards.map((ward) => {
          const color = priorityColor(ward.priorityScore);
          const isSelected = selectedWard?.id === ward.id;
          return (
            <React.Fragment key={ward.id}>
              {/* Outer soft heat halo */}
              <Circle
                center={[ward.lat, ward.lon]}
                radius={ward.radiusMeters}
                pathOptions={{
                  color: isSelected ? '#ffffff' : color,
                  weight: isSelected ? 2.5 : 1,
                  opacity: isSelected ? 0.95 : 0.45,
                  fillColor: color,
                  fillOpacity: isSelected ? 0.36 : 0.22,
                  dashArray: ward.zoneType === 'developing' ? '6 4' : undefined,
                }}
                eventHandlers={{
                  click: () => onSelectWard(ward),
                }}
              >
                <Tooltip direction="top" offset={[0, -8]} opacity={0.95}>
                  <div className="text-xs leading-tight">
                    <div className="font-semibold text-slate-900">{ward.name}</div>
                    <div className="text-slate-700">
                      Priority: <strong>{ward.priorityScore}/100</strong> •{' '}
                      {ward.densityPerKm2.toLocaleString()}/km²
                    </div>
                    <div className="text-slate-600">
                      Nearest: {ward.nearestStation.name} ({ward.nearestStation.distanceKm} km)
                    </div>
                  </div>
                </Tooltip>
              </Circle>

              {/* Center core marker */}
              <CircleMarker
                center={[ward.lat, ward.lon]}
                radius={isSelected ? 7 : 4.5}
                pathOptions={{
                  color: '#0f172a',
                  weight: 1.5,
                  fillColor: color,
                  fillOpacity: 0.95,
                }}
                eventHandlers={{
                  click: () => onSelectWard(ward),
                }}
              />
            </React.Fragment>
          );
        })}

        {/* Pune Metro Corridors & Stations */}
        {metroLines
          .filter((line) => visibleLines[line.id])
          .map((line) => (
            <React.Fragment key={line.id}>
              <Polyline
                positions={line.stations.map((s) => [s.lat, s.lon])}
                pathOptions={{
                  color: line.color,
                  weight: 4,
                  opacity: 0.9,
                }}
              />
              {line.stations.map((station) => (
                <CircleMarker
                  key={station.id}
                  center={[station.lat, station.lon]}
                  radius={station.isInterchange ? 5.5 : 3.5}
                  pathOptions={{
                    color: '#ffffff',
                    weight: station.isInterchange ? 2 : 1,
                    fillColor: line.color,
                    fillOpacity: 1,
                  }}
                >
                  <Popup>
                    <div className="text-xs">
                      <div className="font-bold">{station.name}</div>
                      <div className="text-slate-300">{line.name}</div>
                      {station.isInterchange && (
                        <span className="mt-1 inline-block rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-amber-300">
                          Interchange Hub
                        </span>
                      )}
                    </div>
                  </Popup>
                </CircleMarker>
              ))}
            </React.Fragment>
          ))}

        {/* Gemini-Generated Feeder Routes */}
        {analysis?.routes.map((route) => {
          const isHighlighted = highlightedRouteRank === null || highlightedRouteRank === route.rank;
          return (
            <Polyline
              key={`${analysis.wardId}-${route.rank}`}
              positions={route.waypoints}
              pathOptions={{
                color: route.rank === 1 ? '#38bdf8' : route.rank === 2 ? '#34d399' : '#f472b6',
                weight: route.rank === 1 ? 5 : 3.5,
                opacity: isHighlighted ? 0.95 : 0.25,
                dashArray: '8 6',
              }}
            >
              <Tooltip sticky>
                <div className="text-xs">
                  <div className="font-bold">
                    #{route.rank} {route.routeName}
                  </div>
                  <div>
                    {route.vehicleType} • Every {route.headwayMinutes} min •{' '}
                    {route.estimatedTwoWheelerReductionPct}% 2W reduction
                  </div>
                </div>
              </Tooltip>
            </Polyline>
          );
        })}
      </MapContainer>

      {/* Map Legend Overlay */}
      <div className="pointer-events-none absolute bottom-4 left-4 z-[400] rounded-xl border border-slate-800 bg-slate-950/90 px-3.5 py-2.5 text-xs backdrop-blur-md shadow-xl">
        <div className="mb-1.5 font-semibold text-slate-200">Transit-Gap Priority</div>
        <div className="flex items-center gap-3 text-[11px] text-slate-300">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-red-500" /> Critical (78+)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-orange-500" /> High (62–77)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-yellow-500" /> Moderate
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border border-dashed border-emerald-400 bg-emerald-500/40" />{' '}
            Developing
          </span>
        </div>
      </div>
    </div>
  );
};
