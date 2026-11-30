export type PriorityLevel = 'Emergency' | 'Critical' | 'High' | 'Medium' | 'Low';

export type IncidentStatus =
  | 'Submitted'
  | 'Acknowledged'
  | 'Validated'
  | 'Allocated'
  | 'Municipal Ref Captured'
  | 'Assigned'
  | 'Investigating'
  | 'Work Order Created'
  | 'Corrective Action'
  | 'Work Completed'
  | 'Resident Verification'
  | 'Closed'
  | 'Reopened'
  | 'Escalated';

export type ReportingChannel =
  | 'Web'
  | 'Mobile PWA'
  | 'WhatsApp'
  | 'USSD'
  | 'SMS'
  | 'Call Centre';

export type SouthAfricanLanguage = 'en' | 'zu' | 'st' | 'af' | 'tn' | 'ts' | 'nso';

export type UserRole =
  | 'Resident'
  | 'Ward Councillor'
  | 'Department Official'
  | 'Call Centre Agent'
  | 'Executive Management'
  | 'Platform Admin'
  | 'Public';

export interface IncidentCategory {
  id: string;
  name: string;
  code: string;
  subcategories: string[];
  defaultDepartmentId: string;
  defaultPriority: PriorityLevel;
  isSensitive: boolean;
  isEmergencyCapable: boolean;
  active: boolean;
}

export interface CojDepartment {
  id: string;
  name: string;
  shortName: string;
  entityType: 'Municipal Entity' | 'Core Department' | 'External Referral';
  integrationMode: 'REST API (Planned)' | 'Service Desk Webhook' | 'Structured Email & CSV' | 'Manual Portal';
  contactEmail: string;
  escalationHead: string;
  pilotStatus: 'Approved Pilot Partner' | 'Pending MOU' | 'Referral Protocol';
}

export interface GautengMunicipality {
  id: string;
  code: string;
  name: string;
  district: string;
  wardCount: number;
  regionIds: string[];
}

export interface CojRegion {
  id: string;
  municipalityId?: string;
  municipalityName?: string;
  code: string;
  name: string;
  hubSuburb: string;
  regionalManager: string;
}

export interface CojWard {
  id: string;
  municipalityId?: string;
  municipalityName?: string;
  number: number;
  regionId: string;
  suburbs: string[];
  councillorName: string;
  featured?: boolean;
  centerLat: number;
  centerLng: number;
  mapX: number;
  mapY: number;
}

export interface InfrastructureAsset {
  id: string;
  assetCode: string;
  name: string;
  assetType: 'Substation' | 'Reservoir' | 'Sewer Pump' | 'Traffic Controller' | 'Stormwater Culvert';
  departmentId: string;
  wardId: string;
  lat: number;
  lng: number;
  mapX: number;
  mapY: number;
  condition: 'Nominal' | 'Degraded' | 'Critical';
  failuresLast90Days: number;
}

export interface StatusHistoryEntry {
  id: string;
  status: IncidentStatus;
  timestamp: string;
  actor: string;
  actorRole: string;
  notes: string;
}

export interface WorkOrder {
  id: string;
  workOrderNumber: string;
  incidentId: string;
  departmentId: string;
  assignedCrew: string;
  status: 'Dispatched' | 'On Site' | 'Materials Ordered' | 'Completed' | 'Verified';
  createdAt: string;
  completedAt?: string;
  completionNotes?: string;
  evidenceUrl?: string;
}

export interface EscalationRecord {
  id: string;
  incidentId: string;
  incidentRef: string;
  escalationType: 'Operational' | 'Statutory';
  tier: 1 | 2 | 3 | 4 | 5 | 6;
  tierLabel: string;
  escalatedTo: string;
  reason: string;
  createdAt: string;
  resolved: boolean;
}

export interface NotificationRecord {
  id: string;
  incidentId: string;
  incidentRef: string;
  channel: 'SMS' | 'WhatsApp' | 'Push' | 'Email' | 'In-App';
  recipient: string;
  message: string;
  sentAt: string;
  status: 'Delivered' | 'Queued' | 'Simulated';
}

