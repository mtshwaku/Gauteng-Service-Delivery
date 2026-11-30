import React, { useEffect, useRef, useState } from 'react';
import mermaid from 'mermaid';
import { Code2, Copy, Download, FileSpreadsheet, FileText, Network } from 'lucide-react';

interface DiagramSpec {
  id: string;
  number: number;
  title: string;
  methodology: string;
  summary: string;
  mermaid: string;
}

interface DeliverableDoc {
  id: string;
  docNumber: string;
  title: string;
  category: string;
  version: string;
  originator: string;
  checker: string;
  approver: string;
  summary: string;
  sections: {
    heading: string;
    body: string;
    table?: { headers: string[]; rows: string[][] };
  }[];
}

interface CapacityScenario {
  tier: string;
  registeredUsers: number;
  peakConcurrent: number;
  dailyIncidents: number;
  monthlyMediaGb: number;
  monthlySms: number;
  monthlyWhatsapp: number;
  monthlyUssdSessions: number;
  computeSpec: string;
  estMonthlyCloudZar: number;
}

interface FinancialRow {
  category: string;
  basis: string;
  small5YrZar: number;
  medium5YrZar: number;
  large5YrZar: number;
}

interface CatalogPayload {
  diagrams: DiagramSpec[];
  deliverables: DeliverableDoc[];
  capacityScenarios: CapacityScenario[];
  financialTco: FinancialRow[];
  sqlMigration: string;
  openApiYaml: string;
}

mermaid.initialize({
  startOnLoad: false,
  theme: 'neutral',
  securityLevel: 'loose',
  fontFamily: 'DM Sans, sans-serif',
});

