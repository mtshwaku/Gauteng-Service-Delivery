import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import type {
  IncidentStatus,
  PanicAlertStatus,
  PanicAlertType,
  PanicResponderAgency,
  PriorityLevel,
} from './src/types/platform.ts';
import { runAiTriage } from './server/aiTriage.ts';
import {
  CAPACITY_SCENARIOS,
  DELIVERABLE_DOCS,
  FINANCIAL_TCO_ROWS,
  MERMAID_DIAGRAMS,
  OPENAPI_SPEC_YAML,
  SQL_MIGRATION_SCRIPT,
} from './server/architectureCatalog.ts';
import { getDb, saveDb } from './server/data.ts';
import {
  createIncidentRecord,
  createPanicAlertRecord,
  createSurveyRecord,
  evaluateSlaSweep,
  processSmsInbound,
  processUssdInput,
  processWhatsAppMessage,
  validateCellNumber,
  validateIdentityNumber,
} from './server/engines.ts';
import { generateDeliverableDocx, generateWorkbookXlsx } from './server/exportGenerators.ts';

const app = express();
const PORT = Number(process.env.PORT ?? 3000);

app.use(express.json({ limit: '4mb' }));

// Mask sensitive locations & PII when public/resident role requests bootstrap
app.get('/api/bootstrap', (req, res) => {
  const role = String(req.query.role ?? 'Resident');
  const db = getDb();
  const isPrivileged =
    role === 'Department Official' ||
    role === 'Call Centre Agent' ||
    role === 'Executive Management' ||
    role === 'Platform Admin';

  const incidents = db.incidents.map((inc) => {
    if (isPrivileged) return inc;
    if (inc.isSensitive) {
      const ward = db.wards.find((w) => w.id === inc.wardId);
      return {
        ...inc,
        reporterFirstName: undefined,
        reporterSurname: undefined,
        reporterName: undefined,
        reporterPhone: undefined,
        reporterEmail: undefined,
        reporterAddress: undefined,
        identityNumberMasked: undefined,
        streetAddress: `Protected Precinct (Ward ${inc.wardNumber})`,
        lat: ward?.centerLat ?? inc.lat,
        lng: ward?.centerLng ?? inc.lng,
        mapX: ward?.mapX ?? inc.mapX,
        mapY: ward?.mapY ?? inc.mapY,
      };
    }
    if (role === 'Public') {
      return {
        ...inc,
        reporterFirstName: undefined,
        reporterSurname: undefined,
        reporterName: undefined,
        reporterPhone: undefined,
        reporterEmail: undefined,
        reporterAddress: undefined,
        identityNumberMasked: undefined,
      };
    }
    return inc;
  });

  const surveys =
    role === 'Public'
      ? (db.surveys ?? []).map((s) => ({
          ...s,
          respondentName: 'Verified Resident',
          respondentSurname: undefined,
          respondentCellNumber: undefined,
          residentialAddress: `Ward ${s.wardNumber}`,
          identityNumberMasked: 'Protected',
        }))
      : db.surveys;

  res.json({
    ...db,
    incidents,
    surveys,
    panicAlerts: isPrivileged ? db.panicAlerts ?? [] : [],
  });
});

