import type {
  BootstrapPayload,
  Incident,
  IncidentCategory,
  IncidentStatus,
  PanicAlert,
  PanicAlertType,
  PanicResponderAgency,
  PriorityLevel,
  ReportingChannel,
  SouthAfricanLanguage,
  SurveyResponse,
} from '../src/types/platform.ts';
import { getDb, saveDb } from './data.ts';

export function maskIdentityNumber(raw: string): string {
  const clean = raw.trim();
  if (clean.length <= 5) return '***' + clean.slice(-2);
  return `${clean.slice(0, 4)}${'*'.repeat(Math.max(3, clean.length - 7))}${clean.slice(-3)}`;
}

export function validateIdentityNumber(identityType: 'SA ID' | 'Passport', raw: string): string | null {
  const clean = raw.trim();
  if (identityType === 'SA ID') {
    if (!/^\d{13}$/.test(clean)) {
      return 'South African ID number must be exactly 13 digits.';
    }
  } else {
    if (!/^[A-Za-z0-9]{6,15}$/.test(clean)) {
      return 'Passport number must be 6 to 15 letters or digits.';
    }
  }
  return null;
}

export function validateCellNumber(raw: string): string | null {
  const compact = raw.replace(/[\s()-]/g, '').trim();
  if (!compact) {
    return 'Cellphone number is required.';
  }
  if (!/^(\+27|0)[6-8]\d{8}$/.test(compact) && !/^\+\d{10,14}$/.test(compact)) {
    return 'Enter a valid South African cellphone number (e.g. 082 555 0199 or +27825550199).';
  }
  return null;
}

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371e3;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function detectPotentialDuplicate(
  db: BootstrapPayload,
  categoryId: string,
  lat: number,
  lng: number
): Incident | undefined {
  const seventyTwoHoursMs = 72 * 3600_000;
  const now = Date.now();
  return db.incidents.find((inc) => {
    if (inc.status === 'Closed' || inc.categoryId !== categoryId) return false;
    const ageMs = now - new Date(inc.createdAt).getTime();
    if (ageMs > seventyTwoHoursMs) return false;
    return haversineMeters(lat, lng, inc.lat, inc.lng) <= 220;
  });
}

export function allocateDepartment(
  db: BootstrapPayload,
  category: IncidentCategory,
  isEmergency: boolean
): { departmentId: string; departmentName: string; ruleApplied: string } {
  let deptId = category.defaultDepartmentId;
  let ruleApplied = `Category default routing (${category.code})`;

  if (isEmergency && category.id === 'cat-crime') {
    deptId = 'dept-saps';
    ruleApplied = 'Emergency SAPS & JMPD safety escalation routing';
  } else if (category.id === 'cat-gbv') {
    deptId = 'dept-gbv';
    ruleApplied = 'GBV Rapid Response & SAPS FCS Referral Protocol';
  } else if (isEmergency && category.id === 'cat-building') {
    deptId = 'dept-ems';
    ruleApplied = 'Emergency life-safety rescue override routing';
  }

  const dept = db.departments.find((d) => d.id === deptId) ?? db.departments[0];
  return {
    departmentId: dept.id,
    departmentName: dept.name,
    ruleApplied,
  };
}

export interface CreateIncidentInput {
  categoryId: string;
  subcategory: string;
  title?: string;
  description: string;
  channel: ReportingChannel;
  language?: SouthAfricanLanguage;
  priority?: PriorityLevel;
  isEmergency?: boolean;
  isAnonymous?: boolean;
  identityType?: 'SA ID' | 'Passport';
  identityNumber?: string;
  reporterAddress?: string;
  reporterFirstName?: string;
  reporterSurname?: string;
  reporterName?: string;
  reporterPhone?: string;
  reporterEmail?: string;
  wardId?: string;
  streetAddress: string;
  suburb?: string;
  lat?: number;
  lng?: number;
  photoAttachmentName?: string;
  photoDataUrl?: string;
}

