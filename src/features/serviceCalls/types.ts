export type YesNo = "Y" | "N" | "";
export type YesNoNA = "Y" | "N" | "N/A" | "";

export type LabeledPhoto = {
  id: string;
  createdAt: string; // ISO
  label: string;
  dataUrl: string;   // base64 image for MVP offline
};

export type PartUsage = {
  id: string;
  partName: string;             // dropdown later; free text for now
  quantityUsed: number;         // how many used on the call
  needsStockReplacement: YesNo; // "Do you need a replacement for stock? (Y/N)" per part
  stockQty: number;             // how many to pull (if needsStockReplacement = Y)
};

export type DuringCallChecklist = {
  // Initial Assessment
  reportedIssue: string;
  errorCodesObserved: string;
  errorCodesList?: string[];

  // Power Check
  atmPoweredOn: YesNo;
  breakersFusesOk: YesNo;
  upsFunctioningProperly: YesNo;
  internalPowerConnectionsSecure: YesNo;
  visibleCableDamage: YesNo;

  // Communication Check
  modemRouterPowered: YesNo;
  linkActivityLightsActive: YesNo;
  networkConnectionActive: YesNo;
  routerModemResetPerformed: YesNo;
  internetServiceConfirmed: YesNo;
  ipConfigurationVerified: YesNoNA;

  // Cash Dispenser Check
  cassettesSeatedProperly: YesNo;
  cashLoadedCorrectly: YesNo;
  billJamPresent: YesNo;
  rejectBinOverflow: YesNo;
  sensorsClean: YesNo;
  pickFeedFailureObserved: string;

  // Screen / System Check
  monitorPowered: YesNo;
  touchscreenResponding: YesNo;
  osApplicationErrors: string;
  rebootPerformed: YesNo;
  issueResolvedAfterReboot: YesNo;

  // Receipt Printer Check
  paperInstalledCorrectly: YesNo;
  paperRollDirectionCorrect: YesNo;
  printerCableSecure: YesNo;
  testPrintSuccessful: YesNo;
  thermalHeadClean: YesNo;

  // Card Reader Check
  testCardReadSuccessfully: YesNo;
  obstructionDebrisPresent: YesNo;
  shutterOperatingProperly: YesNo;
  antiSkimmingInterference: YesNo;
  readerMotorFunctioning: YesNoNA;
};

// Extra fields seen on the "Technician Service Log" paper.
// Optional now so we don't miss anything later.
export type ServiceLogExtras = {
  date: string;          // ISO date (YYYY-MM-DD) - default today
  customer: string;      // customer / bank name
  location: string;      // location (can mirror bankLocation)
  reportedProblem: string;

  // Parts table columns (paper form)
  sealRemoved: string;
  sealReplaced: string;
  partNumber: string;
  partDescription: string;
  needOrReplace: string; // "Need / Repl" on paper

  // Bottom row fields
  comboYN: YesNo;
  closeSeal: string;
  miles: string;
  makeModel: string;
  serialNumber: string;
  demoYN: YesNo;
  completeYN: YesNo;
};

export type ServiceCallDraft = {
  id: string;
  createdAt: string;
  updatedAt: string;

  // REQUIRED prompt fields
  terminalId: string;
  bankLocation: string;

  // DURING CALL
  during: DuringCallChecklist;
  duringPhotos: LabeledPhoto[];

  // AFTER CALL
  afterNotes: string;
  afterPhotos: LabeledPhoto[];
  partsUsed: PartUsage[];

  // Optional "service log" fields so you’re not missing anything later
  serviceLog: ServiceLogExtras;

  status: "draft" | "done";
};

const emptyDuring = (): DuringCallChecklist => ({
  reportedIssue: "",
  errorCodesObserved: "",

  atmPoweredOn: "",
  breakersFusesOk: "",
  upsFunctioningProperly: "",
  internalPowerConnectionsSecure: "",
  visibleCableDamage: "",

  modemRouterPowered: "",
  linkActivityLightsActive: "",
  networkConnectionActive: "",
  routerModemResetPerformed: "",
  internetServiceConfirmed: "",
  ipConfigurationVerified: "",

  cassettesSeatedProperly: "",
  cashLoadedCorrectly: "",
  billJamPresent: "",
  rejectBinOverflow: "",
  sensorsClean: "",
  pickFeedFailureObserved: "",

  monitorPowered: "",
  touchscreenResponding: "",
  osApplicationErrors: "",
  rebootPerformed: "",
  issueResolvedAfterReboot: "",

  paperInstalledCorrectly: "",
  paperRollDirectionCorrect: "",
  printerCableSecure: "",
  testPrintSuccessful: "",
  thermalHeadClean: "",

  testCardReadSuccessfully: "",
  obstructionDebrisPresent: "",
  shutterOperatingProperly: "",
  antiSkimmingInterference: "",
  readerMotorFunctioning: "",
});

const emptyServiceLog = (): ServiceLogExtras => {
  const today = new Date();
  const yyyy = String(today.getFullYear());
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const dd = String(today.getDate()).padStart(2, "0");
  return {
    date: `${yyyy}-${mm}-${dd}`,
    customer: "",
    location: "",
    reportedProblem: "",

    sealRemoved: "",
    sealReplaced: "",
    partNumber: "",
    partDescription: "",
    needOrReplace: "",

    comboYN: "",
    closeSeal: "",
    miles: "",
    makeModel: "",
    serialNumber: "",
    demoYN: "",
    completeYN: "",
  };
};

export const createEmptyDraft = (): ServiceCallDraft => {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,

    terminalId: "",
    bankLocation: "",

    during: emptyDuring(),
    duringPhotos: [],

    afterNotes: "",
    afterPhotos: [],
    partsUsed: [],

    serviceLog: emptyServiceLog(),

    status: "draft",
  };
};
