import fs from 'node:fs';
import path from 'node:path';
import type {
  AuditLogRecord,
  BootstrapPayload,
  CojDepartment,
  CojRegion,
  CojWard,
  ConsentRecord,
  EscalationRecord,
  GautengMunicipality,
  Incident,
  IncidentCategory,
  InfrastructureAsset,
  NotificationRecord,
  PanicAlert,
  ServiceInterruption,
  SlaConfig,
  SurveyResponse,
  WorkOrder,
} from '../src/types/platform.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

const MUNICIPALITIES: GautengMunicipality[] = [
  { id: 'muni-jhb', code: 'JHB', name: 'City of Johannesburg', district: 'Metropolitan Municipality', wardCount: 135, regionIds: ['reg-a', 'reg-b', 'reg-c', 'reg-d', 'reg-e', 'reg-f', 'reg-g'] },
  { id: 'muni-tshwane', code: 'TSH', name: 'City of Tshwane', district: 'Metropolitan Municipality', wardCount: 107, regionIds: ['reg-tsh-n', 'reg-tsh-c'] },
  { id: 'muni-ekurhuleni', code: 'EKU', name: 'City of Ekurhuleni', district: 'Metropolitan Municipality', wardCount: 112, regionIds: ['reg-eku-n', 'reg-eku-e', 'reg-eku-s'] },
  { id: 'muni-emfuleni', code: 'GT421', name: 'Emfuleni Local Municipality', district: 'Sedibeng District', wardCount: 45, regionIds: ['reg-sed-emf'] },
  { id: 'muni-midvaal', code: 'GT422', name: 'Midvaal Local Municipality', district: 'Sedibeng District', wardCount: 15, regionIds: ['reg-sed-mid'] },
  { id: 'muni-lesedi', code: 'GT423', name: 'Lesedi Local Municipality', district: 'Sedibeng District', wardCount: 13, regionIds: ['reg-sed-les'] },
  { id: 'muni-mogale', code: 'GT481', name: 'Mogale City Local Municipality', district: 'West Rand District', wardCount: 39, regionIds: ['reg-wr-mog'] },
  { id: 'muni-randwest', code: 'GT485', name: 'Rand West City Local Municipality', district: 'West Rand District', wardCount: 35, regionIds: ['reg-wr-rwc'] },
  { id: 'muni-merafong', code: 'GT484', name: 'Merafong City Local Municipality', district: 'West Rand District', wardCount: 28, regionIds: ['reg-wr-mer'] },
];

const REGIONS: CojRegion[] = [
  { id: 'reg-a', municipalityId: 'muni-jhb', municipalityName: 'City of Johannesburg', code: 'JHB Region A', name: 'Diepsloot / Midrand / Ivory Park', hubSuburb: 'Midrand', regionalManager: 'N. Mokoena' },
  { id: 'reg-b', municipalityId: 'muni-jhb', municipalityName: 'City of Johannesburg', code: 'JHB Region B', name: 'Randburg / Rosebank / Melville', hubSuburb: 'Randburg', regionalManager: 'S. van der Merwe' },
  { id: 'reg-c', municipalityId: 'muni-jhb', municipalityName: 'City of Johannesburg', code: 'JHB Region C', name: 'Roodepoort / Cosmo City', hubSuburb: 'Florida', regionalManager: 'T. Khumalo' },
  { id: 'reg-d', municipalityId: 'muni-jhb', municipalityName: 'City of Johannesburg', code: 'JHB Region D', name: 'Soweto', hubSuburb: 'Jabulani', regionalManager: 'B. Ndlovu' },
  { id: 'reg-e', municipalityId: 'muni-jhb', municipalityName: 'City of Johannesburg', code: 'JHB Region E', name: 'Sandton / Alexandra', hubSuburb: 'Sandton', regionalManager: 'L. Sithole' },
  { id: 'reg-f', municipalityId: 'muni-jhb', municipalityName: 'City of Johannesburg', code: 'JHB Region F', name: 'Inner City / Joburg South', hubSuburb: 'Braamfontein', regionalManager: 'M. Patel' },
  { id: 'reg-g', municipalityId: 'muni-jhb', municipalityName: 'City of Johannesburg', code: 'JHB Region G', name: 'Ennerdale / Orange Farm / Lenasia', hubSuburb: 'Lenasia', regionalManager: 'R. Govender' },
  { id: 'reg-tsh-n', municipalityId: 'muni-tshwane', municipalityName: 'City of Tshwane', code: 'Tshwane North', name: 'Soshanguve / Mabopane / Hammanskraal', hubSuburb: 'Soshanguve', regionalManager: 'K. Chauke' },
  { id: 'reg-tsh-c', municipalityId: 'muni-tshwane', municipalityName: 'City of Tshwane', code: 'Tshwane Central', name: 'Pretoria CBD / Mamelodi / Atteridgeville / Centurion', hubSuburb: 'Pretoria CBD', regionalManager: 'P. Mahlangu' },
  { id: 'reg-eku-n', municipalityId: 'muni-ekurhuleni', municipalityName: 'City of Ekurhuleni', code: 'Ekurhuleni North', name: 'Thembisa / Kempton Park / Edenvale', hubSuburb: 'Kempton Park', regionalManager: 'V. Baloyi' },
  { id: 'reg-eku-e', municipalityId: 'muni-ekurhuleni', municipalityName: 'City of Ekurhuleni', code: 'Ekurhuleni East', name: 'Benoni / Daveyton / Springs / Brakpan', hubSuburb: 'Benoni', regionalManager: 'D. Nkosi' },
  { id: 'reg-eku-s', municipalityId: 'muni-ekurhuleni', municipalityName: 'City of Ekurhuleni', code: 'Ekurhuleni South', name: 'Germiston / Alberton / Katlehong / Vosloorus', hubSuburb: 'Germiston', regionalManager: 'H. Zulu' },
  { id: 'reg-sed-emf', municipalityId: 'muni-emfuleni', municipalityName: 'Emfuleni Local Municipality', code: 'Sedibeng Emfuleni', name: 'Vereeniging / Vanderbijlpark / Sebokeng / Evaton', hubSuburb: 'Vanderbijlpark', regionalManager: 'M. Mofokeng' },
  { id: 'reg-sed-mid', municipalityId: 'muni-midvaal', municipalityName: 'Midvaal Local Municipality', code: 'Sedibeng Midvaal', name: 'Meyerton / Henley on Klip / Sicelo', hubSuburb: 'Meyerton', regionalManager: 'J. Pretorius' },
  { id: 'reg-sed-les', municipalityId: 'muni-lesedi', municipalityName: 'Lesedi Local Municipality', code: 'Sedibeng Lesedi', name: 'Heidelberg / Ratanda / Devon', hubSuburb: 'Heidelberg', regionalManager: 'T. Radebe' },
  { id: 'reg-wr-mog', municipalityId: 'muni-mogale', municipalityName: 'Mogale City Local Municipality', code: 'West Rand Mogale', name: 'Krugersdorp / Kagiso / Muldersdrift', hubSuburb: 'Krugersdorp', regionalManager: 'G. Ntsako' },
  { id: 'reg-wr-rwc', municipalityId: 'muni-randwest', municipalityName: 'Rand West City Local Municipality', code: 'West Rand RandWest', name: 'Randfontein / Mohlakeng / Westonaria / Bekkersdal', hubSuburb: 'Randfontein', regionalManager: 'L. Molefe' },
  { id: 'reg-wr-mer', municipalityId: 'muni-merafong', municipalityName: 'Merafong City Local Municipality', code: 'West Rand Merafong', name: 'Carletonville / Khutsong / Fochville', hubSuburb: 'Carletonville', regionalManager: 'S. Sebotsa' },
];