export function createIncidentRecord(input: CreateIncidentInput): {
  incident: Incident;
  duplicateCandidate?: string;
  routingRule: string;
} {
  const db = getDb();
  const category = db.categories.find((c) => c.id === input.categoryId) ?? db.categories[0];
  const ward = db.wards.find((w) => w.id === input.wardId) ?? db.wards.find((w) => w.number === 60) ?? db.wards[0];
  const isEmergency = Boolean(input.isEmergency);
  const priority: PriorityLevel = isEmergency
    ? 'Emergency'
    : input.priority ?? category.defaultPriority;
  const sla = db.slaConfigs.find((s) => s.priority === priority) ?? db.slaConfigs[2];

  const lat = typeof input.lat === 'number' && !Number.isNaN(input.lat) ? input.lat : ward.centerLat;
  const lng = typeof input.lng === 'number' && !Number.isNaN(input.lng) ? input.lng : ward.centerLng;

  const duplicate = detectPotentialDuplicate(db, category.id, lat, lng);
  const routing = allocateDepartment(db, category, isEmergency);

  const nextNum = 10041 + db.incidents.length + Math.floor(Math.random() * 5 + 1);
  const referenceNumber = `JHB-2026-${nextNum}`;
  const now = new Date();
  const ackTarget = new Date(now.getTime() + sla.acknowledgementMinutes * 60_000).toISOString();
  const resTarget = new Date(now.getTime() + sla.resolutionHours * 3600_000).toISOString();

  const isSensitive = category.isSensitive;
  const isAnonymous = Boolean(input.isAnonymous);

  const firstName = input.reporterFirstName?.trim();
  const surname = input.reporterSurname?.trim();
  const combinedReporterName =
    [firstName, surname].filter(Boolean).join(' ').trim() ||
    input.reporterName?.trim() ||
    'Resident';

  const incident: Incident = {
    id: `inc-${Date.now()}`,
    referenceNumber,
    municipalAccepted: false,
    categoryId: category.id,
    categoryName: category.name,
    subcategory: input.subcategory || category.subcategories[0],
    title:
      (input.title && input.title.trim()) ||
      `${category.name}: ${input.subcategory || category.subcategories[0]} at ${
        isSensitive ? `Ward ${ward.number}` : input.streetAddress
      }`,
    description: input.description.trim(),
    channel: input.channel,
    language: input.language ?? 'en',
    priority,
    status: 'Acknowledged',
    isSensitive,
    isEmergency,
    isAnonymous,
    identityType: input.identityType,
    identityNumberMasked: input.identityNumber ? maskIdentityNumber(input.identityNumber) : undefined,
    reporterAddress: input.reporterAddress?.trim(),
    reporterFirstName: isAnonymous ? undefined : firstName,
    reporterSurname: isAnonymous ? undefined : surname,
    reporterName: isAnonymous ? undefined : combinedReporterName,
    reporterPhone: isAnonymous ? undefined : input.reporterPhone?.trim(),
    reporterEmail: isAnonymous ? undefined : input.reporterEmail?.trim(),
    regionId: ward.regionId,
    municipalityId: ward.municipalityId,
    municipalityName: ward.municipalityName,
    wardId: ward.id,
    wardNumber: ward.number,
    streetAddress: isSensitive ? `Protected Location (Ward ${ward.number})` : input.streetAddress.trim(),
    suburb: input.suburb?.trim() || ward.suburbs[0],
    lat,
    lng,
    mapX: Math.min(92, Math.max(8, ward.mapX + (Math.random() * 4 - 2))),
    mapY: Math.min(92, Math.max(8, ward.mapY + (Math.random() * 4 - 2))),
    departmentId: routing.departmentId,
    departmentName: routing.departmentName,
    photoAttachmentName: input.photoAttachmentName,
    photoDataUrl: input.photoDataUrl,
    duplicateOfRef: duplicate?.referenceNumber,
    slaAckTargetAt: ackTarget,
    slaResolutionTargetAt: resTarget,
    acknowledgedAt: now.toISOString(),
    isOverdue: false,
    escalationTier: 0,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    history: [
      {
        id: `h-${Date.now()}-1`,
        status: 'Submitted',
        timestamp: now.toISOString(),
        actor: isAnonymous ? 'Anonymous Reporter' : combinedReporterName,
        actorRole: `Resident (${input.channel})`,
        notes: `Captured via ${input.channel} (${(input.language ?? 'en').toUpperCase()}).`,
      },
      {
        id: `h-${Date.now()}-2`,
        status: 'Acknowledged',
        timestamp: now.toISOString(),
        actor: 'Automated Routing Engine',
        actorRole: 'System',
        notes: `${routing.ruleApplied} -> ${routing.departmentName}.${duplicate ? ` Possible duplicate of ${duplicate.referenceNumber}.` : ''}`,
      },
    ],
  };

  db.incidents.unshift(incident);

  if (incident.reporterPhone) {
    db.notifications.unshift({
      id: `not-${Date.now()}`,
      incidentId: incident.id,
      incidentRef: incident.referenceNumber,
      channel: input.channel === 'WhatsApp' ? 'WhatsApp' : 'SMS',
      recipient: incident.reporterPhone,
      message: `Gauteng SDRP: Ref ${incident.referenceNumber} logged (${category.name}) & routed to ${routing.departmentName}.`,
      sentAt: now.toISOString(),
      status: 'Simulated',
    });
  }

  db.consents.unshift({
    id: `con-${Date.now()}`,
    subjectMasked: isAnonymous
      ? 'Anonymous Guest'
      : incident.reporterPhone
        ? `${incident.reporterPhone.slice(0, 5)}***${incident.reporterPhone.slice(-3)}`
        : 'Web Resident',
    channel: input.channel,
    purpose: 'Municipal service delivery logging and notification',
    popiaBasis: isAnonymous
      ? 'Data Minimisation — Non-personal operational record'
      : 'Section 11(1)(a) Express Consent & Section 11(1)(e) Public Law Duty',
    consentedAt: now.toISOString(),
    retentionDays: isSensitive ? 365 : 1095,
  });

  db.auditLogs.unshift({
    id: `aud-${Date.now()}`,
    timestamp: now.toISOString(),
    actor: isAnonymous ? 'Anonymous' : incident.reporterName ?? 'Resident',
    role: input.channel,
    action: 'INCIDENT_CREATED',
    entityType: 'Incident',
    entityId: incident.referenceNumber,
    details: `${routing.ruleApplied}; priority=${priority}; municipality=${ward.municipalityName ?? 'Gauteng'}; ward=${ward.number}.`,
  });

  saveDb(db);
  return {
    incident,
    duplicateCandidate: duplicate?.referenceNumber,
    routingRule: routing.ruleApplied,
  };
}