app.post('/api/incidents', (req, res) => {
  try {
    const body = req.body ?? {};
    if (!body.categoryId || !body.description || !body.streetAddress) {
      res.status(400).json({ error: 'categoryId, description, and streetAddress are required.' });
      return;
    }
    const channel = String(body.channel ?? 'Web');
    const requiresReporterFullDetails =
      channel === 'Web' || channel === 'Mobile PWA' || channel === 'Call Centre';

    const identityType: 'SA ID' | 'Passport' =
      body.identityType === 'Passport' ? 'Passport' : 'SA ID';
    const identityNumber = String(body.identityNumber ?? '').trim();
    const reporterAddress = String(body.reporterAddress ?? '').trim();
    const reporterFirstName = String(body.reporterFirstName ?? '').trim();
    const reporterSurname = String(body.reporterSurname ?? '').trim();
    const reporterPhone = String(body.reporterPhone ?? '').trim();

    if (requiresReporterFullDetails) {
      if (!reporterFirstName || !reporterSurname) {
        res.status(400).json({ error: 'Reporter name and surname are required.' });
        return;
      }
      const phoneErr = validateCellNumber(reporterPhone);
      if (phoneErr) {
        res.status(400).json({ error: phoneErr });
        return;
      }
      if (!identityNumber) {
        res.status(400).json({ error: 'A South African ID number or Passport number is required.' });
        return;
      }
      const idErr = validateIdentityNumber(identityType, identityNumber);
      if (idErr) {
        res.status(400).json({ error: idErr });
        return;
      }
      if (reporterAddress.length < 5) {
        res.status(400).json({ error: 'Reporting person residential address is required.' });
        return;
      }
    }

    const result = createIncidentRecord({
      categoryId: String(body.categoryId),
      subcategory: String(body.subcategory ?? ''),
      title: body.title ? String(body.title) : undefined,
      description: String(body.description),
      channel: body.channel ?? 'Web',
      language: body.language ?? 'en',
      priority: body.priority,
      isEmergency: Boolean(body.isEmergency),
      isAnonymous: Boolean(body.isAnonymous),
      identityType: identityNumber ? identityType : undefined,
      identityNumber: identityNumber || undefined,
      reporterAddress: reporterAddress || undefined,
      reporterFirstName: reporterFirstName || undefined,
      reporterSurname: reporterSurname || undefined,
      reporterName: body.reporterName ? String(body.reporterName) : undefined,
      reporterPhone: reporterPhone || undefined,
      reporterEmail: body.reporterEmail ? String(body.reporterEmail) : undefined,
      wardId: body.wardId ? String(body.wardId) : undefined,
      streetAddress: String(body.streetAddress),
      suburb: body.suburb ? String(body.suburb) : undefined,
      lat: typeof body.lat === 'number' ? body.lat : undefined,
      lng: typeof body.lng === 'number' ? body.lng : undefined,
      photoAttachmentName: body.photoAttachmentName ? String(body.photoAttachmentName) : undefined,
      photoDataUrl:
        typeof body.photoDataUrl === 'string' && body.photoDataUrl.startsWith('data:image/')
          ? body.photoDataUrl
          : undefined,
    });
    res.status(201).json(result);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to create incident.' });
  }
});

app.post('/api/panic-alerts', (req, res) => {
  try {
    const body = req.body ?? {};
    const allowedResponders: PanicResponderAgency[] = ['SAPS', 'Metro Police', 'Private Security'];
    const rawResponders: string[] = Array.isArray(body.responders)
      ? body.responders.map((x: unknown) => String(x))
      : [];
    const responders = rawResponders.filter((r: string): r is PanicResponderAgency =>
      allowedResponders.includes(r as PanicResponderAgency)
    );

    if (responders.length === 0) {
      res.status(400).json({ error: 'Select at least one responder: SAPS, Metro Police, or Private Security.' });
      return;
    }

    const alertType: PanicAlertType =
      body.alertType === 'GBV Emergency' ? 'GBV Emergency' : 'Crime Emergency';

    const reporterPhone = String(body.reporterPhone ?? '').trim();
    if (reporterPhone) {
      const phoneErr = validateCellNumber(reporterPhone);
      if (phoneErr) {
        res.status(400).json({ error: phoneErr });
        return;
      }
    }

    const result = createPanicAlertRecord({
      alertType,
      responders,
      reporterFirstName: body.reporterFirstName ? String(body.reporterFirstName) : undefined,
      reporterSurname: body.reporterSurname ? String(body.reporterSurname) : undefined,
      reporterPhone: reporterPhone || undefined,
      reporterAddress: body.reporterAddress ? String(body.reporterAddress) : undefined,
      wardId: body.wardId ? String(body.wardId) : undefined,
      streetAddress: body.streetAddress ? String(body.streetAddress) : undefined,
      lat: typeof body.lat === 'number' ? body.lat : undefined,
      lng: typeof body.lng === 'number' ? body.lng : undefined,
      notes: body.notes ? String(body.notes) : undefined,
    });

    res.status(201).json(result);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to dispatch panic alert.' });
  }
});

app.patch('/api/panic-alerts/:id', (req, res) => {
  const db = getDb();
  const alert = (db.panicAlerts ?? []).find(
    (a) => a.id === req.params.id || a.alertRef === req.params.id
  );
  if (!alert) {
    res.status(404).json({ error: 'Panic alert not found.' });
    return;
  }
  const allowedStatuses: PanicAlertStatus[] = ['Dispatched', 'Acknowledged', 'On Scene', 'Resolved'];
  const nextStatus = String(req.body?.status ?? '');
  if (!allowedStatuses.includes(nextStatus as PanicAlertStatus)) {
    res.status(400).json({ error: 'Invalid panic alert status.' });
    return;
  }
  const now = new Date().toISOString();
  alert.status = nextStatus as PanicAlertStatus;
  alert.updatedAt = now;
  db.auditLogs.unshift({
    id: `aud-${Date.now()}`,
    timestamp: now,
    actor: String(req.body?.actor ?? 'Tactical Control Room'),
    role: 'Security / SAPS Dispatch',
    action: 'PANIC_ALERT_STATUS_UPDATED',
    entityType: 'PanicAlert',
    entityId: alert.alertRef,
    details: `Panic alert updated to ${alert.status}.`,
  });
  saveDb(db);
  res.json({ alert });
});

