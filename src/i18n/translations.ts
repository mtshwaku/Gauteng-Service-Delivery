import type { SouthAfricanLanguage } from '../types/platform.ts';

export interface LanguageStrings {
  label: string;
  nativeName: string;
  heroHeadline: string;
  heroSubheadline: string;
  reportTitle: string;
  trackTitle: string;
  emergencyBanner: string;
  submitBtn: string;
  categoryLabel: string;
  subcategoryLabel: string;
  identityTypeLabel: string;
  identityNumberLabel: string;
  reporterFirstNameLabel: string;
  reporterSurnameLabel: string;
  reporterCellLabel: string;
  reporterAddressLabel: string;
  addressLabel: string;
  wardLabel: string;
  descriptionLabel: string;
  anonymousLabel: string;
  popiaNote: string;
  lowDataLabel: string;
  highContrastLabel: string;
  panicButtonLabel: string;
  gbvReportLabel: string;
}

export const LANGUAGE_LABELS: Record<SouthAfricanLanguage, LanguageStrings> = {
  en: {
    label: 'English',
    nativeName: 'English',
    heroHeadline: 'Report, track and improve municipal service delivery across Gauteng',
    heroSubheadline:
      'Gauteng Service Delivary Reporting Platform — unified civic intake across Web, offline-ready PWA, WhatsApp, USSD (*134*5694#), SMS, Call Centre, and Citizen Surveys.',
    reportTitle: 'Submit a Service Delivery Report',
    trackTitle: 'Track & Verify Existing Complaint',
    emergencyBanner:
      'Immediate life-threatening emergencies, active crimes, or GBV threats: use the SOS Panic Alert button below or call SAPS (10111), GBV Command Centre (0800 428 428 / *120*7867#), EMS (10177), or JMPD (011 375 5911).',
    submitBtn: 'Submit Report',
    categoryLabel: 'Service Category',
    subcategoryLabel: 'Incident Type',
    identityTypeLabel: 'Document Type (Required)',
    identityNumberLabel: 'SA ID (13 digits) or Passport Number',
    reporterFirstNameLabel: 'Reporter Name (Required)',
    reporterSurnameLabel: 'Reporter Surname (Required)',
    reporterCellLabel: 'Cell Number (Required)',
    reporterAddressLabel: 'Your Residential Address (Required)',
    addressLabel: 'Incident Street Address or Landmark (Required)',
    wardLabel: 'Johannesburg / Gauteng Ward',
    descriptionLabel: 'Describe the problem',
    anonymousLabel: 'Hide my name & contact from public feeds (responders verify privately)',
    popiaNote:
      'POPIA Notice: Your name, surname, cell number, SA ID/Passport, and residential address verify authentic reporting, are encrypted at rest, masked in public logs, and protected for GBV/crime reports.',
    lowDataLabel: 'Low-Data Mode',
    highContrastLabel: 'Large Text & High Contrast',
    panicButtonLabel: 'SOS Panic Alert (SAPS / Metro Police / Private Security)',
    gbvReportLabel: 'Report Gender-Based Violence (GBV)',
  },
  zu: {
    label: 'isiZulu',
    nativeName: 'isiZulu',
    heroHeadline: 'Bika, ulandelele futhi uthuthukise izidingo zomphakathi eGauteng',
    heroSubheadline:
      'Gauteng Service Delivary Reporting Platform — ngeWebhu, PWA, WhatsApp, USSD (*134*5694#), SMS, kanye neNhlolovo Yomphakathi.',
    reportTitle: 'Thumela Umbiko Wensizakalo',
    trackTitle: 'Landela Umbiko Wakho',
    emergencyBanner:
      'Izimo eziphuthumayo ezisongela impilo, ubugebengu noma i-GBV: sebenzisa inkinobho ye-SOS noma ushayele SAPS (10111), GBV (0800 428 428), noma EMS (10177).',
    submitBtn: 'Thumela Umbiko',
    categoryLabel: 'Uhlobo Lwensizakalo',
    subcategoryLabel: 'Inkinga Ngqo',
    identityTypeLabel: 'Uhlobo Lwekhadi (Kuyadingeka)',
    identityNumberLabel: 'Inombolo ye-ID noma ye-Passport',
    reporterFirstNameLabel: 'Igama Lomuntu Obikayo (Kuyadingeka)',
    reporterSurnameLabel: 'Isibongo (Kuyadingeka)',
    reporterCellLabel: 'Inombolo Yeselula (Kuyadingeka)',
    reporterAddressLabel: 'Ikheli Lakho Lasekhaya (Kuyadingeka)',
    addressLabel: 'Ikheli Lendawo Yezinkinga (Kuyadingeka)',
    wardLabel: 'Iwadi YaseGauteng',
    descriptionLabel: 'Chaza inkinga',
    anonymousLabel: 'Fihla igama lami emphakathini',
    popiaNote: 'Isaziso se-POPIA: Imininingwane yakho ivikelekile futhi ifihliwe emphakathini.',
    lowDataLabel: 'Idatha Ephansi',
    highContrastLabel: 'Amagama Amakhulu',
    panicButtonLabel: 'Inkinobho Ye-SOS (SAPS / Metro Police / Security)',
    gbvReportLabel: 'Bika Udlame Lobulili (GBV)',
  },
  st: {
    label: 'Sesotho',
    nativeName: 'Sesotho',
    heroHeadline: 'Tlaleha, latela le ho ntlafatsa litšebeletso tsa masepala Gauteng',
    heroSubheadline:
      'Gauteng Service Delivary Reporting Platform — ka Web, PWA, WhatsApp, USSD (*134*5694#), le SMS.',
    reportTitle: 'Romela Tlaleho ea Tšebeletso',
    trackTitle: 'Latela Tletlebo ea Hao',
    emergencyBanner:
      'Maemo a tšohanyetso, botlokotsebe kapa GBV: tobetsa konopo ea SOS kapa letsetsa SAPS (10111), GBV (0800 428 428), kapa EMS (10177).',
    submitBtn: 'Romela Tlaleho',
    categoryLabel: 'Mokhahlelo oa Tšebeletso',
    subcategoryLabel: 'Mofuta oa Bothata',
    identityTypeLabel: 'Tokomane ea Boitsebiso (E Hlokahala)',
    identityNumberLabel: 'Nomoro ea SA ID kapa Passport',
    reporterFirstNameLabel: 'Lebitso (Le Hlokahala)',
    reporterSurnameLabel: 'Fane (E Hlokahala)',
    reporterCellLabel: 'Nomoro ea Mohala (E Hlokahala)',
    reporterAddressLabel: 'Aterese ea Hao ea Bolulo (E Hlokahala)',
    addressLabel: 'Aterese ea Seterata sa Bothata (E Hlokahala)',
    wardLabel: 'Wate ea Gauteng',
    descriptionLabel: 'Hlalosa bothata',
    anonymousLabel: 'Pata lebitso la ka phatlalatsa',
    popiaNote: 'Tsebiso ea POPIA: Nomoro ea ID, mohala le aterese li sirelelitsoe.',
    lowDataLabel: 'Mokhoa oa Data e Nyane',
    highContrastLabel: 'Mongolo o Moholo',
    panicButtonLabel: 'Konopo ea SOS (SAPS / Metro Police / Security)',
    gbvReportLabel: 'Tlaleha Tlhekefetso ea Bong (GBV)',
  },
  af: {
    label: 'Afrikaans',
    nativeName: 'Afrikaans',
    heroHeadline: 'Meld, volg en verbeter munisipale dienslewering regoor Gauteng',
    heroSubheadline:
      'Gauteng Service Delivary Reporting Platform — via Web, vanlyn-gereed PWA, WhatsApp, USSD (*134*5694#), SMS en burgeropnames.',
    reportTitle: 'Dien ’n Diensleweringsverslag In',
    trackTitle: 'Volg en Verifieer Klagte',
    emergencyBanner:
      'Noodgevalle, misdaad of GBV-bedreigings: gebruik die SOS-paniekknoppie of skakel SAPD (10111), GBV-hulplyn (0800 428 428), of 112.',
    submitBtn: 'Dien Verslag In',
    categoryLabel: 'Dienskategorie',
    subcategoryLabel: 'Tipe Voorval',
    identityTypeLabel: 'Identiteitsdokument (Verpligtend)',
    identityNumberLabel: 'SA ID-nommer of Paspoortnommer',
    reporterFirstNameLabel: 'Naam (Verpligtend)',
    reporterSurnameLabel: 'Van (Verpligtend)',
    reporterCellLabel: 'Selfoonnommer (Verpligtend)',
    reporterAddressLabel: 'Jou Woonadres (Verpligtend)',
    addressLabel: 'Straatadres van Voorval (Verpligtend)',
    wardLabel: 'Gauteng Wyk',
    descriptionLabel: 'Beskryf die probleem',
    anonymousLabel: 'Versteek my naam in publieke verslae',
    popiaNote: 'POPIA-kennisgewing: Jou naam, selnommer, ID/paspoort en woonadres word geënkripteer en gemasker.',
    lowDataLabel: 'Lae-Data Modus',
    highContrastLabel: 'Groot Teks & Hoë Kontras',
    panicButtonLabel: 'SOS Paniekknoppie (SAPD / Metropolisie / Sekuriteit)',
    gbvReportLabel: 'Meld Geslagsgebaseerde Geweld (GBV)',
  },
  tn: {
    label: 'Setswana',
    nativeName: 'Setswana',
    heroHeadline: 'Bega, latedisa le go tokafatsa ditirelo tsa mmasepala mo Gauteng',
    heroSubheadline:
      'Gauteng Service Delivary Reporting Platform — ka Web, PWA, WhatsApp, USSD (*134*5694#) le SMS.',
    reportTitle: 'Romela Pego ya Tirelo',
    trackTitle: 'Latedisa Ngongorego ya Gago',
    emergencyBanner:
      'Maemo a tshoganyetso, bosenyi kgotsa GBV: tobetsa konopo ya SOS kgotsa leletsa SAPS (10111), GBV (0800 428 428), kgotsa 112.',
    submitBtn: 'Romela Pego',
    categoryLabel: 'Karolo ya Tirelo',
    subcategoryLabel: 'Mofuta wa Bothata',
    identityTypeLabel: 'Lokwalo lwa Boitshupo (Lo a Tlhokega)',
    identityNumberLabel: 'Nomoro ya SA ID kgotsa Passport',
    reporterFirstNameLabel: 'Leina (Lo a Tlhokega)',
    reporterSurnameLabel: 'Sefane (Se a Tlhokega)',
    reporterCellLabel: 'Nomoro ya Sellathekeng (E a Tlhokega)',
    reporterAddressLabel: 'Aterese ya Gago ya Legae (E a Tlhokega)',
    addressLabel: 'Aterese ya Mmila wa Bothata',
    wardLabel: 'Woto ya Gauteng',
    descriptionLabel: 'Tlhalosa bothata',
    anonymousLabel: 'Fitlha leina la me mo pepeneneng',
    popiaNote: 'Kitsiso ya POPIA: Dintlha tsa gago di sireleditswe.',
    lowDataLabel: 'Data e Nnye',
    highContrastLabel: 'Mokwalo o Mogolo',
    panicButtonLabel: 'Konopo ya SOS (SAPS / Metro Police / Security)',
    gbvReportLabel: 'Bega Dikgoka tsa Bong (GBV)',
  },
  ts: {
    label: 'Xitsonga',
    nativeName: 'Xitsonga',
    heroHeadline: 'Vika, landzelela no antswisa vukorhokeri bya masipala eGauteng',
    heroSubheadline: 'Gauteng Service Delivary Reporting Platform — hi Web, PWA, WhatsApp, USSD (*134*5694#) na SMS.',
    reportTitle: 'Rhumela Xiviko xa Vukorhokeri',
    trackTitle: 'Landzelela Xiviko xa Wena',
    emergencyBanner: 'Swiyimo swa xihatla, vugevenga kumbe GBV: tirhisa batheni ya SOS kumbe u fona SAPS (10111) kumbe GBV (0800 428 428).',
    submitBtn: 'Rhumela Xiviko',
    categoryLabel: 'Muxaka wa Vukorhokeri',
    subcategoryLabel: 'Xiphiqo',
    identityTypeLabel: 'Dokumente ya Vutitivisi (Yi Laveka)',
    identityNumberLabel: 'Nomboro ya SA ID kumbe Passport',
    reporterFirstNameLabel: 'Vito (Ra Laveka)',
    reporterSurnameLabel: 'Xivongo (Xa Laveka)',
    reporterCellLabel: 'Nomboro ya Selula (Ya Laveka)',
    reporterAddressLabel: 'Adirese ya Wena ya le Kaya (Yi Laveka)',
    addressLabel: 'Adirese ya Xitarata xa Xiphiqo',
    wardLabel: 'Wadi ya Gauteng',
    descriptionLabel: 'Hlamusela xiphiqo',
    anonymousLabel: 'Tumbeta vito ra mina',
    popiaNote: 'Xitiviso xa POPIA: Vuxokoxoko bya wena byi sirheleriwile.',
    lowDataLabel: 'Data ya Le Hansi',
    highContrastLabel: 'Matsalwa Lamakulu',
    panicButtonLabel: 'Batheni ya SOS (SAPS / Metro Police / Security)',
    gbvReportLabel: 'Vika Madzolonga ya Rimbewu (GBV)',
  },
  nso: {
    label: 'Sepedi',
    nativeName: 'Sepedi',
    heroHeadline: 'Bega, latela le go kaonafatša ditirelo tša mmasepala mo Gauteng',
    heroSubheadline: 'Gauteng Service Delivary Reporting Platform — ka Web, PWA, WhatsApp, USSD (*134*5694#) le SMS.',
    reportTitle: 'Romela Pego ya Tirelo',
    trackTitle: 'Latela Ngongorego ya Gago',
    emergencyBanner: 'Maemo a tšhoganetšo, bosenyi goba GBV: šomiša konopi ya SOS goba leletša SAPS (10111) goba GBV (0800 428 428).',
    submitBtn: 'Romela Pego',
    categoryLabel: 'Karolo ya Tirelo',
    subcategoryLabel: 'Mohuta wa Bothata',
    identityTypeLabel: 'Lengwalo la Boitsebišo (Le a Nyakega)',
    identityNumberLabel: 'Nomoro ya SA ID goba Passport',
    reporterFirstNameLabel: 'Leina (Le a Nyakega)',
    reporterSurnameLabel: 'Sefane (Se a Nyakega)',
    reporterCellLabel: 'Nomoro ya Mogala (E a Nyakega)',
    reporterAddressLabel: 'Aterese ya Gago ya Gae (E a Nyakega)',
    addressLabel: 'Aterese ya Setarata sa Bothata',
    wardLabel: 'Wate ya Gauteng',
    descriptionLabel: 'Hlaloša bothata',
    anonymousLabel: 'Fihla leina la ka',
    popiaNote: 'Tsebišo ya POPIA: Dintlha tša gago di šireleditšwe.',
    lowDataLabel: 'Data ye Nnyane',
    highContrastLabel: 'Mongwalo o Mogolo',
    panicButtonLabel: 'Konopi ya SOS (SAPS / Metro Police / Security)',
    gbvReportLabel: 'Bega Tšhošetšo ya Bong (GBV)',
  },
};