export function evaluateSlaSweep(): { checked: number; newlyOverdue: number; escalatedRefs: string[] } {
  const db = getDb();
  const now = Date.now();
  const escalatedRefs: string[] = [];
  let newlyOverdue = 0;

  for (const inc of db.incidents) {
    if (inc.status === 'Closed' || inc.status === 'Work Completed') continue;
    const deadlineMs = new Date(inc.slaResolutionTargetAt).getTime();
    if (now > deadlineMs) {
      if (!inc.isOverdue) {
        newlyOverdue++;
      }
      inc.isOverdue = true;
      if (inc.status !== 'Escalated') {
        inc.status = 'Escalated';
        inc.escalationTier = Math.min(6, Math.max(1, inc.escalationTier + 1)) as 1 | 2 | 3 | 4 | 5 | 6;
        inc.updatedAt = new Date(now).toISOString();
        inc.history.push({
          id: `h-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          status: 'Escalated',
          timestamp: new Date(now).toISOString(),
          actor: 'SLA Monitoring Engine',
          actorRole: 'System',
          notes: `Resolution target breached; escalated to Tier ${inc.escalationTier}.`,
        });
        db.escalations.unshift({
          id: `esc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          incidentId: inc.id,
          incidentRef: inc.referenceNumber,
          escalationType: 'Operational',
          tier: (inc.escalationTier as 1 | 2 | 3 | 4 | 5 | 6) || 2,
          tierLabel: `Tier ${inc.escalationTier} · Automated SLA Escalation`,
          escalatedTo: `${inc.departmentName} Supervisor & Ward ${inc.wardNumber} Councillor`,
          reason: `SLA deadline (${new Date(inc.slaResolutionTargetAt).toLocaleString()}) exceeded.`,
          createdAt: new Date(now).toISOString(),
          resolved: false,
        });
        escalatedRefs.push(inc.referenceNumber);
      }
    }
  }

  db.auditLogs.unshift({
    id: `aud-${Date.now()}`,
    timestamp: new Date(now).toISOString(),
    actor: 'SLA Scheduler',
    role: 'System',
    action: 'SLA_SWEEP_EXECUTED',
    entityType: 'SLA',
    entityId: 'ALL_OPEN',
    details: `Checked ${db.incidents.length} incidents; ${newlyOverdue} newly overdue; ${escalatedRefs.length} escalated.`,
  });

  saveDb(db);
  return { checked: db.incidents.length, newlyOverdue, escalatedRefs };
}

// --- Omnichannel Interactive Gateways ---

interface WhatsAppSession {
  step: number;
  language: SouthAfricanLanguage;
  categoryId?: string;
  subcategory?: string;
  description?: string;
  streetAddress?: string;
  wardId?: string;
  photoName?: string;
}

const whatsappSessions = new Map<string, WhatsAppSession>();

const LANG_MAP: Record<string, SouthAfricanLanguage> = {
  '1': 'en',
  '2': 'zu',
  '3': 'st',
  '4': 'af',
  '5': 'tn',
};