app.post('/api/surveys', (req, res) => {
  try {
    const body = req.body ?? {};
    const identityType: 'SA ID' | 'Passport' =
      body.identityType === 'Passport' ? 'Passport' : 'SA ID';
    const identityNumber = String(body.identityNumber ?? '').trim();
    const residentialAddress = String(body.residentialAddress ?? '').trim();
    const issuesDescription = String(body.issuesDescription ?? '').trim();
    const serviceImprovementSuggestion = String(body.serviceImprovementSuggestion ?? '').trim();
    const respondentCellNumber = String(body.respondentCellNumber ?? '').trim();

    if (!identityNumber) {
      res.status(400).json({ error: 'South African ID number or Passport number is required.' });
      return;
    }
    const idErr = validateIdentityNumber(identityType, identityNumber);
    if (idErr) {
      res.status(400).json({ error: idErr });
      return;
    }
    if (respondentCellNumber) {
      const phoneErr = validateCellNumber(respondentCellNumber);
      if (phoneErr) {
        res.status(400).json({ error: phoneErr });
        return;
      }
    }
    if (residentialAddress.length < 5) {
      res.status(400).json({ error: 'Residential address is required.' });
      return;
    }
    if (!issuesDescription || !serviceImprovementSuggestion) {
      res.status(400).json({
        error: 'Please describe the community issues and how you would like to be serviced.',
      });
      return;
    }

    const db = getDb();
    const ward = db.wards.find((w) => w.id === body.wardId) ?? db.wards[0];
    const survey = createSurveyRecord({
      respondentName: String(body.respondentName ?? '').trim() || 'Resident',
      respondentSurname: body.respondentSurname ? String(body.respondentSurname).trim() : undefined,
      respondentCellNumber: respondentCellNumber || undefined,
      identityType,
      identityNumber,
      residentialAddress,
      municipalityId: ward.municipalityId,
      municipalityName: ward.municipalityName,
      wardId: ward.id,
      wardNumber: ward.number,
      selectedIssues: Array.isArray(body.selectedIssues) ? body.selectedIssues.map(String) : [],
      issuesDescription,
      serviceImprovementSuggestion,
      preferredServiceChannel: body.preferredServiceChannel ?? 'WhatsApp',
      satisfactionScore: Math.min(5, Math.max(1, Number(body.satisfactionScore ?? 3))) as 1 | 2 | 3 | 4 | 5,
    });

    res.status(201).json({ survey });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save survey.' });
  }
});

app.patch('/api/incidents/:id', (req, res) => {
  const db = getDb();
  const inc = db.incidents.find((i) => i.id === req.params.id || i.referenceNumber === req.params.id);
  if (!inc) {
    res.status(404).json({ error: 'Incident not found.' });
    return;
  }

  const body = req.body ?? {};
  const now = new Date().toISOString();
  const actor = String(body.actor ?? 'Municipal Dispatcher');
  const actorRole = String(body.actorRole ?? 'Department Official');

  if (typeof body.municipalReferenceNumber === 'string' && body.municipalReferenceNumber.trim()) {
    inc.municipalReferenceNumber = body.municipalReferenceNumber.trim();
    inc.municipalAccepted = true;
    if (inc.status === 'Submitted' || inc.status === 'Acknowledged' || inc.status === 'Allocated') {
      inc.status = 'Municipal Ref Captured';
    }
  }

  if (typeof body.status === 'string') {
    inc.status = body.status as IncidentStatus;
    if (inc.status === 'Closed') {
      inc.resolvedAt = now;
      inc.isOverdue = false;
    }
  }

  if (body.createWorkOrder && body.assignedCrew) {
    const woNum = `WO-${inc.departmentId.replace('dept-', '').toUpperCase()}-2026-${Math.floor(100 + Math.random() * 899)}`;
    db.workOrders.unshift({
      id: `wo-${Date.now()}`,
      workOrderNumber: woNum,
      incidentId: inc.id,
      departmentId: inc.departmentId,
      assignedCrew: String(body.assignedCrew),
      status: 'Dispatched',
      createdAt: now,
    });
    inc.status = 'Work Order Created';
  }

  if (body.escalate) {
    const escType = body.escalationType === 'Statutory' ? 'Statutory' : 'Operational';
    inc.status = 'Escalated';
    inc.escalationTier = Math.min(6, inc.escalationTier + 1);
    db.escalations.unshift({
      id: `esc-${Date.now()}`,
      incidentId: inc.id,
      incidentRef: inc.referenceNumber,
      escalationType: escType,
      tier: (inc.escalationTier as 1 | 2 | 3 | 4 | 5 | 6) || 1,
      tierLabel: `Tier ${inc.escalationTier} · ${escType} Escalation`,
      escalatedTo: `${inc.departmentName} Management & Ward ${inc.wardNumber}`,
      reason: String(body.notes ?? 'Manual escalation triggered.'),
      createdAt: now,
      resolved: false,
    });
  }

  inc.updatedAt = now;
  inc.history.push({
    id: `h-${Date.now()}`,
    status: inc.status,
    timestamp: now,
    actor,
    actorRole,
    notes: String(body.notes ?? `Status updated to ${inc.status}.`),
  });

  db.auditLogs.unshift({
    id: `aud-${Date.now()}`,
    timestamp: now,
    actor,
    role: actorRole,
    action: 'INCIDENT_UPDATED',
    entityType: 'Incident',
    entityId: inc.referenceNumber,
    details: `Status=${inc.status}${inc.municipalReferenceNumber ? `; MunRef=${inc.municipalReferenceNumber}` : ''}`,
  });

  saveDb(db);
  res.json({ incident: inc });
});

