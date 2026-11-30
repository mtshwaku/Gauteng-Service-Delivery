import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Siren } from 'lucide-react';
import { ResidentPortal } from './components/ResidentPortal.tsx';
import { SurveyPortal } from './components/SurveyPortal.tsx';
import { OperationsWorkspace } from './components/OperationsWorkspace.tsx';
import { GisMapWorkspace } from './components/GisMapWorkspace.tsx';
import { OmnichannelSimulator } from './components/OmnichannelSimulator.tsx';
import { ArchitectureSuite } from './components/ArchitectureSuite.tsx';
import { PanicAlertModal, type PanicPrefill } from './components/PanicAlertModal.tsx';
import { OfflineIndicator } from './hooks/usePWAInstall.tsx';
import type {
  BootstrapPayload,
  PanicAlertType,
  SouthAfricanLanguage,
  UserRole,
} from './types/platform.ts';

type ActiveTab = 'resident' | 'surveys' | 'operations' | 'gis' | 'omnichannel' | 'architecture';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('resident');
  const [activeRole, setActiveRole] = useState<UserRole>('Department Official');
  const [language, setLanguage] = useState<SouthAfricanLanguage>('en');
  const [lowDataMode, setLowDataMode] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [simulatedOffline, setSimulatedOffline] = useState(false);

  const [data, setData] = useState<BootstrapPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [panicOpen, setPanicOpen] = useState(false);
  const [panicInitialType, setPanicInitialType] = useState<PanicAlertType>('Crime Emergency');
  const [panicPrefill, setPanicPrefill] = useState<PanicPrefill | undefined>(undefined);

  const reportFormRef = useRef<HTMLDivElement | null>(null);

  const fetchBootstrap = useCallback(async () => {
    try {
      const res = await fetch(`/api/bootstrap?role=${encodeURIComponent(activeRole)}`);
      if (!res.ok) throw new Error('Failed to load platform data');
      const json = (await res.json()) as BootstrapPayload;
      setData(json);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error');
    } finally {
      setLoading(false);
    }
  }, [activeRole]);

  useEffect(() => {
    void fetchBootstrap();
  }, [fetchBootstrap]);

  const handlePrimaryCta = () => {
    setActiveTab('resident');
    setTimeout(() => {
      reportFormRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const handleOpenPanic = (presetType: PanicAlertType = 'Crime Emergency', prefill?: PanicPrefill) => {
    setPanicInitialType(presetType);
    setPanicPrefill(prefill);
    setPanicOpen(true);
  };

  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'resident', label: 'Resident Portal' },
    { id: 'surveys', label: 'Surveys' },
    { id: 'operations', label: 'Operations' },
    { id: 'gis', label: 'GIS Map' },
    { id: 'omnichannel', label: 'Omnichannel' },
    { id: 'architecture', label: 'Architecture' },
  ];

  return (
    <div className={`min-h-screen flex flex-col bg-[#FDF8F6] text-stone-900 ${highContrast ? 'contrast-125' : ''}`}>
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#FFFDFC] border-b border-rose-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('resident')}
            className="font-display text-sm sm:text-base font-bold tracking-tight text-stone-900 whitespace-nowrap shrink-0 cursor-pointer truncate max-w-[170px] sm:max-w-[260px] xl:max-w-none"
          >
            Gauteng Service Delivary Reporting Platform
          </button>

          {/* Zone 2: 5 concise single-line navigation links */}
          <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-5">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  activeTab === item.id
                    ? 'border-rose-600 text-rose-700'
                    : 'border-transparent text-stone-600 hover:text-stone-900 hover:border-rose-300'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Highly Visible Emergency/Panic + Report Incident CTA */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleOpenPanic('Crime Emergency')}
              aria-label="Open Emergency Panic Alert for Crime or GBV"
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-800 bg-red-700 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-red-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Siren className="w-4 h-4 shrink-0" />
              Emergency/Panic
            </button>
            <button
              type="button"
              onClick={handlePrimaryCta}
              className="hidden sm:inline-flex rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-900 hover:bg-rose-100 transition-colors whitespace-nowrap shrink-0"
            >
              Report Incident
            </button>
          </div>
        </div>

        {/* Mobile Secondary Navigation Strip */}
        <nav
          aria-label="Mobile Navigation"
          className="lg:hidden border-t border-rose-100 px-4 py-2 flex items-center gap-4 overflow-x-auto"
        >
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`text-xs font-medium whitespace-nowrap shrink-0 py-1 border-b-2 ${
                activeTab === item.id
                  ? 'border-rose-600 text-rose-700'
                  : 'border-transparent text-stone-600'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 md:py-8">
        {loading && !data ? (
          <div className="rounded-xl border border-rose-200 bg-white p-8 space-y-4">
            <div className="h-6 w-64 bg-rose-100 rounded animate-pulse" />
            <div className="h-4 w-96 bg-rose-50 rounded animate-pulse" />
            <div className="h-64 w-full bg-rose-50 rounded animate-pulse" />
          </div>
        ) : error && !data ? (
          <div className="rounded-xl border border-rose-300 bg-rose-50 p-6 text-sm text-rose-950">
            <p className="font-semibold">Unable to load municipal service data</p>
            <p className="mt-1 text-xs">{error}</p>
            <button
              type="button"
              onClick={() => void fetchBootstrap()}
              className="mt-3 rounded-lg bg-rose-700 px-4 py-2 text-xs font-medium text-white"
            >
              Retry
            </button>
          </div>
        ) : data ? (
          <>
            {activeTab === 'resident' && (
              <ResidentPortal
                data={data}
                language={language}
                onLanguageChange={setLanguage}
                lowDataMode={lowDataMode}
                onToggleLowData={() => setLowDataMode((v) => !v)}
                highContrast={highContrast}
                onToggleHighContrast={() => setHighContrast((v) => !v)}
                simulatedOffline={simulatedOffline}
                onToggleSimulatedOffline={() => setSimulatedOffline((v) => !v)}
                onRefreshData={fetchBootstrap}
                onOpenPanic={handleOpenPanic}
                onOpenSurveys={() => setActiveTab('surveys')}
                reportFormRef={reportFormRef}
              />
            )}

            {activeTab === 'surveys' && (
              <SurveyPortal data={data} onRefreshData={fetchBootstrap} />
            )}

            {activeTab === 'operations' && (
              <OperationsWorkspace
                data={data}
                activeRole={activeRole}
                onRoleChange={setActiveRole}
                onRefreshData={fetchBootstrap}
              />
            )}

            {activeTab === 'gis' && <GisMapWorkspace data={data} activeRole={activeRole} />}

            {activeTab === 'omnichannel' && (
              <OmnichannelSimulator onRefreshData={fetchBootstrap} />
            )}

            {activeTab === 'architecture' && <ArchitectureSuite />}
          </>
        ) : null}
      </main>

      {/* Quiet Compliant Footer */}
      <footer className="border-t border-rose-200 bg-[#FFFDFC] mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-stone-500">
          <p>
            Gauteng Service Delivary Reporting Platform · All 9 Gauteng Municipalities · 529 Wards · POPIA & MFMA Compliant
          </p>
          <p>
            Emergencies: SAPS 10111 · GBV 0800 428 428 · EMS / Fire 10177 · Mobile 112 · JMPD 011 375 5911
          </p>
        </div>
      </footer>

      {data && (
        <PanicAlertModal
          open={panicOpen}
          initialAlertType={panicInitialType}
          prefill={panicPrefill}
          data={data}
          onClose={() => setPanicOpen(false)}
          onSuccess={fetchBootstrap}
        />
      )}

      <OfflineIndicator simulatedOffline={simulatedOffline} />
    </div>
  );
}