export function processWhatsAppMessage(sessionId: string, text: string, hasPhoto?: boolean): {
  reply: string;
  step: number;
  createdIncidentRef?: string;
} {
  const db = getDb();
  const clean = text.trim();
  const upper = clean.toUpperCase();

  if (upper === 'RESET' || upper === 'HI' || upper === 'HELLO' || upper === 'MENU') {
    whatsappSessions.set(sessionId, { step: 1, language: 'en' });
    return {
      step: 1,
      reply:
        'Welcome to Gauteng Service Delivary Reporting Platform (WhatsApp Desk).\n' +
        'Step 1/9 — Select language:\n' +
        '1. English\n2. isiZulu\n3. Sesotho\n4. Afrikaans\n5. Setswana\n' +
        'Or reply TRACK <REF> (e.g. TRACK JHB-2026-10041) to check status.',
    };
  }

  if (upper.startsWith('TRACK ')) {
    const ref = upper.replace('TRACK ', '').trim();
    const found = db.incidents.find((i) => i.referenceNumber.toUpperCase() === ref);
    if (!found) {
      return { step: 1, reply: `Reference ${ref} was not found. Reply MENU to report a new issue.` };
    }
    return {
      step: 1,
      reply: `Status for ${found.referenceNumber}:\nCategory: ${found.categoryName} (${found.subcategory})\nDepartment: ${found.departmentName}${found.municipalReferenceNumber ? `\nMunicipal Ref: ${found.municipalReferenceNumber}` : ''}\nCurrent Stage: ${found.status}\nWard: ${found.wardNumber}`,
    };
  }

  let session = whatsappSessions.get(sessionId);
  if (!session) {
    session = { step: 1, language: 'en' };
    whatsappSessions.set(sessionId, session);
  }

  switch (session.step) {
    case 1: {
      session.language = LANG_MAP[clean] ?? 'en';
      session.step = 2;
      const cats = db.categories.filter((c) => c.active).slice(0, 8);
      const lines = cats.map((c, idx) => `${idx + 1}. ${c.name}`).join('\n');
      return {
        step: 2,
        reply: `Language set (${session.language.toUpperCase()}).\nStep 2/9 — Choose category number:\n${lines}`,
      };
    }
    case 2: {
      const cats = db.categories.filter((c) => c.active).slice(0, 8);
      const idx = Number.parseInt(clean, 10) - 1;
      const chosen = cats[idx] ?? cats[0];
      session.categoryId = chosen.id;
      session.step = 3;
      const subs = chosen.subcategories.map((s, i) => `${i + 1}. ${s}`).join('\n');
      return {
        step: 3,
        reply: `Category: ${chosen.name}.\nStep 3/9 — Choose subcategory number:\n${subs}`,
      };
    }
    case 3: {
      const cat = db.categories.find((c) => c.id === session!.categoryId) ?? db.categories[0];
      const idx = Number.parseInt(clean, 10) - 1;
      session.subcategory = cat.subcategories[idx] ?? cat.subcategories[0];
      session.step = 4;
      return {
        step: 4,
        reply: `Subcategory: ${session.subcategory}.\nStep 4/9 — Briefly describe the problem (or safety hazard):`,
      };
    }
    case 4: {
      session.description = clean;
      session.step = 5;
      return {
        step: 5,
        reply: 'Step 5/9 — Share your street address & suburb (e.g. "42 Oxford Rd, Rosebank"):',
      };
    }
    case 5: {
      session.streetAddress = clean;
      const matchedWard =
        db.wards.find((w) =>
          w.suburbs.some((s) => clean.toLowerCase().includes(s.toLowerCase()))
        ) ?? db.wards[3];
      session.wardId = matchedWard.id;
      session.step = 6;
      return {
        step: 6,
        reply: `Detected Ward ${matchedWard.number} (${matchedWard.suburbs[0]}).\nStep 6/9 — Upload/attach a photo now or reply SKIP:`,
      };
    }
    case 6: {
      session.photoName = hasPhoto || upper !== 'SKIP' ? 'whatsapp_evidence.jpg' : undefined;
      session.step = 7;
      const cat = db.categories.find((c) => c.id === session!.categoryId) ?? db.categories[0];
      return {
        step: 7,
        reply:
          `Step 7/9 — Please confirm submission:\n` +
          `Category: ${cat.name} · ${session.subcategory}\n` +
          `Location: ${session.streetAddress}\n` +
          `Details: ${session.description}\n` +
          `Photo: ${session.photoName ?? 'None'}\n` +
          `Reply YES to submit or RESET to cancel.`,
      };
    }
    case 7: {
      if (upper !== 'YES' && upper !== 'Y' && upper !== 'CONFIRM') {
        whatsappSessions.set(sessionId, { step: 1, language: 'en' });
        return { step: 1, reply: 'Submission cancelled. Reply HI anytime to start a new report.' };
      }
      const res = createIncidentRecord({
        categoryId: session.categoryId ?? 'cat-water',
        subcategory: session.subcategory ?? 'General',
        description: session.description ?? 'Reported via WhatsApp',
        channel: 'WhatsApp',
        language: session.language,
        wardId: session.wardId,
        streetAddress: session.streetAddress ?? 'Johannesburg',
        reporterName: 'WhatsApp Resident',
        reporterPhone: '+27820001001',
        photoAttachmentName: session.photoName,
      });
      whatsappSessions.delete(sessionId);
      return {
        step: 9,
        createdIncidentRef: res.incident.referenceNumber,
        reply:
          `Submitted! Your reference number is ${res.incident.referenceNumber}.\n` +
          `Routed to: ${res.incident.departmentName}.\n` +
          `${res.duplicateCandidate ? `Note: Linked near existing report ${res.duplicateCandidate}.\n` : ''}` +
          `Reply TRACK ${res.incident.referenceNumber} anytime for updates.`,
      };
    }
    default: {
      whatsappSessions.set(sessionId, { step: 1, language: 'en' });
      return { step: 1, reply: 'Session restarted. Reply HI to begin.' };
    }
  }
}