app.post('/api/incidents/:id/feedback', (req, res) => {
  const db = getDb();
  const inc = db.incidents.find((i) => i.id === req.params.id || i.referenceNumber === req.params.id);
  if (!inc) {
    res.status(404).json({ error: 'Incident not found.' });
    return;
  }
  const body = req.body ?? {};
  const rating = Math.min(5, Math.max(1, Number(body.rating ?? 5))) as 1 | 2 | 3 | 4 | 5;
  const resolvedSatisfactorily = Boolean(body.resolvedSatisfactorily);
  const now = new Date().toISOString();

  inc.feedback = {
    rating,
    resolvedSatisfactorily,
    comment: String(body.comment ?? ''),
    submittedAt: now,
  };
  inc.status = resolvedSatisfactorily ? 'Closed' : 'Reopened';
  if (resolvedSatisfactorily) {
    inc.resolvedAt = now;
    inc.isOverdue = false;
  }
  inc.updatedAt = now;
  inc.history.push({
    id: `h-${Date.now()}`,
    status: inc.status,
    timestamp: now,
    actor: inc.reporterName ?? 'Resident',
    actorRole: 'Resident Verification',
    notes: resolvedSatisfactorily
      ? `Resident verified completion (${rating}/5).`
      : `Resident reopened unresolved issue (${rating}/5): ${String(body.comment ?? '')}`,
  });

  saveDb(db);
  res.json({ incident: inc });
});

app.post('/api/categories', (req, res) => {
  const db = getDb();
  const body = req.body ?? {};
  if (!body.name || !body.code || !body.defaultDepartmentId) {
    res.status(400).json({ error: 'name, code, and defaultDepartmentId are required.' });
    return;
  }
  const newCat = {
    id: `cat-${Date.now()}`,
    name: String(body.name).trim(),
    code: String(body.code).trim().toUpperCase().slice(0, 8),
    subcategories: Array.isArray(body.subcategories)
      ? body.subcategories.map(String)
      : String(body.subcategories ?? 'General fault')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
    defaultDepartmentId: String(body.defaultDepartmentId),
    defaultPriority: (body.defaultPriority ?? 'Medium') as PriorityLevel,
    isSensitive: Boolean(body.isSensitive),
    isEmergencyCapable: Boolean(body.isEmergencyCapable),
    active: true,
  };
  db.categories.push(newCat);
  db.auditLogs.unshift({
    id: `aud-${Date.now()}`,
    timestamp: new Date().toISOString(),
    actor: 'Platform Administrator',
    role: 'Platform Admin',
    action: 'CATEGORY_ADDED',
    entityType: 'IncidentCategory',
    entityId: newCat.code,
    details: `Configured new category "${newCat.name}" -> ${newCat.defaultDepartmentId}`,
  });
  saveDb(db);
  res.status(201).json(newCat);
});

