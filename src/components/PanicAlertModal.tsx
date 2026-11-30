import React, { useEffect, useState } from 'react';
import { PhoneCall, ShieldAlert, Siren, X } from 'lucide-react';
import type {
  BootstrapPayload,
  PanicAlertType,
  PanicResponderAgency,
} from '../types/platform.ts';

export interface PanicPrefill {
  firstName?: string;
  surname?: string;
  phone?: string;
  address?: string;
  municipalityId?: string;
  wardId?: string;
}

interface PanicAlertModalProps {
  open: boolean;
  initialAlertType?: PanicAlertType;
  prefill?: PanicPrefill;
  data: BootstrapPayload;
  onClose: () => void;
  onSuccess: () => Promise<void>;
}

function validateOptionalCell(cell: string): string | null {
  const compact = cell.replace(/[\s()-]/g, '').trim();
  if (!compact) return null;
  if (!/^(\+27|0)[6-8]\d{8}$/.test(compact) && !/^\+\d{10,14}$/.test(compact)) {
    return 'Enter a valid SA cell number (e.g. 082 555 0199 or +27825550199).';
  }
  return null;
}

export const PanicAlertModal: React.FC<PanicAlertModalProps> = ({
  open,
  initialAlertType = 'Crime Emergency',
  prefill,
  data,
  onClose,
  onSuccess,
}) => {
  const municipalities = data.municipalities ?? [];
  const defaultMuniId = prefill?.municipalityId || municipalities[0]?.id || 'muni-jhb';
  const defaultWardId = prefill?.wardId || data.wards[3]?.id || data.wards[0]?.id || 'w-117';

  const [alertType, setAlertType] = useState<PanicAlertType>(initialAlertType);
  const [responders, setResponders] = useState<PanicResponderAgency[]>([
    'SAPS',
    'Metro Police',
    'Private Security',
  ]);
  const [firstName, setFirstName] = useState(prefill?.firstName ?? '');
  const [surname, setSurname] = useState(prefill?.surname ?? '');
  const [phone, setPhone] = useState(prefill?.phone ?? '');
  const [municipalityId, setMunicipalityId] = useState(defaultMuniId);
  const [wardId, setWardId] = useState(defaultWardId);
  const [address, setAddress] = useState(prefill?.address ?? '');
  const [notes, setNotes] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsNotice, setGpsNotice] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<{
    alertRef: string;
    linkedIncidentRef: string;
    dispatchReceipts: string[];
    alertType: PanicAlertType;
  } | null>(null);

  const wardsForMunicipality = data.wards
    .filter((w) => !w.municipalityId || w.municipalityId === municipalityId)
    .slice()
    .sort((a, b) => a.number - b.number);

  useEffect(() => {
    if (!open) return;
    setAlertType(initialAlertType);
    setError('');
    setReceipt(null);
    if (prefill?.firstName && !firstName) setFirstName(prefill.firstName);
    if (prefill?.surname && !surname) setSurname(prefill.surname);
    if (prefill?.phone && !phone) setPhone(prefill.phone);
    if (prefill?.address && !address) setAddress(prefill.address);
    if (prefill?.municipalityId) setMunicipalityId(prefill.municipalityId);
    if (prefill?.wardId) setWardId(prefill.wardId);

    if (navigator.geolocation && !coords) {
      setGpsNotice('Acquiring GPS coordinates...');
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setCoords({
            lat: Number(pos.coords.latitude.toFixed(5)),
            lng: Number(pos.coords.longitude.toFixed(5)),
          });
          setGpsNotice(
            `GPS Locked: ${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`
          );
        },
        () => {
          setGpsNotice('GPS unavailable — selected Gauteng ward centroid will be dispatched.');
        },
        { timeout: 5000 }
      );
    }
  }, [open, initialAlertType, prefill]);

  if (!open) return null;

  const handleMunicipalityChange = (nextMuniId: string) => {
    setMunicipalityId(nextMuniId);
    const matching = data.wards
      .filter((w) => w.municipalityId === nextMuniId)
      .sort((a, b) => a.number - b.number);
    if (matching[0]) {
      setWardId(matching[0].id);
    }
  };

  const toggleResponder = (agency: PanicResponderAgency) => {
    setResponders((prev) =>
      prev.includes(agency) ? prev.filter((a) => a !== agency) : [...prev, agency]
    );
  };

  const handleDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (responders.length === 0) {
      setError('Select at least one responder: SAPS, Metro Police, or Private Security.');
      return;
    }
    const cellErr = validateOptionalCell(phone);
    if (cellErr) {
      setError(cellErr);
      return;
    }

    setSending(true);
    try {
      const res = await fetch('/api/panic-alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          alertType,
          responders,
          reporterFirstName: firstName.trim() || undefined,
          reporterSurname: surname.trim() || undefined,
          reporterPhone: phone.trim() || undefined,
          reporterAddress: address.trim() || undefined,
          wardId,
          streetAddress: address.trim() || undefined,
          lat: coords?.lat,
          lng: coords?.lng,
          notes: notes.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? 'Failed to dispatch emergency alert.');
      } else {
        setReceipt({
          alertRef: json.alert.alertRef,
          linkedIncidentRef: json.incident.referenceNumber,
          dispatchReceipts: json.dispatchReceipts,
          alertType: json.alert.alertType,
        });
        setNotes('');
        await onSuccess();
      }
    } catch {
      setError('Network error sending alert. Call SAPS 10111, GBV 0800 428 428, or 112 immediately.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="panic-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/70 p-4"
    >
      <div className="w-full max-w-lg rounded-xl border-2 border-red-400 bg-[#FFFDFC] p-6 shadow-2xl max-h-[92vh] overflow-y-auto space-y-4">
        <div className="flex items-start justify-between gap-3 border-b border-rose-200 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="rounded-lg bg-red-700 p-2 text-white shrink-0">
              <Siren className="w-5 h-5" />
            </div>
            <div>
              <h2 id="panic-modal-title" className="text-base font-bold text-stone-900">
                Emergency / Panic Alert
              </h2>
              <p className="text-xs text-stone-600">
                Immediate, confidential dispatch for active Crime or Gender-Based Violence (GBV)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Emergency Panic Modal"
            className="rounded-lg p-1 text-stone-500 hover:bg-rose-50 hover:text-stone-900"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {receipt ? (
          <div className="space-y-4">
            <div className="rounded-lg border border-red-300 bg-red-50 p-4 space-y-2 text-xs text-red-950">
              <p className="font-bold text-sm text-red-800">
                Emergency Alert Dispatched · Ref {receipt.alertRef}
              </p>
              <p>
                Confidential Case Ref:{' '}
                <strong className="font-mono">{receipt.linkedIncidentRef}</strong> · Classification:{' '}
                <strong>{receipt.alertType}</strong>
              </p>
              <ul className="list-disc pl-4 space-y-1 text-stone-800">
                {receipt.dispatchReceipts.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-rose-200 bg-[#FFF5F5] p-3.5 text-xs space-y-2">
              <p className="font-semibold text-stone-900">Direct Emergency Call Lines:</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <a
                  href="tel:10111"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-red-700 px-3 py-2 font-semibold text-white hover:bg-red-800"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  SAPS 10111
                </a>
                <a
                  href="tel:0800428428"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3 py-2 font-semibold text-white hover:bg-rose-700"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  GBV 0800 428 428
                </a>
                <a
                  href="tel:112"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-2 font-semibold text-stone-900 hover:bg-rose-50"
                >
                  <PhoneCall className="w-3.5 h-3.5 text-red-700" />
                  Mobile 112
                </a>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-lg border border-rose-200 bg-white py-2 text-xs font-semibold text-stone-800 hover:bg-rose-50"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleDispatch} className="space-y-4">
            {/* Step 1: Crime vs GBV */}
            <div>
              <p className="text-xs font-semibold text-stone-800 mb-1.5">
                1. Emergency Type *
              </p>
              <div role="tablist" aria-label="Emergency Type" className="grid grid-cols-2 gap-2">
                {(['Crime Emergency', 'GBV Emergency'] as PanicAlertType[]).map((type) => {
                  const selected = alertType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setAlertType(type)}
                      className={`rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors ${
                        selected
                          ? 'border-red-700 bg-red-700 text-white shadow-xs'
                          : 'border-rose-200 bg-white text-stone-800 hover:bg-rose-50'
                      }`}
                    >
                      {type === 'Crime Emergency' ? 'Active Crime' : 'GBV (Confidential)'}
                    </button>
                  );
                })}
              </div>
              {alertType === 'GBV Emergency' && (
                <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-red-800">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                  Location & identity are masked from public feeds and routed directly to SAPS FCS & GBV Rapid Response.
                </p>
              )}
            </div>

            {/* Step 2: Select Responders */}
            <div>
              <p className="text-xs font-semibold text-stone-800 mb-1.5">
                2. Responders to Alert *
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(
                  [
                    { id: 'SAPS', label: 'SAPS (10111)' },
                    { id: 'Metro Police', label: 'Metro Police' },
                    { id: 'Private Security', label: 'Private Security' },
                  ] as { id: PanicResponderAgency; label: string }[]
                ).map((agency) => {
                  const active = responders.includes(agency.id);
                  return (
                    <button
                      key={agency.id}
                      type="button"
                      onClick={() => toggleResponder(agency.id)}
                      className={`rounded-lg border px-3 py-2 text-xs font-medium text-left transition-colors ${
                        active
                          ? 'border-rose-500 bg-rose-100 text-rose-950 font-semibold'
                          : 'border-rose-200 bg-white text-stone-700 hover:bg-rose-50'
                      }`}
                    >
                      {active ? '✓ ' : ''}
                      {agency.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {gpsNotice && (
              <p className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-1.5 text-[11px] font-mono text-rose-900">
                {gpsNotice}
              </p>
            )}

            {/* Instant 1-Tap Trigger Button */}
            <button
              type="submit"
              disabled={sending}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-red-700 py-3 text-xs font-bold tracking-wide text-white hover:bg-red-800 transition-colors disabled:opacity-50"
            >
              <Siren className="w-4 h-4" />
              {sending ? 'DISPATCHING EMERGENCY ALERT...' : 'SEND IMMEDIATE EMERGENCY ALERT'}
            </button>

            {/* Optional Quick Details */}
            <div className="rounded-lg border border-rose-200 bg-[#FFF5F5] p-3.5 space-y-3">
              <p className="text-[11px] font-semibold text-stone-800">
                Optional Location & Callback Details (leave blank for instant dispatch)
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-stone-700 mb-1">
                    Municipality
                  </label>
                  <select
                    value={municipalityId}
                    onChange={(e) => handleMunicipalityChange(e.target.value)}
                    className="w-full rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs"
                  >
                    {municipalities.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-stone-700 mb-1">
                    Ward
                  </label>
                  <select
                    value={wardId}
                    onChange={(e) => setWardId(e.target.value)}
                    className="w-full rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs"
                  >
                    {wardsForMunicipality.map((w) => (
                      <option key={w.id} value={w.id}>
                        Ward {w.number} — {w.suburbs[0]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-stone-700 mb-1">Name</label>
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="First name"
                    className="w-full rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-stone-700 mb-1">Surname</label>
                  <input
                    type="text"
                    value={surname}
                    onChange={(e) => setSurname(e.target.value)}
                    placeholder="Surname"
                    className="w-full rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-stone-700 mb-1">
                    Cell Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="082 555 0199"
                    className="w-full rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-stone-700 mb-1">
                  Street / Landmark & Brief Details
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Street / Landmark"
                    className="w-full rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="What is happening?"
                    className="w-full rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
            </div>

            {error && (
              <p className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-900">
                {error}
              </p>
            )}
          </form>
        )}
      </div>
    </div>
  );
};