const FEATURED_COJ_WARDS: CojWard[] = [
  { id: 'w-95', municipalityId: 'muni-jhb', municipalityName: 'City of Johannesburg', number: 95, regionId: 'reg-a', suburbs: ['Diepsloot West', 'Diepsloot Ext 2'], councillorName: 'Cllr. P. Chauke', featured: true, centerLat: -25.9333, centerLng: 28.0167, mapX: 42, mapY: 22 },
  { id: 'w-112', municipalityId: 'muni-jhb', municipalityName: 'City of Johannesburg', number: 112, regionId: 'reg-a', suburbs: ['Midrand', 'Noordwyk', 'Halfway House'], councillorName: 'Cllr. K. Baloyi', featured: true, centerLat: -25.9891, centerLng: 28.1284, mapX: 54, mapY: 27 },
  { id: 'w-102', municipalityId: 'muni-jhb', municipalityName: 'City of Johannesburg', number: 102, regionId: 'reg-b', suburbs: ['Ferndale', 'Randburg CBD', 'Blairgowrie'], councillorName: 'Cllr. R. Kruger', featured: true, centerLat: -26.0936, centerLng: 28.0064, mapX: 38, mapY: 38 },
  { id: 'w-117', municipalityId: 'muni-jhb', municipalityName: 'City of Johannesburg', number: 117, regionId: 'reg-b', suburbs: ['Rosebank', 'Parkhurst', 'Saxonwold'], councillorName: 'Cllr. T. Timm', featured: true, centerLat: -26.1467, centerLng: 28.0416, mapX: 46, mapY: 44 },
  { id: 'w-84', municipalityId: 'muni-jhb', municipalityName: 'City of Johannesburg', number: 84, regionId: 'reg-c', suburbs: ['Roodepoort CBD', 'Florida', 'Horizon'], councillorName: 'Cllr. D. Maseko', featured: true, centerLat: -26.1625, centerLng: 27.8725, mapX: 28, mapY: 47 },
  { id: 'w-43', municipalityId: 'muni-jhb', municipalityName: 'City of Johannesburg', number: 43, regionId: 'reg-d', suburbs: ['Orlando West', 'Meadowlands', 'Dube'], councillorName: 'Cllr. S. Zwane', featured: true, centerLat: -26.2358, centerLng: 27.9089, mapX: 32, mapY: 57 },
  { id: 'w-34', municipalityId: 'muni-jhb', municipalityName: 'City of Johannesburg', number: 34, regionId: 'reg-d', suburbs: ['Jabulani', 'Zola', 'Emdeni'], councillorName: 'Cllr. N. Nkosi', featured: true, centerLat: -26.2512, centerLng: 27.8551, mapX: 26, mapY: 61 },
  { id: 'w-73', municipalityId: 'muni-jhb', municipalityName: 'City of Johannesburg', number: 73, regionId: 'reg-e', suburbs: ['Alexandra', 'Marlboro', 'Wynberg'], councillorName: 'Cllr. M. Mabena', featured: true, centerLat: -26.1033, centerLng: 28.0989, mapX: 55, mapY: 39 },
  { id: 'w-103', municipalityId: 'muni-jhb', municipalityName: 'City of Johannesburg', number: 103, regionId: 'reg-e', suburbs: ['Sandton Central', 'Morningside', 'Rivonia'], councillorName: 'Cllr. L. Freeman', featured: true, centerLat: -26.1076, centerLng: 28.0567, mapX: 50, mapY: 36 },
  { id: 'w-60', municipalityId: 'muni-jhb', municipalityName: 'City of Johannesburg', number: 60, regionId: 'reg-f', suburbs: ['Braamfontein', 'Johannesburg CBD', 'Newtown'], councillorName: 'Cllr. Z. Dlamini', featured: true, centerLat: -26.2041, centerLng: 28.0473, mapX: 48, mapY: 52 },
  { id: 'w-54', municipalityId: 'muni-jhb', municipalityName: 'City of Johannesburg', number: 54, regionId: 'reg-f', suburbs: ['Mondeor', 'Winchester Hills', 'Turffontein'], councillorName: 'Cllr. J. Botha', featured: true, centerLat: -26.2614, centerLng: 28.0181, mapX: 45, mapY: 62 },
  { id: 'w-120', municipalityId: 'muni-jhb', municipalityName: 'City of Johannesburg', number: 120, regionId: 'reg-g', suburbs: ['Lenasia', 'Lenasia South', 'Orange Farm'], councillorName: 'Cllr. A. Ismail', featured: true, centerLat: -26.3228, centerLng: 27.8286, mapX: 30, mapY: 72 },
];