interface UssdSession {
  screen: string;
  language: SouthAfricanLanguage;
  categoryId?: string;
  wardId?: string;
  streetAddress?: string;
  lastActiveMs: number;
}

const ussdSessions = new Map<string, UssdSession>();

export function processUssdInput(sessionId: string, input: string, dialStart?: boolean): {
  screenText: string;
  charCount: number;
  maxChars: number;
  sessionEnded: boolean;
  reverseBilledNote: string;
  createdIncidentRef?: string;
} {
  const db = getDb();
  const maxChars = 182;
  const now = Date.now();
  const reverseBilledNote = 'Illustrative *134*5694# reverse-billed session (R0.00 airtime)';

  let s = ussdSessions.get(sessionId);
  if (dialStart || !s || now - s.lastActiveMs > 120_000) {
    s = { screen: 'MAIN', language: 'en', lastActiveMs: now };
    ussdSessions.set(sessionId, s);
    const text =
      'Gauteng SDRP Pilot\n1. Report Incident\n2. Track Complaint\n3. Escalate Overdue\n4. Language (EN/ZU/ST)\n5. Emergency Info';
    return { screenText: text, charCount: text.length, maxChars, sessionEnded: false, reverseBilledNote };
  }

  s.lastActiveMs = now;
  const clean = input.trim();

  if (s.screen === 'MAIN') {
    if (clean === '1') {
      s.screen = 'CAT';
      const text = 'Select Category:\n1. Water\n2. Electricity\n3. Sewer\n4. Roads/Pothole\n5. Waste\n6. Safety (Confidential)';
      return { screenText: text, charCount: text.length, maxChars, sessionEnded: false, reverseBilledNote };
    }
    if (clean === '2') {
      s.screen = 'TRACK';
      const text = 'Enter last 5 digits of Ref (e.g. 10041):';
      return { screenText: text, charCount: text.length, maxChars, sessionEnded: false, reverseBilledNote };
    }
    if (clean === '3') {
      s.screen = 'ESCALATE';
      const text = 'Enter last 5 digits of Ref to escalate:';
      return { screenText: text, charCount: text.length, maxChars, sessionEnded: false, reverseBilledNote };
    }
    if (clean === '4') {
      s.screen = 'LANG';
      const text = 'Language:\n1. English\n2. isiZulu\n3. Sesotho';
      return { screenText: text, charCount: text.length, maxChars, sessionEnded: false, reverseBilledNote };
    }
    if (clean === '5') {
      ussdSessions.delete(sessionId);
      const text = 'EMERGENCIES ONLY:\nPolice: 10111\nAmbulance/Fire: 10177\nMobile: 112\nJMPD: 011 375 5911';
      return { screenText: text, charCount: text.length, maxChars, sessionEnded: true, reverseBilledNote };
    }
  }

  if (s.screen === 'LANG') {
    s.language = clean === '2' ? 'zu' : clean === '3' ? 'st' : 'en';
    s.screen = 'MAIN';
    const text = `Lang: ${s.language.toUpperCase()}\n1. Report\n2. Track\n3. Escalate\n5. Emergency`;
    return { screenText: text, charCount: text.length, maxChars, sessionEnded: false, reverseBilledNote };
  }

  if (s.screen === 'CAT') {
    const map: Record<string, string> = {
      '1': 'cat-water',
      '2': 'cat-elec',
      '3': 'cat-sewer',
      '4': 'cat-roads',
      '5': 'cat-waste',
      '6': 'cat-crime',
    };
    s.categoryId = map[clean] ?? 'cat-water';
    s.screen = 'WARD';
    const text = 'Enter Ward No. (e.g. 60, 73, 102, 117, 43):';
    return { screenText: text, charCount: text.length, maxChars, sessionEnded: false, reverseBilledNote };
  }

  if (s.screen === 'WARD') {
    const num = Number.parseInt(clean, 10);
    const ward = db.wards.find((w) => w.number === num) ?? db.wards[9];
    s.wardId = ward.id;
    s.screen = 'ADDR';
    const text = `Ward ${ward.number} (${ward.suburbs[0]}).\nEnter street name:`;
    return { screenText: text, charCount: text.length, maxChars, sessionEnded: false, reverseBilledNote };
  }

  if (s.screen === 'ADDR') {
    s.streetAddress = clean.slice(0, 60) || 'Ward Street';
    s.screen = 'DESC';
    const text = 'Brief fault detail (max 60 chars):';
    return { screenText: text, charCount: text.length, maxChars, sessionEnded: false, reverseBilledNote };
  }

  if (s.screen === 'DESC') {
    const cat = db.categories.find((c) => c.id === s!.categoryId) ?? db.categories[0];
    const res = createIncidentRecord({
      categoryId: cat.id,
      subcategory: cat.subcategories[0],
      description: clean.slice(0, 120) || 'USSD service report',
      channel: 'USSD',
      language: s.language,
      wardId: s.wardId,
      streetAddress: s.streetAddress ?? 'Johannesburg',
      reporterName: 'USSD Resident',
      reporterPhone: '+27720004411',
    });
    ussdSessions.delete(sessionId);
    const text = `Logged! Ref:\n${res.incident.referenceNumber}\nDept: ${res.incident.departmentName.slice(0, 24)}\nSMS sent.`;
    return {
      screenText: text,
      charCount: text.length,
      maxChars,
      sessionEnded: true,
      reverseBilledNote,
      createdIncidentRef: res.incident.referenceNumber,
    };
  }

  if (s.screen === 'TRACK') {
    const found = db.incidents.find((i) => i.referenceNumber.endsWith(clean));
    ussdSessions.delete(sessionId);
    const text = found
      ? `${found.referenceNumber}\nSt: ${found.status}\nDept: ${found.departmentName.slice(0, 22)}`
      : `Ref *${clean} not found.`;
    return { screenText: text, charCount: text.length, maxChars, sessionEnded: true, reverseBilledNote };
  }

  if (s.screen === 'ESCALATE') {
    const found = db.incidents.find((i) => i.referenceNumber.endsWith(clean));
    ussdSessions.delete(sessionId);
    if (!found) {
      const text = `Ref *${clean} not found.`;
      return { screenText: text, charCount: text.length, maxChars, sessionEnded: true, reverseBilledNote };
    }
    found.status = 'Escalated';
    found.escalationTier = Math.min(6, found.escalationTier + 1);
    found.updatedAt = new Date().toISOString();
    found.history.push({
      id: `h-${Date.now()}`,
      status: 'Escalated',
      timestamp: new Date().toISOString(),
      actor: 'Resident (USSD)',
      actorRole: 'Resident',
      notes: 'Escalation requested via USSD *134*5694#.',
    });
    saveDb(db);
    const text = `Escalated ${found.referenceNumber} to Tier ${found.escalationTier}. SMS confirmation sent.`;
    return { screenText: text, charCount: text.length, maxChars, sessionEnded: true, reverseBilledNote };
  }

  ussdSessions.delete(sessionId);
  return {
    screenText: 'Invalid option. Redial *134*5694#.',
    charCount: 35,
    maxChars,
    sessionEnded: true,
    reverseBilledNote,
  };
}

