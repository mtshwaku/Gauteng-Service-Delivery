import React, { useState } from 'react';
import { BarChart3, ClipboardCheck, MessageSquarePlus } from 'lucide-react';
import type { BootstrapPayload, ReportingChannel } from '../types/platform.ts';

interface SurveyPortalProps {
  data: BootstrapPayload;
  onRefreshData: () => Promise<void>;
}

const SURVEY_ISSUE_TOPICS = [
  'Water',
  'Electricity',
  'Street lighting',
  'Roads',
  'Stormwater',
  'Waste management',
  'Sewerage',
  'Crime and public safety',
  'Gender-Based Violence (GBV)',
];

export const SurveyPortal: React.FC<SurveyPortalProps> = ({ data, onRefreshData }) => {
  const municipalities = data.municipalities ?? [];
  const surveys = data.surveys ?? [];

  const [surveyName, setSurveyName] = useState('');
  const [surveySurname, setSurveySurname] = useState('');
  const [surveyCellNumber, setSurveyCellNumber] = useState('');
  const [surveyIdType, setSurveyIdType] = useState<'SA ID' | 'Passport'>('SA ID');
  const [surveyIdNumber, setSurveyIdNumber] = useState('');
  const [surveyAddress, setSurveyAddress] = useState('');
  const [surveyMunicipalityId, setSurveyMunicipalityId] = useState(
    municipalities[0]?.id ?? 'muni-jhb'
  );
  const [surveyWardId, setSurveyWardId] = useState(
    data.wards[3]?.id ?? data.wards[0]?.id ?? 'w-117'
  );
  const [surveySelectedIssues, setSurveySelectedIssues] = useState<string[]>([
    'Water',
    'Electricity',
  ]);
  const [surveyIssuesText, setSurveyIssuesText] = useState('');
  const [surveyServiceProposal, setSurveyServiceProposal] = useState('');
  const [surveyChannel, setSurveyChannel] = useState<ReportingChannel>('WhatsApp');
  const [surveyScore, setSurveyScore] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [surveySubmitting, setSurveySubmitting] = useState(false);
  const [surveyStatus, setSurveyStatus] = useState<{ ok?: string; err?: string } | null>(null);

  const [filterMuniId, setFilterMuniId] = useState<string>('ALL');

  const surveyWardsForMunicipality = data.wards
    .filter((w) => !w.municipalityId || w.municipalityId === surveyMunicipalityId)
    .slice()
    .sort((a, b) => a.number - b.number);

  const handleMunicipalityChange = (nextMuniId: string) => {
    setSurveyMunicipalityId(nextMuniId);
    const matching = data.wards
      .filter((w) => w.municipalityId === nextMuniId)
      .sort((a, b) => a.number - b.number);
    if (matching[0]) {
      setSurveyWardId(matching[0].id);
    }
  };

  const validateClientIdentity = (docType: 'SA ID' | 'Passport', num: string): string | null => {
    const clean = num.trim();
    if (!clean) return 'Please enter your South African ID number or Passport number.';
    if (docType === 'SA ID' && !/^\d{13}$/.test(clean)) {
      return 'South African ID number must be exactly 13 digits.';
    }
    if (docType === 'Passport' && !/^[A-Za-z0-9]{6,15}$/.test(clean)) {
      return 'Passport number must be 6 to 15 letters or numbers.';
    }
    return null;
  };

  const validateClientCell = (cell: string): string | null => {
    const compact = cell.replace(/[\s()-]/g, '').trim();
    if (!compact) return null;
    if (!/^(\+27|0)[6-8]\d{8}$/.test(compact) && !/^\+\d{10,14}$/.test(compact)) {
      return 'Enter a valid SA cell number (e.g. 082 555 0199 or +27825550199).';
    }
    return null;
  };

  const toggleSurveyIssue = (issueName: string) => {
    setSurveySelectedIssues((prev) =>
      prev.includes(issueName) ? prev.filter((x) => x !== issueName) : [...prev, issueName]
    );
  };

  const handleSurveySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const idErr = validateClientIdentity(surveyIdType, surveyIdNumber);
    if (idErr) {
      setSurveyStatus({ err: idErr });
      return;
    }
    const cellErr = validateClientCell(surveyCellNumber);
    if (cellErr) {
      setSurveyStatus({ err: cellErr });
      return;
    }
    if (surveyAddress.trim().length < 5) {
      setSurveyStatus({ err: 'Please enter your residential address.' });
      return;
    }
    if (!surveyIssuesText.trim() || !surveyServiceProposal.trim()) {
      setSurveyStatus({
        err: 'Please tell us what issues you face and how we can service you better.',
      });
      return;
    }

    setSurveySubmitting(true);
    setSurveyStatus(null);
    try {
      const res = await fetch('/api/surveys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          respondentName: surveyName.trim() || 'Resident',
          respondentSurname: surveySurname.trim() || undefined,
          respondentCellNumber: surveyCellNumber.trim() || undefined,
          identityType: surveyIdType,
          identityNumber: surveyIdNumber.trim(),
          residentialAddress: surveyAddress.trim(),
          wardId: surveyWardId,
          selectedIssues: surveySelectedIssues,
          issuesDescription: surveyIssuesText.trim(),
          serviceImprovementSuggestion: surveyServiceProposal.trim(),
          preferredServiceChannel: surveyChannel,
          satisfactionScore: surveyScore,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setSurveyStatus({ err: json.error ?? 'Failed to submit survey.' });
      } else {
        setSurveyStatus({
          ok: 'Thank you! Your service delivery feedback has been recorded for municipal planning.',
        });
        setSurveyIssuesText('');
        setSurveyServiceProposal('');
        await onRefreshData();
      }
    } catch {
      setSurveyStatus({ err: 'Network error submitting survey.' });
    } finally {
      setSurveySubmitting(false);
    }
  };

  const filteredSurveys = surveys.filter(
    (s) => filterMuniId === 'ALL' || (s.municipalityId ?? 'muni-jhb') === filterMuniId
  );

  const avgSatisfaction = filteredSurveys.length
    ? (
        filteredSurveys.reduce((acc, s) => acc + s.satisfactionScore, 0) /
        filteredSurveys.length
      ).toFixed(1)
    : '0.0';

  const issueCounts = SURVEY_ISSUE_TOPICS.map((topic) => ({
    topic,
    count: filteredSurveys.filter((s) => s.selectedIssues.includes(topic)).length,
  })).sort((a, b) => b.count - a.count);

  const topIssue = issueCounts[0]?.count > 0 ? issueCounts[0].topic : 'Water';

  const channelCounts = new Map<string, number>();
  for (const s of filteredSurveys) {
    channelCounts.set(s.preferredServiceChannel, (channelCounts.get(s.preferredServiceChannel) ?? 0) + 1);
  }
  const topChannel =
    Array.from(channelCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'WhatsApp';

  return (
    <div className="space-y-6">
      {/* Header & KPI Summary */}
      <section className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-rose-700">
              Gauteng Service Delivary Reporting Platform · Citizen Participation Portal
            </p>
            <h1 className="mt-1 text-2xl font-bold text-stone-900">
              Municipal Service Delivery Surveys
            </h1>
            <p className="mt-1 text-xs text-stone-600 max-w-2xl leading-relaxed">
              Share which service delivery issues affect your household across all 9 Gauteng municipalities (529 wards) and tell municipal planners how communities should be serviced.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="survey-filter-muni" className="text-xs font-medium text-stone-600">
              View Insights:
            </label>
            <select
              id="survey-filter-muni"
              value={filterMuniId}
              onChange={(e) => setFilterMuniId(e.target.value)}
              className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-900"
            >
              <option value="ALL">All Gauteng Municipalities</option>
              {municipalities.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-rose-200 bg-[#FFF5F5] p-4">
            <p className="text-xs text-stone-500">Total Survey Responses</p>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-stone-900">
              {filteredSurveys.length}
            </p>
            <p className="mt-1 text-xs text-stone-500">Verified ID/Passport feedback</p>
          </div>
          <div className="rounded-xl border border-rose-200 bg-[#FFF5F5] p-4">
            <p className="text-xs text-stone-500">Average Satisfaction</p>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-rose-700">
              {avgSatisfaction} / 5
            </p>
            <p className="mt-1 text-xs text-stone-500">Community service rating</p>
          </div>
          <div className="rounded-xl border border-rose-200 bg-[#FFF5F5] p-4">
            <p className="text-xs text-stone-500">Top Issue Priority</p>
            <p className="mt-1 text-lg font-bold text-stone-900 truncate">{topIssue}</p>
            <p className="mt-1 text-xs text-stone-500">Most flagged household need</p>
          </div>
          <div className="rounded-xl border border-rose-200 bg-[#FFF5F5] p-4">
            <p className="text-xs text-stone-500">Preferred Service Channel</p>
            <p className="mt-1 text-lg font-bold text-stone-900 truncate">{topChannel}</p>
            <p className="mt-1 text-xs text-stone-500">Top resident communication choice</p>
          </div>
        </div>
      </section>

      {/* Main Survey Form + Community Voices & Priority Breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 rounded-xl border border-rose-200 bg-[#FFFDFC] p-6">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-rose-600" />
            <h2 className="text-lg font-bold text-stone-900">
              Submit Your Service Delivery Feedback
            </h2>
          </div>
          <p className="mt-1 text-xs text-stone-600">
            All responses require a valid South African ID or Passport number and residential address to guide ward-level IDP & budget allocation.
          </p>

          <form onSubmit={handleSurveySubmit} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Name</label>
                <input
                  type="text"
                  value={surveyName}
                  onChange={(e) => setSurveyName(e.target.value)}
                  placeholder="e.g. Lerato"
                  className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Surname</label>
                <input
                  type="text"
                  value={surveySurname}
                  onChange={(e) => setSurveySurname(e.target.value)}
                  placeholder="e.g. Molefe"
                  className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Cell Number</label>
                <input
                  type="tel"
                  value={surveyCellNumber}
                  onChange={(e) => setSurveyCellNumber(e.target.value)}
                  placeholder="e.g. 082 555 0199"
                  className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Document Type *
                </label>
                <select
                  value={surveyIdType}
                  onChange={(e) => setSurveyIdType(e.target.value as 'SA ID' | 'Passport')}
                  className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs"
                >
                  <option value="SA ID">South African ID</option>
                  <option value="Passport">Passport Number</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  SA ID or Passport No. *
                </label>
                <input
                  type="text"
                  required
                  value={surveyIdNumber}
                  onChange={(e) => setSurveyIdNumber(e.target.value)}
                  placeholder={surveyIdType === 'SA ID' ? '13-digit SA ID' : 'Passport No.'}
                  className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Gauteng Municipality
                </label>
                <select
                  value={surveyMunicipalityId}
                  onChange={(e) => handleMunicipalityChange(e.target.value)}
                  className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs"
                >
                  {municipalities.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Your Ward
                </label>
                <select
                  value={surveyWardId}
                  onChange={(e) => setSurveyWardId(e.target.value)}
                  className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs"
                >
                  {surveyWardsForMunicipality.map((w) => (
                    <option key={w.id} value={w.id}>
                      Ward {w.number} — {w.suburbs[0]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Your Residential Address *
                </label>
                <input
                  type="text"
                  required
                  value={surveyAddress}
                  onChange={(e) => setSurveyAddress(e.target.value)}
                  placeholder="Street No., Street Name, Suburb"
                  className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-stone-700 mb-2">
                Which community issues affect your household most? (Select all that apply)
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {SURVEY_ISSUE_TOPICS.map((issue) => {
                  const checked = surveySelectedIssues.includes(issue);
                  return (
                    <label
                      key={issue}
                      className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs cursor-pointer transition-colors ${
                        checked
                          ? 'border-rose-400 bg-rose-50 text-rose-950 font-medium'
                          : 'border-rose-200 bg-white text-stone-700'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSurveyIssue(issue)}
                        className="rounded border-rose-300 text-rose-600"
                      />
                      <span className="truncate">{issue}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                1. What are the main service delivery issues in your community? *
              </label>
              <textarea
                rows={3}
                required
                value={surveyIssuesText}
                onChange={(e) => setSurveyIssuesText(e.target.value)}
                placeholder="Describe recurring outages, billing disputes, refuse delays, crime hotspots, or infrastructure hazards..."
                className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                2. How can you best be serviced & how should municipal response improve? *
              </label>
              <textarea
                rows={3}
                required
                value={surveyServiceProposal}
                onChange={(e) => setSurveyServiceProposal(e.target.value)}
                placeholder="Share how you prefer to receive help (e.g. proactive SMS alerts, mobile repair teams, zero-data USSD)..."
                className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Preferred Channel to be Serviced
                </label>
                <select
                  value={surveyChannel}
                  onChange={(e) => setSurveyChannel(e.target.value as ReportingChannel)}
                  className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs"
                >
                  <option value="WhatsApp">WhatsApp Business Desk</option>
                  <option value="USSD">USSD (*134*5694# Zero-Data)</option>
                  <option value="SMS">SMS Notifications</option>
                  <option value="Mobile PWA">Mobile Web / PWA</option>
                  <option value="Call Centre">Call Centre Callback</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Current Service Satisfaction (1–5)
                </label>
                <select
                  value={surveyScore}
                  onChange={(e) => setSurveyScore(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)}
                  className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs"
                >
                  <option value={5}>5 — Very Satisfied</option>
                  <option value={4}>4 — Satisfied</option>
                  <option value={3}>3 — Neutral / Needs Improvement</option>
                  <option value={2}>2 — Dissatisfied</option>
                  <option value={1}>1 — Very Dissatisfied</option>
                </select>
              </div>
            </div>

            {surveyStatus?.err && (
              <p className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-900">
                {surveyStatus.err}
              </p>
            )}
            {surveyStatus?.ok && (
              <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                {surveyStatus.ok}
              </p>
            )}

            <button
              type="submit"
              disabled={surveySubmitting}
              className="rounded-lg bg-rose-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-rose-700 transition-colors disabled:opacity-50"
            >
              {surveySubmitting ? 'Submitting Survey...' : 'Submit Citizen Survey'}
            </button>
          </form>
        </div>

        {/* Right: Priority Breakdown & Recent Community Voices */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-5 space-y-3">
            <div className="flex items-center gap-2 border-b border-rose-100 pb-2.5">
              <BarChart3 className="w-4 h-4 text-rose-600" />
              <h3 className="text-sm font-bold text-stone-900">
                Community Issue Priority Breakdown
              </h3>
            </div>
            <div className="space-y-2.5">
              {issueCounts.slice(0, 6).map(({ topic, count }) => {
                const pct = filteredSurveys.length
                  ? Math.round((count / filteredSurveys.length) * 100)
                  : 0;
                return (
                  <div key={topic} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between text-stone-700">
                      <span className="font-medium truncate pr-2">{topic}</span>
                      <span className="font-mono text-[11px] text-rose-800 tabular-nums shrink-0">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-rose-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-rose-600 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-rose-200 bg-[#FFF5F5] p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-rose-200 pb-3">
              <div className="flex items-center gap-2">
                <MessageSquarePlus className="w-4 h-4 text-rose-600" />
                <h3 className="text-sm font-bold text-stone-900">
                  Recent Community Voices ({filteredSurveys.length})
                </h3>
              </div>
              <span className="text-xs font-mono text-rose-800">
                Avg {avgSatisfaction}/5
              </span>
            </div>

            <div className="space-y-3 max-h-[430px] overflow-y-auto pr-1">
              {filteredSurveys.length === 0 ? (
                <p className="text-xs text-stone-500">
                  No survey submissions recorded yet for this municipality. Be the first resident to contribute!
                </p>
              ) : (
                filteredSurveys.map((srv) => (
                  <div
                    key={srv.id}
                    className="rounded-lg border border-rose-200 bg-white p-3.5 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-stone-500">
                      <span className="font-semibold text-stone-900">
                        {srv.municipalityName ? `${srv.municipalityName} · ` : ''}Ward{' '}
                        {srv.wardNumber} · {srv.preferredServiceChannel}
                      </span>
                      <span className="font-mono text-rose-700 font-semibold">
                        {srv.satisfactionScore}/5
                      </span>
                    </div>
                    <p className="text-stone-700">
                      <strong className="text-stone-900">Issues:</strong> {srv.issuesDescription}
                    </p>
                    <p className="text-stone-700">
                      <strong className="text-rose-900">How to serve better:</strong>{' '}
                      {srv.serviceImprovementSuggestion}
                    </p>
                    <p className="text-[11px] text-stone-400">
                      Topics: {srv.selectedIssues.join(', ') || 'General'} · Verified{' '}
                      {srv.identityType}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