app.patch('/api/categories/:id', (req, res) => {
  const db = getDb();
  const cat = db.categories.find((c) => c.id === req.params.id);
  if (!cat) {
    res.status(404).json({ error: 'Category not found.' });
    return;
  }
  const body = req.body ?? {};
  if (typeof body.active === 'boolean') cat.active = body.active;
  if (typeof body.defaultPriority === 'string') cat.defaultPriority = body.defaultPriority as PriorityLevel;
  if (typeof body.defaultDepartmentId === 'string') cat.defaultDepartmentId = body.defaultDepartmentId;
  saveDb(db);
  res.json(cat);
});

app.patch('/api/sla-configs/:priority', (req, res) => {
  const db = getDb();
  const sla = db.slaConfigs.find((s) => s.priority === req.params.priority);
  if (!sla) {
    res.status(404).json({ error: 'SLA tier not found.' });
    return;
  }
  const body = req.body ?? {};
  if (typeof body.acknowledgementMinutes === 'number') sla.acknowledgementMinutes = body.acknowledgementMinutes;
  if (typeof body.resolutionHours === 'number') sla.resolutionHours = body.resolutionHours;
  if (typeof body.escalationThresholdPercent === 'number') {
    sla.escalationThresholdPercent = body.escalationThresholdPercent;
  }
  saveDb(db);
  res.json(sla);
});

app.post('/api/sla/evaluate', (_req, res) => {
  const summary = evaluateSlaSweep();
  res.json(summary);
});

app.post('/api/channels/whatsapp/webhook', (req, res) => {
  const body = req.body ?? {};
  const sessionId = String(body.sessionId ?? 'wa-demo-session');
  const text = String(body.text ?? 'HI');
  const result = processWhatsAppMessage(sessionId, text, Boolean(body.hasPhoto));
  res.json(result);
});

app.post('/api/channels/ussd/session', (req, res) => {
  const body = req.body ?? {};
  const sessionId = String(body.sessionId ?? 'ussd-demo-session');
  const input = String(body.input ?? '');
  const result = processUssdInput(sessionId, input, Boolean(body.dialStart));
  res.json(result);
});

app.post('/api/channels/sms/inbound', (req, res) => {
  const body = req.body ?? {};
  const fromPhone = String(body.fromPhone ?? '+27735550123');
  const messageBody = String(body.messageBody ?? 'HELP');
  const result = processSmsInbound(fromPhone, messageBody);
  res.json(result);
});

app.post('/api/ai/triage', async (req, res) => {
  try {
    const body = req.body ?? {};
    const description = String(body.description ?? '').trim();
    if (description.length < 6) {
      res.status(400).json({ error: 'Please enter at least 6 characters describing the issue.' });
      return;
    }
    const result = await runAiTriage(description, String(body.language ?? 'en'));
    res.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'AI triage failed.';
    if (msg === 'GEMINI_API_KEY_NOT_CONFIGURED') {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in Settings > Secrets. Please select categories manually or configure GEMINI_API_KEY.',
      });
      return;
    }
    res.status(502).json({ error: `AI Triage unavailable: ${msg}` });
  }
});

app.get('/api/architecture/catalog', (_req, res) => {
  res.json({
    diagrams: MERMAID_DIAGRAMS,
    deliverables: DELIVERABLE_DOCS,
    capacityScenarios: CAPACITY_SCENARIOS,
    financialTco: FINANCIAL_TCO_ROWS,
    sqlMigration: SQL_MIGRATION_SCRIPT,
    openApiYaml: OPENAPI_SPEC_YAML,
  });
});

app.get('/api/export/docx/:docId', async (req, res) => {
  try {
    const doc = await generateDeliverableDocx(req.params.docId);
    if (!doc) {
      res.status(404).json({ error: 'Deliverable ID not found.' });
      return;
    }
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.setHeader('Content-Disposition', `attachment; filename="${doc.filename}"`);
    res.send(doc.buffer);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to generate Word document.' });
  }
});

app.get('/api/export/xlsx/:workbookId', (req, res) => {
  const wb = generateWorkbookXlsx(req.params.workbookId);
  if (!wb) {
    res.status(404).json({ error: 'Workbook ID not found.' });
    return;
  }
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${wb.filename}"`);
  res.send(wb.buffer);
});

app.get('/api/export/sql-migration', (_req, res) => {
  res.setHeader('Content-Type', 'text/sql; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="001_gauteng_sdrp_postgis_schema.sql"');
  res.send(SQL_MIGRATION_SCRIPT);
});

app.get('/api/export/openapi', (_req, res) => {
  res.setHeader('Content-Type', 'application/yaml; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="gauteng_sdrp_openapi_v1.yaml"');
  res.send(OPENAPI_SPEC_YAML);
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(process.cwd(), 'dist'));

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Gauteng Service Delivary Reporting Platform running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
