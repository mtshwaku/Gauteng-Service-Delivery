export interface DiagramSpec {
  id: string;
  number: number;
  title: string;
  methodology: string;
  summary: string;
  mermaid: string;
}

export interface DeliverableDoc {
  id: string;
  docNumber: string;
  title: string;
  category: 'Requirements' | 'Architecture & Design' | 'Security & Telecoms' | 'Operations & Governance' | 'Commercial & QA';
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

export const MERMAID_DIAGRAMS: DiagramSpec[] = [
  {
    id: 'diag-01',
    number: 1,
    title: 'System Context Diagram (C4 Level 1)',
    methodology: 'C4 Model · Level 1',
    summary: 'Shows residents, municipal officials, telecoms aggregators, and CoJ entities interacting with Gauteng Service Delivary Reporting Platform.',
    mermaid: `flowchart LR
  R[Residents & Communities\\nWeb, PWA, App, WhatsApp, USSD, SMS] -->|Report & Track| JS[Gauteng Service Delivary Reporting Platform Central Platform\\nCoJ Pilot Core]
  CC[Call Centre & Ward Councillors] -->|Assisted Capture & Oversight| JS
  WA[Meta WhatsApp Business API / BSP] <-->|Webhooks & Templates| JS
  TEL[SA MNOs / WASP\\nUSSD *134*5694# & SMS] <-->|SMPP / HTTP Callback| JS
  JS -->|Webhooks, Email/CSV, Portal| COJ[CoJ Municipal Entities\\nJW, City Power, JRA, Pikitup, JMPD]
  JS -->|Confidential Referral| SAPS[SAPS & CoJ EMS\\nEmergency 10111 / 10177]`,
  },
  {
    id: 'diag-02',
    number: 2,
    title: 'High-Level Enterprise Architecture (TOGAF Domains)',
    methodology: 'TOGAF ADM · Business / App / Data / Tech',
    summary: 'Layered view linking municipal business capabilities, application modules, geospatial data, and cloud infrastructure.',
    mermaid: `flowchart TB
  subgraph BIZ[Business Architecture]
    B1[Citizen Intake & Multilingual Access]
    B2[17-Stage Incident Lifecycle & SLA]
    B3[Ward & Executive Accountability]
  end
  subgraph APP[Application Architecture — Modular Monolith]
    A1[Omnichannel Adapter Layer]
    A2[Incident, Routing & SLA Engine]
    A3[GIS Spatial & Clustering Service]
    A4[AI Advisory Triage — Human Oversight]
  end
  subgraph DAT[Data Architecture]
    D1[(PostgreSQL 16 + PostGIS 3.4)]
    D2[(Redis Streams & Session Cache)]
    D3[(Object Storage — Evidence Media)]
  end
  subgraph TEC[Technology & Security]
    T1[API Gateway + WAF + mTLS]
    T2[IAM / OIDC / Cellphone OTP]
  end
  BIZ --> APP --> DAT --> TEC`,
  },
  {
    id: 'diag-03',
    number: 3,
    title: 'Multichannel Communication Architecture',
    methodology: 'Telecommunications & Omnichannel',
    summary: 'Unified ingress normalizing smartphone, feature-phone USSD, SMS, WhatsApp, and call-centre payloads.',
    mermaid: `flowchart LR
  CH1[Native iOS/Android & PWA] --> GW[API Gateway & Rate Limiter]
  CH2[WhatsApp Business Cloud API] --> AD1[WhatsApp Webhook Adapter]
  CH3[MNO USSD Gateway *134*5694#] --> AD2[USSD State Machine <182 chars]
  CH4[Bulk SMS Short-Code / Long-Code] --> AD3[SMS Keyword Parser]
  CH5[Call Centre Agent Console] --> GW
  AD1 --> NORM[Canonical Incident Normaliser]
  AD2 --> NORM
  AD3 --> NORM
  GW --> NORM
  NORM --> CORE[Central Incident & SLA Engine]`,
  },
  {
    id: 'diag-04',
    number: 4,
    title: 'Application Component Architecture (C4 Level 3)',
    methodology: 'C4 Model · Modular Monolith',
    summary: 'Internal modular monolith boundaries recommended for the City of Johannesburg pilot with clear extraction seams.',
    mermaid: `flowchart TB
  API[REST / OpenAPI Controller Layer] --> AUTH[Identity & POPIA Consent Module]
  API --> INC[Incident Lifecycle Module]
  INC --> DUP[Spatial Duplicate Detector]
  INC --> RTE[Departmental Rules Router]
  INC --> SLA[SLA & Escalation Worker]
  INC --> GIS[PostGIS Geocoder & Hotspot Engine]
  INC --> WO[Work Order & Municipal Ref Sync]
  INC --> NOTIF[Notification Dispatcher]
  INC --> AI[Gemini Advisory Triage Adapter]`,
  },
  {
    id: 'diag-05',
    number: 5,
    title: 'Database Entity Relationship Diagram (Core Entities)',
    methodology: 'Crow-Foot Logical ERD · PostgreSQL + PostGIS',
    summary: 'Core relational schema linking municipalities, wards, departments, incidents, work orders, SLAs, and POPIA audit trails.',
    mermaid: `erDiagram
  MUNICIPALITIES ||--o{ REGIONS : contains
  REGIONS ||--o{ WARDS : contains
  WARDS ||--o{ INCIDENTS : locates
  INCIDENT_CATEGORIES ||--o{ INCIDENTS : classifies
  DEPARTMENTS ||--o{ INCIDENTS : handles
  USERS ||--o{ INCIDENTS : reports
  USERS ||--o{ CONSENT_RECORDS : grants
  INCIDENTS ||--o{ INCIDENT_LOCATIONS : geo_Point
  INCIDENTS ||--o{ INCIDENT_ATTACHMENTS : stores
  INCIDENTS ||--o{ INCIDENT_STATUS_HISTORY : logs
  INCIDENTS ||--o{ WORK_ORDERS : generates
  INCIDENTS ||--o{ ESCALATIONS : triggers
  INCIDENTS ||--o{ NOTIFICATIONS : dispatches
  INCIDENTS ||--o| RESIDENT_FEEDBACK : evaluates`,
  },
  {
    id: 'diag-06',
    number: 6,
    title: 'Network & Perimeter Architecture',
    methodology: 'Zero-Trust Municipal Network',
    summary: 'DMZ ingress, WAF, private VPC subnets for databases, and isolated integration egress to municipal entities.',
    mermaid: `flowchart LR
  INET[Public Internet & MNO Links] --> WAF[Cloud WAF & DDoS Protection]
  WAF --> LB[HTTPS Load Balancer / TLS 1.3]
  subgraph VPC[Private South Africa Cloud VPC]
    subgraph PUB[App Subnet]
      APP1[API & Web Containers]
      WRK[Async Queue Workers]
    end
    subgraph PRV[Restricted Data Subnet]
      PG[(PostgreSQL + PostGIS Primary)]
      PGR[(Read Replica)]
      RED[(Redis)]
    end
  end
  LB --> APP1
  APP1 --> PG
  WRK --> PG
  WRK -->|VPN / mTLS / Signed Webhook| ENT[Municipal Entity Endpoints]`,
  },
  {
    id: 'diag-07',
    number: 7,
    title: 'Cloud Deployment Architecture (Cape Town af-south-1)',
    methodology: 'Multi-AZ Pilot to National Scale',
    summary: 'SA data-residency compliant deployment across availability zones ensuring POPIA cross-border compliance.',
    mermaid: `flowchart TB
  DNS[Geo-DNS + CDN Edge] --> AZ1[Availability Zone 1 — App + Worker]
  DNS --> AZ2[Availability Zone 2 — App + Worker]
  AZ1 --> RDS[(Multi-AZ PostGIS Primary)]
  AZ2 --> RDS
  RDS -->|Sync Replication| STBY[(Multi-AZ Standby)]
  AZ1 --> OBJ[(Encrypted Object Storage — Evidence)]
  AZ1 --> MON[Observability — Prometheus / OpenTelemetry]`,
  },
  {
    id: 'diag-08',
    number: 8,
    title: 'Cybersecurity & POPIA Defence-in-Depth Architecture',
    methodology: 'ISO 27001 / NIST CSF / POPIA',
    summary: 'Layered controls protecting PII, masking sensitive crime coordinates, and enforcing RBAC + MFA + KMS encryption.',
    mermaid: `flowchart TB
  C1[TLS 1.3 + HSTS + Rate Limiting] --> C2[OIDC + MFA for Officials / OTP for Citizens]
  C2 --> C3[RBAC & Attribute-Based Ward/Entity Scope]
  C3 --> C4[Sensitive Incident Masking & Law-Enforcement Vault]
  C4 --> C5[AES-256 Encryption at Rest + KMS Key Rotation]
  C5 --> C6[Immutable Audit Log + Automated Retention Purge]`,
  },
  {
    id: 'diag-09',
    number: 9,
    title: '17-Stage Incident Management Workflow',
    methodology: 'UML State / Activity Flow',
    summary: 'End-to-end lifecycle distinguishing platform submission from municipal acceptance, work execution, and resident verification.',
    mermaid: `stateDiagram-v2
  [*] --> Submitted
  Submitted --> Acknowledged: Auto Ref + SMS/WA
  Acknowledged --> Validated: Duplicate & Geo Check
  Validated --> Allocated: Rules Engine
  Allocated --> MunicipalRefCaptured: Entity Accepts
  MunicipalRefCaptured --> Assigned: Crew Assigned
  Assigned --> Investigating
  Investigating --> WorkOrderCreated
  WorkOrderCreated --> CorrectiveAction
  CorrectiveAction --> WorkCompleted: Evidence Uploaded
  WorkCompleted --> ResidentVerification
  ResidentVerification --> Closed: Verified
  ResidentVerification --> Reopened: Unresolved
  Reopened --> Escalated
  WorkOrderCreated --> Escalated: SLA Breached`,
  },
  {
    id: 'diag-10',
    number: 10,
    title: 'WhatsApp Chatbot 10-Step Conversation Flow',
    methodology: 'Conversational State Machine',
    summary: 'Guided multilingual reporting and reference tracking over WhatsApp Business Platform.',
    mermaid: `flowchart TD
  S1[1. Select Language EN/ZU/ST/AF/TN] --> S2[2. Select Category]
  S2 --> S3[3. Select Subcategory]
  S3 --> S4[4. Describe Problem]
  S4 --> S5[5. Share GPS Pin or Street Address]
  S5 --> S6[6. Upload Photo Evidence or Skip]
  S6 --> S7[7. Confirm Summary]
  S7 --> S8[8. Submit to Central DB]
  S8 --> S9[9. Receive Unique Reference No.]
  S9 --> S10[10. Track Status via TRACK REF]`,
  },
  {
    id: 'diag-11',
    number: 11,
    title: 'USSD Menu Hierarchy (*134*5694# Illustrative)',
    methodology: 'GSM Phase 2 USSD Tree (<182 Chars)',
    summary: 'Zero-data feature-phone menu designed for under-182-character screens and 120s session timeouts.',
    mermaid: `flowchart TD
  ROOT[*134*5694# Root Menu] --> M1[1. Report Incident]
  ROOT --> M2[2. Track Complaint]
  ROOT --> M3[3. Escalate Overdue]
  ROOT --> M4[4. Language Selection]
  ROOT --> M5[5. Emergency Numbers 10111/10177]
  M1 --> C1[Select Category 1-6] --> W1[Enter Ward No.] --> A1[Street Name] --> D1[Brief Fault] --> SMS[End Session + SMS Ref]`,
  },
  {
    id: 'diag-12',
    number: 12,
    title: 'SMS Keyword Reporting & Status Workflow',
    methodology: 'Telecoms SMS Gateway Flow',
    summary: 'Keyword-driven SMS intake and status enquiry for residents without mobile data or USSD coverage.',
    mermaid: `sequenceDiagram
  participant R as Resident Handset
  participant WASP as SMS Short-Code Aggregator
  participant API as Gauteng Service Delivary Reporting Platform SMS Parser
  participant DB as Incident Engine
  R->>WASP: WATER Burst pipe Jan Smuts Ward 117
  WASP->>API: HTTP Inbound Webhook
  API->>DB: Create Incident + Route to Joburg Water
  DB-->>API: Ref JHB-2026-10051
  API-->>WASP: Send Acknowledgement SMS
  WASP-->>R: Gauteng Service Delivary Reporting Platform: Logged JHB-2026-10051`,
  },
  {
    id: 'diag-13',
    number: 13,
    title: 'Automated Departmental Allocation Workflow',
    methodology: 'Configurable Rules Engine',
    summary: 'Routes reports dynamically across CoJ entities and supports approved API, webhook, email/CSV, or manual dispatch.',
    mermaid: `flowchart LR
  INC[Validated Incident] --> RULE{Evaluate Category + Ward + Emergency}
  RULE -->|Water/Sewer| JW[Johannesburg Water — Webhook]
  RULE -->|Power/Lights| CP[City Power — Webhook]
  RULE -->|Roads/Traffic/Storm| JRA[JRA — Structured CSV/Email]
  RULE -->|Waste| PKP[Pikitup — Structured CSV/Email]
  RULE -->|Safety/Trading| JMPD[JMPD — Restricted Portal]
  RULE -->|Billing| REV[CoJ Revenue — Webhook]`,
  },
  {
    id: 'diag-14',
    number: 14,
    title: 'SLA Monitoring & 6-Tier Escalation Workflow',
    methodology: 'Operational vs Statutory Governance',
    summary: 'Automated threshold detection separating operational supervisor escalations from statutory councillor/executive interventions.',
    mermaid: `flowchart TD
  SLA[SLA Timer Monitor] -->|75-90% Elapsed| WARN[Warning Alert to Responsible Dept]
  SLA -->|100% Breached| T1[Tier 1: Departmental Supervisor]
  T1 -->|Unresolved +4h| T2[Tier 2: Regional Manager]
  T2 -->|Unresolved +8h| T3[Tier 3: Ward Councillor Notification]
  T3 -->|Critical/Systemic| T4[Tier 4: Senior Municipal Management]
  T4 -->|Statutory Complaint| T5[Tier 5: City Manager / Ombud Escalation]`,
  },
  {
    id: 'diag-15',
    number: 15,
    title: 'GIS & Spatial Hotspot Integration Architecture',
    methodology: 'PostGIS Spatial Pipeline',
    summary: 'Reverse geocoding, ward boundary intersection, DBSCAN hotspot clustering, and sensitive-location masking.',
    mermaid: `flowchart LR
  GPS[GPS Lat/Lng or Street Text] --> GEO[Geocoder + Address Normaliser]
  GEO --> PGIS[PostGIS ST_Within Ward & Region Polygons]
  PGIS --> CLUS[DBSCAN Hotspot & Asset Failure Clustering]
  CLUS --> MASK{Sensitive Category?}
  MASK -->|Yes| CENT[Mask to Ward Centroid for Public View]
  MASK -->|No| MAP[Render Exact Pin on Operations GIS Map]`,
  },
  {
    id: 'diag-16',
    number: 16,
    title: 'Disaster Recovery & Business Continuity Architecture',
    methodology: 'ISO 22301 · Multi-AZ + Cold Standby',
    summary: 'RTO <= 2 hours, RPO <= 15 minutes, automated WAL archiving, and telecoms carrier dual-WASP failover.',
    mermaid: `flowchart LR
  PRI[Primary Region af-south-1] -->|Streaming Replication RPO <15m| DR[Secondary Zone / Warm Standby]
  PRI -->|Hourly WAL + Daily Snapshot| BKP[(Immutable Encrypted Backups)]
  WASP1[Primary Telecoms WASP] -->|Health Check Failover| WASP2[Secondary WASP Failover]
  PRI -.->|RTO <2h DNS Cutover| DR`,
  },
  {
    id: 'diag-17',
    number: 17,
    title: 'API & Municipal Integration Architecture',
    methodology: 'OpenAPI 3.1 · Idempotent Outbox',
    summary: 'Versioned REST APIs with idempotency keys, exponential backoff retries, dead-letter queues, and municipal adapters.',
    mermaid: `flowchart LR
  CLI[Clients & Gateways] -->|Bearer JWT + Idempotency-Key| APIGW[API Gateway /v1]
  APIGW --> SVC[Core Services]
  SVC --> OUTBOX[(Transactional Outbox Table)]
  OUTBOX --> WRK[Retry Worker — Exponential Backoff]
  WRK -->|Success| MUN[Municipal Entity Desk]
  WRK -->|Max Retries| DLQ[Dead Letter Queue + Ops Alert]`,
  },
  {
    id: 'diag-18',
    number: 18,
    title: 'User Authentication & POPIA Consent Sequence',
    methodology: 'UML Sequence Diagram',
    summary: 'Passwordless cellphone OTP for residents (no mandatory SA ID) and OIDC + MFA for municipal officials.',
    mermaid: `sequenceDiagram
  participant U as Resident / Official
  participant UI as Web / Mobile Client
  participant IAM as Auth Service
  participant SMS as OTP Gateway
  U->>UI: Enter Cellphone + POPIA Consent
  UI->>IAM: POST /v1/auth/otp/request
  IAM->>SMS: Dispatch 6-digit OTP (5m TTL)
  U->>UI: Submit OTP
  UI->>IAM: POST /v1/auth/otp/verify
  IAM-->>UI: Short-lived JWT + Refresh Token
  Note over IAM: Officials require OIDC + TOTP MFA`,
  },
];

export const DELIVERABLE_DOCS: DeliverableDoc[] = [
  {
    id: 'BRS-001',
    docNumber: 'COJ-JS-BRS-001',
    title: 'Business Requirements Specification (BRS)',
    category: 'Requirements',
    version: '1.0-PILOT',
    originator: 'Enterprise Business Architecture Lead',
    checker: 'City of Johannesburg Service Delivery PMO',
    approver: 'Group Executive: Citizen Relationship & Urban Management',
    summary: 'Defines business drivers, municipal service delivery pain points, stakeholder analysis, scope boundaries, and measurable outcomes for the City of Johannesburg 7-region pilot.',
    sections: [
      {
        heading: '1. Executive Summary & Pilot Mandate',
        body: 'The City of Johannesburg serves over 6 million residents across 7 administrative regions (Regions A–G) and 135 wards through core departments and municipal-owned entities (MOEs) including Johannesburg Water, City Power, JRA, and Pikitup. Gauteng Service Delivary Reporting Platform establishes a unified, inclusive, POPIA-compliant intake, routing, GIS monitoring, and SLA accountability layer across smartphone, feature-phone (USSD/SMS), WhatsApp, web/PWA, and call-centre channels.',
      },
      {
        heading: '2. Stakeholder Analysis',
        body: 'Primary stakeholders include residents (across varied income, connectivity, and digital literacy levels), Ward Councillors, Municipal Entities (JW, City Power, JRA, Pikitup, City Parks), Core Departments (JMPD, EMS, Environmental Health, Building Control, Revenue), Call Centre Operators, and Executive Management.',
        table: {
          headers: ['Stakeholder Group', 'Primary Need', 'Access Channel', 'Key Metric'],
          rows: [
            ['Residents (Smartphone & Low-Income)', 'Simple multilingual reporting, reference numbers, real updates', 'PWA, Mobile App, WhatsApp, USSD, SMS', 'First-contact resolution & satisfaction'],
            ['Ward Councillors', 'Ward visibility, hotspot tracking, overdue alerts', 'Ward Councillor Dashboard', 'Overdue backlog reduction %'],
            ['Municipal Entities (JW/CP/JRA/Pikitup)', 'Clean deduplicated work tickets & municipal ref sync', 'Entity Portal / Webhook / CSV', 'SLA compliance %'],
            ['Executive Management', 'Citywide accountability & predictive failure risk', 'Executive BI Dashboard', 'MTTR & repeat-failure rate'],
          ],
        },
      },
    ],
  },
  {
    id: 'FRS-001',
    docNumber: 'COJ-JS-FRS-001',
    title: 'Functional Requirements Specification (FRS)',
    category: 'Requirements',
    version: '1.0-PILOT',
    originator: 'Senior Functional Analyst',
    checker: 'Municipal Operations Lead',
    approver: 'Pilot Programme Steering Committee',
    summary: 'Specifies all 16 configurable reporting categories, omnichannel capture rules, 17-stage incident lifecycle, duplicate detection, SLA rules, and role-based dashboards.',
    sections: [
      {
        heading: '1. Configurable Incident Classification',
        body: 'Administrators can add, disable, or remap any service delivery category, subcategory, default priority, sensitivity flag, and target municipal department via administrative configuration without source-code deployments.',
      },
      {
        heading: '2. Functional Capabilities Matrix',
        body: 'All reporting channels write to a single canonical incident record, issue an immediate unique platform reference number (JHB-YYYY-NNNNN), and distinguish platform submission from municipal entity acceptance (Municipal Reference Number capture).',
      },
    ],
  },
  {
    id: 'SRS-001',
    docNumber: 'COJ-JS-SRS-001',
    title: 'Software Requirements Specification (SRS)',
    category: 'Requirements',
    version: '1.0-PILOT',
    originator: 'Lead Software Architect',
    checker: 'Principal QA Engineer',
    approver: 'Chief Information Officer',
    summary: 'IEEE 830 / ISO/IEC/IEEE 29148 aligned software specification covering non-functional performance, WCAG 2.2 AA accessibility, offline PWA sync, and API reliability.',
    sections: [
      {
        heading: '1. Non-Functional & Scalability Targets',
        body: 'Supports phased scaling from 10,000 pilot users to 10,000,000 national users; P95 API response <= 250ms; 99.9% core availability; WCAG 2.2 AA compliance across 7+ South African official languages; offline queue persistence in IndexedDB/LocalStorage.',
      },
    ],
  },
  {
    id: 'EAD-001',
    docNumber: 'COJ-JS-EAD-001',
    title: 'Enterprise Architecture Design Document (EAD)',
    category: 'Architecture & Design',
    version: '1.0-PILOT',
    originator: 'Chief Enterprise Architect',
    checker: 'Infrastructure & Security Review Board',
    approver: 'City Manager Digital Transformation Office',
    summary: 'TOGAF ADM & C4 architecture spanning Business, Application, Data, Technology, Integration, Security, Telecoms, Cloud, Network, DR, Deployment, and AI domains, including Modular Monolith vs Microservices ADR.',
    sections: [
      {
        heading: '1. ADR-001: Modular Monolith over Microservices for Pilot',
        body: 'Decision: Adopt a well-bounded Modular Monolith (TypeScript/Node.js or Python FastAPI) backed by PostgreSQL + PostGIS and Redis Streams for Phases 1–8, with clean domain module boundaries enabling future extraction of high-throughput Ingestion and GIS services at national (>1M users) scale. Rationale: Eliminates distributed tracing/network overhead, lowers pilot cloud cost by ~45%, and matches available South African municipal engineering skills.',
        table: {
          headers: ['Technology Layer', 'Recommended Pilot Choice', 'Alternatives Evaluated', 'Rationale (SA Context)'],
          rows: [
            ['Web & PWA', 'React 19 + TypeScript + Vite PWA', 'Next.js, Angular', 'Low bundle weight for low-data mode; offline service worker'],
            ['Mobile App', 'React Native (or Flutter) + Offline SQLite', 'Native Kotlin/Swift', 'Single codebase for Android/iOS low-spec devices'],
            ['Backend API', 'Node.js / TypeScript (or FastAPI)', 'Django, Spring Boot', 'High SA developer availability, shared TS types, rapid iteration'],
            ['Database & GIS', 'PostgreSQL 16 + PostGIS 3.4', 'MySQL, MongoDB', 'Open-source (R0 licence), gold-standard spatial indexing'],
            ['Queue & Cache', 'Redis Streams / BullMQ', 'RabbitMQ, Kafka', 'Low operational footprint for pilot; seamless scaling'],
          ],
        },
      },
    ],
  },
  {
    id: 'HLD-001',
    docNumber: 'COJ-JS-HLD-001',
    title: 'High-Level Design (HLD)',
    category: 'Architecture & Design',
    version: '1.0-PILOT',
    originator: 'Solutions Architect',
    checker: 'Enterprise Architecture Board',
    approver: 'Programme Director',
    summary: 'Component interactions, omnichannel ingestion pipelines, departmental routing rules engine, GIS clustering pipeline, and notification orchestration.',
    sections: [
      {
        heading: '1. Component Interaction Overview',
        body: 'Incoming reports from Web/PWA, Native Mobile, WhatsApp Cloud API, USSD gateways, SMS aggregators, and Call Centre agents pass through a schema-validating API Gateway into the Canonical Incident Normaliser, followed by spatial geocoding, 220m duplicate check, departmental allocation, and SLA deadline calculation.',
      },
    ],
  },
  {
    id: 'LLD-001',
    docNumber: 'COJ-JS-LLD-001',
    title: 'Low-Level Design (LLD)',
    category: 'Architecture & Design',
    version: '1.0-PILOT',
    originator: 'Principal Software Engineer',
    checker: 'Solutions Architect',
    approver: 'Engineering Lead',
    summary: 'Module-level class/interface contracts, state machine transitions across all 17 lifecycle stages, idempotency key handling, and retry backoff algorithms.',
    sections: [
      {
        heading: '1. State Transition Guards',
        body: 'Every status mutation enforces role authorisation, writes an immutable record to incident_status_history, updates SLA breach flags, and dispatches channel-appropriate notifications via the transactional outbox pattern.',
      },
    ],
  },
  {
    id: 'DBS-001',
    docNumber: 'COJ-JS-DBS-001',
    title: 'Database Design Specification',
    category: 'Architecture & Design',
    version: '1.0-PILOT',
    originator: 'Lead Database & GIS Architect',
    checker: 'Information Security Officer',
    approver: 'Chief Data Officer',
    summary: 'Complete 24-table PostgreSQL 16 + PostGIS 3.4 relational and spatial schema, data dictionary, GIST indexes, constraints, and POPIA retention policies.',
    sections: [
      {
        heading: '1. Core 24-Entity Schema Summary',
        body: 'Includes users, roles_permissions, municipalities, regions, wards, departments, infrastructure_assets, incidents, incident_categories, incident_locations (PostGIS GEOMETRY Point 4326), incident_attachments, incident_status_history, municipal_references, work_orders, sla_configs, escalations, notifications, chatbot_sessions, ussd_sessions, sms_transactions, resident_feedback, audit_logs, consent_records, and data_retention_rules.',
      },
    ],
  },
  {
    id: 'API-001',
    docNumber: 'COJ-JS-API-001',
    title: 'API and Integration Specification (OpenAPI 3.1)',
    category: 'Architecture & Design',
    version: '1.0-PILOT',
    originator: 'Integration Architect',
    checker: 'Cybersecurity Architect',
    approver: 'CTO / Engineering Lead',
    summary: 'OpenAPI 3.1 REST contracts, rate limiting, OAuth2/JWT + OTP auth, idempotency headers, exponential backoff retry, and municipal fallback integration adapters.',
    sections: [
      {
        heading: '1. Municipal Integration Tiers (No Unapproved API Assumption)',
        body: 'Where direct municipal ERP/service-desk APIs (e.g. SAP PM / Remedy) lack formal API approval, Gauteng Service Delivary Reporting Platform operates via Tier-2 Service Desk Webhooks, Tier-3 Signed Structured Email & CSV Batches, or Tier-4 Authorised Departmental Portal Access.',
      },
    ],
  },
  {
    id: 'TEL-001',
    docNumber: 'COJ-JS-TEL-001',
    title: 'Telecommunications Integration Specification',
    category: 'Security & Telecoms',
    version: '1.0-PILOT',
    originator: 'Principal Telecommunications Specialist',
    checker: 'ICASA Regulatory Advisor',
    approver: 'Programme Director',
    summary: 'Covers WhatsApp Business Platform (Meta Cloud API / BSP), USSD short-code (*134*5694# illustrative) reverse-billing via SA MNOs, 182-char GSM session constraints, and SMS short-code/WASP integration.',
    sections: [
      {
        heading: '1. USSD & Reverse-Billing Engineering',
        body: 'USSD payloads are strictly constrained to <=182 GSM-7 characters per menu screen with 90–120s session timeouts across Vodacom, MTN, Cell C, and Telkom via an ICASA-licensed WASP. Reverse-billed USSD (zero-rated to the resident) requires formal MNO commercial agreements; SMS fallback automatically delivers the reference number if a USSD session drops.',
      },
    ],
  },
  {
    id: 'SEC-001',
    docNumber: 'COJ-JS-SEC-001',
    title: 'Cybersecurity Design Specification & POPIA DPIA',
    category: 'Security & Telecoms',
    version: '1.0-PILOT',
    originator: 'Lead Cybersecurity & Privacy Architect',
    checker: 'Information Officer (POPIA)',
    approver: 'Municipal CISO',
    summary: 'Aligns with POPIA (Act 4 of 2013), PAIA, Cybercrimes Act (Act 19 of 2020), ECTA, Municipal Systems Act, MFMA, ECA, ISO/IEC 27001/27701, OWASP ASVS, and NIST CSF.',
    sections: [
      {
        heading: '1. Statutory & Regulatory Alignment',
        body: 'SA Identity Numbers are explicitly NOT compulsory for service delivery reporting (POPIA Section 10 minimality). Sensitive crime/safety coordinates are masked from public dashboards. Political profiling, unauthorised disclosure, and secondary commercial use of citizen data are strictly prohibited technically and contractually.',
        table: {
          headers: ['Legislation / Standard', 'Applicability to Gauteng Service Delivary Reporting Platform', 'Enforced Technical Control'],
          rows: [
            ['POPIA (Act 4 of 2013)', 'Lawful processing, consent, data minimisation, SA hosting', 'Consent ledger, no mandatory SA ID, af-south-1 residency, retention purge'],
            ['PAIA (Act 2 of 2000)', 'Transparent access to aggregated service performance', 'Anonymised public dashboard & exportable audit records'],
            ['Cybercrimes Act (19 of 2020)', 'Protection against unlawful access & malicious abuse', 'WAF, rate limits, immutable audit logs, abuse throttling'],
            ['ECTA (25 of 2002)', 'Electronic transactions, OTP & audit admissibility', 'Timestamped status history & cryptographic hashes'],
            ['Municipal Systems Act & MFMA', 'Service accountability, ward participation, procurement', 'SLA tracking, open procurement TCO transparency'],
          ],
        },
      },
    ],
  },
  {
    id: 'UXD-001',
    docNumber: 'COJ-JS-UXD-001',
    title: 'User Interface & User Experience Design Specification',
    category: 'Architecture & Design',
    version: '1.0-PILOT',
    originator: 'Principal Civic UX Architect',
    checker: 'Accessibility Specialist (WCAG 2.2 AA)',
    approver: 'Product Lead',
    summary: 'Multilingual design system, low-data mode (<50KB per report), 44px touch targets, 4.5:1 contrast, screen-reader landmarks, and voice-assisted reporting patterns.',
    sections: [
      {
        heading: '1. Inclusive Digital Literacy Principles',
        body: 'Supports English, isiZulu, Sesotho, Afrikaans, Setswana, Xitsonga, and Sepedi; provides plain-language icons paired with text labels; suppresses heavy imagery in Low-Data Mode; and cues offline reports seamlessly.',
      },
    ],
  },
  {
    id: 'CFG-001',
    docNumber: 'COJ-JS-CFG-001',
    title: 'System Configuration Specification',
    category: 'Operations & Governance',
    version: '1.0-PILOT',
    originator: 'Platform Operations Lead',
    checker: 'Solutions Architect',
    approver: 'Change Advisory Board',
    summary: 'Configurable category taxonomy, SLA response/resolution matrices, 6-tier escalation thresholds, ward-to-depot mappings, and feature flags.',
    sections: [
      {
        heading: '1. Zero-Code Municipal Customisation',
        body: 'All 16 categories, subcategories, SLA timers, and department routing matrices are database-driven and editable via the Platform Admin console with full audit logging.',
      },
    ],
  },
  {
    id: 'QAP-001',
    docNumber: 'COJ-JS-QAP-001',
    title: 'Software Testing and Validation Plan',
    category: 'Commercial & QA',
    version: '1.0-PILOT',
    originator: 'Head of Quality Assurance',
    checker: 'Lead Software Architect',
    approver: 'Pilot Programme Director',
    summary: 'Covers Unit, Integration, System, UAT, OWASP Penetration Testing, k6 Load Testing (10k–10M scaling), WCAG 2.2 AA Accessibility, USSD/WhatsApp/SMS, and DR Failover drills.',
    sections: [
      {
        heading: '1. Verification & Acceptance Gates',
        body: 'No production ward rollout proceeds without passing 100% of Critical/High security checks, <250ms P95 API latency under 3x peak burst load, and verified USSD/SMS carrier round-trip tests.',
      },
    ],
  },
  {
    id: 'IMP-001',
    docNumber: 'COJ-JS-IMP-001',
    title: 'Implementation and Deployment Plan (10-Phase Roadmap)',
    category: 'Operations & Governance',
    version: '1.0-PILOT',
    originator: 'Programme Manager',
    checker: 'CoJ PMO',
    approver: 'Executive Steering Committee',
    summary: 'Detailed 10-phase delivery schedule from stakeholder consultation and MVP through Ward Pilot, Citywide Rollout, National Municipal Expansion, and Predictive AI.',
    sections: [
      {
        heading: '1. Phased Delivery Schedule (Phases 1–10)',
        body: 'Phase 1–2 (Weeks 1–6): Consultation & Architecture; Phase 3–4 (Weeks 7–14): MVP + Web/PWA + WhatsApp; Phase 5–6 (Weeks 15–22): Mobile Apps + USSD/SMS + GIS/Dashboards; Phase 7 (Weeks 23–28): Selected CoJ Ward Pilot (Wards 102, 117, 60, 73, 43); Phase 8 (Months 8–12): Citywide CoJ Rollout; Phase 9–10 (Year 2+): Multi-Municipality Expansion & Predictive Asset Analytics.',
      },
    ],
  },
  {
    id: 'DRP-001',
    docNumber: 'COJ-JS-DRP-001',
    title: 'Disaster Recovery and Business Continuity Plan',
    category: 'Security & Telecoms',
    version: '1.0-PILOT',
    originator: 'Infrastructure Resilience Architect',
    checker: 'Municipal Risk Officer',
    approver: 'Chief Information Officer',
    summary: 'ISO 22301 aligned strategy with RTO <= 2 hours, RPO <= 15 minutes, Multi-AZ PostGIS replication, dual-WASP telecoms failover, and semi-annual DR simulation exercises.',
    sections: [
      {
        heading: '1. Recovery Objectives & Failover Matrix',
        body: 'Critical incident intake targets RTO 30 mins (active-active Multi-AZ) and RPO 5 mins (synchronous WAL). Telecoms WASP health checks automatically re-route outbound SMS/WhatsApp through a contracted secondary aggregator.',
      },
    ],
  },
  {
    id: 'ADM-001',
    docNumber: 'COJ-JS-ADM-001',
    title: 'System Administration Manual',
    category: 'Operations & Governance',
    version: '1.0-PILOT',
    originator: 'Site Reliability Lead',
    checker: 'Platform Engineering',
    approver: 'Operations Manager',
    summary: 'Runbooks for category configuration, SLA threshold tuning, RBAC provisioning, audit log inspection, backup restoration, and dead-letter queue replay.',
    sections: [
      {
        heading: '1. Routine Administrative Runbooks',
        body: 'Includes step-by-step instructions for onboarding a new municipal department, adding subcategories, executing manual SLA sweeps, and processing POPIA Data Subject Access Requests (DSAR).',
      },
    ],
  },
  {
    id: 'TRN-001',
    docNumber: 'COJ-JS-TRN-001',
    title: 'User Training Manual',
    category: 'Operations & Governance',
    version: '1.0-PILOT',
    originator: 'Change & Training Lead',
    checker: 'Call Centre Operations',
    approver: 'HR & Capacity Building',
    summary: 'Role-tailored training curriculum for Call Centre Agents, Departmental Dispatchers, Ward Councillors, and Community Ambassadors.',
    sections: [
      {
        heading: '1. Curriculum Modules',
        body: 'Covers assisted capture for non-smartphone residents, empathetic emergency triage (10111/10177 referral), municipal reference capture, work-order evidence upload, and resident closure verification.',
      },
    ],
  },
  {
    id: 'SOP-001',
    docNumber: 'COJ-JS-SOP-001',
    title: 'Standard Operating Procedures (SOPs)',
    category: 'Operations & Governance',
    version: '1.0-PILOT',
    originator: 'Municipal Operations Architect',
    checker: 'Entity Liaison Heads',
    approver: 'City Manager Representative',
    summary: 'Binding SOPs governing incident validation, duplicate merging, sensitive crime confidentiality, operational vs statutory escalations, and RACI accountability.',
    sections: [
      {
        heading: '1. Operational vs Statutory Escalation SOP',
        body: 'Operational escalations trigger automatically on SLA thresholds up to Regional Manager. Statutory escalations apply to unresolved environmental/safety hazards or formal PAIA/Municipal Systems Act complaints requiring City Manager / Ombud tracking.',
      },
    ],
  },
  {
    id: 'RSK-001',
    docNumber: 'COJ-JS-RSK-001',
    title: 'Project Risk Register',
    category: 'Commercial & QA',
    version: '1.0-PILOT',
    originator: 'Programme Risk Lead',
    checker: 'PMO & Legal',
    approver: 'Steering Committee',
    summary: 'Comprehensive register tracking municipal API resistance, USSD reverse-billing negotiation delays, false/malicious reporting, POPIA breaches, and load-shedding telecoms outages.',
    sections: [
      {
        heading: '1. Top Mitigated Programme Risks',
        body: 'Every high-severity risk pairs a concrete technical control (e.g., email/CSV fallback integration, rate limiting + OTP, offline PWA queue) with an executive owner.',
      },
    ],
  },
  {
    id: 'FIN-001',
    docNumber: 'COJ-JS-FIN-001',
    title: 'Financial and Cost Estimation Model (ZAR)',
    category: 'Commercial & QA',
    version: '1.0-PILOT',
    originator: 'Enterprise Commercial Architect',
    checker: 'Municipal Finance (MFMA Compliance)',
    approver: 'Chief Financial Officer',
    summary: '5-year South African Rand (ZAR) Total Cost of Ownership across Small (10k–100k), Medium/CoJ Pilot (100k–1M), and Large National (1M–10M) deployments, separating estimates from verified supplier quotes.',
    sections: [
      {
        heading: '1. Cost Basis & Commercial Transparency',
        body: 'All figures in the accompanying FIN-001 Excel model are explicitly tagged as [ESTIMATED ASSUMPTION — SUBJECT TO TENDER/WASP QUOTATION] because live carrier USSD/SMS contracts, Meta BSP rates, and municipal cloud agreements require formal procurement under the MFMA.',
      },
    ],
  },
  {
    id: 'RTM-001',
    docNumber: 'COJ-JS-RTM-001',
    title: 'Requirements Traceability Matrix (RTM)',
    category: 'Commercial & QA',
    version: '1.0-PILOT',
    originator: 'Lead Business & QA Analyst',
    checker: 'Programme Architect',
    approver: 'Quality & Assurance Gate Board',
    summary: 'Bidirectional traceability linking business objectives (Sections 2–24) to architecture components, database tables, API endpoints, test cases, and live prototype features.',
    sections: [
      {
        heading: '1. End-to-End Traceability Coverage',
        body: '100% of functional, multichannel, GIS, SLA, cybersecurity, and governance requirements map to explicit design artefacts and executable test IDs (exportable in RTM-001.xlsx).',
      },
    ],
  },
];

export const CAPACITY_SCENARIOS = [
  {
    tier: '10,000 Registered Users (Ward Pilot)',
    registeredUsers: 10000,
    peakConcurrent: 250,
    dailyIncidents: 180,
    monthlyMediaGb: 18,
    monthlySms: 7500,
    monthlyWhatsapp: 12000,
    monthlyUssdSessions: 3200,
    computeSpec: '2x vCPU 4GB App · 2vCPU 8GB PostGIS · 200GB SSD',
    estMonthlyCloudZar: 18500,
  },
  {
    tier: '100,000 Registered Users (Multi-Region CoJ)',
    registeredUsers: 100000,
    peakConcurrent: 2200,
    dailyIncidents: 1650,
    monthlyMediaGb: 165,
    monthlySms: 65000,
    monthlyWhatsapp: 110000,
    monthlyUssdSessions: 28000,
    computeSpec: '4x 4vCPU App · Multi-AZ 4vCPU 16GB PostGIS + Redis',
    estMonthlyCloudZar: 54000,
  },
  {
    tier: '1,000,000 Registered Users (Full Citywide CoJ)',
    registeredUsers: 1000000,
    peakConcurrent: 18000,
    dailyIncidents: 12500,
    monthlyMediaGb: 1250,
    monthlySms: 480000,
    monthlyWhatsapp: 850000,
    monthlyUssdSessions: 210000,
    computeSpec: 'Auto-scale Containers (16-32 vCPU) · 16vCPU PostGIS + Read Replica',
    estMonthlyCloudZar: 195000,
  },
  {
    tier: '10,000,000 Registered Users (National Expansion)',
    registeredUsers: 10000000,
    peakConcurrent: 140000,
    dailyIncidents: 95000,
    monthlyMediaGb: 9500,
    monthlySms: 3400000,
    monthlyWhatsapp: 6200000,
    monthlyUssdSessions: 1600000,
    computeSpec: 'Partitioned Multi-Tenant PostGIS Cluster + Kafka/Redis + CDN Edge',
    estMonthlyCloudZar: 980000,
  },
];

export const FINANCIAL_TCO_ROWS = [
  { category: 'Software Development & Customisation (MVP + Mobile + USSD)', basis: 'Estimated Engineering Assumption', small5YrZar: 4200000, medium5YrZar: 8900000, large5YrZar: 18500000 },
  { category: 'Cloud Hosting & Multi-AZ Compute (SA Region af-south-1)', basis: 'Estimated Public Cloud Rate', small5YrZar: 1110000, medium5YrZar: 3240000, large5YrZar: 11700000 },
  { category: 'PostgreSQL / PostGIS Managed Database & Backups', basis: 'Estimated Managed DB Rate', small5YrZar: 540000, medium5YrZar: 1620000, large5YrZar: 5400000 },
  { category: 'GIS Base Layers & Spatial Licensing (OpenStreetMap / Municipal GIS)', basis: 'Open-Source + Municipal Data', small5YrZar: 120000, medium5YrZar: 350000, large5YrZar: 1200000 },
  { category: 'WhatsApp Business Platform Messaging (Meta Utility/Service)', basis: 'Estimated Conversation Volume — Pending BSP Quote', small5YrZar: 360000, medium5YrZar: 1850000, large5YrZar: 9200000 },
  { category: 'SMS Gateway & Short-Code Routing', basis: 'Estimated WASP Bundle — Pending Tender', small5YrZar: 450000, medium5YrZar: 2100000, large5YrZar: 10800000 },
  { category: 'USSD Short-Code Setup & Reverse-Billed Session Charges', basis: 'Estimated MNO/ICASA Rate — Pending MNO Agreement', small5YrZar: 480000, medium5YrZar: 1950000, large5YrZar: 8900000 },
  { category: 'Cybersecurity, Pen-Testing, WAF & ISO 27001 Audits', basis: 'Estimated Annual Security Assurance', small5YrZar: 650000, medium5YrZar: 1500000, large5YrZar: 3800000 },
  { category: 'Call Centre Enablement, Training & Change Management', basis: 'Estimated Municipal Rollout', small5YrZar: 720000, medium5YrZar: 2400000, large5YrZar: 6500000 },
  { category: '5-Year Maintenance, L2/L3 Support & Feature Upgrades', basis: 'Estimated 18% Annual Support SLA', small5YrZar: 1900000, medium5YrZar: 4800000, large5YrZar: 11200000 },
];

export const SQL_MIGRATION_SCRIPT = `-- Gauteng Service Delivary Reporting Platform (Gauteng SDRP)
-- Migration 001: Core 24-Table Relational & PostGIS Spatial Schema
-- Target Engine: PostgreSQL 16 + PostGIS 3.4 (South Africa af-south-1)

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE municipalities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(20) UNIQUE NOT NULL,
  name VARCHAR(150) NOT NULL,
  province VARCHAR(60) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE regions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  municipality_id UUID NOT NULL REFERENCES municipalities(id),
  code VARCHAR(20) NOT NULL,
  name VARCHAR(120) NOT NULL,
  regional_manager VARCHAR(120)
);

CREATE TABLE wards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  region_id UUID NOT NULL REFERENCES regions(id),
  ward_number INTEGER NOT NULL,
  councillor_name VARCHAR(120),
  boundary GEOMETRY(MULTIPOLYGON, 4326),
  centroid GEOMETRY(POINT, 4326),
  UNIQUE (region_id, ward_number)
);
CREATE INDEX idx_wards_boundary_gist ON wards USING GIST (boundary);

CREATE TABLE departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  municipality_id UUID NOT NULL REFERENCES municipalities(id),
  name VARCHAR(150) NOT NULL,
  short_name VARCHAR(50) NOT NULL,
  entity_type VARCHAR(40) NOT NULL,
  integration_mode VARCHAR(40) NOT NULL,
  contact_email VARCHAR(160) NOT NULL
);

CREATE TABLE roles_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_name VARCHAR(60) UNIQUE NOT NULL,
  permissions JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id UUID NOT NULL REFERENCES roles_permissions(id),
  municipality_id UUID REFERENCES municipalities(id),
  full_name VARCHAR(160),
  cellphone_e164 VARCHAR(20),
  email VARCHAR(180),
  preferred_language VARCHAR(10) NOT NULL DEFAULT 'en',
  is_anonymous BOOLEAN NOT NULL DEFAULT FALSE,
  mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE consent_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  channel VARCHAR(30) NOT NULL,
  popia_basis VARCHAR(180) NOT NULL,
  purpose TEXT NOT NULL,
  consented_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE incident_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(16) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  subcategories JSONB NOT NULL,
  default_department_id UUID NOT NULL REFERENCES departments(id),
  default_priority VARCHAR(20) NOT NULL,
  is_sensitive BOOLEAN NOT NULL DEFAULT FALSE,
  active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE infrastructure_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_code VARCHAR(40) UNIQUE NOT NULL,
  name VARCHAR(160) NOT NULL,
  asset_type VARCHAR(60) NOT NULL,
  department_id UUID NOT NULL REFERENCES departments(id),
  ward_id UUID NOT NULL REFERENCES wards(id),
  geom GEOMETRY(POINT, 4326) NOT NULL,
  condition_status VARCHAR(20) NOT NULL DEFAULT 'Nominal'
);
CREATE INDEX idx_assets_geom_gist ON infrastructure_assets USING GIST (geom);

CREATE TABLE sla_configs (
  priority VARCHAR(20) PRIMARY KEY,
  acknowledgement_minutes INTEGER NOT NULL,
  resolution_hours INTEGER NOT NULL,
  escalation_threshold_pct INTEGER NOT NULL CHECK (escalation_threshold_pct BETWEEN 10 AND 100)
);

CREATE TABLE incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_number VARCHAR(32) UNIQUE NOT NULL,
  category_id UUID NOT NULL REFERENCES incident_categories(id),
  subcategory VARCHAR(120) NOT NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  channel VARCHAR(30) NOT NULL,
  language VARCHAR(10) NOT NULL DEFAULT 'en',
  priority VARCHAR(20) NOT NULL REFERENCES sla_configs(priority),
  status VARCHAR(40) NOT NULL,
  is_sensitive BOOLEAN NOT NULL DEFAULT FALSE,
  is_emergency BOOLEAN NOT NULL DEFAULT FALSE,
  reporter_user_id UUID REFERENCES users(id),
  ward_id UUID NOT NULL REFERENCES wards(id),
  department_id UUID NOT NULL REFERENCES departments(id),
  asset_id UUID REFERENCES infrastructure_assets(id),
  municipal_accepted BOOLEAN NOT NULL DEFAULT FALSE,
  sla_ack_target_at TIMESTAMPTZ NOT NULL,
  sla_resolution_target_at TIMESTAMPTZ NOT NULL,
  is_overdue BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_incidents_status_ward ON incidents (status, ward_id);
CREATE INDEX idx_incidents_dept_sla ON incidents (department_id, is_overdue, sla_resolution_target_at);

CREATE TABLE incident_locations (
  incident_id UUID PRIMARY KEY REFERENCES incidents(id) ON DELETE CASCADE,
  street_address VARCHAR(250) NOT NULL,
  suburb VARCHAR(120),
  exact_geom GEOMETRY(POINT, 4326) NOT NULL,
  public_masked_geom GEOMETRY(POINT, 4326) NOT NULL
);
CREATE INDEX idx_inc_loc_gist ON incident_locations USING GIST (exact_geom);

CREATE TABLE incident_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  object_key VARCHAR(255) NOT NULL,
  mime_type VARCHAR(80) NOT NULL,
  bytes_size INTEGER NOT NULL,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE incident_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  status VARCHAR(40) NOT NULL,
  actor VARCHAR(140) NOT NULL,
  actor_role VARCHAR(60) NOT NULL,
  notes TEXT,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE municipal_references (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  department_id UUID NOT NULL REFERENCES departments(id),
  municipal_ref_number VARCHAR(60) NOT NULL,
  captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE work_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  work_order_number VARCHAR(40) UNIQUE NOT NULL,
  incident_id UUID NOT NULL REFERENCES incidents(id),
  department_id UUID NOT NULL REFERENCES departments(id),
  assigned_crew VARCHAR(120) NOT NULL,
  status VARCHAR(40) NOT NULL,
  completion_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE TABLE escalations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID NOT NULL REFERENCES incidents(id),
  escalation_type VARCHAR(20) NOT NULL CHECK (escalation_type IN ('Operational', 'Statutory')),
  tier INTEGER NOT NULL CHECK (tier BETWEEN 1 AND 6),
  escalated_to VARCHAR(160) NOT NULL,
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID REFERENCES incidents(id),
  channel VARCHAR(20) NOT NULL,
  recipient_masked VARCHAR(80) NOT NULL,
  message TEXT NOT NULL,
  delivery_status VARCHAR(20) NOT NULL,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE chatbot_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  channel VARCHAR(20) NOT NULL,
  external_session_key VARCHAR(120) NOT NULL,
  current_step INTEGER NOT NULL,
  state_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE ussd_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  msisdn_hash VARCHAR(128) NOT NULL,
  short_code VARCHAR(24) NOT NULL,
  current_menu VARCHAR(40) NOT NULL,
  state_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE sms_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  direction VARCHAR(10) NOT NULL CHECK (direction IN ('INBOUND', 'OUTBOUND')),
  msisdn_hash VARCHAR(128) NOT NULL,
  keyword VARCHAR(30),
  message_text VARCHAR(480) NOT NULL,
  incident_id UUID REFERENCES incidents(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE resident_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID UNIQUE NOT NULL REFERENCES incidents(id),
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  resolved_satisfactorily BOOLEAN NOT NULL,
  comment TEXT,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor VARCHAR(140) NOT NULL,
  role VARCHAR(60) NOT NULL,
  action VARCHAR(80) NOT NULL,
  entity_type VARCHAR(60) NOT NULL,
  entity_id VARCHAR(80) NOT NULL,
  details TEXT,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE data_retention_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_name VARCHAR(80) UNIQUE NOT NULL,
  retention_days INTEGER NOT NULL,
  popia_justification TEXT NOT NULL,
  anonymise_after_expiry BOOLEAN NOT NULL DEFAULT TRUE
);
`;

export const OPENAPI_SPEC_YAML = `openapi: 3.1.0
info:
  title: Gauteng Service Delivary Reporting Platform API
  version: 1.0.0
  description: >
    Centralised omnichannel reporting, citizen survey, GIS monitoring, departmental routing,
    SLA escalation, and work-order management API (City of Johannesburg Pilot).
servers:
  - url: https://api.gauteng-sdrp.gov.za/v1
    description: Production South Africa (af-south-1)
paths:
  /auth/otp/request:
    post:
      summary: Request cellphone OTP for citizen verification (paired with SA ID / Passport on report intake)
      responses:
        '200':
          description: OTP dispatched via SMS gateway
  /incidents:
    get:
      summary: List incidents filtered by region, ward, category, priority, or status
      responses:
        '200':
          description: Paginated incident list (sensitive locations masked for public role)
    post:
      summary: Create incident from Web, PWA offline sync, Mobile, or Call Centre
      parameters:
        - name: Idempotency-Key
          in: header
          required: true
          schema:
            type: string
      responses:
        '201':
          description: Incident logged, deduplicated, allocated, and acknowledged
  /incidents/{id}:
    patch:
      summary: Advance lifecycle stage, capture municipal ref, or escalate
      responses:
        '200':
          description: Incident updated with audit log entry
  /channels/whatsapp/webhook:
    post:
      summary: Meta WhatsApp Business Platform webhook endpoint
      responses:
        '200':
          description: Structured conversational step reply
  /channels/ussd/session:
    post:
      summary: Telecommunications WASP USSD callback (*134*5694# illustrative)
      responses:
        '200':
          description: GSM-7 <=182 character menu payload
  /channels/sms/inbound:
    post:
      summary: Inbound SMS keyword parser webhook
      responses:
        '200':
          description: Automated SMS acknowledgement returned
  /gis/hotspots:
    get:
      summary: Retrieve PostGIS clustered hotspots and ward summaries
      responses:
        '200':
          description: GeoJSON feature collection
  /sla/evaluate:
    post:
      summary: Trigger SLA breach evaluation and automated tier escalation
      responses:
        '200':
          description: Summary of evaluated and escalated incidents
`;