function buildAllGautengWards(): CojWard[] {
  const wards: CojWard[] = [...FEATURED_COJ_WARDS];
  const jhbFeaturedByNumber = new Map(FEATURED_COJ_WARDS.map((w) => [w.number, w]));

  const jhbCommunities: { regionId: string; suburbs: string[]; lat: number; lng: number; x: number; y: number }[] = [
    { regionId: 'reg-a', suburbs: ['Ivory Park', 'Ebony Park', 'Rabie Ridge'], lat: -25.995, lng: 28.175, x: 56, y: 25 },
    { regionId: 'reg-b', suburbs: ['Melville', 'Auckland Park', 'Northcliff'], lat: -26.168, lng: 27.991, x: 41, y: 45 },
    { regionId: 'reg-c', suburbs: ['Cosmo City', 'Zandspruit', 'Honeydew'], lat: -26.038, lng: 27.921, x: 31, y: 36 },
    { regionId: 'reg-d', suburbs: ['Dobsonville', 'Diepkloof', 'Pimville'], lat: -26.245, lng: 27.905, x: 33, y: 58 },
    { regionId: 'reg-e', suburbs: ['Bryanston', 'Houghton', 'Norwood'], lat: -26.115, lng: 28.055, x: 51, y: 38 },
    { regionId: 'reg-f', suburbs: ['Yeoville', 'Hillbrow', 'Doornfontein'], lat: -26.191, lng: 28.058, x: 49, y: 51 },
    { regionId: 'reg-g', suburbs: ['Eldorado Park', 'Ennerdale', 'Orange Farm'], lat: -26.382, lng: 27.868, x: 34, y: 74 },
  ];

  for (let n = 1; n <= 135; n++) {
    if (jhbFeaturedByNumber.has(n)) continue;
    const band = jhbCommunities[(n - 1) % jhbCommunities.length];
    const jitter = ((n % 7) - 3) * 0.008;
    wards.push({
      id: `jhb-w-${n}`,
      municipalityId: 'muni-jhb',
      municipalityName: 'City of Johannesburg',
      number: n,
      regionId: band.regionId,
      suburbs: [`${band.suburbs[n % band.suburbs.length]} (Ward ${n})`],
      councillorName: `Cllr. CoJ Ward ${n}`,
      centerLat: Number((band.lat + jitter).toFixed(4)),
      centerLng: Number((band.lng - jitter).toFixed(4)),
      mapX: Math.min(88, Math.max(12, band.x + ((n % 5) - 2) * 1.1)),
      mapY: Math.min(88, Math.max(12, band.y + (((n + 2) % 5) - 2) * 1.1)),
    });
  }

  const regionalSpecs: {
    muniId: string;
    muniName: string;
    prefix: string;
    count: number;
    bands: { regionId: string; suburbs: string[]; lat: number; lng: number; x: number; y: number }[];
  }[] = [
    {
      muniId: 'muni-tshwane',
      muniName: 'City of Tshwane',
      prefix: 'tsh',
      count: 107,
      bands: [
        { regionId: 'reg-tsh-n', suburbs: ['Soshanguve', 'Mabopane', 'Hammanskraal', 'Ga-Rankuwa'], lat: -25.512, lng: 28.105, x: 52, y: 12 },
        { regionId: 'reg-tsh-c', suburbs: ['Pretoria CBD', 'Mamelodi', 'Atteridgeville', 'Centurion'], lat: -25.747, lng: 28.229, x: 60, y: 18 },
      ],
    },
    {
      muniId: 'muni-ekurhuleni',
      muniName: 'City of Ekurhuleni',
      prefix: 'eku',
      count: 112,
      bands: [
        { regionId: 'reg-eku-n', suburbs: ['Thembisa', 'Kempton Park', 'Edenvale', 'Bedfordview'], lat: -26.065, lng: 28.225, x: 66, y: 34 },
        { regionId: 'reg-eku-e', suburbs: ['Benoni', 'Daveyton', 'Springs', 'Brakpan', 'Nigel'], lat: -26.205, lng: 28.385, x: 78, y: 46 },
        { regionId: 'reg-eku-s', suburbs: ['Germiston', 'Alberton', 'Katlehong', 'Vosloorus', 'Tokoza'], lat: -26.285, lng: 28.175, x: 64, y: 58 },
      ],
    },
    {
      muniId: 'muni-emfuleni',
      muniName: 'Emfuleni Local Municipality',
      prefix: 'emf',
      count: 45,
      bands: [
        { regionId: 'reg-sed-emf', suburbs: ['Vereeniging', 'Vanderbijlpark', 'Sebokeng', 'Evaton', 'Sharpeville'], lat: -26.645, lng: 27.865, x: 38, y: 84 },
      ],
    },
    {
      muniId: 'muni-midvaal',
      muniName: 'Midvaal Local Municipality',
      prefix: 'mid',
      count: 15,
      bands: [
        { regionId: 'reg-sed-mid', suburbs: ['Meyerton', 'Sicelo', 'Henley on Klip', 'Randvaal'], lat: -26.555, lng: 28.025, x: 54, y: 82 },
      ],
    },
    {
      muniId: 'muni-lesedi',
      muniName: 'Lesedi Local Municipality',
      prefix: 'les',
      count: 13,
      bands: [
        { regionId: 'reg-sed-les', suburbs: ['Heidelberg', 'Ratanda', 'Devon'], lat: -26.505, lng: 28.355, x: 76, y: 80 },
      ],
    },
    {
      muniId: 'muni-mogale',
      muniName: 'Mogale City Local Municipality',
      prefix: 'mog',
      count: 39,
      bands: [
        { regionId: 'reg-wr-mog', suburbs: ['Krugersdorp', 'Kagiso', 'Muldersdrift', 'Magaliesburg'], lat: -26.095, lng: 27.765, x: 20, y: 38 },
      ],
    },
    {
      muniId: 'muni-randwest',
      muniName: 'Rand West City Local Municipality',
      prefix: 'rwc',
      count: 35,
      bands: [
        { regionId: 'reg-wr-rwc', suburbs: ['Randfontein', 'Mohlakeng', 'Westonaria', 'Bekkersdal'], lat: -26.215, lng: 27.685, x: 16, y: 54 },
      ],
    },
    {
      muniId: 'muni-merafong',
      muniName: 'Merafong City Local Municipality',
      prefix: 'mer',
      count: 28,
      bands: [
        { regionId: 'reg-wr-mer', suburbs: ['Carletonville', 'Khutsong', 'Fochville', 'Kokosi'], lat: -26.365, lng: 27.395, x: 12, y: 68 },
      ],
    },
  ];

  for (const spec of regionalSpecs) {
    for (let n = 1; n <= spec.count; n++) {
      const band = spec.bands[(n - 1) % spec.bands.length];
      const jitter = ((n % 7) - 3) * 0.008;
      wards.push({
        id: `${spec.prefix}-w-${n}`,
        municipalityId: spec.muniId,
        municipalityName: spec.muniName,
        number: n,
        regionId: band.regionId,
        suburbs: [`${band.suburbs[n % band.suburbs.length]} (Ward ${n})`],
        councillorName: `Cllr. ${spec.prefix.toUpperCase()} Ward ${n}`,
        featured: n === 1,
        centerLat: Number((band.lat + jitter).toFixed(4)),
        centerLng: Number((band.lng - jitter).toFixed(4)),
        mapX: Math.min(88, Math.max(10, band.x + ((n % 5) - 2) * 1.1)),
        mapY: Math.min(88, Math.max(10, band.y + (((n + 2) % 5) - 2) * 1.1)),
      });
    }
  }

  return wards;
}

const WARDS: CojWard[] = buildAllGautengWards();

const DEPARTMENTS: CojDepartment[] = [
  { id: 'dept-jw', name: 'Johannesburg Water', shortName: 'Joburg Water', entityType: 'Municipal Entity', integrationMode: 'Service Desk Webhook', contactEmail: 'customerservice@jwater.co.za', escalationHead: 'GM: Operations (JW)', pilotStatus: 'Approved Pilot Partner' },
  { id: 'dept-cp', name: 'City Power Johannesburg', shortName: 'City Power', entityType: 'Municipal Entity', integrationMode: 'Service Desk Webhook', contactEmail: 'faults@citypower.co.za', escalationHead: 'Director: Network Operations', pilotStatus: 'Approved Pilot Partner' },
  { id: 'dept-jra', name: 'Johannesburg Roads Agency', shortName: 'JRA', entityType: 'Municipal Entity', integrationMode: 'Structured Email & CSV', contactEmail: 'hotline@jra.org.za', escalationHead: 'HoD: Infrastructure Maintenance', pilotStatus: 'Approved Pilot Partner' },
  { id: 'dept-pikitup', name: 'Pikitup Johannesburg', shortName: 'Pikitup', entityType: 'Municipal Entity', integrationMode: 'Structured Email & CSV', contactEmail: 'operations@pikitup.co.za', escalationHead: 'GM: Waste Operations', pilotStatus: 'Approved Pilot Partner' },
  { id: 'dept-jmpd', name: 'Johannesburg Metropolitan Police Department', shortName: 'JMPD', entityType: 'Core Department', integrationMode: 'Manual Portal', contactEmail: 'command@jmpd.org.za', escalationHead: 'Chief Superintendent: Ops', pilotStatus: 'Pending MOU' },
  { id: 'dept-ems', name: 'Emergency Management Services', shortName: 'CoJ EMS', entityType: 'Core Department', integrationMode: 'Manual Portal', contactEmail: 'dispatch@cojems.org.za', escalationHead: 'Director: Disaster Management', pilotStatus: 'Referral Protocol' },
  { id: 'dept-eh', name: 'Environmental Health', shortName: 'Env Health', entityType: 'Core Department', integrationMode: 'Structured Email & CSV', contactEmail: 'envhealth@joburg.org.za', escalationHead: 'Director: Environmental Health', pilotStatus: 'Approved Pilot Partner' },
  { id: 'dept-dpbc', name: 'Development Planning & Building Control', shortName: 'Building Control', entityType: 'Core Department', integrationMode: 'Manual Portal', contactEmail: 'buildingcontrol@joburg.org.za', escalationHead: 'Deputy Director: Inspectorate', pilotStatus: 'Pending MOU' },
  { id: 'dept-rev', name: 'Municipal Revenue & Customer Services', shortName: 'CoJ Revenue', entityType: 'Core Department', integrationMode: 'Service Desk Webhook', contactEmail: 'billingqueries@joburg.org.za', escalationHead: 'Director: Revenue Operations', pilotStatus: 'Approved Pilot Partner' },
  { id: 'dept-parks', name: 'Johannesburg City Parks and Zoo', shortName: 'City Parks', entityType: 'Municipal Entity', integrationMode: 'Structured Email & CSV', contactEmail: 'trees@jhbcityparks.com', escalationHead: 'GM: Parks Maintenance', pilotStatus: 'Approved Pilot Partner' },
  { id: 'dept-saps', name: 'South African Police Service (Referral)', shortName: 'SAPS Referral', entityType: 'External Referral', integrationMode: 'Manual Portal', contactEmail: 'referral-desk@saps-coordination.gov.za', escalationHead: 'Station Liaison Officer', pilotStatus: 'Referral Protocol' },
  { id: 'dept-gbv', name: 'GBV Rapid Response & SAPS FCS Referral', shortName: 'GBV / SAPS FCS', entityType: 'External Referral', integrationMode: 'Service Desk Webhook', contactEmail: 'gbv-command@gauteng-sdrp.gov.za', escalationHead: 'GBV & Social Support Coordinator', pilotStatus: 'Referral Protocol' },
  { id: 'dept-privsec', name: 'Private Security Armed Response Network', shortName: 'Private Security', entityType: 'External Referral', integrationMode: 'Service Desk Webhook', contactEmail: 'dispatch@gauteng-security-network.co.za', escalationHead: 'Regional Tactical Control Room', pilotStatus: 'Referral Protocol' },
];

