import {
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import * as XLSX from 'xlsx';
import {
  CAPACITY_SCENARIOS,
  DELIVERABLE_DOCS,
  FINANCIAL_TCO_ROWS,
  MERMAID_DIAGRAMS,
  type DeliverableDoc,
} from './architectureCatalog.ts';
import { getDb } from './data.ts';

function buildTable(headers: string[], rows: string[][]): Table {
  const headerRow = new TableRow({
    children: headers.map(
      (h) =>
        new TableCell({
          shading: { fill: '0F766E' },
          children: [
            new Paragraph({
              children: [new TextRun({ text: h, bold: true, color: 'FFFFFF', size: 20 })],
            }),
          ],
        })
    ),
  });

  const dataRows = rows.map(
    (r) =>
      new TableRow({
        children: r.map(
          (cell) =>
            new TableCell({
              children: [
                new Paragraph({
                  children: [new TextRun({ text: cell, size: 19 })],
                }),
              ],
            })
        ),
      })
  );

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
      bottom: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
      left: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
      right: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 1, color: 'E2E8F0' },
      insideVertical: { style: BorderStyle.SINGLE, size: 1, color: 'E2E8F0' },
    },
    rows: [headerRow, ...dataRows],
  });
}

export async function generateDeliverableDocx(docId: string): Promise<{ buffer: Buffer; filename: string } | null> {
  const docSpec: DeliverableDoc | undefined = DELIVERABLE_DOCS.find((d) => d.id === docId);
  if (!docSpec) return null;

  const children: (Paragraph | Table)[] = [
    new Paragraph({
      text: 'CITY OF JOHANNESBURG PILOT — GAUTENG SERVICE DELIVARY REPORTING PLATFORM',
      heading: HeadingLevel.HEADING_3,
    }),
    new Paragraph({
      text: docSpec.title,
      heading: HeadingLevel.TITLE,
    }),
    new Paragraph({
      children: [new TextRun({ text: docSpec.summary, italics: true, size: 22 })],
      spacing: { after: 280 },
    }),
    new Paragraph({
      text: 'Document Control & Sign-Off',
      heading: HeadingLevel.HEADING_2,
    }),
    buildTable(
      ['Attribute', 'Value'],
      [
        ['Document Number', docSpec.docNumber],
        ['Revision / Status', `${docSpec.version} · Issued for Stakeholder Review`],
        ['Classification', 'Municipal Pilot Technical Artefact'],
        ['Originator', docSpec.originator],
        ['Checker', docSpec.checker],
        ['Approver', docSpec.approver],
        ['Generated Date', new Date().toISOString().slice(0, 10)],
      ]
    ),
    new Paragraph({
      text: 'Table of Contents Summary',
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 320 },
    }),
    ...docSpec.sections.map(
      (sec, idx) =>
        new Paragraph({
          text: `${idx + 1}. ${sec.heading}`,
          spacing: { after: 80 },
        })
    ),
  ];

  for (const sec of docSpec.sections) {
    children.push(
      new Paragraph({
        text: sec.heading,
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 320, after: 120 },
      }),
      new Paragraph({
        text: sec.body,
        spacing: { after: 200 },
      })
    );
    if (sec.table) {
      children.push(buildTable(sec.table.headers, sec.table.rows));
    }
  }

  // Append live architecture & category context where appropriate
  if (docId === 'FRS-001' || docId === 'CFG-001') {
    const db = getDb();
    children.push(
      new Paragraph({
        text: 'Configured Service Delivery Categories (Pilot Baseline)',
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 300, after: 120 },
      }),
      buildTable(
        ['Code', 'Category', 'Subcategories', 'Default Priority', 'Sensitive'],
        db.categories.map((c) => [
          c.code,
          c.name,
          c.subcategories.join(', '),
          c.defaultPriority,
          c.isSensitive ? 'Yes (Protected)' : 'No',
        ])
      )
    );
  }

  if (docId === 'EAD-001') {
    children.push(
      new Paragraph({
        text: 'Included Architectural Diagram Index (18 Editable Mermaid Artefacts)',
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 300, after: 120 },
      }),
      buildTable(
        ['#', 'Diagram Title', 'Methodology', 'Summary'],
        MERMAID_DIAGRAMS.map((m) => [String(m.number), m.title, m.methodology, m.summary])
      )
    );
  }

  const wordDoc = new Document({
    sections: [{ children }],
  });

  const buffer = await Packer.toBuffer(wordDoc);
  return {
    buffer,
    filename: `${docSpec.docNumber}_v${docSpec.version}.docx`,
  };
}