export interface ResidentFeedback {
  rating: 1 | 2 | 3 | 4 | 5;
  resolvedSatisfactorily: boolean;
  comment: string;
  submittedAt: string;
}

export interface Incident {
  id: string;
  referenceNumber: string;
  municipalReferenceNumber?: string;
  municipalAccepted: boolean;
  categoryId: string;
  categoryName: string;
  subcategory: string;
  title: string;
  description: string;
  channel: ReportingChannel;
  language: SouthAfricanLanguage;
  priority: PriorityLevel;
  status: IncidentStatus;
  isSensitive: boolean;
  isEmergency: boolean;
  isAnonymous: boolean;
  identityType?: 'SA ID' | 'Passport';
  identityNumberMasked?: string;
  reporterAddress?: string;
  reporterFirstName?: string;
  reporterSurname?: string;
  reporterName?: string;
  reporterPhone?: string;
  reporterEmail?: string;
  municipalityId?: string;
  municipalityName?: string;
  regionId: string;
  wardId: string;
  wardNumber: number;
  streetAddress: string;
  suburb: string;
  lat: number;
  lng: number;
  mapX: number;
  mapY: number;
  departmentId: string;
  departmentName: string;
  assetId?: string;
  photoAttachmentName?: string;
  photoDataUrl?: string;
  duplicateOfRef?: string;
  slaAckTargetAt: string;
  slaResolutionTargetAt: string;
  acknowledgedAt?: string;
  resolvedAt?: string;
  isOverdue: boolean;
  escalationTier: number;
  createdAt: string;
  updatedAt: string;
  history: StatusHistoryEntry[];
  feedback?: ResidentFeedback;
}

export interface SurveyResponse {
  id: string;
  respondentName: string;
  respondentSurname?: string;
  respondentCellNumber?: string;
  identityType: 'SA ID' | 'Passport';
  identityNumberMasked: string;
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
  submittedAt: string;
}

export type PanicResponderAgency = 'SAPS' | 'Metro Police' | 'Private Security';
export type PanicAlertType = 'Crime Emergency' | 'GBV Emergency';
export type PanicAlertStatus = 'Dispatched' | 'Acknowledged' | 'On Scene' | 'Resolved';

export interface PanicAlert {
  id: string;
  alertRef: string;
  linkedIncidentRef: string;
  alertType: PanicAlertType;
  responders: PanicResponderAgency[];
  reporterFirstName: string;
  reporterSurname: string;
  reporterPhone: string;
  reporterAddress?: string;
  municipalityId?: string;
  municipalityName?: string;
  wardId: string;
  wardNumber: number;
  streetAddress: string;
  lat: number;
  lng: number;
  notes?: string;
  status: PanicAlertStatus;
  createdAt: string;
  updatedAt: string;
}

export interface SlaConfig {
  priority: PriorityLevel;
  acknowledgementMinutes: number;
  resolutionHours: number;
  escalationThresholdPercent: number;
  description: string;
}

export interface ServiceInterruption {
  id: string;
  title: string;
  departmentName: string;
  affectedWards: number[];
  severity: 'Planned Maintenance' | 'Unplanned Outage' | 'Emergency Advisory';
  startTime: string;
  estimatedRestoration: string;
  summary: string;
}

export interface AuditLogRecord {
  id: string;
  timestamp: string;
  actor: string;
  role: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
}

export interface ConsentRecord {
  id: string;
  subjectMasked: string;
  channel: ReportingChannel;
  purpose: string;
  popiaBasis: string;
  consentedAt: string;
  retentionDays: number;
}

export interface BootstrapPayload {
  municipalities: GautengMunicipality[];
  categories: IncidentCategory[];
  departments: CojDepartment[];
  regions: CojRegion[];
  wards: CojWard[];
  assets: InfrastructureAsset[];
  incidents: Incident[];
  workOrders: WorkOrder[];
  slaConfigs: SlaConfig[];
  escalations: EscalationRecord[];
  notifications: NotificationRecord[];
  interruptions: ServiceInterruption[];
  auditLogs: AuditLogRecord[];
  consents: ConsentRecord[];
  surveys: SurveyResponse[];
  panicAlerts: PanicAlert[];
}