export function processSmsInbound(fromPhone: string, messageBody: string): {
  replySms: string;
  action: 'CREATED' | 'STATUS' | 'ESCALATED' | 'HELP';
  incidentRef?: string;
} {
  const db = getDb();
  const trimmed = messageBody.trim();
  const parts = trimmed.split(/\s+/);
  const keyword = (parts[0] ?? '').toUpperCase();
  const rest = parts.slice(1).join(' ');

  if (keyword === 'STATUS' && parts[1]) {
    const ref = parts[1].toUpperCase();
    const found = db.incidents.find((i) => i.referenceNumber.toUpperCase() === ref);
    return {
      action: 'STATUS',
      incidentRef: found?.referenceNumber,
      replySms: found
        ? `Gauteng SDRP: ${found.referenceNumber} is [${found.status}] with ${found.departmentName}.`
        : `Gauteng SDRP: Ref ${ref} not found. Text HELP for keywords.`,
    };
  }

  if (keyword === 'ESCALATE' && parts[1]) {
    const ref = parts[1].toUpperCase();
    const found = db.incidents.find((i) => i.referenceNumber.toUpperCase() === ref);
    if (!found) {
      return { action: 'HELP', replySms: `Gauteng SDRP: Ref ${ref} not found.` };
    }
    found.status = 'Escalated';
    found.escalationTier = Math.min(6, found.escalationTier + 1);
    found.updatedAt = new Date().toISOString();
    found.history.push({
      id: `h-${Date.now()}`,
      status: 'Escalated',
      timestamp: new Date().toISOString(),
      actor: fromPhone,
      actorRole: 'Resident (SMS)',
      notes: 'Resident triggered SMS escalation.',
    });
    saveDb(db);
    return {
      action: 'ESCALATED',
      incidentRef: found.referenceNumber,
      replySms: `Gauteng SDRP: ${found.referenceNumber} escalated to Tier ${found.escalationTier}. Supervisor notified.`,
    };
  }

  const KEYWORD_CAT: Record<string, string> = {
    WATER: 'cat-water',
    POWER: 'cat-elec',
    LIGHT: 'cat-streetlights',
    POTHOLE: 'cat-roads',
    ROAD: 'cat-roads',
    DRAIN: 'cat-stormwater',
    WASTE: 'cat-waste',
    SEWER: 'cat-sewer',
    TRAFFIC: 'cat-traffic',
  };

  const catId = KEYWORD_CAT[keyword];
  if (catId && rest.length >= 4) {
    const wardMatch = rest.match(/ward\s*(\d{1,3})/i);
    const wardNum = wardMatch ? Number.parseInt(wardMatch[1], 10) : 60;
    const ward = db.wards.find((w) => w.number === wardNum) ?? db.wards[9];
    const cat = db.categories.find((c) => c.id === catId) ?? db.categories[0];

    const res = createIncidentRecord({
      categoryId: cat.id,
      subcategory: cat.subcategories[0],
      description: rest,
      channel: 'SMS',
      language: 'en',
      wardId: ward.id,
      streetAddress: rest,
      reporterName: 'SMS Resident',
      reporterPhone: fromPhone,
    });
    return {
      action: 'CREATED',
      incidentRef: res.incident.referenceNumber,
      replySms: `Gauteng SDRP: Logged ${res.incident.referenceNumber} (${cat.name}, Ward ${ward.number}) -> ${res.incident.departmentName}. Text STATUS ${res.incident.referenceNumber} for updates.`,
    };
  }

  return {
    action: 'HELP',
    replySms:
      'Gauteng SDRP SMS Help: Text <WATER|POWER|POTHOLE|SEWER|WASTE> <Address, Ward #> OR STATUS <REF> OR ESCALATE <REF>.',
  };
}

