import assert from 'node:assert/strict';
import test from 'node:test';
import { getDb } from '../server/data.ts';
import {
  allocateDepartment,
  createIncidentRecord,
  createPanicAlertRecord,
  createSurveyRecord,
  evaluateSlaSweep,
  maskIdentityNumber,
  processSmsInbound,
  processUssdInput,
  validateCellNumber,
  validateIdentityNumber,
} from '../server/engines.ts';

test('Departmental allocation routes Water and GBV incidents to dedicated units', () => {
  const db = getDb();
  const waterCat = db.categories.find((c) => c.id === 'cat-water');
  assert.ok(waterCat, 'Water category should exist');
  assert.equal(allocateDepartment(db, waterCat, false).departmentId, 'dept-jw');

  const gbvCat = db.categories.find((c) => c.id === 'cat-gbv');
  assert.ok(gbvCat, 'GBV category should exist');
  assert.equal(gbvCat.isSensitive, true);
  assert.equal(allocateDepartment(db, gbvCat, true).departmentId, 'dept-gbv');
});

test('USSD menu output strictly adheres to 182-character GSM-7 limit', () => {
  const sessionId = `test-ussd-${Date.now()}`;
  const start = processUssdInput(sessionId, '', true);
  assert.ok(start.screenText.length <= 182, `Start screen exceeded 182 chars: ${start.screenText.length}`);
  const catMenu = processUssdInput(sessionId, '1', false);
  assert.ok(catMenu.screenText.length <= 182, `Category menu exceeded 182 chars: ${catMenu.screenText.length}`);
});

test('SMS keyword parser handles STATUS enquiry and invalid keyword help', () => {
  const statusRes = processSmsInbound('+27820001111', 'STATUS JHB-2026-10041');
  assert.equal(statusRes.action, 'STATUS');
  assert.ok(statusRes.replySms.includes('JHB-2026-10041'));

  const helpRes = processSmsInbound('+27820001111', 'UNKNOWN');
  assert.equal(helpRes.action, 'HELP');
});

test('Identity and SA cellphone validators accept valid inputs and mask POPIA PII', () => {
  assert.equal(validateIdentityNumber('SA ID', '9001015009087'), null);
  assert.notEqual(validateIdentityNumber('SA ID', '12345'), null);
  assert.equal(validateIdentityNumber('Passport', 'A01234567'), null);
  assert.notEqual(validateIdentityNumber('Passport', 'AB'), null);

  assert.equal(validateCellNumber('082 555 0199'), null);
  assert.equal(validateCellNumber('+27825550199'), null);
  assert.notEqual(validateCellNumber('1234'), null);

  const maskedId = maskIdentityNumber('9001015009087');
  assert.ok(maskedId.startsWith('9001'));
  assert.ok(maskedId.endsWith('087'));
  assert.ok(maskedId.includes('*'));
});

test('Incident creation records name, surname, cell, masked identity, address, and SLA sweep runs cleanly', () => {
  const created = createIncidentRecord({
    categoryId: 'cat-roads',
    subcategory: 'Pothole',
    description: 'Automated test pothole report on Empire Road',
    channel: 'Web',
    wardId: 'w-60',
    streetAddress: '10 Empire Road, Braamfontein',
    identityType: 'SA ID',
    identityNumber: '9001015009087',
    reporterAddress: '22 Jan Smuts Ave, Braamfontein',
    reporterFirstName: 'Thabo',
    reporterSurname: 'Mokoena',
    reporterPhone: '0825550199',
  });
  assert.ok(created.incident.referenceNumber.startsWith('JHB-2026-'));
  assert.equal(created.incident.reporterFirstName, 'Thabo');
  assert.equal(created.incident.reporterSurname, 'Mokoena');
  assert.equal(created.incident.reporterName, 'Thabo Mokoena');
  assert.equal(created.incident.reporterPhone, '0825550199');
  assert.equal(created.incident.reporterAddress, '22 Jan Smuts Ave, Braamfontein');
  assert.ok(created.incident.identityNumberMasked?.includes('*'));
  const sweep = evaluateSlaSweep();
  assert.ok(sweep.checked > 0);
});