const CATEGORIES: IncidentCategory[] = [
  { id: 'cat-water', name: 'Water', code: 'WTR', subcategories: ['Water outage', 'Burst pipe', 'Leaking pipe', 'Low water pressure', 'Water quality'], defaultDepartmentId: 'dept-jw', defaultPriority: 'High', isSensitive: false, isEmergencyCapable: true, active: true },
  { id: 'cat-elec', name: 'Electricity', code: 'ELC', subcategories: ['Power outage', 'Damaged transformer', 'Exposed cables', 'Infrastructure fault'], defaultDepartmentId: 'dept-cp', defaultPriority: 'High', isSensitive: false, isEmergencyCapable: true, active: true },
  { id: 'cat-streetlights', name: 'Street lighting', code: 'STL', subcategories: ['Non-functional streetlight', 'Damaged pole', 'Lights operating during daytime'], defaultDepartmentId: 'dept-cp', defaultPriority: 'Medium', isSensitive: false, isEmergencyCapable: false, active: true },
  { id: 'cat-elec-bill', name: 'Electricity billing', code: 'ELB', subcategories: ['Incorrect bill', 'Estimated reading', 'Prepaid meter problem', 'Disputed charge'], defaultDepartmentId: 'dept-rev', defaultPriority: 'Low', isSensitive: false, isEmergencyCapable: false, active: true },
  { id: 'cat-water-bill', name: 'Water billing', code: 'WTB', subcategories: ['Incorrect water account', 'Meter reading query', 'Excessive charge'], defaultDepartmentId: 'dept-rev', defaultPriority: 'Low', isSensitive: false, isEmergencyCapable: false, active: true },
  { id: 'cat-roads', name: 'Roads', code: 'RDS', subcategories: ['Pothole', 'Damaged road', 'Road erosion', 'Damaged pavement'], defaultDepartmentId: 'dept-jra', defaultPriority: 'Medium', isSensitive: false, isEmergencyCapable: false, active: true },
  { id: 'cat-stormwater', name: 'Stormwater', code: 'STW', subcategories: ['Blocked drain', 'Flooding', 'Damaged stormwater infrastructure'], defaultDepartmentId: 'dept-jra', defaultPriority: 'High', isSensitive: false, isEmergencyCapable: true, active: true },
  { id: 'cat-waste', name: 'Waste management', code: 'WST', subcategories: ['Illegal dumping', 'Uncollected refuse', 'Overflowing bins'], defaultDepartmentId: 'dept-pikitup', defaultPriority: 'Medium', isSensitive: false, isEmergencyCapable: false, active: true },
  { id: 'cat-trading', name: 'Street trading', code: 'STR', subcategories: ['Suspected unlawful trading', 'Pavement obstruction', 'Regulatory complaint'], defaultDepartmentId: 'dept-jmpd', defaultPriority: 'Low', isSensitive: false, isEmergencyCapable: false, active: true },
  { id: 'cat-crime', name: 'Crime and public safety', code: 'SAF', subcategories: ['Vandalism of municipal assets', 'Suspicious hazard', 'Public safety concern', 'Criminal incident referral'], defaultDepartmentId: 'dept-jmpd', defaultPriority: 'Critical', isSensitive: true, isEmergencyCapable: true, active: true },
  { id: 'cat-gbv', name: 'Gender-Based Violence (GBV)', code: 'GBV', subcategories: ['Domestic violence / abuse', 'Sexual assault / harassment', 'Stalking / protection order breach', 'Child or vulnerable person abuse', 'Emergency shelter & social support referral'], defaultDepartmentId: 'dept-gbv', defaultPriority: 'Emergency', isSensitive: true, isEmergencyCapable: true, active: true },
  { id: 'cat-traffic', name: 'Traffic management', code: 'TRF', subcategories: ['Damaged traffic light', 'Missing road sign', 'Traffic-related hazard'], defaultDepartmentId: 'dept-jra', defaultPriority: 'High', isSensitive: false, isEmergencyCapable: true, active: true },
  { id: 'cat-sewer', name: 'Sewerage', code: 'SWR', subcategories: ['Blocked sewer', 'Sewage spill', 'Damaged sewer infrastructure'], defaultDepartmentId: 'dept-jw', defaultPriority: 'Critical', isSensitive: false, isEmergencyCapable: true, active: true },
  { id: 'cat-env', name: 'Environmental health', code: 'ENV', subcategories: ['Pollution', 'Health hazard', 'Unsafe public space'], defaultDepartmentId: 'dept-eh', defaultPriority: 'High', isSensitive: false, isEmergencyCapable: false, active: true },
  { id: 'cat-parks', name: 'Parks and recreation', code: 'PRK', subcategories: ['Damaged playground', 'Unmaintained park', 'Damaged public facility'], defaultDepartmentId: 'dept-parks', defaultPriority: 'Low', isSensitive: false, isEmergencyCapable: false, active: true },
  { id: 'cat-building', name: 'Building control', code: 'BLD', subcategories: ['Suspected unlawful construction', 'Unsafe building'], defaultDepartmentId: 'dept-dpbc', defaultPriority: 'High', isSensitive: true, isEmergencyCapable: true, active: true },
  { id: 'cat-general', name: 'Municipal services', code: 'GEN', subcategories: ['General municipal complaint', 'Service enquiry'], defaultDepartmentId: 'dept-rev', defaultPriority: 'Low', isSensitive: false, isEmergencyCapable: false, active: true },
];

const ASSETS: InfrastructureAsset[] = [
  { id: 'ast-1', assetCode: 'JW-RES-HURST01', name: 'Hursthill Reservoir No. 2', assetType: 'Reservoir', departmentId: 'dept-jw', wardId: 'w-102', lat: -26.178, lng: 27.994, mapX: 40, mapY: 42, condition: 'Degraded', failuresLast90Days: 4 },
  { id: 'ast-2', assetCode: 'CP-SUB-RBG04', name: 'Randburg Central 88kV Substation', assetType: 'Substation', departmentId: 'dept-cp', wardId: 'w-102', lat: -26.094, lng: 28.008, mapX: 39, mapY: 35, condition: 'Critical', failuresLast90Days: 6 },
  { id: 'ast-3', assetCode: 'JRA-TRF-JANSMUTS', name: 'Jan Smuts & Tyrwhitt Signal Controller', assetType: 'Traffic Controller', departmentId: 'dept-jra', wardId: 'w-117', lat: -26.146, lng: 28.041, mapX: 50, mapY: 44, condition: 'Degraded', failuresLast90Days: 3 },
  { id: 'ast-4', assetCode: 'JW-PMP-ALEX02', name: 'Jukskei Trunk Sewer Pump B', assetType: 'Sewer Pump', departmentId: 'dept-jw', wardId: 'w-73', lat: -26.105, lng: 28.101, mapX: 66, mapY: 37, condition: 'Critical', failuresLast90Days: 7 },
  { id: 'ast-5', assetCode: 'JRA-CLV-ORL09', name: 'Orlando West Stormwater Culvert', assetType: 'Stormwater Culvert', departmentId: 'dept-jra', wardId: 'w-43', lat: -26.237, lng: 27.909, mapX: 26, mapY: 66, condition: 'Nominal', failuresLast90Days: 1 },
];

