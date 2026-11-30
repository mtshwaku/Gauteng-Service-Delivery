import React, { useState } from 'react';
import { Layers, MapPin, Shield } from 'lucide-react';
import type { BootstrapPayload, Incident, InfrastructureAsset, UserRole } from '../types/platform.ts';

interface GisMapWorkspaceProps {
  data: BootstrapPayload;
  activeRole: UserRole;
}

export const GisMapWorkspace: React.FC<GisMapWorkspaceProps> = ({ data, activeRole }) => {
  const municipalities = data.municipalities ?? [];
  const [muniFilter, setMuniFilter] = useState('ALL');
  const [regionFilter, setRegionFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [showHotspots, setShowHotspots] = useState(true);
  const [showAssets, setShowAssets] = useState(true);
  const [publicPrivacyPreview, setPublicPrivacyPreview] = useState(activeRole === 'Public');
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(data.incidents[0] ?? null);
  const [selectedAsset, setSelectedAsset] = useState<InfrastructureAsset | null>(null);

  const visibleRegions = data.regions.filter(
    (r) => muniFilter === 'ALL' || r.municipalityId === muniFilter
  );

  const visibleIncidents = data.incidents.filter((inc) => {
    if (muniFilter !== 'ALL' && (inc.municipalityId ?? 'muni-jhb') !== muniFilter) return false;
    if (regionFilter !== 'ALL' && inc.regionId !== regionFilter) return false;
    if (categoryFilter !== 'ALL' && inc.categoryId !== categoryFilter) return false;
    return true;
  });

  // Compute ward hotspots
  const wardCounts = data.wards.map((ward) => {
    const count = visibleIncidents.filter((i) => i.wardId === ward.id).length;
    const overdue = visibleIncidents.filter((i) => i.wardId === ward.id && i.isOverdue).length;
    return { ward, count, overdue };
  });

  const pinColor = (inc: Incident) => {
    if (inc.isSensitive) return '#7c3aed';
    if (inc.isOverdue || inc.status === 'Escalated') return '#dc2626';
    if (inc.priority === 'High' || inc.priority === 'Critical') return '#d97706';
    if (inc.status === 'Closed' || inc.status === 'Work Completed') return '#15803d';
    return '#0f766e';
  };

  return (
    <div className="space-y-6">
      {/* GIS Filter & Layer Toolbar */}
      <div className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-800">
            <Layers className="w-4 h-4 text-rose-600" />
            <span>Gauteng Spatial GIS Layers</span>
          </div>
          <select
            value={muniFilter}
            onChange={(e) => {
              setMuniFilter(e.target.value);
              setRegionFilter('ALL');
            }}
            className="rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs"
          >
            <option value="ALL">All {municipalities.length || 9} Gauteng Municipalities</option>
            {municipalities.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.wardCount} Wards)
              </option>
            ))}
          </select>
          <select
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            className="rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs"
          >
            <option value="ALL">All Regions ({visibleRegions.length})</option>
            {visibleRegions.map((r) => (
              <option key={r.id} value={r.id}>
                {r.code} · {r.name}
              </option>
            ))}
          </select>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs"
          >
            <option value="ALL">All Categories</option>
            {data.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowHotspots(!showHotspots)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              showHotspots
                ? 'border-rose-400 bg-rose-100 text-rose-900'
                : 'border-rose-200 bg-white text-stone-700'
            }`}
          >
            Hotspot Clusters: {showHotspots ? 'On' : 'Off'}
          </button>
          <button
            type="button"
            onClick={() => setShowAssets(!showAssets)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              showAssets
                ? 'border-rose-400 bg-rose-100 text-rose-900'
                : 'border-rose-200 bg-white text-stone-700'
            }`}
          >
            Infrastructure Assets: {showAssets ? 'On' : 'Off'}
          </button>
          <button
            type="button"
            onClick={() => setPublicPrivacyPreview(!publicPrivacyPreview)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              publicPrivacyPreview
                ? 'border-rose-600 bg-rose-600 text-white'
                : 'border-rose-200 bg-white text-stone-700'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            POPIA Sensitive Mask: {publicPrivacyPreview ? 'Public Masked' : 'Official View'}
          </button>
        </div>
      </div>

      {/* Interactive Spatial Canvas + Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 rounded-xl border border-rose-200 bg-[#FFFDFC] p-4">
          <div className="flex items-center justify-between mb-3 text-xs text-stone-600">
            <span>Gauteng Province & {data.wards.length} Municipal Wards (EPSG:4326 Projection)</span>
            <span className="font-mono tabular-nums">{visibleIncidents.length} plotted incidents</span>
          </div>

          <div className="relative rounded-lg border border-rose-200 bg-[#FDF8F6] overflow-hidden">
            <svg viewBox="0 0 100 100" className="w-full h-[460px] select-none" role="img" aria-label="Gauteng Province GIS incident map">
              {/* Subtle spatial grid */}
              <defs>
                <pattern id="gisGrid" width="10" height="10" patternUnits="userSpaceOnUse">
                  <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#f5d0d6" strokeWidth="0.3" />
                </pattern>
              </defs>
              <rect width="100" height="100" fill="url(#gisGrid)" />

              {/* Approximate Gauteng Corridor Polygon */}
              <polygon
                points="36,6 68,10 84,36 78,66 64,88 36,94 14,88 8,54 16,28"
                fill="#ffffff"
                fillOpacity="0.9"
                stroke="#fda4af"
                strokeWidth="0.6"
              />

              {/* Major Arterial Highways N1 / M1 / N12 */}
              <path d="M 48 6 Q 51 35 50 56 T 42 94" fill="none" stroke="#e7e5e4" strokeWidth="0.9" strokeDasharray="1.5 1" />
              <path d="M 12 52 Q 44 48 75 36" fill="none" stroke="#e7e5e4" strokeWidth="0.9" strokeDasharray="1.5 1" />
              <text x="51.5" y="25" fontSize="2.3" fill="#78716c">M1 / N1 Corridor</text>
              <text x="15" y="49" fontSize="2.3" fill="#78716c">N12 / Ontdekkers</text>

              {/* Ward Hotspot Rings */}
              {showHotspots &&
                wardCounts.map(({ ward, count, overdue }) =>
                  count > 0 ? (
                    <g key={`hs-${ward.id}`}>
                      <circle
                        cx={ward.mapX}
                        cy={ward.mapY}
                        r={3.5 + count * 1.6}
                        fill={overdue > 0 ? '#e11d48' : '#fb7185'}
                        fillOpacity={0.14}
                        stroke={overdue > 0 ? '#e11d48' : '#fb7185'}
                        strokeOpacity={0.4}
                        strokeWidth="0.3"
                      />
                    </g>
                  ) : null
                )}

              {/* Featured & Active Ward Centroid Labels (prevents 529-label overlap) */}
              {wardCounts
                .filter(({ ward, count }) => {
                  if (muniFilter !== 'ALL' && ward.municipalityId !== muniFilter) return false;
                  if (regionFilter !== 'ALL' && ward.regionId !== regionFilter) return false;
                  return Boolean(ward.featured) || count > 0;
                })
                .map(({ ward }) => (
                  <g key={ward.id}>
                    <circle cx={ward.mapX} cy={ward.mapY} r="0.8" fill="#78716c" />
                    <text x={ward.mapX + 1.4} y={ward.mapY + 0.8} fontSize="2.2" fill="#57534e" fontWeight="600">
                      W{ward.number}
                    </text>
                  </g>
                ))}

              {/* Infrastructure Assets */}
              {showAssets &&
                data.assets.map((asset) => (
                  <g
                    key={asset.id}
                    className="cursor-pointer"
                    onClick={() => {
                      setSelectedAsset(asset);
                      setSelectedIncident(null);
                    }}
                  >
                    <rect
                      x={asset.mapX - 1.4}
                      y={asset.mapY - 1.4}
                      width="2.8"
                      height="2.8"
                      rx="0.4"
                      fill={asset.condition === 'Critical' ? '#9f1239' : '#292524'}
                      stroke="#ffffff"
                      strokeWidth="0.4"
                    />
                  </g>
                ))}

              {/* Incident Pins */}
              {visibleIncidents.map((inc) => {
                const ward = data.wards.find((w) => w.id === inc.wardId);
                const x = inc.isSensitive && publicPrivacyPreview ? (ward?.mapX ?? inc.mapX) : inc.mapX;
                const y = inc.isSensitive && publicPrivacyPreview ? (ward?.mapY ?? inc.mapY) : inc.mapY;
                const isSelected = selectedIncident?.id === inc.id;
                return (
                  <g
                    key={inc.id}
                    className="cursor-pointer"
                    onClick={() => {
                      setSelectedIncident(inc);
                      setSelectedAsset(null);
                    }}
                  >
                    {isSelected && (
                      <circle cx={x} cy={y} r="3.4" fill="none" stroke="#1c1917" strokeWidth="0.5" />
                    )}
                    <circle
                      cx={x}
                      cy={y}
                      r={inc.isSensitive && publicPrivacyPreview ? 2.6 : 1.9}
                      fill={pinColor(inc)}
                      fillOpacity={inc.isSensitive && publicPrivacyPreview ? 0.55 : 0.95}
                      stroke="#ffffff"
                      strokeWidth="0.45"
                    />
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Map Legend */}
          <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] text-stone-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-600 inline-block" /> Overdue / Escalated
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-600 inline-block" /> High / Critical
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-600 inline-block" /> Active Normal
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-700 inline-block" /> Completed / Closed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-stone-800 inline-block" /> Municipal Asset
            </span>
          </div>
        </div>

        {/* Right Inspector Panel */}
        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-6">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-rose-600" />
              <h2 className="text-base font-bold text-stone-900">Spatial Feature Inspector</h2>
            </div>

            {selectedIncident ? (
              <div className="mt-4 space-y-3 text-xs">
                <div className="flex items-center justify-between border-b border-rose-100 pb-2">
                  <span className="font-mono font-bold text-stone-900">
                    {selectedIncident.referenceNumber}
                  </span>
                  <span className="font-semibold text-rose-800">{selectedIncident.status}</span>
                </div>
                <p className="text-sm font-semibold text-stone-900">{selectedIncident.title}</p>
                <p className="text-stone-600 leading-relaxed">{selectedIncident.description}</p>
                <div className="pt-2 border-t border-rose-100 space-y-1 text-stone-600">
                  <p>
                    <strong className="text-stone-800">Department:</strong> {selectedIncident.departmentName}
                  </p>
                  <p>
                    <strong className="text-stone-800">Ward:</strong> Ward {selectedIncident.wardNumber} ({selectedIncident.suburb})
                  </p>
                  <p>
                    <strong className="text-stone-800">Location:</strong>{' '}
                    {selectedIncident.isSensitive && publicPrivacyPreview
                      ? `Masked to Ward ${selectedIncident.wardNumber} Centroid (POPIA Safety Rule)`
                      : selectedIncident.streetAddress}
                  </p>
                  <p className="font-mono">
                    <strong className="font-sans text-stone-800">Coordinates:</strong>{' '}
                    {selectedIncident.isSensitive && publicPrivacyPreview
                      ? 'Restricted'
                      : `${selectedIncident.lat.toFixed(4)}, ${selectedIncident.lng.toFixed(4)}`}
                  </p>
                </div>
              </div>
            ) : selectedAsset ? (
              <div className="mt-4 space-y-3 text-xs">
                <div className="flex items-center justify-between border-b border-rose-100 pb-2">
                  <span className="font-mono font-bold text-stone-900">{selectedAsset.assetCode}</span>
                  <span
                    className={`font-semibold ${
                      selectedAsset.condition === 'Critical' ? 'text-red-700' : 'text-amber-700'
                    }`}
                  >
                    {selectedAsset.condition}
                  </span>
                </div>
                <p className="text-sm font-semibold text-stone-900">{selectedAsset.name}</p>
                <p className="text-stone-600">
                  Asset Type: {selectedAsset.assetType} · Failures in last 90 days:{' '}
                  <span className="font-mono font-bold text-red-700 tabular-nums">
                    {selectedAsset.failuresLast90Days}
                  </span>
                </p>
                <p className="text-stone-600">
                  Recurring failure threshold exceeded — flagged for preventative capital maintenance review.
                </p>
              </div>
            ) : (
              <p className="mt-4 text-xs text-stone-500">
                Select any incident pin or municipal infrastructure asset square on the map to inspect spatial metadata.
              </p>
            )}
          </div>

          <div className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-6">
            <h3 className="text-sm font-bold text-stone-900">Recurring Asset Failure Watchlist</h3>
            <div className="mt-3 space-y-2.5 text-xs">
              {data.assets
                .slice()
                .sort((a, b) => b.failuresLast90Days - a.failuresLast90Days)
                .map((ast) => (
                  <button
                    key={ast.id}
                    type="button"
                    onClick={() => {
                      setSelectedAsset(ast);
                      setSelectedIncident(null);
                    }}
                    className="w-full text-left flex items-center justify-between border-b border-rose-100 pb-2 hover:bg-rose-50/70 rounded px-1"
                  >
                    <div>
                      <p className="font-medium text-stone-900">{ast.name}</p>
                      <p className="font-mono text-[11px] text-stone-500">{ast.assetCode}</p>
                    </div>
                    <span className="font-mono tabular-nums font-semibold text-red-700">
                      {ast.failuresLast90Days} faults / 90d
                    </span>
                  </button>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