test('Panic alert dispatches to SAPS, Metro Police, and Private Security with confidential GBV/Crime incident', () => {
  const res = createPanicAlertRecord({
    alertType: 'GBV Emergency',
    responders: ['SAPS', 'Metro Police', 'Private Security'],
    reporterFirstName: 'Lerato',
    reporterSurname: 'Ndlovu',
    reporterPhone: '0835550144',
    reporterAddress: '12 Kotze St, Hillbrow',
    wardId: 'w-60',
    notes: 'Urgent GBV distress panic trigger',
  });
  assert.ok(res.alert.alertRef.startsWith('SOS-2026-'));
  assert.equal(res.alert.alertType, 'GBV Emergency');
  assert.deepEqual(res.alert.responders, ['SAPS', 'Metro Police', 'Private Security']);
  assert.equal(res.dispatchReceipts.length, 3);
  assert.equal(res.incident.isSensitive, true);
  assert.equal(res.incident.priority, 'Emergency');
});

test('Citizen survey submission stores issue priority and service improvement recommendation', () => {
  const survey = createSurveyRecord({
    respondentName: 'Thabo',
    respondentSurname: 'M.',
    respondentCellNumber: '0825550123',
    identityType: 'Passport',
    identityNumber: 'A12345678',
    residentialAddress: '15 Commissioner St, Marshalltown',
    wardId: 'w-60',
    wardNumber: 60,
    selectedIssues: ['Water', 'Roads'],
    issuesDescription: 'Recurring low pressure and pothole damage along Commissioner Street.',
    serviceImprovementSuggestion: 'Deploy mobile water tankers before scheduled valve maintenance.',
    preferredServiceChannel: 'WhatsApp',
    satisfactionScore: 3,
  });
  assert.equal(survey.wardNumber, 60);
  assert.equal(survey.identityType, 'Passport');
  assert.ok(survey.identityNumberMasked.includes('*'));
  assert.deepEqual(survey.selectedIssues, ['Water', 'Roads']);
});

test('All 9 Gauteng municipalities and 529 wards support service delivery, crime, GBV, and panic reporting', () => {
  const db = getDb();
  assert.equal(db.municipalities?.length, 9);
  assert.equal(db.wards.length, 529);

  const tshwaneIncident = createIncidentRecord({
    categoryId: 'cat-water',
    subcategory: 'Water outage',
    description: 'Low pressure across Mamelodi East reservoir zone',
    channel: 'Web',
    wardId: 'tsh-w-45',
    streetAddress: '140 Tsamaya Rd, Mamelodi',
    identityType: 'SA ID',
    identityNumber: '9102025009081',
    reporterAddress: '140 Tsamaya Rd, Mamelodi',
    reporterFirstName: 'Kagiso',
    reporterSurname: 'Mahlangu',
    reporterPhone: '0825550177',
  });
  assert.equal(tshwaneIncident.incident.municipalityId, 'muni-tshwane');
  assert.equal(tshwaneIncident.incident.municipalityName, 'City of Tshwane');
  assert.equal(tshwaneIncident.incident.wardNumber, 45);

  const ekuGbv = createIncidentRecord({
    categoryId: 'cat-gbv',
    subcategory: 'Emergency shelter & social support referral',
    description: 'Urgent GBV safety referral from Katlehong Ward 50',
    channel: 'Mobile PWA',
    isEmergency: true,
    isAnonymous: true,
    wardId: 'eku-w-50',
    streetAddress: 'Private Location',
    identityType: 'SA ID',
    identityNumber: '8805050009084',
    reporterAddress: 'Ward 50, Katlehong',
    reporterFirstName: 'Zanele',
    reporterSurname: 'Khumalo',
    reporterPhone: '0835550188',
  });
  assert.equal(ekuGbv.incident.municipalityName, 'City of Ekurhuleni');
  assert.equal(ekuGbv.incident.isSensitive, true);
  assert.equal(ekuGbv.incident.departmentId, 'dept-gbv');

  const sedibengPanic = createPanicAlertRecord({
    alertType: 'Crime Emergency',
    responders: ['SAPS', 'Private Security'],
    reporterFirstName: 'Sipho',
    reporterSurname: 'Mofokeng',
    reporterPhone: '0845550166',
    wardId: 'emf-w-10',
    streetAddress: 'Sebokeng Zone 10',
  });
  assert.equal(sedibengPanic.alert.municipalityName, 'Emfuleni Local Municipality');
  assert.equal(sedibengPanic.alert.wardNumber, 10);
});
