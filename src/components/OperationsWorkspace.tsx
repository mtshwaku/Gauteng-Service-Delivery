import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Headphones,
  Plus,
  RefreshCw,
  Settings,
  Shield,
  Siren,
  Sliders,
} from 'lucide-react';
import type {
  BootstrapPayload,
  Incident,
  IncidentStatus,
  PanicAlertStatus,
  PriorityLevel,
  UserRole,
} from '../types/platform.ts';

interface OperationsWorkspaceProps {
  data: BootstrapPayload;
  activeRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  onRefreshData: () => Promise<void>;
}

const LIFECYCLE_STAGES: IncidentStatus[] = [
  'Submitted',
  'Acknowledged',
  'Validated',
  'Allocated',
  'Municipal Ref Captured',
  'Assigned',
  'Investigating',
  'Work Order Created',
  'Corrective Action',
  'Work Completed',
  'Resident Verification',
  'Closed',
  'Reopened',
  'Escalated',
];

export const OperationsWorkspace: React.FC<OperationsWorkspaceProps> = ({
  data,
  activeRole,
  onRoleChange,
  onRefreshData,
}) => {
  const municipalities = data.municipalities ?? [];
  const [selectedMuniFilter, setSelectedMuniFilter] = useState<string>('ALL');
  const [selectedWardFilter, setSelectedWardFilter] = useState<string>('ALL');
  const [selectedDeptFilter, setSelectedDeptFilter] = useState<string>('ALL');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  // Official action drawer state
  const [activeIncident, setActiveIncident] = useState<Incident | null>(null);
  const [munRefInput, setMunRefInput] = useState('');
  const [nextStatusInput, setNextStatusInput] = useState<IncidentStatus>('Investigating');
  const [crewInput, setCrewInput] = useState('');
  const [actionNotes, setActionNotes] = useState('');
  const [escalationType, setEscalationType] = useState<'Operational' | 'Statutory'>('Operational');
  const [slaSweepResult, setSlaSweepResult] = useState<string>('');

  // Call centre assisted capture state
  const [ccFirstName, setCcFirstName] = useState('');
  const [ccSurname, setCcSurname] = useState('');
  const [ccPhone, setCcPhone] = useState('');
  const [ccIdType, setCcIdType] = useState<'SA ID' | 'Passport'>('SA ID');
  const [ccIdNum, setCcIdNum] = useState('');
  const [ccReporterAddress, setCcReporterAddress] = useState('');
  const [ccCat, setCcCat] = useState(data.categories[0]?.id ?? 'cat-water');
  const ccSelectedCategory = data.categories.find((c) => c.id === ccCat) ?? data.categories[0];
  const [ccSubcat, setCcSubcat] = useState(ccSelectedCategory?.subcategories[0] ?? 'Water outage');
  const [ccMuni, setCcMuni] = useState(municipalities[0]?.id ?? 'muni-jhb');
  const ccWards = data.wards
    .filter((w) => !w.municipalityId || w.municipalityId === ccMuni)
    .slice()
    .sort((a, b) => a.number - b.number);
  const [ccWard, setCcWard] = useState(data.wards[0]?.id ?? 'w-95');
  const [ccAddress, setCcAddress] = useState('');
  const [ccDesc, setCcDesc] = useState('');
  const [ccResult, setCcResult] = useState('');
  const [ccError, setCcError] = useState('');

  // Admin: Add new Category without code changes
  const [newCatName, setNewCatName] = useState('');
  const [newCatCode, setNewCatCode] = useState('');
  const [newCatSubs, setNewCatSubs] = useState('');
  const [newCatDept, setNewCatDept] = useState(data.departments[0]?.id ?? 'dept-jw');
  const [newCatPriority, setNewCatPriority] = useState<PriorityLevel>('Medium');
  const [adminStatusMsg, setAdminStatusMsg] = useState('');

  const openEditor = (inc: Incident) => {
    setActiveIncident(inc);
    setMunRefInput(inc.municipalReferenceNumber ?? '');
    setNextStatusInput(inc.status);
    setCrewInput('');
    setActionNotes('');
  };

  const handleUpdateIncident = async (triggerEscalate = false) => {
    if (!activeIncident) return;
    const res = await fetch(`/api/incidents/${activeIncident.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        actor: activeRole === 'Ward Councillor' ? 'Ward Councillor' : 'Municipal Operations Desk',
        actorRole: activeRole,
        municipalReferenceNumber: munRefInput.trim() || undefined,
        status: nextStatusInput,
        createWorkOrder: Boolean(crewInput.trim()),
        assignedCrew: crewInput.trim() || undefined,
        escalate: triggerEscalate,
        escalationType,
        notes: actionNotes.trim() || `Updated by ${activeRole}`,
      }),
    });
    if (res.ok) {
      setActiveIncident(null);
      await onRefreshData();
    }
  };

  const handleRunSlaSweep = async () => {
    const res = await fetch('/api/sla/evaluate', { method: 'POST' });
    if (res.ok) {
      const json = await res.json();
      setSlaSweepResult(
        `Evaluated ${json.checked} incidents · ${json.newlyOverdue} newly overdue · ${json.escalatedRefs.length} escalated.`
      );
      await onRefreshData();
    }
  };

  const handleCallCentreSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCcError('');
    setCcResult('');
    if (
      !ccFirstName.trim() ||
      !ccSurname.trim() ||
      !ccPhone.trim() ||
      !ccIdNum.trim() ||
      !ccReporterAddress.trim() ||
      !ccAddress.trim() ||
      !ccDesc.trim()
    ) {
      setCcError(
        'Caller name, surname, cell number, ID/Passport, residential address, incident address, and fault summary are required.'
      );
      return;
    }
    const cat = data.categories.find((c) => c.id === ccCat);
    const chosenSubcat =
      cat && cat.subcategories.includes(ccSubcat) ? ccSubcat : cat?.subcategories[0] ?? 'General';
    const res = await fetch('/api/incidents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        categoryId: ccCat,
        subcategory: chosenSubcat,
        description: ccDesc,
        channel: 'Call Centre',
        language: 'en',
        identityType: ccIdType,
        identityNumber: ccIdNum.trim(),
        reporterAddress: ccReporterAddress.trim(),
        reporterFirstName: ccFirstName.trim(),
        reporterSurname: ccSurname.trim(),
        reporterName: `${ccFirstName.trim()} ${ccSurname.trim()}`,
        reporterPhone: ccPhone.trim(),
        wardId: ccWard,
        streetAddress: ccAddress,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setCcError(json.error ?? 'Failed to capture report.');
    } else {
      setCcResult(`Captured Reference ${json.incident.referenceNumber} -> Routed to ${json.incident.departmentName}`);
      setCcFirstName('');
      setCcSurname('');
      setCcPhone('');
      setCcIdNum('');
      setCcReporterAddress('');
      setCcAddress('');
      setCcDesc('');
      await onRefreshData();
    }
  };

  const handleUpdatePanicStatus = async (alertId: string, status: PanicAlertStatus) => {
    const res = await fetch(`/api/panic-alerts/${alertId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, actor: activeRole }),
    });
    if (res.ok) {
      await onRefreshData();
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim() || !newCatCode.trim()) return;
    const res = await fetch('/api/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: newCatName,
        code: newCatCode,
        subcategories: newCatSubs || 'General fault',
        defaultDepartmentId: newCatDept,
        defaultPriority: newCatPriority,
      }),
    });
    if (res.ok) {
      setAdminStatusMsg(`Added category "${newCatName}" dynamically to live intake forms.`);
      setNewCatName('');
      setNewCatCode('');
      setNewCatSubs('');
      await onRefreshData();
    }
  };

  const handleToggleCategory = async (catId: string, active: boolean) => {
    await fetch(`/api/categories/${catId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !active }),
    });
    await onRefreshData();
  };

  const filteredWardsForQueue = data.wards
    .filter((w) => selectedMuniFilter === 'ALL' || w.municipalityId === selectedMuniFilter)
    .slice()
    .sort((a, b) => a.number - b.number);

  const filteredIncidents = data.incidents.filter((inc) => {
    if (selectedMuniFilter !== 'ALL' && (inc.municipalityId ?? 'muni-jhb') !== selectedMuniFilter) {
      return false;
    }
    if (selectedWardFilter !== 'ALL' && inc.wardId !== selectedWardFilter) return false;
    if (selectedDeptFilter !== 'ALL' && inc.departmentId !== selectedDeptFilter) return false;
    if (selectedStatusFilter !== 'ALL' && inc.status !== selectedStatusFilter) return false;
    if (
      searchTerm.trim() &&
      !`${inc.referenceNumber} ${inc.title} ${inc.suburb} ${inc.departmentName} ${inc.municipalityName ?? ''}`
        .toLowerCase()
        .includes(searchTerm.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const overdueCount = data.incidents.filter((i) => i.isOverdue && i.status !== 'Closed').length;
  const escalatedCount = data.incidents.filter((i) => i.status === 'Escalated').length;
  const municipalAcceptedCount = data.incidents.filter((i) => i.municipalAccepted).length;

  return (
    <div className="space-y-6">
      {/* Role Switcher & SLA Sweep Toolbar */}
      <div className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-stone-700 mr-1">Dashboard Persona:</span>
          {(
            [
              'Department Official',
              'Ward Councillor',
              'Call Centre Agent',
              'Executive Management',
              'Platform Admin',
              'Public',
            ] as UserRole[]
          ).map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => onRoleChange(role)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeRole === role
                  ? 'bg-rose-600 text-white'
                  : 'bg-rose-50 text-stone-700 hover:bg-rose-100'
              }`}
            >
              {role}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          {slaSweepResult && <span className="text-xs text-stone-600">{slaSweepResult}</span>}
          <button
            type="button"
            onClick={handleRunSlaSweep}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-800 hover:bg-rose-50 whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5 text-rose-600" />
            Run SLA Sweep
          </button>
        </div>
      </div>

      {/* Role Summary Banner */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-4">
          <p className="text-xs text-stone-500">Total Pilot Incidents</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-stone-900">
            {data.incidents.length}
          </p>
          <p className="mt-1 text-xs text-stone-500">Across 6 intake channels</p>
        </div>
        <div className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-4">
          <p className="text-xs text-stone-500">Accepted by Municipality</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-rose-700">
            {municipalAcceptedCount} / {data.incidents.length}
          </p>
          <p className="mt-1 text-xs text-stone-500">Municipal Ref captured</p>
        </div>
        <div className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-4">
          <p className="text-xs text-stone-500">Overdue SLA Breaches</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-rose-700">
            {overdueCount}
          </p>
          <p className="mt-1 text-xs text-stone-500">Auto-flagged for escalation</p>
        </div>
        <div className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-4">
          <p className="text-xs text-stone-500">Citizen Surveys Logged</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-stone-900">
            {data.surveys?.length ?? 0}
          </p>
          <p className="mt-1 text-xs text-stone-500">Community service needs</p>
        </div>
      </div>

      {/* Call Centre Assisted Capture Panel */}
      {activeRole === 'Call Centre Agent' && (
        <section className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-6">
          <div className="flex items-center gap-2">
            <Headphones className="w-5 h-5 text-rose-600" />
            <h2 className="text-lg font-bold text-stone-900">
              Call Centre Assisted Intake (On Behalf of Resident)
            </h2>
          </div>
          <p className="mt-1 text-xs text-stone-500">
            Operators capture mandatory ID/Passport and caller residential address on behalf of residents without smartphones or internet access.
          </p>
          <form onSubmit={handleCallCentreSubmit} className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              type="text"
              value={ccFirstName}
              onChange={(e) => setCcFirstName(e.target.value)}
              placeholder="Caller Name *"
              className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm"
              required
            />
            <input
              type="text"
              value={ccSurname}
              onChange={(e) => setCcSurname(e.target.value)}
              placeholder="Caller Surname *"
              className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm"
              required
            />
            <input
              type="tel"
              value={ccPhone}
              onChange={(e) => setCcPhone(e.target.value)}
              placeholder="Caller Cell Number * (082...)"
              className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm font-mono"
              required
            />
            <div className="flex gap-2">
              <select
                value={ccIdType}
                onChange={(e) => setCcIdType(e.target.value as 'SA ID' | 'Passport')}
                className="rounded-lg border border-rose-200 bg-white px-2.5 py-2 text-sm"
              >
                <option value="SA ID">SA ID</option>
                <option value="Passport">Passport</option>
              </select>
              <input
                type="text"
                value={ccIdNum}
                onChange={(e) => setCcIdNum(e.target.value)}
                placeholder="ID / Passport No. *"
                className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm font-mono"
                required
              />
            </div>
            <input
              type="text"
              value={ccReporterAddress}
              onChange={(e) => setCcReporterAddress(e.target.value)}
              placeholder="Caller Residential Address *"
              className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm"
              required
            />
            <select
              value={ccCat}
              onChange={(e) => {
                const nextCatId = e.target.value;
                setCcCat(nextCatId);
                const found = data.categories.find((c) => c.id === nextCatId);
                if (found?.subcategories[0]) setCcSubcat(found.subcategories[0]);
              }}
              className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm"
            >
              {data.categories.filter((c) => c.active).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              value={ccMuni}
              onChange={(e) => {
                const nextMuni = e.target.value;
                setCcMuni(nextMuni);
                const match = data.wards
                  .filter((w) => w.municipalityId === nextMuni)
                  .sort((a, b) => a.number - b.number);
                if (match[0]) setCcWard(match[0].id);
              }}
              className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm"
            >
              {municipalities.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            <select
              value={ccWard}
              onChange={(e) => setCcWard(e.target.value)}
              className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm"
            >
              {ccWards.map((w) => (
                <option key={w.id} value={w.id}>
                  Ward {w.number} ({w.suburbs[0]})
                </option>
              ))}
            </select>
            <input
              type="text"
              value={ccAddress}
              onChange={(e) => setCcAddress(e.target.value)}
              placeholder="Incident Street Address / Landmark *"
              className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm"
              required
            />
            <div className="md:col-span-3">
              <p className="text-[11px] font-medium text-stone-600 mb-1.5">
                Incident Type ({ccSelectedCategory?.name})
              </p>
              <div role="tablist" aria-label="Call centre incident type" className="flex flex-wrap gap-1.5">
                {(ccSelectedCategory?.subcategories ?? []).map((sub) => {
                  const active = ccSubcat === sub;
                  return (
                    <button
                      key={sub}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setCcSubcat(sub)}
                      className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'border-rose-600 bg-rose-600 text-white'
                          : 'border-rose-200 bg-[#FFF5F5] text-stone-800 hover:bg-rose-100'
                      }`}
                    >
                      {sub}
                    </button>
                  );
                })}
              </div>
            </div>
            <input
              type="text"
              value={ccDesc}
              onChange={(e) => setCcDesc(e.target.value)}
              placeholder="Fault Summary *"
              className="md:col-span-3 rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm"
              required
            />
            <div className="md:col-span-3 flex flex-wrap items-center gap-4">
              <button
                type="submit"
                className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
              >
                Capture Assisted Report
              </button>
              {ccError && <span className="text-xs font-medium text-rose-700">{ccError}</span>}
              {ccResult && <span className="text-xs font-medium text-emerald-700">{ccResult}</span>}
            </div>
          </form>
        </section>
      )}

      {/* Executive & Regional Breakdown */}
      {(activeRole === 'Executive Management' || activeRole === 'Public') && (
        <section className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-6">
          <h2 className="text-lg font-bold text-stone-900">
            {activeRole === 'Public'
              ? 'Public Anonymised Service Delivery Performance (POPIA Protected)'
              : 'Executive Citywide & Regional Accountability Matrix'}
          </h2>
          <p className="mt-1 text-xs text-stone-500">
            {activeRole === 'Public'
              ? 'Personal details, ID numbers, and exact coordinates of sensitive safety complaints are automatically stripped.'
              : 'Aggregated performance across all 9 Gauteng municipalities (529 wards) and municipal entities.'}
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-rose-200 text-stone-500">
                  <th className="py-2.5 pr-4 font-semibold">Region</th>
                  <th className="py-2.5 pr-4 font-semibold">Hub</th>
                  <th className="py-2.5 pr-4 font-semibold">Regional Manager</th>
                  <th className="py-2.5 pr-4 font-semibold text-right">Incidents</th>
                  <th className="py-2.5 pr-4 font-semibold text-right">Overdue</th>
                  <th className="py-2.5 font-semibold text-right">SLA Compliance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rose-100">
                {data.regions.map((reg) => {
                  const regInc = data.incidents.filter((i) => i.regionId === reg.id);
                  const regOver = regInc.filter((i) => i.isOverdue).length;
                  const compliance = regInc.length
                    ? Math.round(((regInc.length - regOver) / regInc.length) * 100)
                    : 100;
                  return (
                    <tr key={reg.id} className="hover:bg-rose-50/50">
                      <td className="py-2.5 pr-4 font-medium text-stone-900">
                        {reg.code} · {reg.name}
                      </td>
                      <td className="py-2.5 pr-4 text-stone-600">{reg.hubSuburb}</td>
                      <td className="py-2.5 pr-4 text-stone-600">
                        {activeRole === 'Public' ? 'Regional Office' : reg.regionalManager}
                      </td>
                      <td className="py-2.5 pr-4 text-right font-mono tabular-nums">{regInc.length}</td>
                      <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-rose-700">
                        {regOver}
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums font-semibold text-emerald-700">
                        {compliance}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Platform Admin Configuration Console */}
      {activeRole === 'Platform Admin' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 rounded-xl border border-rose-200 bg-[#FFFDFC] p-6">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-rose-600" />
              <h2 className="text-base font-bold text-stone-900">
                Dynamic Category Configuration (Zero-Code)
              </h2>
            </div>
            <p className="mt-1 text-xs text-stone-500">
              Add or toggle service categories without modifying application source code.
            </p>
            <form onSubmit={handleAddCategory} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="Category Name (e.g. Cemeteries)"
                  className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs"
                  required
                />
                <input
                  type="text"
                  value={newCatCode}
                  onChange={(e) => setNewCatCode(e.target.value)}
                  placeholder="Code (e.g. CEM)"
                  className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-mono"
                  required
                />
              </div>
              <input
                type="text"
                value={newCatSubs}
                onChange={(e) => setNewCatSubs(e.target.value)}
                placeholder="Subcategories (comma-separated)"
                className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={newCatDept}
                  onChange={(e) => setNewCatDept(e.target.value)}
                  className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs"
                >
                  {data.departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
                <select
                  value={newCatPriority}
                  onChange={(e) => setNewCatPriority(e.target.value as PriorityLevel)}
                  className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs"
                >
                  {(['Emergency', 'Critical', 'High', 'Medium', 'Low'] as PriorityLevel[]).map((p) => (
                    <option key={p} value={p}>
                      Default Priority: {p}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-rose-700"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Live Category
              </button>
              {adminStatusMsg && <p className="text-xs text-emerald-700">{adminStatusMsg}</p>}
            </form>

            <div className="mt-5 max-h-56 overflow-y-auto divide-y divide-rose-100 border-t border-rose-200">
              {data.categories.map((cat) => (
                <div key={cat.id} className="py-2 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-semibold text-stone-900">{cat.name}</span>
                    <span className="ml-2 font-mono text-stone-400">{cat.code}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleCategory(cat.id, cat.active)}
                    className={`rounded px-2.5 py-1 text-[11px] font-medium ${
                      cat.active ? 'bg-rose-100 text-rose-900' : 'bg-stone-100 text-stone-600'
                    }`}
                  >
                    {cat.active ? 'Active' : 'Disabled'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 rounded-xl border border-rose-200 bg-[#FFFDFC] p-6 space-y-5">
            <div>
              <div className="flex items-center gap-2">
                <Settings className="w-4 h-4 text-rose-600" />
                <h2 className="text-base font-bold text-stone-900">SLA Targets & POPIA Audit Trail</h2>
              </div>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-rose-200 text-stone-500">
                      <th className="py-2 pr-3">Priority</th>
                      <th className="py-2 pr-3 text-right">Ack (min)</th>
                      <th className="py-2 pr-3 text-right">Resolve (hrs)</th>
                      <th className="py-2 text-right">Escalate %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-rose-100">
                    {data.slaConfigs.map((s) => (
                      <tr key={s.priority}>
                        <td className="py-2 pr-3 font-medium text-stone-900">{s.priority}</td>
                        <td className="py-2 pr-3 text-right font-mono tabular-nums">{s.acknowledgementMinutes}</td>
                        <td className="py-2 pr-3 text-right font-mono tabular-nums">{s.resolutionHours}</td>
                        <td className="py-2 text-right font-mono tabular-nums">{s.escalationThresholdPercent}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="pt-4 border-t border-rose-200">
              <div className="flex items-center gap-2 mb-2">
                <Shield className="w-4 h-4 text-rose-700" />
                <h3 className="text-xs font-bold text-stone-900">Recent Immutable Audit & POPIA Logs</h3>
              </div>
              <div className="max-h-44 overflow-y-auto space-y-2 text-[11px]">
                {data.auditLogs.slice(0, 8).map((log) => (
                  <div key={log.id} className="border-b border-rose-100 pb-1.5">
                    <span className="font-mono font-semibold text-stone-800">{log.action}</span>
                    <span className="mx-1.5 text-rose-300">·</span>
                    <span className="font-mono text-stone-600">{log.entityId}</span>
                    <p className="text-stone-500">{log.details}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Incident Operations Workbench Table */}
      <section className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-stone-900">
              {activeRole === 'Ward Councillor'
                ? 'Ward Councillor Oversight Queue'
                : activeRole === 'Public'
                  ? 'Anonymised Public Service Incident Feed'
                  : 'Central Incident & Departmental Work-Order Queue'}
            </h2>
            <p className="mt-0.5 text-xs text-stone-500">
              Click Manage on any incident to capture municipal reference numbers, dispatch crews, or trigger escalations.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search ref, suburb, muni..."
              className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs"
            />
            <select
              value={selectedMuniFilter}
              onChange={(e) => {
                setSelectedMuniFilter(e.target.value);
                setSelectedWardFilter('ALL');
              }}
              className="rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="ALL">All Gauteng Municipalities</option>
              {municipalities.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            <select
              value={selectedWardFilter}
              onChange={(e) => setSelectedWardFilter(e.target.value)}
              className="rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="ALL">All Wards ({filteredWardsForQueue.length})</option>
              {filteredWardsForQueue.map((w) => (
                <option key={w.id} value={w.id}>
                  {selectedMuniFilter === 'ALL' && w.municipalityName
                    ? `${w.municipalityName.replace(' Local Municipality', '').replace('City of ', '')} · `
                    : ''}
                  Ward {w.number}
                </option>
              ))}
            </select>
            <select
              value={selectedDeptFilter}
              onChange={(e) => setSelectedDeptFilter(e.target.value)}
              className="rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="ALL">All Departments</option>
              {data.departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.shortName}
                </option>
              ))}
            </select>
            <select
              value={selectedStatusFilter}
              onChange={(e) => setSelectedStatusFilter(e.target.value)}
              className="rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="ALL">All Statuses</option>
              {LIFECYCLE_STAGES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-rose-200 text-stone-500">
                <th className="py-2.5 pr-3 font-semibold">Platform Ref</th>
                <th className="py-2.5 pr-3 font-semibold">Municipal Ref</th>
                <th className="py-2.5 pr-3 font-semibold">Category & Location</th>
                <th className="py-2.5 pr-3 font-semibold">Department</th>
                <th className="py-2.5 pr-3 font-semibold">Reporter / ID</th>
                <th className="py-2.5 pr-3 font-semibold">Priority</th>
                <th className="py-2.5 pr-3 font-semibold">Status</th>
                {activeRole !== 'Public' && <th className="py-2.5 text-right font-semibold">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-rose-100">
              {filteredIncidents.map((inc) => (
                <tr key={inc.id} className="hover:bg-rose-50/50">
                  <td className="py-3 pr-3 font-mono font-semibold text-stone-900 whitespace-nowrap">
                    {inc.referenceNumber}
                  </td>
                  <td className="py-3 pr-3 font-mono text-stone-600 whitespace-nowrap">
                    {inc.municipalReferenceNumber ?? 'Pending'}
                  </td>
                  <td className="py-3 pr-3">
                    <p className="font-medium text-stone-900">
                      {inc.categoryName} · {inc.subcategory}
                    </p>
                    <p className="text-[11px] text-stone-500">
                      {inc.municipalityName ? `${inc.municipalityName} · ` : ''}Ward {inc.wardNumber} · {inc.streetAddress}
                    </p>
                  </td>
                  <td className="py-3 pr-3 text-stone-700">{inc.departmentName}</td>
                  <td className="py-3 pr-3 text-stone-600">
                    <span className="block font-medium text-stone-800">
                      {activeRole !== 'Public' && inc.reporterName ? inc.reporterName : inc.channel}
                    </span>
                    {activeRole !== 'Public' && inc.reporterPhone && (
                      <span className="block font-mono text-[10px] text-stone-500">
                        {inc.reporterPhone}
                      </span>
                    )}
                    {activeRole !== 'Public' && inc.identityNumberMasked && (
                      <span className="font-mono text-[10px] text-stone-400">
                        {inc.identityType}: {inc.identityNumberMasked}
                      </span>
                    )}
                  </td>
                  <td className="py-3 pr-3 whitespace-nowrap">
                    <span
                      className={`font-semibold ${
                        inc.priority === 'Emergency' || inc.priority === 'Critical'
                          ? 'text-rose-700'
                          : inc.priority === 'High'
                            ? 'text-amber-700'
                            : 'text-stone-700'
                      }`}
                    >
                      {inc.priority}
                    </span>
                  </td>
                  <td className="py-3 pr-3 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 font-medium ${
                        inc.status === 'Escalated' || inc.isOverdue
                          ? 'text-rose-700'
                          : inc.status === 'Closed' || inc.status === 'Work Completed'
                            ? 'text-emerald-700'
                            : 'text-amber-700'
                      }`}
                    >
                      {inc.isOverdue ? (
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      ) : inc.status === 'Closed' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      ) : null}
                      {inc.status}
                    </span>
                  </td>
                  {activeRole !== 'Public' && (
                    <td className="py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEditor(inc)}
                        className="rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-800 hover:bg-rose-50"
                      >
                        Manage
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Citizen Survey Insights Panel for Officials */}
      <section className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="w-4 h-4 text-rose-600" />
            <h3 className="text-base font-bold text-stone-900">
              Citizen Survey Feedback & Service Improvement Insights
            </h3>
          </div>
          <span className="text-xs font-mono text-rose-800 tabular-nums">
            {(data.surveys ?? []).length} submissions
          </span>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-rose-200 text-stone-500">
                <th className="py-2 pr-3 font-semibold">Ward / Channel</th>
                <th className="py-2 pr-3 font-semibold">Verified Identity</th>
                <th className="py-2 pr-3 font-semibold">Reported Issues</th>
                <th className="py-2 pr-3 font-semibold">How Citizens Want to be Serviced</th>
                <th className="py-2 text-right font-semibold">Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rose-100">
              {(data.surveys ?? []).map((s) => (
                <tr key={s.id} className="hover:bg-rose-50/40">
                  <td className="py-2.5 pr-3 whitespace-nowrap">
                    <p className="font-semibold text-stone-900">
                      {s.municipalityName ? `${s.municipalityName} · ` : ''}Ward {s.wardNumber}
                    </p>
                    <p className="text-[11px] text-stone-500">{s.preferredServiceChannel}</p>
                  </td>
                  <td className="py-2.5 pr-3">
                    <p className="font-mono text-[11px] text-stone-700">
                      {activeRole === 'Public' ? 'Masked' : `${s.identityType}: ${s.identityNumberMasked}`}
                    </p>
                    <p className="text-[11px] text-stone-500">
                      {activeRole === 'Public' ? `Ward ${s.wardNumber}` : s.residentialAddress}
                    </p>
                  </td>
                  <td className="py-2.5 pr-3 text-stone-700 max-w-xs">{s.issuesDescription}</td>
                  <td className="py-2.5 pr-3 text-stone-800 max-w-xs">{s.serviceImprovementSuggestion}</td>
                  <td className="py-2.5 text-right font-mono font-bold text-rose-700 tabular-nums">
                    {s.satisfactionScore}/5
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Active SOS Panic Alerts (Crime & GBV Dispatch Monitor — Authorised Officials Only) */}
      {activeRole !== 'Public' && (data.panicAlerts ?? []).length > 0 && (
        <section className="rounded-xl border border-red-300 bg-[#FFFDFC] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Siren className="w-5 h-5 text-red-700" />
              <h3 className="text-base font-bold text-stone-900">
                SOS Panic Alerts — SAPS, Metro Police & Private Security Dispatch
              </h3>
            </div>
            <span className="text-xs font-mono text-red-800 tabular-nums">
              {(data.panicAlerts ?? []).length} alerts
            </span>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-rose-200 text-stone-500">
                  <th className="py-2 pr-3 font-semibold">SOS Ref</th>
                  <th className="py-2 pr-3 font-semibold">Classification</th>
                  <th className="py-2 pr-3 font-semibold">Alerted Agencies</th>
                  <th className="py-2 pr-3 font-semibold">Caller & Cell</th>
                  <th className="py-2 pr-3 font-semibold">Location</th>
                  <th className="py-2 text-right font-semibold">Dispatch Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rose-100">
                {(data.panicAlerts ?? []).map((sos) => (
                  <tr key={sos.id} className="hover:bg-rose-50/40">
                    <td className="py-2.5 pr-3 font-mono font-bold text-red-800 whitespace-nowrap">
                      {sos.alertRef}
                      <span className="block text-[10px] font-normal text-stone-500">
                        {sos.linkedIncidentRef}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 font-semibold text-stone-900 whitespace-nowrap">
                      {sos.alertType}
                    </td>
                    <td className="py-2.5 pr-3 text-stone-700">{sos.responders.join(' · ')}</td>
                    <td className="py-2.5 pr-3">
                      <p className="font-medium text-stone-900">
                        {sos.reporterFirstName} {sos.reporterSurname}
                      </p>
                      <p className="font-mono text-[11px] text-stone-600">{sos.reporterPhone}</p>
                    </td>
                    <td className="py-2.5 pr-3 text-stone-700">
                      {sos.municipalityName ? `${sos.municipalityName} · ` : ''}Ward {sos.wardNumber} · {sos.streetAddress}
                    </td>
                    <td className="py-2.5 text-right whitespace-nowrap">
                      <select
                        value={sos.status}
                        onChange={(e) =>
                          handleUpdatePanicStatus(sos.id, e.target.value as PanicAlertStatus)
                        }
                        className="rounded border border-rose-200 bg-white px-2 py-1 text-xs font-medium text-stone-900"
                      >
                        <option value="Dispatched">Dispatched</option>
                        <option value="Acknowledged">Acknowledged</option>
                        <option value="On Scene">On Scene</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Active Escalations & Work Orders */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-6">
          <h3 className="text-base font-bold text-stone-900">SLA Escalation Register</h3>
          <div className="mt-3 space-y-3">
            {data.escalations.slice(0, 5).map((esc) => (
              <div key={esc.id} className="border-b border-rose-100 pb-3 last:border-b-0 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-semibold text-stone-900">
                    {esc.incidentRef} · {esc.escalationType}
                  </span>
                  <span className="font-medium text-rose-700">{esc.tierLabel}</span>
                </div>
                <p className="mt-1 text-stone-700">{esc.reason}</p>
                <p className="mt-0.5 text-[11px] text-stone-500">Escalated to: {esc.escalatedTo}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-6">
          <div className="flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-rose-600" />
            <h3 className="text-base font-bold text-stone-900">Active Work Orders & Field Crews</h3>
          </div>
          <div className="mt-3 space-y-3">
            {data.workOrders.slice(0, 5).map((wo) => (
              <div key={wo.id} className="border-b border-rose-100 pb-3 last:border-b-0 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-semibold text-stone-900">{wo.workOrderNumber}</span>
                  <span className="font-medium text-rose-700">{wo.status}</span>
                </div>
                <p className="mt-1 text-stone-700">Assigned Crew: {wo.assignedCrew}</p>
                {wo.completionNotes && <p className="mt-0.5 text-[11px] text-stone-500">{wo.completionNotes}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Modal for Official Workflow Management */}
      {activeIncident && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-rose-200 bg-[#FFFDFC] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono text-xs text-stone-500">{activeIncident.referenceNumber}</p>
                <h3 className="text-base font-bold text-stone-900">{activeIncident.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveIncident(null)}
                className="text-xs font-medium text-stone-500 hover:text-stone-900"
              >
                Close
              </button>
            </div>

            {activeIncident.reporterAddress && (
              <p className="text-xs text-stone-600 rounded-lg bg-rose-50 px-3 py-2 border border-rose-200">
                <strong>Reporter Residential Address:</strong> {activeIncident.reporterAddress}
                {activeIncident.identityNumberMasked
                  ? ` · ${activeIncident.identityType}: ${activeIncident.identityNumberMasked}`
                  : ''}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-medium text-stone-700 mb-1">
                  Municipal Ref Number (Acceptance)
                </label>
                <input
                  type="text"
                  value={munRefInput}
                  onChange={(e) => setMunRefInput(e.target.value)}
                  placeholder="e.g. COJ-JW-88510"
                  className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="block font-medium text-stone-700 mb-1">Lifecycle Stage</label>
                <select
                  value={nextStatusInput}
                  onChange={(e) => setNextStatusInput(e.target.value as IncidentStatus)}
                  className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2"
                >
                  {LIFECYCLE_STAGES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-medium text-stone-700 mb-1">
                  Dispatch Work Order Crew (Optional)
                </label>
                <input
                  type="text"
                  value={crewInput}
                  onChange={(e) => setCrewInput(e.target.value)}
                  placeholder="e.g. Randburg Electrical Team 2"
                  className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-medium text-stone-700 mb-1">Escalation Classification</label>
                <select
                  value={escalationType}
                  onChange={(e) => setEscalationType(e.target.value as 'Operational' | 'Statutory')}
                  className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2"
                >
                  <option value="Operational">Operational Escalation</option>
                  <option value="Statutory">Statutory / Ombud Complaint</option>
                </select>
              </div>
            </div>

            <div className="text-xs">
              <label className="block font-medium text-stone-700 mb-1">Audit / Intervention Notes</label>
              <textarea
                rows={2}
                value={actionNotes}
                onChange={(e) => setActionNotes(e.target.value)}
                placeholder="Record field inspection findings, work-order progress, or escalation basis..."
                className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-rose-200">
              <button
                type="button"
                onClick={() => handleUpdateIncident(true)}
                className="rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-800 hover:bg-rose-100"
              >
                Trigger {escalationType} Escalation
              </button>
              <button
                type="button"
                onClick={() => handleUpdateIncident(false)}
                className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
              >
                Save Lifecycle Update
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