export interface CreateSurveyInput {
  respondentName: string;
  respondentSurname?: string;
  respondentCellNumber?: string;
  identityType: 'SA ID' | 'Passport';
  identityNumber: string;
  residentialAddress: string;
  municipalityId?: string;
  municipalityName?: string;
  wardId: string;
  wardNumber: number;
  selectedIssues: string[];
  issuesDescription: string;
  serviceImprovementSuggestion: string;
  preferredServiceChannel: ReportingChannel;
  satisfactionScore: 1 | 2 | 3 | 4 | 5;
}

export function createSurveyRecord(input: CreateSurveyInput): SurveyResponse {
  const db = getDb();
  const ward = db.wards.find((w) => w.id === input.wardId);
  const now = new Date().toISOString();
  const survey: SurveyResponse = {
    id: `srv-${Date.now()}`,
    respondentName: input.respondentName,
    respondentSurname: input.respondentSurname,
    respondentCellNumber: input.respondentCellNumber,
    identityType: input.identityType,
    identityNumberMasked: maskIdentityNumber(input.identityNumber),
    residentialAddress: input.residentialAddress,
    municipalityId: input.municipalityId ?? ward?.municipalityId,
    municipalityName: input.municipalityName ?? ward?.municipalityName,
    wardId: input.wardId,
    wardNumber: input.wardNumber,
    selectedIssues: input.selectedIssues,
    issuesDescription: input.issuesDescription,
    serviceImprovementSuggestion: input.serviceImprovementSuggestion,
    preferredServiceChannel: input.preferredServiceChannel,
    satisfactionScore: input.satisfactionScore,
    submittedAt: now,
  };

  if (!db.surveys) db.surveys = [];
  db.surveys.unshift(survey);

  db.auditLogs.unshift({
    id: `aud-${Date.now()}`,
    timestamp: now,
    actor: [input.respondentName, input.respondentSurname].filter(Boolean).join(' ').trim() || 'Resident',
    role: 'Citizen Survey',
    action: 'SURVEY_SUBMITTED',
    entityType: 'SurveyResponse',
    entityId: survey.id,
    details: `${survey.municipalityName ?? 'Gauteng'} Ward ${input.wardNumber}; ${input.identityType} (${survey.identityNumberMasked}); preferred=${input.preferredServiceChannel}.`,
  });

  saveDb(db);
  return survey;
}

export interface CreatePanicAlertInput {
  alertType: PanicAlertType;
  responders: PanicResponderAgency[];
  reporterFirstName?: string;
  reporterSurname?: string;
  reporterPhone?: string;
  reporterAddress?: string;
  wardId?: string;
  streetAddress?: string;
  lat?: number;
  lng?: number;
  notes?: string;
}