const SLA_CONFIGS: SlaConfig[] = [
  { priority: 'Emergency', acknowledgementMinutes: 15, resolutionHours: 4, escalationThresholdPercent: 75, description: 'Immediate life-safety, live exposed cables, major flooding or critical asset failure.' },
  { priority: 'Critical', acknowledgementMinutes: 30, resolutionHours: 8, escalationThresholdPercent: 80, description: 'Raw sewage spills, arterial traffic light blackouts, hospital/school outages.' },
  { priority: 'High', acknowledgementMinutes: 120, resolutionHours: 24, escalationThresholdPercent: 80, description: 'Suburb water/power outages, burst mains, blocked stormwater drains.' },
  { priority: 'Medium', acknowledgementMinutes: 240, resolutionHours: 72, escalationThresholdPercent: 85, description: 'Potholes, non-functional streetlights, uncollected refuse cycles.' },
  { priority: 'Low', acknowledgementMinutes: 1440, resolutionHours: 168, escalationThresholdPercent: 90, description: 'Billing queries, parks maintenance, routine regulatory enquiries.' },
];

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();
const hoursAhead = (h: number) => new Date(Date.now() + h * 3600_000).toISOString();

function seedIncidents(): Incident[] {
  return [
    {
      id: 'inc-10041',
      referenceNumber: 'JHB-2026-10041',
      municipalReferenceNumber: 'COJ-JW-88412',
      municipalAccepted: true,
      categoryId: 'cat-water',
      categoryName: 'Water',
      subcategory: 'Burst pipe',
      title: 'Major 200mm main burst flooding Bram Fischer Drive',
      description: 'High-pressure clean water erupting from sidewalk valve chamber opposite Ferndale municipal clinic. Pressure dropping across surrounding streets.',
      channel: 'WhatsApp',
      language: 'en',
      priority: 'High',
      status: 'Work Order Created',
      isSensitive: false,
      isEmergency: false,
      isAnonymous: false,
      reporterName: 'Thabo Mokoena',
      reporterPhone: '+27825550114',
      regionId: 'reg-b',
      wardId: 'w-102',
      wardNumber: 102,
      streetAddress: '312 Bram Fischer Drive, Ferndale',
      suburb: 'Ferndale',
      lat: -26.0912,
      lng: 28.0042,
      mapX: 37,
      mapY: 34,
      departmentId: 'dept-jw',
      departmentName: 'Johannesburg Water',
      assetId: 'ast-1',
      slaAckTargetAt: hoursAgo(12),
      slaResolutionTargetAt: hoursAhead(10),
      acknowledgedAt: hoursAgo(13.5),
      isOverdue: false,
      escalationTier: 1,
      createdAt: hoursAgo(14),
      updatedAt: hoursAgo(3),
      history: [
        { id: 'h-1', status: 'Submitted', timestamp: hoursAgo(14), actor: 'Thabo Mokoena', actorRole: 'Resident (WhatsApp)', notes: 'Submitted via WhatsApp Business gateway with GPS pin.' },
        { id: 'h-2', status: 'Acknowledged', timestamp: hoursAgo(13.5), actor: 'Automated Gateway', actorRole: 'System', notes: 'Auto-acknowledged and validated against duplicate radius.' },
        { id: 'h-3', status: 'Allocated', timestamp: hoursAgo(13.4), actor: 'Rules Engine', actorRole: 'System', notes: 'Routed to Johannesburg Water (Ferndale Depot).' },
        { id: 'h-4', status: 'Municipal Ref Captured', timestamp: hoursAgo(11), actor: 'N. Sithole', actorRole: 'JW Dispatch', notes: 'Accepted into JW SAP PM as COJ-JW-88412.' },
        { id: 'h-5', status: 'Work Order Created', timestamp: hoursAgo(3), actor: 'S. Mkhize', actorRole: 'JW Supervisor', notes: 'Valve isolation crew and TLB dispatched to site.' },
      ],
    },
    {
      id: 'inc-10042',
      referenceNumber: 'JHB-2026-10042',
      municipalReferenceNumber: 'COJ-CP-44901',
      municipalAccepted: true,
      categoryId: 'cat-elec',
      categoryName: 'Electricity',
      subcategory: 'Power outage',
      title: 'Feeder trip affecting Rosebank South & Parkhurst blocks',
      description: 'Complete outage along 4th Avenue and Tyrwhitt corridor following substation loud bang at 03:20.',
      channel: 'Mobile PWA',
      language: 'en',
      priority: 'Critical',
      status: 'Escalated',
      isSensitive: false,
      isEmergency: false,
      isAnonymous: false,
      reporterName: 'Claire van Wyk',
      reporterPhone: '+27835550192',
      regionId: 'reg-b',
      wardId: 'w-117',
      wardNumber: 117,
      streetAddress: '44 4th Avenue, Parkhurst',
      suburb: 'Parkhurst',
      lat: -26.1432,
      lng: 28.0184,
      mapX: 48,
      mapY: 43,
      departmentId: 'dept-cp',
      departmentName: 'City Power Johannesburg',
      assetId: 'ast-2',
      slaAckTargetAt: hoursAgo(11),
      slaResolutionTargetAt: hoursAgo(3),
      acknowledgedAt: hoursAgo(11.3),
      isOverdue: true,
      escalationTier: 3,
      createdAt: hoursAgo(11.5),
      updatedAt: hoursAgo(1),
      history: [
        { id: 'h-21', status: 'Submitted', timestamp: hoursAgo(11.5), actor: 'Claire van Wyk', actorRole: 'Resident (PWA)', notes: 'Logged with offline queue sync.' },
        { id: 'h-22', status: 'Municipal Ref Captured', timestamp: hoursAgo(10.5), actor: 'City Power Ops', actorRole: 'Department Official', notes: 'Linked to feeder outage COJ-CP-44901.' },
        { id: 'h-23', status: 'Escalated', timestamp: hoursAgo(1), actor: 'SLA Engine', actorRole: 'System', notes: 'SLA 8h resolution breached; escalated to Tier 3 Regional Manager & Ward 117 Councillor notified.' },
      ],
    },
    {
      id: 'inc-10043',
      referenceNumber: 'JHB-2026-10043',
      municipalReferenceNumber: 'COJ-JW-88390',
      municipalAccepted: true,
      categoryId: 'cat-sewer',
      categoryName: 'Sewerage',
      subcategory: 'Sewage spill',
      title: 'Overflowing sewer manhole near Jukskei crossing',
      description: 'Raw sewage discharging into stormwater channel on London Road near Alexandra taxi rank.',
      channel: 'USSD',
      language: 'zu',
      priority: 'Critical',
      status: 'Escalated',
      isSensitive: false,
      isEmergency: false,
      isAnonymous: false,
      reporterName: 'Sipho Ndlovu',
      reporterPhone: '+27725550148',
      regionId: 'reg-e',
      wardId: 'w-73',
      wardNumber: 73,
      streetAddress: '18 London Road, Alexandra',
      suburb: 'Alexandra',
      lat: -26.1055,
      lng: 28.0972,
      mapX: 65,
      mapY: 37,
      departmentId: 'dept-jw',
      departmentName: 'Johannesburg Water',
      assetId: 'ast-4',
      slaAckTargetAt: hoursAgo(19),
      slaResolutionTargetAt: hoursAgo(11),
      acknowledgedAt: hoursAgo(19.2),
      isOverdue: true,
      escalationTier: 4,
      createdAt: hoursAgo(19.5),
      updatedAt: hoursAgo(2),
      history: [
        { id: 'h-31', status: 'Submitted', timestamp: hoursAgo(19.5), actor: 'Sipho Ndlovu', actorRole: 'Resident (USSD *134*5694#)', notes: 'Submitted in isiZulu via USSD menu.' },
        { id: 'h-32', status: 'Allocated', timestamp: hoursAgo(19.3), actor: 'Rules Engine', actorRole: 'System', notes: 'Auto-routed to Johannesburg Water Sewer Networks.' },
        { id: 'h-33', status: 'Escalated', timestamp: hoursAgo(2), actor: 'SLA Engine', actorRole: 'System', notes: 'Overdue >11h; Tier 4 escalation to Ward 73 Councillor & JW GM.' },
      ],
    },
    {
      id: 'inc-10044',
      referenceNumber: 'JHB-2026-10044',
      municipalReferenceNumber: 'COJ-JRA-19204',
      municipalAccepted: true,
      categoryId: 'cat-traffic',
      categoryName: 'Traffic management',
      subcategory: 'Damaged traffic light',
      title: 'All-way signal blackout at Jan Smuts & Tyrwhitt Ave',
      description: 'Traffic light controller cabinet door forced open; signals completely dark during peak traffic.',
      channel: 'Web',
      language: 'en',
      priority: 'High',
      status: 'Investigating',
      isSensitive: false,
      isEmergency: false,
      isAnonymous: false,
      reporterName: 'Nadia Pillay',
      reporterPhone: '+27845550201',
      regionId: 'reg-b',
      wardId: 'w-117',
      wardNumber: 117,
      streetAddress: 'Cnr Jan Smuts Ave & Tyrwhitt Ave, Rosebank',
      suburb: 'Rosebank',
      lat: -26.1462,
      lng: 28.0411,
      mapX: 50,
      mapY: 45,
      departmentId: 'dept-jra',
      departmentName: 'Johannesburg Roads Agency',
      assetId: 'ast-3',
      slaAckTargetAt: hoursAgo(4),
      slaResolutionTargetAt: hoursAhead(18),
      acknowledgedAt: hoursAgo(5.5),
      isOverdue: false,
      escalationTier: 1,
      createdAt: hoursAgo(6),
      updatedAt: hoursAgo(2.5),
      history: [
        { id: 'h-41', status: 'Submitted', timestamp: hoursAgo(6), actor: 'Nadia Pillay', actorRole: 'Resident (Web)', notes: 'Submitted with intersection coordinates.' },
        { id: 'h-42', status: 'Investigating', timestamp: hoursAgo(2.5), actor: 'JRA Signal Ops', actorRole: 'Department Official', notes: 'Technician inspecting UPS battery cabinet.' },
      ],
    },
    {
      id: 'inc-10045',
      referenceNumber: 'JHB-2026-10045',
      municipalReferenceNumber: 'COJ-PKP-33102',
      municipalAccepted: true,
      categoryId: 'cat-waste',
      categoryName: 'Waste management',
      subcategory: 'Illegal dumping',
      title: 'Builder rubble and domestic refuse dumped on Vilakazi lane',
      description: 'Repeated overnight dumping blocking pedestrian walkway near corner of Kumalo Street.',
      channel: 'SMS',
      language: 'st',
      priority: 'Medium',
      status: 'Work Completed',
      isSensitive: false,
      isEmergency: false,
      isAnonymous: false,
      reporterName: 'Bongani Zwane',
      reporterPhone: '+27765550339',
      regionId: 'reg-d',
      wardId: 'w-43',
      wardNumber: 43,
      streetAddress: '7124 Vilakazi Street, Orlando West',
      suburb: 'Orlando West',
      lat: -26.2382,
      lng: 27.9082,
      mapX: 25,
      mapY: 67,
      departmentId: 'dept-pikitup',
      departmentName: 'Pikitup Johannesburg',
      slaAckTargetAt: hoursAgo(30),
      slaResolutionTargetAt: hoursAhead(38),
      acknowledgedAt: hoursAgo(32),
      isOverdue: false,
      escalationTier: 0,
      createdAt: hoursAgo(34),
      updatedAt: hoursAgo(4),
      history: [
        { id: 'h-51', status: 'Submitted', timestamp: hoursAgo(34), actor: 'Bongani Zwane', actorRole: 'Resident (SMS)', notes: 'Captured via SMS keyword WASTE.' },
        { id: 'h-52', status: 'Work Completed', timestamp: hoursAgo(4), actor: 'Pikitup Orlando Depot', actorRole: 'Department Official', notes: 'Site cleared by Pikitup skip loader; awaiting resident verification.' },
      ],
    },
    {
      id: 'inc-10046',
      referenceNumber: 'JHB-2026-10046',
      municipalReferenceNumber: 'COJ-JRA-19178',
      municipalAccepted: true,
      categoryId: 'cat-roads',
      categoryName: 'Roads',
      subcategory: 'Pothole',
      title: 'Deep carriageway pothole cluster on Bertha Street',
      description: 'Three deep asphalt craters outside bus stop lane causing vehicles to swerve onto oncoming lane.',
      channel: 'Call Centre',
      language: 'en',
      priority: 'Medium',
      status: 'Closed',
      isSensitive: false,
      isEmergency: false,
      isAnonymous: false,
      reporterName: 'Lerato Molefe',
      reporterPhone: '+27815550844',
      regionId: 'reg-f',
      wardId: 'w-60',
      wardNumber: 60,
      streetAddress: '28 Bertha Street, Braamfontein',
      suburb: 'Braamfontein',
      lat: -26.1924,
      lng: 28.0338,
      mapX: 51,
      mapY: 54,
      departmentId: 'dept-jra',
      departmentName: 'Johannesburg Roads Agency',
      slaAckTargetAt: hoursAgo(68),
      slaResolutionTargetAt: hoursAgo(2),
      acknowledgedAt: hoursAgo(70),
      resolvedAt: hoursAgo(8),
      isOverdue: false,
      escalationTier: 0,
      createdAt: hoursAgo(72),
      updatedAt: hoursAgo(6),
      history: [
        { id: 'h-61', status: 'Submitted', timestamp: hoursAgo(72), actor: 'Agent T. Mthembu', actorRole: 'Call Centre Agent', notes: 'Assisted capture for resident.' },
        { id: 'h-62', status: 'Work Completed', timestamp: hoursAgo(10), actor: 'JRA Region F Depot', actorRole: 'Department Official', notes: 'Hot-mix asphalt reinstatement completed.' },
        { id: 'h-63', status: 'Closed', timestamp: hoursAgo(6), actor: 'Lerato Molefe', actorRole: 'Resident', notes: 'Resident verified repair quality (5/5).' },
      ],
      feedback: {
        rating: 5,
        resolvedSatisfactorily: true,
        comment: 'Repaired neatly within 3 days and barricades cleared promptly.',
        submittedAt: hoursAgo(6),
      },
    },
    {
      id: 'inc-10047',
      referenceNumber: 'JHB-2026-10047',
      municipalAccepted: false,
      categoryId: 'cat-crime',
      categoryName: 'Crime and public safety',
      subcategory: 'Vandalism of municipal assets',
      title: 'Sensitive report: suspected cable tampering near substation perimeter',
      description: 'Anonymous report of unauthorised access to perimeter fence near municipal transformer yard. Exact reporter details and coordinates masked for safety.',
      channel: 'Web',
      language: 'en',
      priority: 'Critical',
      status: 'Allocated',
      isSensitive: true,
      isEmergency: false,
      isAnonymous: true,
      regionId: 'reg-f',
      wardId: 'w-60',
      wardNumber: 60,
      streetAddress: 'Protected Location (Ward 60 Precinct)',
      suburb: 'Newtown',
      lat: -26.202,
      lng: 28.031,
      mapX: 52,
      mapY: 57,
      departmentId: 'dept-jmpd',
      departmentName: 'Johannesburg Metropolitan Police Department',
      slaAckTargetAt: hoursAhead(0.2),
      slaResolutionTargetAt: hoursAhead(7.5),
      isOverdue: false,
      escalationTier: 1,
      createdAt: hoursAgo(0.4),
      updatedAt: hoursAgo(0.3),
      history: [
        { id: 'h-71', status: 'Submitted', timestamp: hoursAgo(0.4), actor: 'Anonymous Reporter', actorRole: 'Guest / Anonymous', notes: 'Submitted under sensitive safety workflow; PII omitted.' },
        { id: 'h-72', status: 'Allocated', timestamp: hoursAgo(0.3), actor: 'Safety Routing Rules', actorRole: 'System', notes: 'Restricted access queue assigned to JMPD Tactical & City Power Security.' },
      ],
    },
    {
      id: 'inc-10048',
      referenceNumber: 'JHB-2026-10048',
      municipalReferenceNumber: 'COJ-REV-90211',
      municipalAccepted: true,
      categoryId: 'cat-water-bill',
      categoryName: 'Water billing',
      subcategory: 'Estimated reading',
      title: 'Consecutive 4-month estimated water tariff spike',
      description: 'Account billed on estimated consumption despite accessible smart meter outside boundary wall.',
      channel: 'Web',
      language: 'af',
      priority: 'Low',
      status: 'Assigned',
      isSensitive: false,
      isEmergency: false,
      isAnonymous: false,
      reporterName: 'Pieter Joubert',
      reporterPhone: '+27825550911',
      reporterEmail: 'p.joubert@example.co.za',
      regionId: 'reg-c',
      wardId: 'w-84',
      wardNumber: 84,
      streetAddress: '19 Ontdekkers Service Rd, Florida',
      suburb: 'Florida',
      lat: -26.165,
      lng: 27.878,
      mapX: 19,
      mapY: 48,
      departmentId: 'dept-rev',
      departmentName: 'Municipal Revenue & Customer Services',
      slaAckTargetAt: hoursAgo(12),
      slaResolutionTargetAt: hoursAhead(120),
      acknowledgedAt: hoursAgo(20),
      isOverdue: false,
      escalationTier: 0,
      createdAt: hoursAgo(36),
      updatedAt: hoursAgo(14),
      history: [
        { id: 'h-81', status: 'Submitted', timestamp: hoursAgo(36), actor: 'Pieter Joubert', actorRole: 'Resident (Web)', notes: 'Submitted with meter photo attachment.' },
        { id: 'h-82', status: 'Assigned', timestamp: hoursAgo(14), actor: 'Revenue Metering Desk', actorRole: 'Department Official', notes: 'Assigned to Region C meter verification officer.' },
      ],
    },
    {
      id: 'inc-10049',
      referenceNumber: 'JHB-2026-10049',
      municipalAccepted: true,
      municipalReferenceNumber: 'COJ-CP-44880',
      categoryId: 'cat-streetlights',
      categoryName: 'Street lighting',
      subcategory: 'Non-functional streetlight',
      title: 'Twelve consecutive streetlights out along William Nicol',
      description: 'Dark stretch between Republic Rd and Dover St creating pedestrian safety risk at night.',
      channel: 'WhatsApp',
      language: 'en',
      priority: 'Medium',
      status: 'Corrective Action',
      isSensitive: false,
      isEmergency: false,
      isAnonymous: false,
      reporterName: 'Ayanda Khumalo',
      reporterPhone: '+27835550455',
      regionId: 'reg-b',
      wardId: 'w-102',
      wardNumber: 102,
      streetAddress: 'William Nicol Dr & Dover St, Ferndale',
      suburb: 'Ferndale',
      lat: -26.088,
      lng: 28.015,
      mapX: 41,
      mapY: 36,
      departmentId: 'dept-cp',
      departmentName: 'City Power Johannesburg',
      slaAckTargetAt: hoursAgo(18),
      slaResolutionTargetAt: hoursAhead(44),
      acknowledgedAt: hoursAgo(20),
      isOverdue: false,
      escalationTier: 0,
      createdAt: hoursAgo(24),
      updatedAt: hoursAgo(5),
      history: [
        { id: 'h-91', status: 'Submitted', timestamp: hoursAgo(24), actor: 'Ayanda Khumalo', actorRole: 'Resident (WhatsApp)', notes: 'Reported via WhatsApp.' },
        { id: 'h-92', status: 'Corrective Action', timestamp: hoursAgo(5), actor: 'City Power Streetlights', actorRole: 'Department Official', notes: 'Contactor relay replaced; night test scheduled.' },
      ],
    },
    {
      id: 'inc-10050',
      referenceNumber: 'JHB-2026-10050',
      municipalAccepted: false,
      categoryId: 'cat-stormwater',
      categoryName: 'Stormwater',
      subcategory: 'Blocked drain',
      title: 'Silted kerb inlets causing pooling at Diepsloot Ext 2',
      description: 'Heavy silt and plastic blocking three stormwater catchpits at primary school crossing.',
      channel: 'USSD',
      language: 'ts',
      priority: 'High',
      status: 'Acknowledged',
      isSensitive: false,
      isEmergency: false,
      isAnonymous: false,
      reporterName: 'Grace Chauke',
      reporterPhone: '+27715550788',
      regionId: 'reg-a',
      wardId: 'w-95',
      wardNumber: 95,
      streetAddress: 'Ingonyama Street, Diepsloot Ext 2',
      suburb: 'Diepsloot Ext 2',
      lat: -25.936,
      lng: 28.014,
      mapX: 42,
      mapY: 13,
      departmentId: 'dept-jra',
      departmentName: 'Johannesburg Roads Agency',
      slaAckTargetAt: hoursAgo(3),
      slaResolutionTargetAt: hoursAhead(19),
      acknowledgedAt: hoursAgo(4.5),
      isOverdue: false,
      escalationTier: 0,
      createdAt: hoursAgo(5),
      updatedAt: hoursAgo(4.5),
      history: [
        { id: 'h-101', status: 'Submitted', timestamp: hoursAgo(5), actor: 'Grace Chauke', actorRole: 'Resident (USSD)', notes: 'Reported in Xitsonga via USSD.' },
        { id: 'h-102', status: 'Acknowledged', timestamp: hoursAgo(4.5), actor: 'Automated Gateway', actorRole: 'System', notes: 'SMS acknowledgement sent with ref JHB-2026-10050.' },
      ],
    },
  ];
}

