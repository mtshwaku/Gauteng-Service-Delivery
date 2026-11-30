import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  LocateFixed,
  RefreshCw,
  Search,
  ShieldAlert,
  Siren,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import type {
  BootstrapPayload,
  Incident,
  PanicAlertType,
  PriorityLevel,
  SouthAfricanLanguage,
} from '../types/platform.ts';
import type { PanicPrefill } from './PanicAlertModal.tsx';
import { LANGUAGE_LABELS } from '../i18n/translations.ts';
import { PWAInstallButton, useOnlineStatus } from '../hooks/usePWAInstall.tsx';

interface ResidentPortalProps {
  data: BootstrapPayload;
  language: SouthAfricanLanguage;
  onLanguageChange: (lang: SouthAfricanLanguage) => void;
  lowDataMode: boolean;
  onToggleLowData: () => void;
  highContrast: boolean;
  onToggleHighContrast: () => void;
  simulatedOffline: boolean;
  onToggleSimulatedOffline: () => void;
  onRefreshData: () => Promise<void>;
  onOpenPanic: (presetType?: PanicAlertType, prefill?: PanicPrefill) => void;
  onOpenSurveys?: () => void;
  reportFormRef: React.RefObject<HTMLDivElement | null>;
}

interface OfflineQueuedReport {
  localId: string;
  queuedAt: string;
  payload: Record<string, unknown>;
}

const OFFLINE_QUEUE_KEY = 'gauteng_sdrp_offline_queue_v1';