export function createPanicAlertRecord(input: CreatePanicAlertInput): {
  alert: PanicAlert;
  incident: Incident;
  dispatchReceipts: string[];
} {
  const db = getDb();
  const now = new Date().toISOString();
  const ward = db.wards.find((w) => w.id === input.wardId) ?? db.wards.find((w) => w.number === 60) ?? db.wards[0];

  const lat = typeof input.lat === 'number' && !Number.isNaN(input.lat) ? input.lat : ward.centerLat;
  const lng = typeof input.lng === 'number' && !Number.isNaN(input.lng) ? input.lng : ward.centerLng;
  const locationText =
    input.streetAddress?.trim() ||
    input.reporterAddress?.trim() ||
    `GPS Pin (${lat.toFixed(4)}, ${lng.toFixed(4)}) — Ward ${ward.number}`;

  const responders: PanicResponderAgency[] =
    input.responders.length > 0 ? input.responders : ['SAPS', 'Metro Police'];

  const isGbv = input.alertType === 'GBV Emergency';
  const categoryId = isGbv ? 'cat-gbv' : 'cat-crime';
  const subcategory = isGbv ? 'Domestic violence / abuse' : 'Criminal incident referral';

  const firstName = input.reporterFirstName?.trim() || 'Emergency';
  const surname = input.reporterSurname?.trim() || 'Caller';
  const phone = input.reporterPhone?.trim() || 'Pending Callback';

  const created = createIncidentRecord({
    categoryId,
    subcategory,
    title: `SOS PANIC (${input.alertType}) — ${responders.join(' + ')} Dispatched (Ward ${ward.number})`,
    description:
      input.notes?.trim() ||
      `Immediate panic alert triggered for ${input.alertType}. Alerted: ${responders.join(', ')}.`,
    channel: 'Mobile PWA',
    priority: 'Emergency',
    isEmergency: true,
    isAnonymous: false,
    reporterAddress: input.reporterAddress?.trim() || locationText,
    reporterFirstName: firstName,
    reporterSurname: surname,
    reporterPhone: input.reporterPhone?.trim(),
    wardId: ward.id,
    streetAddress: locationText,
    lat,
    lng,
  });

  // Refresh db after createIncidentRecord saved
  const freshDb = getDb();
  if (!freshDb.panicAlerts) freshDb.panicAlerts = [];

  const alertSeq = 1001 + freshDb.panicAlerts.length + Math.floor(Math.random() * 9 + 1);
  const alertRef = `SOS-2026-${alertSeq}`;

  const alert: PanicAlert = {
    id: `sos-${Date.now()}`,
    alertRef,
    linkedIncidentRef: created.incident.referenceNumber,
    alertType: input.alertType,
    responders,
    reporterFirstName: firstName,
    reporterSurname: surname,
    reporterPhone: phone,
    reporterAddress: input.reporterAddress?.trim() || locationText,
    municipalityId: ward.municipalityId,
    municipalityName: ward.municipalityName,
    wardId: ward.id,
    wardNumber: ward.number,
    streetAddress: locationText,
    lat,
    lng,
    notes: input.notes?.trim(),
    status: 'Dispatched',
    createdAt: now,
    updatedAt: now,
  };

  freshDb.panicAlerts.unshift(alert);

  const responderEndpoints: Record<PanicResponderAgency, string> = {
    SAPS: 'SAPS 10111 / Gauteng Command Liaison',
    'Metro Police': 'JMPD Tactical Dispatch (011 375 5911)',
    'Private Security': 'Private Armed Response Control Network',
  };

  const dispatchReceipts = responders.map((agency) => {
    const target = responderEndpoints[agency];
    freshDb.notifications.unshift({
      id: `not-${Date.now()}-${agency.replace(/\s+/g, '')}`,
      incidentId: created.incident.id,
      incidentRef: alertRef,
      channel: 'SMS',
      recipient: target,
      message: `PRIORITY SOS [${alertRef}] ${input.alertType} at Ward ${ward.number} (${lat.toFixed(4)}, ${lng.toFixed(4)}). Caller: ${firstName} ${surname} (${phone}).`,
      sentAt: now,
      status: 'Simulated',
    });
    return `${agency} (${target})`;
  });

  freshDb.auditLogs.unshift({
    id: `aud-sos-${Date.now()}`,
    timestamp: now,
    actor: `${firstName} ${surname}`,
    role: 'Panic SOS Beacon',
    action: 'PANIC_ALERT_DISPATCHED',
    entityType: 'PanicAlert',
    entityId: alertRef,
    details: `${input.alertType}; responders=${responders.join(',')}; ward=${ward.number}; linkedRef=${created.incident.referenceNumber}.`,
  });

  saveDb(freshDb);
  return { alert, incident: created.incident, dispatchReceipts };
}