function createInitialDb(): BootstrapPayload {
  const incidents = seedIncidents();
  const workOrders: WorkOrder[] = [
    {
      id: 'wo-1',
      workOrderNumber: 'WO-JW-2026-412',
      incidentId: 'inc-10041',
      departmentId: 'dept-jw',
      assignedCrew: 'Ferndale Pipe Crew Bravo',
      status: 'On Site',
      createdAt: hoursAgo(3),
    },
    {
      id: 'wo-2',
      workOrderNumber: 'WO-PKP-2026-189',
      incidentId: 'inc-10045',
      departmentId: 'dept-pikitup',
      assignedCrew: 'Soweto Bulk Clearance Team 4',
      status: 'Completed',
      createdAt: hoursAgo(18),
      completedAt: hoursAgo(4),
      completionNotes: 'Cleared 3.2 tonnes illegal rubble and swept pavement.',
    },
  ];

  const escalations: EscalationRecord[] = [
    {
      id: 'esc-1',
      incidentId: 'inc-10042',
      incidentRef: 'JHB-2026-10042',
      escalationType: 'Operational',
      tier: 3,
      tierLabel: 'Tier 3 · Regional Manager & Ward Councillor',
      escalatedTo: 'S. van der Merwe (Region B) & Cllr. T. Timm',
      reason: 'Critical outage exceeded 8-hour municipal resolution target.',
      createdAt: hoursAgo(1),
      resolved: false,
    },
    {
      id: 'esc-2',
      incidentId: 'inc-10043',
      incidentRef: 'JHB-2026-10043',
      escalationType: 'Statutory',
      tier: 4,
      tierLabel: 'Tier 4 · Ward Councillor & Senior Management',
      escalatedTo: 'GM Operations (JW) & Cllr. M. Mabena',
      reason: 'Environmental & public health sewage discharge overdue >11 hours.',
      createdAt: hoursAgo(2),
      resolved: false,
    },
  ];

  const notifications: NotificationRecord[] = [
    {
      id: 'not-1',
      incidentId: 'inc-10041',
      incidentRef: 'JHB-2026-10041',
      channel: 'WhatsApp',
      recipient: '+27825550114',
      message: 'Gauteng SDRP: Joburg Water crew dispatched (Ref COJ-JW-88412 / JHB-2026-10041).',
      sentAt: hoursAgo(3),
      status: 'Simulated',
    },
    {
      id: 'not-2',
      incidentId: 'inc-10042',
      incidentRef: 'JHB-2026-10042',
      channel: 'SMS',
      recipient: '+27835550192',
      message: 'Gauteng SDRP Escalation: JHB-2026-10042 has been escalated to City Power Regional Management.',
      sentAt: hoursAgo(1),
      status: 'Simulated',
    },
  ];

  const interruptions: ServiceInterruption[] = [
    {
      id: 'int-1',
      title: 'Hursthill Reservoir No. 2 Valve Replacement',
      departmentName: 'Johannesburg Water',
      affectedWards: [102, 117],
      severity: 'Planned Maintenance',
      startTime: hoursAgo(2),
      estimatedRestoration: hoursAhead(6),
      summary: 'Low pressure to intermittent supply in Ferndale, Blairgowrie and Parkhurst while isolation valves are replaced. Roaming water tankers stationed at Ferndale Clinic.',
    },
    {
      id: 'int-2',
      title: 'Randburg Central 88kV Feeder Cable Fault',
      departmentName: 'City Power Johannesburg',
      affectedWards: [102, 117],
      severity: 'Unplanned Outage',
      startTime: hoursAgo(11),
      estimatedRestoration: hoursAhead(3),
      summary: 'Protection team isolating underground cable fault between Randburg Substation and Parkhurst Distributor.',
    },
    {
      id: 'int-3',
      title: 'Stormwater Culvert Desilting — Soweto Arterial',
      departmentName: 'Johannesburg Roads Agency',
      affectedWards: [43, 34],
      severity: 'Planned Maintenance',
      startTime: hoursAhead(14),
      estimatedRestoration: hoursAhead(22),
      summary: 'Single-lane traffic accommodation between Klipspruit Valley Rd and Vilakazi St during vacuum desilting.',
    },
  ];

  const auditLogs: AuditLogRecord[] = [
    {
      id: 'aud-1',
      timestamp: hoursAgo(14),
      actor: 'System Gateway',
      role: 'Platform Service',
      action: 'INCIDENT_INGESTED',
      entityType: 'Incident',
      entityId: 'JHB-2026-10041',
      details: 'WhatsApp webhook verified, POPIA consent recorded, allocated to Johannesburg Water.',
    },
    {
      id: 'aud-2',
      timestamp: hoursAgo(0.3),
      actor: 'Safety Routing Engine',
      role: 'Platform Service',
      action: 'SENSITIVE_MASK_APPLIED',
      entityType: 'Incident',
      entityId: 'JHB-2026-10047',
      details: 'Coordinates masked for public views; restricted to JMPD and authorised security officials.',
    },
  ];

  const consents: ConsentRecord[] = [
    {
      id: 'con-1',
      subjectMasked: '+2782***0114',
      channel: 'WhatsApp',
      purpose: 'Service delivery incident tracking & status notifications',
      popiaBasis: 'Section 11(1)(a) Express Consent & Section 11(1)(e) Public Law Duty',
      consentedAt: hoursAgo(14),
      retentionDays: 1095,
    },
    {
      id: 'con-2',
      subjectMasked: 'Anonymous Guest',
      channel: 'Web',
      purpose: 'Anonymous public safety hazard referral (zero PII collected)',
      popiaBasis: 'Data Minimisation — Non-personal operational record',
      consentedAt: hoursAgo(0.4),
      retentionDays: 365,
    },
  ];

  const surveys: SurveyResponse[] = [
    {
      id: 'srv-1',
      respondentName: 'Nomsa Khumalo',
      identityType: 'SA ID',
      identityNumberMasked: '8503******084',
      residentialAddress: '18 Republic Rd, Ferndale, Randburg',
      wardId: 'w-102',
      wardNumber: 102,
      selectedIssues: ['Water', 'Electricity', 'Street lighting'],
      issuesDescription: 'Frequent overnight low water pressure and dark street corners along Republic Road.',
      serviceImprovementSuggestion: 'Send SMS water tanker schedules 2 hours before planned shutdowns and fix faulty streetlight relays.',
      preferredServiceChannel: 'WhatsApp',
      satisfactionScore: 3,
      submittedAt: hoursAgo(18),
    },
    {
      id: 'srv-2',
      respondentName: 'David Mokoena',
      identityType: 'SA ID',
      identityNumberMasked: '7911******081',
      residentialAddress: '412 Vilakazi St, Orlando West, Soweto',
      wardId: 'w-43',
      wardNumber: 43,
      selectedIssues: ['Stormwater', 'Waste management', 'Roads'],
      issuesDescription: 'Blocked stormwater drains near clinic and delayed refuse collection on Fridays.',
      serviceImprovementSuggestion: 'Publish weekly ward collection calendars via zero-data USSD and WhatsApp.',
      preferredServiceChannel: 'USSD',
      satisfactionScore: 4,
      submittedAt: hoursAgo(9),
    },
    {
      id: 'srv-3',
      respondentName: 'Jean-Luc Kabila',
      identityType: 'Passport',
      identityNumberMasked: 'P94***218',
      residentialAddress: '72 Juta St, Braamfontein, Johannesburg',
      wardId: 'w-60',
      wardNumber: 60,
      selectedIssues: ['Traffic management', 'Sewerage'],
      issuesDescription: 'Intermittent traffic signal outages on Bertha & Juta during peak hours.',
      serviceImprovementSuggestion: 'Deploy battery backup monitoring on arterial intersections and provide live outage maps.',
      preferredServiceChannel: 'Web',
      satisfactionScore: 3,
      submittedAt: hoursAgo(4),
    },
  ];

  const panicAlerts: PanicAlert[] = [
    {
      id: 'sos-1001',
      alertRef: 'SOS-2026-1001',
      linkedIncidentRef: 'JHB-2026-10047',
      alertType: 'Crime Emergency',
      responders: ['SAPS', 'Metro Police'],
      reporterFirstName: 'Confidential',
      reporterSurname: 'Resident',
      reporterPhone: '+2782***0188',
      reporterAddress: 'Protected Precinct (Ward 60)',
      wardId: 'w-60',
      wardNumber: 60,
      streetAddress: 'Protected Precinct (Ward 60)',
      lat: -26.2041,
      lng: 28.0473,
      notes: 'Armed cable tampering near substation — SAPS & JMPD tactical unit notified.',
      status: 'Acknowledged',
      createdAt: hoursAgo(0.4),
      updatedAt: hoursAgo(0.25),
    },
  ];

  return {
    municipalities: MUNICIPALITIES,
    categories: CATEGORIES,
    departments: DEPARTMENTS,
    regions: REGIONS,
    wards: WARDS,
    assets: ASSETS,
    incidents,
    workOrders,
    slaConfigs: SLA_CONFIGS,
    escalations,
    notifications,
    interruptions,
    auditLogs,
    consents,
    surveys,
    panicAlerts,
  };
}