export function generateWorkbookXlsx(workbookId: string): { buffer: Buffer; filename: string } | null {
  const wb = XLSX.utils.book_new();

  if (workbookId === 'FIN-001') {
    const tcoRows = FINANCIAL_TCO_ROWS.map((r) => ({
      'Cost Category': r.category,
      'Pricing Basis / Assumption': r.basis,
      'Small Deployment 5-Yr (ZAR)': r.small5YrZar,
      'Medium / CoJ Pilot 5-Yr (ZAR)': r.medium5YrZar,
      'Large / National 5-Yr (ZAR)': r.large5YrZar,
    }));
    const totals = FINANCIAL_TCO_ROWS.reduce(
      (acc, r) => ({
        small: acc.small + r.small5YrZar,
        med: acc.med + r.medium5YrZar,
        large: acc.large + r.large5YrZar,
      }),
      { small: 0, med: 0, large: 0 }
    );
    tcoRows.push({
      'Cost Category': 'TOTAL 5-YEAR ESTIMATED TCO (EXCL. VAT)',
      'Pricing Basis / Assumption': 'Combined Pilot & Operational Estimate — Subject to Formal MFMA Tender',
      'Small Deployment 5-Yr (ZAR)': totals.small,
      'Medium / CoJ Pilot 5-Yr (ZAR)': totals.med,
      'Large / National 5-Yr (ZAR)': totals.large,
    });
    const ws1 = XLSX.utils.json_to_sheet(tcoRows);
    XLSX.utils.book_append_sheet(wb, ws1, '5Yr_TCO_Model_ZAR');

    const capSheet = XLSX.utils.json_to_sheet(
      CAPACITY_SCENARIOS.map((c) => ({
        'Scale Tier': c.tier,
        'Registered Users': c.registeredUsers,
        'Peak Concurrent Users': c.peakConcurrent,
        'Daily Incidents': c.dailyIncidents,
        'Monthly Media (GB)': c.monthlyMediaGb,
        'Monthly SMS': c.monthlySms,
        'Monthly WhatsApp': c.monthlyWhatsapp,
        'Monthly USSD Sessions': c.monthlyUssdSessions,
        'Est. Monthly Cloud (ZAR)': c.estMonthlyCloudZar,
        'Compute Spec': c.computeSpec,
      }))
    );
    XLSX.utils.book_append_sheet(wb, capSheet, 'Capacity_Scenarios');

    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
    return { buffer: buf, filename: 'COJ-JS-FIN-001_Financial_and_Capacity_Model_ZAR.xlsx' };
  }

  if (workbookId === 'RTM-001') {
    const rtmData = [
      { 'Req ID': 'REQ-01', 'Domain': 'Multichannel Intake', 'Requirement': 'Accept reports via Web, PWA, Native App, WhatsApp, USSD, SMS, Call Centre', 'Architecture Component': 'Canonical Incident Normaliser', 'DB Table': 'incidents, ussd_sessions, sms_transactions', 'Test Case': 'TC-OMNI-001..005', 'Status': 'Implemented in Prototype' },
      { 'Req ID': 'REQ-02', 'Domain': 'Classification', 'Requirement': '16 configurable municipal categories editable without code changes', 'Architecture Component': 'Admin Taxonomy Manager', 'DB Table': 'incident_categories', 'Test Case': 'TC-CFG-001', 'Status': 'Implemented in Prototype' },
      { 'Req ID': 'REQ-03', 'Domain': 'Identity & POPIA', 'Requirement': 'Optional anonymous reporting; SA ID number NOT mandatory', 'Architecture Component': 'Auth & Consent Ledger', 'DB Table': 'users, consent_records', 'Test Case': 'TC-SEC-002', 'Status': 'Implemented in Prototype' },
      { 'Req ID': 'REQ-04', 'Domain': 'Lifecycle & Routing', 'Requirement': '17-stage workflow, duplicate detection, municipal ref capture, work orders', 'Architecture Component': 'Routing & SLA Engine', 'DB Table': 'incidents, work_orders, municipal_references', 'Test Case': 'TC-WRK-001..004', 'Status': 'Implemented in Prototype' },
      { 'Req ID': 'REQ-05', 'Domain': 'GIS & Privacy', 'Requirement': 'Ward/Region mapping, hotspots, sensitive location masking', 'Architecture Component': 'PostGIS Spatial Pipeline', 'DB Table': 'wards, incident_locations, infrastructure_assets', 'Test Case': 'TC-GIS-001..003', 'Status': 'Implemented in Prototype' },
      { 'Req ID': 'REQ-06', 'Domain': 'SLA & Escalation', 'Requirement': '5 priority tiers with automated overdue escalation (Operational vs Statutory)', 'Architecture Component': 'SLA Sweep Worker', 'DB Table': 'sla_configs, escalations', 'Test Case': 'TC-SLA-001..003', 'Status': 'Implemented in Prototype' },
      { 'Req ID': 'REQ-07', 'Domain': 'AI Oversight', 'Requirement': 'AI advisory classification without accusing individuals of crime', 'Architecture Component': 'Gemini Advisory Triage', 'DB Table': 'audit_logs', 'Test Case': 'TC-AI-001', 'Status': 'Implemented in Prototype' },
    ];
    const ws = XLSX.utils.json_to_sheet(rtmData);
    XLSX.utils.book_append_sheet(wb, ws, 'Requirements_Traceability');
    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
    return { buffer: buf, filename: 'COJ-JS-RTM-001_Requirements_Traceability_Matrix.xlsx' };
  }

  if (workbookId === 'RSK-001') {
    const risks = [
      { 'Risk ID': 'RSK-01', 'Category': 'Integration', 'Description': 'Municipal entity ERP/CRM APIs unavailable at pilot launch', 'Likelihood': 'High', 'Impact': 'High', 'Mitigation': 'Approved Service Desk Webhooks, Structured CSV/Email & Departmental Portal fallbacks', 'Owner': 'Integration Architect' },
      { 'Risk ID': 'RSK-02', 'Category': 'Telecoms', 'Description': 'Delays in ICASA USSD short-code & reverse-billing MNO contracts', 'Likelihood': 'Medium', 'Impact': 'High', 'Mitigation': 'Engage licensed WASP early; use standard-rated fallback & WhatsApp/SMS in parallel', 'Owner': 'Telecoms Lead' },
      { 'Risk ID': 'RSK-03', 'Category': 'Security & POPIA', 'Description': 'Exposure of sensitive crime complainant identity or home coordinates', 'Likelihood': 'Low', 'Impact': 'Critical', 'Mitigation': 'Ward-centroid spatial masking, anonymous mode, RBAC vault, KMS encryption', 'Owner': 'CISO / Information Officer' },
      { 'Risk ID': 'RSK-04', 'Category': 'Operations', 'Description': 'Load-shedding disrupting mobile towers or resident internet access', 'Likelihood': 'High', 'Impact': 'Medium', 'Mitigation': 'PWA offline reporting queue, SMS keyword fallback, USSD low-bandwidth menus', 'Owner': 'UX & Resilience Lead' },
    ];
    const raci = [
      { 'Activity': 'Platform Ownership & Strategy', 'CoJ Executive': 'A', 'Platform Ops': 'R', 'Municipal Entities': 'C', 'Ward Councillors': 'I' },
      { 'Activity': 'Departmental Incident Resolution', 'CoJ Executive': 'I', 'Platform Ops': 'C', 'Municipal Entities': 'A / R', 'Ward Councillors': 'I' },
      { 'Activity': 'Category & SLA Configuration', 'CoJ Executive': 'A', 'Platform Ops': 'R', 'Municipal Entities': 'C', 'Ward Councillors': 'C' },
      { 'Activity': 'POPIA Compliance & Audit Review', 'CoJ Executive': 'A', 'Platform Ops': 'R', 'Municipal Entities': 'C', 'Ward Councillors': 'I' },
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(risks), 'Risk_Register');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(raci), 'Governance_RACI');
    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
    return { buffer: buf, filename: 'COJ-JS-RSK-001_Risk_Register_and_RACI.xlsx' };
  }

  return null;
}