export const ArchitectureSuite: React.FC = () => {
  const [catalog, setCatalog] = useState<CatalogPayload | null>(null);
  const [subTab, setSubTab] = useState<'overview' | 'diagrams' | 'deliverables' | 'schemas'>('overview');
  const [selectedDiagram, setSelectedDiagram] = useState<DiagramSpec | null>(null);
  const [editableMermaid, setEditableMermaid] = useState('');
  const [diagramSvg, setDiagramSvg] = useState('');
  const [diagramError, setDiagramError] = useState('');
  const [copiedSource, setCopiedSource] = useState(false);

  const [selectedDoc, setSelectedDoc] = useState<DeliverableDoc | null>(null);
  const [docCategoryFilter, setDocCategoryFilter] = useState('ALL');
  const renderIdRef = useRef(0);

  useEffect(() => {
    fetch('/api/architecture/catalog')
      .then((r) => r.json())
      .then((json: CatalogPayload) => {
        setCatalog(json);
        if (json.diagrams.length > 0) {
          setSelectedDiagram(json.diagrams[0]);
          setEditableMermaid(json.diagrams[0].mermaid);
        }
        if (json.deliverables.length > 0) {
          setSelectedDoc(json.deliverables[0]);
        }
      });
  }, []);

  useEffect(() => {
    if (!editableMermaid.trim()) return;
    const currentId = ++renderIdRef.current;
    setDiagramError('');
    mermaid
      .render(`mermaid-svg-${currentId}`, editableMermaid)
      .then(({ svg }) => {
        if (renderIdRef.current === currentId) {
          setDiagramSvg(svg);
        }
      })
      .catch((err) => {
        if (renderIdRef.current === currentId) {
          setDiagramError(err instanceof Error ? err.message : 'Diagram syntax error');
        }
      });
  }, [editableMermaid]);

  if (!catalog) {
    return (
      <div className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-8 text-sm text-stone-600">
        Loading Enterprise Architecture & Deliverables Suite...
      </div>
    );
  }

  const formatZar = (n: number) => `R ${n.toLocaleString('en-ZA')}`;

  const totalTco = catalog.financialTco.reduce(
    (acc, r) => ({
      small: acc.small + r.small5YrZar,
      medium: acc.medium + r.medium5YrZar,
      large: acc.large + r.large5YrZar,
    }),
    { small: 0, medium: 0, large: 0 }
  );

  const downloadTextFile = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Sub-Navigation Bar */}
      <div className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-stone-900">
            Enterprise Architecture, 18 Diagrams & 21 Municipal Deliverables
          </h2>
          <p className="text-xs text-stone-500">
            TOGAF ADM · C4 Model · POPIA / MFMA / Municipal Systems Act · Downloadable Word (.docx), Excel (.xlsx), PostGIS SQL & OpenAPI 3.1
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 bg-rose-50 border border-rose-200 p-1 rounded-lg">
          {(
            [
              { id: 'overview', label: 'Architecture, TCO & Scaling' },
              { id: 'diagrams', label: '18 Diagrams (Mermaid)' },
              { id: 'deliverables', label: '21 Docs (Word / Excel)' },
              { id: 'schemas', label: 'SQL & OpenAPI Spec' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                subTab === t.id
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-stone-700 hover:bg-rose-100/70'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. OVERVIEW TAB */}
      {subTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-6">
              <h3 className="text-base font-bold text-stone-900">
                Architecture Decision Record: Modular Monolith vs Microservices
              </h3>
              <p className="mt-2 text-xs text-stone-600 leading-relaxed">
                For Phases 1–8 (City of Johannesburg pilot through Gauteng metro rollout), Gauteng Service Delivary Reporting Platform adopts a <strong>Modular Monolith</strong> deployed across Multi-AZ containers in South Africa (<span className="font-mono">af-south-1</span>) backed by PostgreSQL 16 + PostGIS 3.4 and Redis Streams.
              </p>
              <ul className="mt-3 space-y-1.5 text-xs text-stone-700 list-disc pl-4">
                <li>Eliminates inter-service network latency and distributed transaction complexity during pilot delivery.</li>
                <li>Maintains strict internal domain module boundaries (Omnichannel Adapter, Routing, SLA, GIS, Work Orders) for clean extraction at &gt;1M national users.</li>
                <li>Reduces pilot cloud footprint by ~45% and aligns with South African municipal engineering skill availability.</li>
              </ul>
            </div>

            <div className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-6">
              <h3 className="text-base font-bold text-stone-900">
                10-Phase Implementation & National Expansion Roadmap
              </h3>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                {[
                  'P1: Stakeholder Consultation',
                  'P2: Enterprise Architecture',
                  'P3: Core MVP Engine',
                  'P4: Web/PWA & WhatsApp',
                  'P5: Mobile App, USSD & SMS',
                  'P6: GIS, Dashboards & Entity Sync',
                  'P7: Selected CoJ Ward Pilot',
                  'P8: Citywide CoJ Rollout',
                  'P9: Multi-Municipality Scale',
                  'P10: Predictive Asset Analytics',
                ].map((phase) => (
                  <div
                    key={phase}
                    className="rounded-lg border border-rose-200 bg-[#FFF5F5] px-3 py-2 font-medium text-stone-800"
                  >
                    {phase}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Capacity Scenarios */}
          <div className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-6">
            <h3 className="text-base font-bold text-stone-900">
              Capacity & Scalability Scenarios (10,000 to 10,000,000 Registered Users)
            </h3>
            <p className="mt-1 text-xs text-stone-500">
              Assumptions: 1.5–1.8% active reporting rate per day; 2.2 MB average photo payload compressed client-side; 2–3 notification messages per incident.
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-rose-200 text-stone-500">
                    <th className="py-2 pr-3">Scale Tier</th>
                    <th className="py-2 pr-3 text-right">Concurrent</th>
                    <th className="py-2 pr-3 text-right">Daily Incidents</th>
                    <th className="py-2 pr-3 text-right">Media / Mo</th>
                    <th className="py-2 pr-3 text-right">WhatsApp / Mo</th>
                    <th className="py-2 pr-3 text-right">USSD / Mo</th>
                    <th className="py-2 text-right">Est. Cloud / Mo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rose-100">
                  {catalog.capacityScenarios.map((c) => (
                    <tr key={c.tier}>
                      <td className="py-2.5 pr-3 font-medium text-stone-900">{c.tier}</td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums">{c.peakConcurrent.toLocaleString()}</td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums">{c.dailyIncidents.toLocaleString()}</td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums">{c.monthlyMediaGb} GB</td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums">{c.monthlyWhatsapp.toLocaleString()}</td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums">{c.monthlyUssdSessions.toLocaleString()}</td>
                      <td className="py-2.5 text-right font-mono tabular-nums font-semibold text-rose-700">
                        {formatZar(c.estMonthlyCloudZar)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 5-Year ZAR Financial TCO */}
          <div className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-stone-900">
                  5-Year Total Cost of Ownership (South African Rand — ZAR)
                </h3>
                <p className="mt-1 text-xs text-stone-500">
                  All figures below are transparent planning estimates pending formal MFMA tender & ICASA WASP quotations.
                </p>
              </div>
              <a
                href="/api/export/xlsx/FIN-001"
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-rose-700 whitespace-nowrap shrink-0"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                Download Excel Model (.xlsx)
              </a>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-rose-200 text-stone-500">
                    <th className="py-2 pr-3">Cost Component</th>
                    <th className="py-2 pr-3">Pricing Basis</th>
                    <th className="py-2 pr-3 text-right">Small (5-Yr)</th>
                    <th className="py-2 pr-3 text-right">CoJ Pilot / Med (5-Yr)</th>
                    <th className="py-2 text-right">National / Large (5-Yr)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rose-100">
                  {catalog.financialTco.map((r) => (
                    <tr key={r.category}>
                      <td className="py-2.5 pr-3 font-medium text-stone-900">{r.category}</td>
                      <td className="py-2.5 pr-3 text-stone-500">{r.basis}</td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums">{formatZar(r.small5YrZar)}</td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums">{formatZar(r.medium5YrZar)}</td>
                      <td className="py-2.5 text-right font-mono tabular-nums">{formatZar(r.large5YrZar)}</td>
                    </tr>
                  ))}
                  <tr className="bg-rose-50 font-bold text-stone-900">
                    <td className="py-3 pr-3" colSpan={2}>TOTAL 5-YEAR ESTIMATED TCO (EXCL. VAT)</td>
                    <td className="py-3 pr-3 text-right font-mono tabular-nums">{formatZar(totalTco.small)}</td>
                    <td className="py-3 pr-3 text-right font-mono tabular-nums text-rose-800">{formatZar(totalTco.medium)}</td>
                    <td className="py-3 text-right font-mono tabular-nums">{formatZar(totalTco.large)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 2. 18 ARCHITECTURAL DIAGRAMS TAB */}
      {subTab === 'diagrams' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 rounded-xl border border-rose-200 bg-[#FFFDFC] p-4 max-h-[680px] overflow-y-auto space-y-1">
            {catalog.diagrams.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  setSelectedDiagram(d);
                  setEditableMermaid(d.mermaid);
                }}
                className={`w-full text-left rounded-lg px-3 py-2.5 text-xs transition-colors ${
                  selectedDiagram?.id === d.id
                    ? 'bg-rose-100 text-rose-950 font-semibold border border-rose-300'
                    : 'text-stone-700 hover:bg-rose-50/70'
                }`}
              >
                <span className="font-mono text-stone-400 mr-2">{String(d.number).padStart(2, '0')}.</span>
                {d.title}
              </button>
            ))}
          </div>

          <div className="lg:col-span-8 space-y-4">
            {selectedDiagram && (
              <div className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rose-100 pb-4">
                  <div>
                    <p className="text-xs font-medium text-rose-700">{selectedDiagram.methodology}</p>
                    <h3 className="text-lg font-bold text-stone-900">
                      {selectedDiagram.number}. {selectedDiagram.title}
                    </h3>
                    <p className="mt-1 text-xs text-stone-600">{selectedDiagram.summary}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(editableMermaid);
                        setCopiedSource(true);
                        setTimeout(() => setCopiedSource(false), 1800);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-rose-50 whitespace-nowrap shrink-0"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      {copiedSource ? 'Copied' : 'Copy Mermaid'}
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadTextFile(`${selectedDiagram.id}.mmd`, editableMermaid)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-700 whitespace-nowrap shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download .mmd
                    </button>
                  </div>
                </div>

                {/* Live Mermaid Render */}
                <div className="mt-4 rounded-lg border border-rose-200 bg-[#FDF8F6] p-4 overflow-x-auto min-h-[280px] flex items-center justify-center">
                  {diagramError ? (
                    <p className="text-xs text-red-700 font-mono">{diagramError}</p>
                  ) : (
                    <div
                      className="w-full flex justify-center"
                      dangerouslySetInnerHTML={{ __html: diagramSvg }}
                    />
                  )}
                </div>

                {/* Editable Mermaid Source */}
                <div className="mt-4">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-stone-700 mb-1.5">
                    <Network className="w-3.5 h-3.5 text-rose-600" />
                    Editable Mermaid Diagram Source
                  </label>
                  <textarea
                    rows={7}
                    value={editableMermaid}
                    onChange={(e) => setEditableMermaid(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-stone-900 text-stone-100 p-3 text-xs font-mono"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. 21 DELIVERABLES & WORD/EXCEL EXPORTS TAB */}
      {subTab === 'deliverables' && (
        <div className="space-y-6">
          {/* Quick Excel Bundle Strip */}
          <div className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-4 flex flex-wrap items-center justify-between gap-4">
            <span className="text-xs font-semibold text-stone-800">
              Supporting Microsoft Excel Workbooks (.xlsx):
            </span>
            <div className="flex flex-wrap gap-2">
              <a
                href="/api/export/xlsx/FIN-001"
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-[#FFF5F5] px-3 py-1.5 text-xs font-medium text-stone-800 hover:bg-rose-100"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-rose-700" />
                FIN-001 Financial & Capacity (.xlsx)
              </a>
              <a
                href="/api/export/xlsx/RTM-001"
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-[#FFF5F5] px-3 py-1.5 text-xs font-medium text-stone-800 hover:bg-rose-100"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-rose-700" />
                RTM-001 Traceability Matrix (.xlsx)
              </a>
              <a
                href="/api/export/xlsx/RSK-001"
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-[#FFF5F5] px-3 py-1.5 text-xs font-medium text-stone-800 hover:bg-rose-100"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-rose-700" />
                RSK-001 Risk Register & RACI (.xlsx)
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4 rounded-xl border border-rose-200 bg-[#FFFDFC] p-4 space-y-3">
              <select
                value={docCategoryFilter}
                onChange={(e) => setDocCategoryFilter(e.target.value)}
                className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs"
              >
                <option value="ALL">All 21 Deliverables</option>
                <option value="Requirements">Requirements (BRS, FRS, SRS)</option>
                <option value="Architecture & Design">Architecture & Design</option>
                <option value="Security & Telecoms">Security & Telecoms</option>
                <option value="Operations & Governance">Operations & Governance</option>
                <option value="Commercial & QA">Commercial & QA</option>
              </select>

              <div className="max-h-[540px] overflow-y-auto space-y-1">
                {catalog.deliverables
                  .filter((d) => docCategoryFilter === 'ALL' || d.category === docCategoryFilter)
                  .map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setSelectedDoc(d)}
                      className={`w-full text-left rounded-lg px-3 py-2.5 text-xs transition-colors ${
                        selectedDoc?.id === d.id
                          ? 'bg-rose-100 text-rose-950 font-semibold border border-rose-300'
                          : 'text-stone-700 hover:bg-rose-50/70'
                      }`}
                    >
                      <p className="font-mono text-[10px] text-stone-500">{d.docNumber}</p>
                      <p className="mt-0.5">{d.title}</p>
                    </button>
                  ))}
              </div>
            </div>

            <div className="lg:col-span-8">
              {selectedDoc && (
                <div className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-rose-100 pb-4">
                    <div>
                      <p className="font-mono text-xs text-rose-700">
                        {selectedDoc.docNumber} · Rev {selectedDoc.version}
                      </p>
                      <h3 className="mt-1 text-xl font-bold text-stone-900">{selectedDoc.title}</h3>
                      <p className="mt-2 text-xs text-stone-600 leading-relaxed">{selectedDoc.summary}</p>
                    </div>
                    <a
                      href={`/api/export/docx/${selectedDoc.id}`}
                      className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 whitespace-nowrap shrink-0"
                    >
                      <FileText className="w-4 h-4" />
                      Download Word (.docx)
                    </a>
                  </div>

                  {/* Originator / Checker / Approver Control Block */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-lg border border-rose-200 bg-[#FDF8F6] p-3.5 text-xs">
                    <div>
                      <p className="text-[10px] text-stone-500">Originator</p>
                      <p className="font-medium text-stone-900">{selectedDoc.originator}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-stone-500">Checker</p>
                      <p className="font-medium text-stone-900">{selectedDoc.checker}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-stone-500">Approver</p>
                      <p className="font-medium text-stone-900">{selectedDoc.approver}</p>
                    </div>
                  </div>

                  {selectedDoc.sections.map((sec, idx) => (
                    <div key={idx} className="space-y-2.5">
                      <h4 className="text-sm font-bold text-stone-900">{sec.heading}</h4>
                      <p className="text-xs text-stone-700 leading-relaxed">{sec.body}</p>
                      {sec.table && (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs border border-rose-200">
                            <thead className="bg-rose-50/70">
                              <tr>
                                {sec.table.headers.map((h) => (
                                  <th key={h} className="p-2 border-b border-rose-200 font-semibold text-stone-700">
                                    {h}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-rose-100">
                              {sec.table.rows.map((row, rIdx) => (
                                <tr key={rIdx}>
                                  {row.map((cell, cIdx) => (
                                    <td key={cIdx} className="p-2 text-stone-700">
                                      {cell}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 4. SQL & OPENAPI SCHEMAS TAB */}
      {subTab === 'schemas' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-6">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Code2 className="w-4 h-4 text-rose-600" />
                <h3 className="text-sm font-bold text-stone-900">
                  PostgreSQL 16 + PostGIS 3.4 Migration (24 Tables)
                </h3>
              </div>
              <a
                href="/api/export/sql-migration"
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-700 whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                Download .sql
              </a>
            </div>
            <pre className="h-[460px] overflow-auto rounded-lg bg-stone-900 p-4 text-[11px] font-mono text-stone-100">
              {catalog.sqlMigration}
            </pre>
          </div>

          <div className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-6">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Code2 className="w-4 h-4 text-rose-600" />
                <h3 className="text-sm font-bold text-stone-900">
                  OpenAPI 3.1 Integration Specification
                </h3>
              </div>
              <a
                href="/api/export/openapi"
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-700 whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                Download .yaml
              </a>
            </div>
            <pre className="h-[460px] overflow-auto rounded-lg bg-stone-900 p-4 text-[11px] font-mono text-stone-100">
              {catalog.openApiYaml}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