let cachedDb: BootstrapPayload | null = null;

export function getDb(): BootstrapPayload {
  if (cachedDb) return cachedDb;
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      cachedDb = JSON.parse(raw) as BootstrapPayload;
      let dirty = false;
      if (!cachedDb.municipalities || cachedDb.municipalities.length < MUNICIPALITIES.length) {
        cachedDb.municipalities = MUNICIPALITIES;
        dirty = true;
      }
      if (!cachedDb.regions || cachedDb.regions.length < REGIONS.length) {
        cachedDb.regions = REGIONS;
        dirty = true;
      }
      if (!cachedDb.wards || cachedDb.wards.length < WARDS.length) {
        cachedDb.wards = WARDS;
        dirty = true;
      }
      if (!cachedDb.surveys) {
        cachedDb.surveys = createInitialDb().surveys;
        dirty = true;
      }
      if (!cachedDb.panicAlerts) {
        cachedDb.panicAlerts = createInitialDb().panicAlerts;
        dirty = true;
      }
      for (const dept of DEPARTMENTS) {
        if (!cachedDb.departments.some((d) => d.id === dept.id)) {
          cachedDb.departments.push(dept);
          dirty = true;
        }
      }
      for (const cat of CATEGORIES) {
        if (!cachedDb.categories.some((c) => c.id === cat.id)) {
          cachedDb.categories.push(cat);
          dirty = true;
        }
      }
      if (dirty) saveDb(cachedDb);
      return cachedDb;
    }
  } catch {
    // Fall back to fresh seed if JSON corrupt
  }
  cachedDb = createInitialDb();
  saveDb(cachedDb);
  return cachedDb;
}

export function saveDb(db: BootstrapPayload): void {
  cachedDb = db;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
}