export const ResidentPortal: React.FC<ResidentPortalProps> = ({
  data,
  language,
  onLanguageChange,
  lowDataMode,
  onToggleLowData,
  highContrast,
  onToggleHighContrast,
  simulatedOffline,
  onToggleSimulatedOffline,
  onRefreshData,
  onOpenPanic,
  onOpenSurveys,
  reportFormRef,
}) => {
  const t = LANGUAGE_LABELS[language];
  const browserOnline = useOnlineStatus();
  const isOnline = browserOnline && !simulatedOffline;

  const activeCategories = data.categories.filter((c) => c.active);
  const serviceCategories = activeCategories.filter(
    (c) => c.id !== 'cat-crime' && c.id !== 'cat-gbv'
  );
  const municipalities = data.municipalities ?? [];

  const [categoryId, setCategoryId] = useState(activeCategories[0]?.id ?? 'cat-water');
  const selectedCategory = activeCategories.find((c) => c.id === categoryId) ?? activeCategories[0];
  const [subcategory, setSubcategory] = useState(selectedCategory?.subcategories[0] ?? 'Burst pipe');

  const reportingMode: 'service' | 'crime' | 'gbv' =
    categoryId === 'cat-gbv' ? 'gbv' : categoryId === 'cat-crime' ? 'crime' : 'service';

  const [municipalityId, setMunicipalityId] = useState(municipalities[0]?.id ?? 'muni-jhb');
  const wardsForMunicipality = data.wards
    .filter((w) => !w.municipalityId || w.municipalityId === municipalityId)
    .slice()
    .sort((a, b) => a.number - b.number);
  const [wardId, setWardId] = useState(data.wards[3]?.id ?? data.wards[0]?.id ?? 'w-117');
  const [communitySuburb, setCommunitySuburb] = useState('');

  const [identityType, setIdentityType] = useState<'SA ID' | 'Passport'>('SA ID');
  const [identityNumber, setIdentityNumber] = useState('');
  const [reporterAddress, setReporterAddress] = useState('');
  const [streetAddress, setStreetAddress] = useState('');
  const [description, setDescription] = useState('');
  const [reporterFirstName, setReporterFirstName] = useState('');
  const [reporterSurname, setReporterSurname] = useState('');
  const [reporterPhone, setReporterPhone] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [isEmergency, setIsEmergency] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsNotice, setGpsNotice] = useState('');
  const [photoName, setPhotoName] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<{
    ref?: string;
    dept?: string;
    dup?: string;
    queuedOffline?: boolean;
    error?: string;
  } | null>(null);

  // AI Triage state
  const [aiLoading, setAiLoading] = useState(false);
  const [aiAdvice, setAiAdvice] = useState<{
    suggestedCategoryName: string;
    suggestedSubcategory: string;
    recommendedPriority: PriorityLevel;
    plainLanguageSummary: string;
    oversightNotice: string;
  } | null>(null);
  const [aiError, setAiError] = useState('');

  // Offline Queue
  const [offlineQueue, setOfflineQueue] = useState<OfflineQueuedReport[]>(() => {
    try {
      const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
      return raw ? (JSON.parse(raw) as OfflineQueuedReport[]) : [];
    } catch {
      return [];
    }
  });
  const [syncingQueue, setSyncingQueue] = useState(false);

  // Tracking & Verification
  const [trackQuery, setTrackQuery] = useState('JHB-2026-10041');
  const [trackedIncident, setTrackedIncident] = useState<Incident | null>(
    data.incidents[0] ?? null
  );
  const [feedbackRating, setFeedbackRating] = useState<1 | 2 | 3 | 4 | 5>(5);
  const [feedbackResolved, setFeedbackResolved] = useState(true);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [feedbackMessage, setFeedbackMessage] = useState('');

  const handleMunicipalityChange = (nextMuniId: string) => {
    setMunicipalityId(nextMuniId);
    const matching = data.wards
      .filter((w) => w.municipalityId === nextMuniId)
      .sort((a, b) => a.number - b.number);
    if (matching[0]) {
      setWardId(matching[0].id);
    }
  };

  const handleReportingModeSwitch = (mode: 'service' | 'crime' | 'gbv') => {
    if (mode === 'gbv') {
      const gbvCat = activeCategories.find((c) => c.id === 'cat-gbv');
      if (gbvCat) {
        setCategoryId(gbvCat.id);
        setSubcategory(gbvCat.subcategories[0] ?? 'Domestic violence / abuse');
      }
      setIsEmergency(true);
      setIsAnonymous(true);
      return;
    }
    if (mode === 'crime') {
      const crimeCat = activeCategories.find((c) => c.id === 'cat-crime');
      if (crimeCat) {
        setCategoryId(crimeCat.id);
        setSubcategory(crimeCat.subcategories[0] ?? 'Public safety concern');
      }
      return;
    }
    if (categoryId === 'cat-crime' || categoryId === 'cat-gbv') {
      const fallback = serviceCategories[0] ?? activeCategories[0];
      if (fallback) {
        setCategoryId(fallback.id);
        setSubcategory(fallback.subcategories[0] ?? 'General');
      }
      setIsEmergency(false);
    }
  };

  useEffect(() => {
    if (selectedCategory && !selectedCategory.subcategories.includes(subcategory)) {
      setSubcategory(selectedCategory.subcategories[0] ?? 'General');
    }
  }, [categoryId, selectedCategory, subcategory]);

  useEffect(() => {
    const match = data.incidents.find(
      (i) => i.referenceNumber.toLowerCase() === trackQuery.trim().toLowerCase()
    );
    if (match) setTrackedIncident(match);
  }, [data.incidents, trackQuery]);

  const persistQueue = (items: OfflineQueuedReport[]) => {
    setOfflineQueue(items);
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(items));
  };

  const syncOfflineQueue = async () => {
    if (!isOnline || offlineQueue.length === 0 || syncingQueue) return;
    setSyncingQueue(true);
    const remaining: OfflineQueuedReport[] = [];
    for (const item of offlineQueue) {
      try {
        const res = await fetch('/api/incidents', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(item.payload),
        });
        if (!res.ok) remaining.push(item);
      } catch {
        remaining.push(item);
      }
    }
    persistQueue(remaining);
    setSyncingQueue(false);
    await onRefreshData();
  };

  useEffect(() => {
    if (isOnline && offlineQueue.length > 0) {
      void syncOfflineQueue();
    }
  }, [isOnline]);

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
    if (!compact) return 'Please enter your cell number.';
    if (!/^(\+27|0)[6-8]\d{8}$/.test(compact) && !/^\+\d{10,14}$/.test(compact)) {
      return 'Enter a valid SA cell number (e.g. 082 555 0199 or +27825550199).';
    }
    return null;
  };

  const openPanicModal = (presetType: PanicAlertType = 'Crime Emergency') => {
    onOpenPanic(presetType, {
      firstName: reporterFirstName,
      surname: reporterSurname,
      phone: reporterPhone,
      address: streetAddress || reporterAddress,
      municipalityId,
      wardId,
    });
  };

  const handleStartGbvReport = () => {
    const gbvCat = activeCategories.find((c) => c.id === 'cat-gbv');
    if (gbvCat) {
      setCategoryId(gbvCat.id);
      setSubcategory(gbvCat.subcategories[0] ?? 'Domestic violence / abuse');
    }
    setIsEmergency(true);
    setIsAnonymous(true);
    reportFormRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleCaptureGps = () => {
    if (!navigator.geolocation) {
      setGpsNotice('Browser geolocation unavailable. Using selected ward centroid.');
      return;
    }
    setGpsNotice('Locating GPS coordinates...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        });
        setGpsNotice(
          `Captured ${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)} (±${Math.round(pos.coords.accuracy)}m)`
        );
      },
      () => {
        const w = data.wards.find((x) => x.id === wardId) ?? data.wards[0];
        setCoords({ lat: w.centerLat, lng: w.centerLng });
        setGpsNotice(`GPS permission declined; snapped to Ward ${w.number} centroid.`);
      },
      { timeout: 6000 }
    );
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoName(file.name);
    if (lowDataMode) {
      setPhotoDataUrl('');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.length < 450_000) {
        setPhotoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAiAssist = async () => {
    if (description.trim().length < 6) {
      setAiError('Enter a short description of the problem first.');
      return;
    }
    setAiLoading(true);
    setAiError('');
    setAiAdvice(null);
    try {
      const res = await fetch('/api/ai/triage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description, language }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAiError(json.error ?? 'AI advisory triage unavailable.');
      } else {
        setCategoryId(json.suggestedCategoryId);
        setSubcategory(json.suggestedSubcategory);
        setAiAdvice(json);
      }
    } catch {
      setAiError('Network error reaching AI triage service.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reporterFirstName.trim() || !reporterSurname.trim()) {
      setSubmitResult({ error: 'Please enter your name and surname.' });
      return;
    }
    const cellError = validateClientCell(reporterPhone);
    if (cellError) {
      setSubmitResult({ error: cellError });
      return;
    }
    const idError = validateClientIdentity(identityType, identityNumber);
    if (idError) {
      setSubmitResult({ error: idError });
      return;
    }
    if (reporterAddress.trim().length < 5) {
      setSubmitResult({ error: 'Please enter your residential address.' });
      return;
    }
    if (!streetAddress.trim() || !description.trim()) {
      setSubmitResult({ error: 'Please provide both the incident location address and problem description.' });
      return;
    }
    setSubmitting(true);
    setSubmitResult(null);

    const payload = {
      categoryId,
      subcategory,
      description,
      channel: 'Mobile PWA',
      language,
      priority: aiAdvice?.recommendedPriority,
      isEmergency,
      isAnonymous,
      identityType,
      identityNumber: identityNumber.trim(),
      reporterAddress: reporterAddress.trim(),
      reporterFirstName: reporterFirstName.trim(),
      reporterSurname: reporterSurname.trim(),
      reporterName: `${reporterFirstName.trim()} ${reporterSurname.trim()}`,
      reporterPhone: reporterPhone.trim(),
      wardId,
      streetAddress,
      suburb: communitySuburb.trim() || undefined,
      lat: coords?.lat,
      lng: coords?.lng,
      photoAttachmentName: photoName || undefined,
      photoDataUrl: photoDataUrl || undefined,
    };

    if (!isOnline) {
      const item: OfflineQueuedReport = {
        localId: `OFF-${Date.now().toString().slice(-5)}`,
        queuedAt: new Date().toISOString(),
        payload,
      };
      persistQueue([item, ...offlineQueue]);
      setSubmitting(false);
      setStreetAddress('');
      setDescription('');
      setPhotoName('');
      setPhotoDataUrl('');
      setSubmitResult({ queuedOffline: true, ref: item.localId });
      return;
    }

    try {
      const res = await fetch('/api/incidents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setSubmitResult({ error: json.error ?? 'Failed to submit report.' });
      } else {
        setSubmitResult({
          ref: json.incident.referenceNumber,
          dept: json.incident.departmentName,
          dup: json.duplicateCandidate,
        });
        setTrackQuery(json.incident.referenceNumber);
        setTrackedIncident(json.incident);
        setStreetAddress('');
        setCommunitySuburb('');
        setDescription('');
        setPhotoName('');
        setPhotoDataUrl('');
        setAiAdvice(null);
        await onRefreshData();
      }
    } catch {
      setSubmitResult({ error: 'Could not reach server. Try enabling Offline Mode to queue locally.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrackSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const match = data.incidents.find(
      (i) => i.referenceNumber.toLowerCase() === trackQuery.trim().toLowerCase()
    );
    setTrackedIncident(match ?? null);
    setFeedbackMessage('');
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackedIncident) return;
    const res = await fetch(`/api/incidents/${trackedIncident.id}/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        rating: feedbackRating,
        resolvedSatisfactorily: feedbackResolved,
        comment: feedbackComment,
      }),
    });
    if (res.ok) {
      setFeedbackMessage(
        feedbackResolved
          ? 'Thank you. Your verification closed this incident.'
          : 'Reopened and flagged for supervisory follow-up.'
      );
      setFeedbackComment('');
      await onRefreshData();
    }
  };

  const openCount = data.incidents.filter((i) => i.status !== 'Closed').length;
  const closedCount = data.incidents.filter((i) => i.status === 'Closed').length;
  const slaCompliantCount = data.incidents.filter((i) => !i.isOverdue).length;
  const slaRate = data.incidents.length
    ? Math.round((slaCompliantCount / data.incidents.length) * 100)
    : 100;

  return (
    <div className={highContrast ? 'text-[17px]' : ''}>
      {/* Workspace Accessibility & Language Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-[#FFFDFC] px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="lang-select" className="text-xs font-medium text-stone-600">
            Language
          </label>
          <select
            id="lang-select"
            value={language}
            onChange={(e) => onLanguageChange(e.target.value as SouthAfricanLanguage)}
            className="rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-900"
          >
            {Object.entries(LANGUAGE_LABELS).map(([code, meta]) => (
              <option key={code} value={code}>
                {meta.nativeName}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onToggleLowData}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              lowDataMode
                ? 'border-rose-500 bg-rose-100 text-rose-900'
                : 'border-rose-200 bg-white text-stone-700 hover:bg-rose-50'
            }`}
          >
            {t.lowDataLabel}: {lowDataMode ? 'On' : 'Off'}
          </button>

          <button
            type="button"
            onClick={onToggleHighContrast}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              highContrast
                ? 'border-stone-900 bg-stone-900 text-white'
                : 'border-rose-200 bg-white text-stone-700 hover:bg-rose-50'
            }`}
          >
            {t.highContrastLabel}: {highContrast ? 'On' : 'Off'}
          </button>

          <button
            type="button"
            onClick={onToggleSimulatedOffline}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              simulatedOffline
                ? 'border-rose-600 bg-rose-100 text-rose-900'
                : 'border-rose-200 bg-white text-stone-700 hover:bg-rose-50'
            }`}
          >
            Offline Sync Test: {simulatedOffline ? 'Offline' : 'Online'}
          </button>
        </div>

        <div className="flex items-center gap-3">
          {offlineQueue.length > 0 && (
            <button
              type="button"
              onClick={syncOfflineQueue}
              disabled={!isOnline || syncingQueue}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncingQueue ? 'animate-spin' : ''}`} />
              Sync {offlineQueue.length} Queued
            </button>
          )}
          <PWAInstallButton />
        </div>
      </div>

      {/* Hero Split Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between rounded-xl border border-rose-200 bg-[#FFFDFC] p-6 md:p-8">
          <div>
            <p className="text-xs font-semibold text-rose-700">
              Gauteng Service Delivary Reporting Platform · All {municipalities.length || 9} Gauteng Municipalities · {data.wards.length} Wards
            </p>
            <h1 className="mt-3 text-2xl md:text-4xl font-bold tracking-tight text-stone-900 leading-tight">
              {t.heroHeadline}
            </h1>
            <p className="mt-4 text-sm md:text-base text-stone-600 leading-relaxed max-w-2xl">
              {t.heroSubheadline}
            </p>
          </div>

          <div className="mt-6 pt-5 border-t border-rose-100 flex flex-wrap items-center justify-between gap-3 text-xs text-stone-600">
            <div>
              <span>USSD: </span>
              <span className="font-mono font-semibold text-stone-900">*134*5694#</span>
              <span className="mx-2 text-rose-300">·</span>
              <span>GBV Helpline: </span>
              <span className="font-mono font-semibold text-stone-900">0800 428 428</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => openPanicModal('Crime Emergency')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-800 transition-colors whitespace-nowrap shrink-0"
              >
                <Siren className="w-3.5 h-3.5" />
                SOS Panic Button
              </button>
              <button
                type="button"
                onClick={handleStartGbvReport}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-900 hover:bg-rose-100 transition-colors whitespace-nowrap shrink-0"
              >
                <ShieldAlert className="w-3.5 h-3.5 text-rose-700" />
                {t.gbvReportLabel}
              </button>
              <button
                type="button"
                onClick={() => reportFormRef.current?.scrollIntoView({ behavior: 'smooth' })}
                className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-medium text-white hover:bg-rose-700 transition-colors whitespace-nowrap shrink-0"
              >
                Log a Fault
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-rose-200 bg-stone-900 overflow-hidden relative min-h-[240px]">
          {!lowDataMode ? (
            <>
              <img
                src="/src/assets/images/johannesburg_civic_skyline_1795888730458.jpg"
                alt="Gauteng Johannesburg skyline and urban corridor"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover lg:h-full"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-stone-950/85 via-stone-950/35 to-transparent flex flex-col justify-end p-6">
                <p className="text-xs font-medium text-rose-300">Province-Wide Gauteng Coverage</p>
                <p className="mt-1 text-base font-semibold text-white">
                  All {data.wards.length} Gauteng Wards · Citizen Survey · 17-Stage Tracking
                </p>
                <p className="mt-1 text-xs text-stone-200">
                  Serving Johannesburg, Tshwane, Ekurhuleni, Sedibeng & West Rand — municipal faults, crime & GBV.
                </p>
              </div>
            </>
          ) : (
            <div className="h-full p-6 flex flex-col justify-center bg-rose-950 text-white">
              <p className="text-xs font-medium text-rose-300">Low-Data Text Mode Active</p>
              <p className="mt-2 text-lg font-semibold">Images hidden to conserve mobile data</p>
              <p className="mt-2 text-xs text-rose-100">
                Each submission uses under 12 KB of bandwidth and works with offline local queuing.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Full-Width 4-Column KPI Strip */}
      <section className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-4">
          <p className="text-xs text-stone-500">Active Open Reports</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-stone-900">{openCount}</p>
          <p className="mt-1 text-xs text-stone-500">
            Across {municipalities.length || 9} Municipalities · {data.wards.length} Wards
          </p>
        </div>
        <div className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-4">
          <p className="text-xs text-stone-500">Within SLA Target</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-emerald-700">{slaRate}%</p>
          <p className="mt-1 text-xs text-stone-500">Automated breach alerts</p>
        </div>
        <div className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-4">
          <p className="text-xs text-stone-500">Citizen Survey Responses</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-rose-700">
            {data.surveys?.length ?? 0}
          </p>
          <p className="mt-1 text-xs text-stone-500">Community service insights</p>
        </div>
        <div className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-4">
          <p className="text-xs text-stone-500">Verified Closures</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-stone-900">{closedCount}</p>
          <p className="mt-1 text-xs text-stone-500">Resident sign-off confirmed</p>
        </div>
      </section>

      {/* Main Two-Column Reporting & Tracking Grid */}
      <section ref={reportFormRef} className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Guided Submission Form */}
        <div className="lg:col-span-7 rounded-xl border border-rose-200 bg-[#FFFDFC] p-6">
          <h2 className="text-xl font-bold text-stone-900">{t.reportTitle}</h2>
          <p className="mt-1 text-xs text-stone-500">
            Provide your ID/Passport and residential address for verification, then receive an instant reference number.
          </p>

          {/* Mandatory Emergency & Panic Dispatch Banner */}
          <div
            role="alert"
            className="mt-4 rounded-lg border border-rose-300 bg-rose-50 p-3.5 text-xs text-rose-950 space-y-2.5"
          >
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
              <p className="leading-relaxed">{t.emergencyBanner}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => openPanicModal('Crime Emergency')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800"
              >
                <Siren className="w-3.5 h-3.5" />
                {t.panicButtonLabel}
              </button>
              <button
                type="button"
                onClick={() => openPanicModal('GBV Emergency')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-50"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                GBV Immediate SOS
              </button>
            </div>
          </div>

          {categoryId === 'cat-gbv' && (
            <div className="mt-4 rounded-lg border border-red-300 bg-[#FFF5F5] p-3.5 text-xs text-stone-900 space-y-1">
              <p className="font-bold text-red-800">
                Confidential Gender-Based Violence (GBV) Reporting Active
              </p>
              <p className="text-stone-700 leading-relaxed">
                Your name, contact details, and exact location are strictly hidden from public feeds and routed directly to the GBV Rapid Response & SAPS Family Violence, Child Protection & Sexual Offences (FCS) unit. Need immediate shelter or trauma support? Call <strong>0800 428 428</strong> or dial <strong>*120*7867#</strong> free.
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {/* Mandatory Identity, Name, Surname, Cell Number & Residential Address Block */}
            <div className="rounded-lg border border-rose-200 bg-[#FFF5F5] p-4 space-y-3">
              <p className="text-xs font-semibold text-rose-900">
                Reporter Contact, Verification & Residential Address (Mandatory)
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="rep-firstname" className="block text-xs font-medium text-stone-700 mb-1">
                    {t.reporterFirstNameLabel} *
                  </label>
                  <input
                    id="rep-firstname"
                    type="text"
                    required
                    value={reporterFirstName}
                    onChange={(e) => setReporterFirstName(e.target.value)}
                    placeholder="e.g. Nomsa"
                    className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm text-stone-900"
                  />
                </div>
                <div>
                  <label htmlFor="rep-surname" className="block text-xs font-medium text-stone-700 mb-1">
                    {t.reporterSurnameLabel} *
                  </label>
                  <input
                    id="rep-surname"
                    type="text"
                    required
                    value={reporterSurname}
                    onChange={(e) => setReporterSurname(e.target.value)}
                    placeholder="e.g. Dlamini"
                    className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm text-stone-900"
                  />
                </div>
                <div>
                  <label htmlFor="rep-phone" className="block text-xs font-medium text-stone-700 mb-1">
                    {t.reporterCellLabel} *
                  </label>
                  <input
                    id="rep-phone"
                    type="tel"
                    required
                    value={reporterPhone}
                    onChange={(e) => setReporterPhone(e.target.value)}
                    placeholder="e.g. 082 555 0199"
                    className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm font-mono text-stone-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="id-type-select" className="block text-xs font-medium text-stone-700 mb-1">
                    {t.identityTypeLabel}
                  </label>
                  <select
                    id="id-type-select"
                    value={identityType}
                    onChange={(e) => setIdentityType(e.target.value as 'SA ID' | 'Passport')}
                    className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm text-stone-900"
                  >
                    <option value="SA ID">South African ID</option>
                    <option value="Passport">Passport Number</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="id-num-input" className="block text-xs font-medium text-stone-700 mb-1">
                    {t.identityNumberLabel} *
                  </label>
                  <input
                    id="id-num-input"
                    type="text"
                    required
                    value={identityNumber}
                    onChange={(e) => setIdentityNumber(e.target.value)}
                    placeholder={identityType === 'SA ID' ? '13-digit SA ID (e.g. 8904125123082)' : 'Passport (e.g. A04829182)'}
                    className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm font-mono text-stone-900"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="reporter-addr-input" className="block text-xs font-medium text-stone-700">
                    {t.reporterAddressLabel} *
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      if (reporterAddress.trim()) setStreetAddress(reporterAddress);
                    }}
                    className="text-[11px] font-medium text-rose-700 hover:underline"
                  >
                    Copy to Incident Location
                  </button>
                </div>
                <input
                  id="reporter-addr-input"
                  type="text"
                  required
                  value={reporterAddress}
                  onChange={(e) => setReporterAddress(e.target.value)}
                  placeholder="House/Flat No., Street Name, Suburb, City (e.g. 15 Main Rd, Melville)"
                  className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm text-stone-900"
                />
              </div>
            </div>

            {/* Reporting Stream Mode Tabs + Category + Tabbed Incident Type */}
            <div className="space-y-4 rounded-lg border border-rose-200 bg-[#FFFDFC] p-4">
              <div>
                <p className="block text-xs font-semibold text-stone-800 mb-2">
                  Reporting Stream
                </p>
                <div role="tablist" aria-label="Reporting Stream" className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'service', label: 'Service Delivery & Municipal' },
                      { id: 'crime', label: 'Crime & Public Safety' },
                      { id: 'gbv', label: 'GBV (Confidential)' },
                    ] as const
                  ).map((stream) => {
                    const active = reportingMode === stream.id;
                    return (
                      <button
                        key={stream.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => handleReportingModeSwitch(stream.id)}
                        className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                          active
                            ? stream.id === 'gbv'
                              ? 'border-red-700 bg-red-700 text-white'
                              : 'border-rose-600 bg-rose-600 text-white'
                            : 'border-rose-200 bg-white text-stone-700 hover:bg-rose-50'
                        }`}
                      >
                        {stream.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {reportingMode === 'service' && (
                <div>
                  <label htmlFor="cat-select" className="block text-xs font-medium text-stone-700 mb-1.5">
                    {t.categoryLabel}
                  </label>
                  <select
                    id="cat-select"
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2.5 text-sm text-stone-900"
                  >
                    {activeCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.code})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <p className="block text-xs font-medium text-stone-700 mb-2">
                  {t.subcategoryLabel} — <span className="text-rose-800 font-semibold">{selectedCategory?.name}</span>
                </p>
                <div
                  role="tablist"
                  aria-label={t.subcategoryLabel}
                  className="flex flex-wrap gap-2 border-b border-rose-100 pb-3"
                >
                  {(selectedCategory?.subcategories ?? []).map((sub) => {
                    const isSelected = subcategory === sub;
                    return (
                      <button
                        key={sub}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => setSubcategory(sub)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          isSelected
                            ? 'border-rose-600 bg-rose-600 text-white shadow-xs'
                            : 'border-rose-200 bg-[#FFF5F5] text-stone-800 hover:bg-rose-100'
                        }`}
                      >
                        {sub}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="desc-input" className="block text-xs font-medium text-stone-700">
                  {t.descriptionLabel} *
                </label>
                <button
                  type="button"
                  onClick={handleAiAssist}
                  disabled={aiLoading}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700 hover:text-rose-900 disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {aiLoading ? 'Analysing...' : 'Suggest Category (AI)'}
                </button>
              </div>
              <textarea
                id="desc-input"
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the fault, visible hazards, or duration of outage..."
                className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2.5 text-sm text-stone-900"
              />
              {aiError && <p className="mt-1.5 text-xs text-rose-700">{aiError}</p>}
              {aiAdvice && (
                <div className="mt-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-stone-900">
                  <p className="font-semibold text-rose-900">
                    AI Triage Suggestion: {aiAdvice.suggestedCategoryName} · {aiAdvice.suggestedSubcategory} · Priority: {aiAdvice.recommendedPriority}
                  </p>
                  <p className="mt-1 text-stone-700">{aiAdvice.plainLanguageSummary}</p>
                  <p className="mt-1 text-[11px] text-rose-800">{aiAdvice.oversightNotice}</p>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="muni-select" className="block text-xs font-medium text-stone-700 mb-1.5">
                  Gauteng Municipality *
                </label>
                <select
                  id="muni-select"
                  value={municipalityId}
                  onChange={(e) => handleMunicipalityChange(e.target.value)}
                  className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2.5 text-sm text-stone-900"
                >
                  {municipalities.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.wardCount} Wards)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="ward-select" className="block text-xs font-medium text-stone-700 mb-1.5">
                  {t.wardLabel} *
                </label>
                <select
                  id="ward-select"
                  value={wardId}
                  onChange={(e) => setWardId(e.target.value)}
                  className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2.5 text-sm text-stone-900"
                >
                  {wardsForMunicipality.map((w) => (
                    <option key={w.id} value={w.id}>
                      Ward {w.number} — {w.suburbs.join(', ')}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="community-suburb-input" className="block text-xs font-medium text-stone-700 mb-1.5">
                  Community / Suburb
                </label>
                <input
                  id="community-suburb-input"
                  type="text"
                  value={communitySuburb}
                  onChange={(e) => setCommunitySuburb(e.target.value)}
                  placeholder={
                    wardsForMunicipality.find((w) => w.id === wardId)?.suburbs[0] ?? 'Township / Suburb'
                  }
                  className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2.5 text-sm text-stone-900"
                />
              </div>
            </div>

            <div>
              <label htmlFor="addr-input" className="block text-xs font-medium text-stone-700 mb-1.5">
                {t.addressLabel} *
              </label>
              <div className="flex gap-2">
                <input
                  id="addr-input"
                  type="text"
                  required
                  value={streetAddress}
                  onChange={(e) => setStreetAddress(e.target.value)}
                  placeholder="e.g. 42 Jan Smuts Ave, Rosebank / 1280 Vilakazi St"
                  className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2.5 text-sm text-stone-900"
                />
                <button
                  type="button"
                  onClick={handleCaptureGps}
                  title="Capture GPS coordinates"
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-900 hover:bg-rose-100 whitespace-nowrap shrink-0"
                >
                  <LocateFixed className="w-4 h-4 text-rose-600" />
                  GPS
                </button>
              </div>
              {gpsNotice && <p className="mt-1 text-[11px] text-stone-600 font-mono">{gpsNotice}</p>}
            </div>

            {/* Photo Evidence & Emergency Flags */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1.5">
                  Photographic Evidence (Optional)
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-900 hover:bg-rose-100">
                  <Camera className="w-4 h-4 text-rose-600" />
                  <span>{photoName ? photoName : 'Attach Photo'}</span>
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </label>
              </div>

              <div className="space-y-2 pt-2">
                <label className="flex items-center gap-2 text-xs text-stone-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isEmergency}
                    onChange={(e) => setIsEmergency(e.target.checked)}
                    className="rounded border-rose-300 text-rose-700"
                  />
                  <span>Hazardous infrastructure / urgent priority</span>
                </label>
                <label className="flex items-center gap-2 text-xs text-stone-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isAnonymous}
                    onChange={(e) => setIsAnonymous(e.target.checked)}
                    className="rounded border-rose-300 text-rose-700"
                  />
                  <span>{t.anonymousLabel}</span>
                </label>
              </div>
            </div>

            <p className="text-[11px] text-stone-500 leading-relaxed">{t.popiaNote}</p>

            {submitResult?.error && (
              <div className="rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900">
                {submitResult.error}
              </div>
            )}

            {submitResult?.ref && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-950">
                <div className="flex items-center gap-2 font-semibold">
                  {submitResult.queuedOffline ? (
                    <UploadCloud className="w-4 h-4 text-rose-700" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  )}
                  <span>
                    {submitResult.queuedOffline
                      ? `Saved Offline (${submitResult.ref}) — will auto-sync when connectivity returns.`
                      : `Report Logged! Reference: ${submitResult.ref}`}
                  </span>
                </div>
                {submitResult.dept && (
                  <p className="mt-1">Allocated automatically to: {submitResult.dept}</p>
                )}
                {submitResult.dup && (
                  <p className="mt-1 text-amber-800">
                    Duplicate Check: Linked near active incident {submitResult.dup} within 220m radius.
                  </p>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto rounded-lg bg-rose-600 px-6 py-3 text-sm font-semibold text-white hover:bg-rose-700 transition-colors disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : isOnline ? t.submitBtn : 'Save to Offline Queue'}
            </button>
          </form>
        </div>

        {/* Right: Track & Verify + Active Service Interruptions */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-6">
            <h2 className="text-lg font-bold text-stone-900">{t.trackTitle}</h2>
            <form onSubmit={handleTrackSearch} className="mt-3 flex gap-2">
              <input
                type="text"
                value={trackQuery}
                onChange={(e) => setTrackQuery(e.target.value)}
                placeholder="Enter Reference e.g. JHB-2026-10041"
                className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm font-mono text-stone-900"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-medium text-white hover:bg-rose-700 whitespace-nowrap shrink-0"
              >
                <Search className="w-3.5 h-3.5" />
                Track
              </button>
            </form>

            {trackedIncident ? (
              <div className="mt-5 space-y-4">
                <div className="border-b border-rose-100 pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-bold text-stone-900">
                      {trackedIncident.referenceNumber}
                    </span>
                    <span
                      className={`text-xs font-semibold ${
                        trackedIncident.status === 'Escalated'
                          ? 'text-rose-700'
                          : trackedIncident.status === 'Closed' || trackedIncident.status === 'Work Completed'
                            ? 'text-emerald-700'
                            : 'text-amber-700'
                      }`}
                    >
                      {trackedIncident.status}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-stone-900">{trackedIncident.title}</p>
                  <p className="mt-1 text-xs text-stone-500">
                    {trackedIncident.departmentName}
                    {' · '}
                    {trackedIncident.municipalityName ? `${trackedIncident.municipalityName} · ` : ''}
                    Ward {trackedIncident.wardNumber}
                    {trackedIncident.municipalReferenceNumber
                      ? ` · Municipal Ref: ${trackedIncident.municipalReferenceNumber}`
                      : ' · Pending Municipal Acceptance'}
                  </p>
                </div>

                {/* Lifecycle History */}
                <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                  {trackedIncident.history.map((h) => (
                    <div key={h.id} className="text-xs border-b border-rose-100/70 pb-2 last:border-b-0">
                      <div className="flex items-center justify-between text-stone-700 font-medium">
                        <span>{h.status}</span>
                        <span className="font-mono text-[11px] text-stone-400">
                          {new Date(h.timestamp).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-stone-600 mt-0.5">{h.notes}</p>
                    </div>
                  ))}
                </div>

                {/* Resident Verification / Evaluation */}
                {trackedIncident.status !== 'Closed' && (
                  <form onSubmit={handleFeedbackSubmit} className="pt-3 border-t border-rose-100 space-y-3">
                    <p className="text-xs font-semibold text-stone-800">
                      Resident Verification & Quality Evaluation
                    </p>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <label className="text-stone-600">Intervention Rating:</label>
                      <select
                        value={feedbackRating}
                        onChange={(e) => setFeedbackRating(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)}
                        className="rounded border border-rose-200 bg-white px-2 py-1 text-xs"
                      >
                        <option value={5}>5 — Excellent</option>
                        <option value={4}>4 — Good</option>
                        <option value={3}>3 — Acceptable</option>
                        <option value={2}>2 — Poor</option>
                        <option value={1}>1 — Unresolved</option>
                      </select>
                    </div>
                    <label className="flex items-center gap-2 text-xs text-stone-700">
                      <input
                        type="checkbox"
                        checked={feedbackResolved}
                        onChange={(e) => setFeedbackResolved(e.target.checked)}
                      />
                      <span>Confirm issue resolved satisfactorily (uncheck to reopen)</span>
                    </label>
                    <input
                      type="text"
                      value={feedbackComment}
                      onChange={(e) => setFeedbackComment(e.target.value)}
                      placeholder="Optional feedback on crew workmanship..."
                      className="w-full rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-rose-700"
                    >
                      Submit Verification
                    </button>
                    {feedbackMessage && <p className="text-xs text-emerald-700">{feedbackMessage}</p>}
                  </form>
                )}
              </div>
            ) : (
              <p className="mt-4 text-xs text-stone-500">
                No complaint matched reference "{trackQuery}". Try JHB-2026-10041 or JHB-2026-10042.
              </p>
            )}
          </div>

          {/* Active Municipal Service Interruptions */}
          <div className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-stone-900">Service Interruptions</h3>
              <span className="text-xs text-stone-500 tabular-nums">{data.interruptions.length} active</span>
            </div>
            <div className="mt-4 space-y-3">
              {data.interruptions.map((item) => (
                <div key={item.id} className="border-b border-rose-100 pb-3 last:border-b-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-stone-900">{item.title}</span>
                    <span
                      className={`shrink-0 font-medium ${
                        item.severity === 'Unplanned Outage' ? 'text-rose-700' : 'text-stone-600'
                      }`}
                    >
                      {item.severity}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-stone-600 leading-relaxed">{item.summary}</p>
                  <p className="mt-1 text-[11px] text-stone-500 font-mono">
                    {item.departmentName} · Wards {item.affectedWards.join(', ')} · ETR{' '}
                    {new Date(item.estimatedRestoration).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {!lowDataMode && (
            <div className="rounded-xl border border-rose-200 bg-[#FFFDFC] overflow-hidden">
              <img
                src="/src/assets/images/municipal_water_crew_1795888731190.jpg"
                alt="Municipal field infrastructure maintenance crew"
                referrerPolicy="no-referrer"
                className="w-full h-44 object-cover"
              />
              <div className="p-4">
                <p className="text-xs font-semibold text-stone-900">
                  Field Crew Work-Order Verification
                </p>
                <p className="mt-1 text-xs text-stone-600">
                  Every municipal repair logs crew dispatch, completion evidence, and resident sign-off before permanent closure.
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Citizen Service Delivery Survey Callout */}
      <section className="mt-10 rounded-xl border border-rose-200 bg-[#FFFDFC] p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-rose-50 border border-rose-200 p-2.5 text-rose-700 shrink-0">
            <ClipboardCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-stone-900">
              Citizen Service Delivery Surveys ({data.surveys?.length ?? 0} responses)
            </h2>
            <p className="mt-0.5 text-xs text-stone-600 max-w-2xl">
              Tell Gauteng municipalities which household service issues affect your ward most and how you prefer to be served.
            </p>
          </div>
        </div>
        {onOpenSurveys && (
          <button
            type="button"
            onClick={onOpenSurveys}
            className="rounded-lg bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-rose-700 transition-colors whitespace-nowrap shrink-0"
          >
            Open Surveys Portal
          </button>
        )}
      </section>
    </div>
  );
};
