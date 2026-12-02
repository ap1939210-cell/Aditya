export type HospitalId = 'kailash' | 'yatharth' | 'sharda';

export interface HospitalInfo {
  id: HospitalId;
  name: string;
  shortName: string;
  sector: string;
  vacantIcuBeds: number;
  totalIcuBeds: number;
  distanceKm: number;
  etaMins: number;
  traumaLevel: string;
  position: [number, number, number];
}

export type AlertSeverity = 'normal' | 'warning' | 'critical';

export interface PatientVitals {
  hr: number;
  spo2: number;
  bpSystolic: number;
  bpDiastolic: number;
  status: AlertSeverity;
}

export type DispatchState = 'standby' | 'countdown' | 'dispatched' | 'arrived';

export interface LogEntry {
  id: string;
  timestamp: string;
  message: string;
  type: 'info' | 'warning' | 'critical' | 'success';
}

export interface CrashCartMed {
  id: string;
  name: string;
  dosage: string;
  route: string;
  indication: string;
  category: 'Cardiac' | 'Airway / O2' | 'Antiarrhythmic';
  administered: boolean;
}

export const HOSPITALS: Record<HospitalId, HospitalInfo> = {
  kailash: {
    id: 'kailash',
    name: 'Kailash Hospital',
    shortName: 'Kailash',
    sector: 'Knowledge Park I, Greater Noida',
    vacantIcuBeds: 4,
    totalIcuBeds: 18,
    distanceKm: 2.4,
    etaMins: 5,
    traumaLevel: 'Level-1 Trauma ICU',
    position: [2.2, 0, -5.4],
  },
  yatharth: {
    id: 'yatharth',
    name: 'Yatharth Hospital',
    shortName: 'Yatharth',
    sector: 'Omega-1, Greater Noida',
    vacantIcuBeds: 6,
    totalIcuBeds: 24,
    distanceKm: 3.6,
    etaMins: 7,
    traumaLevel: 'Cardiac & Neuro ICU',
    position: [8.4, 0, -0.8],
  },
  sharda: {
    id: 'sharda',
    name: 'Sharda Hospital',
    shortName: 'Sharda',
    sector: 'Knowledge Park III, Greater Noida',
    vacantIcuBeds: 3,
    totalIcuBeds: 30,
    distanceKm: 4.8,
    etaMins: 9,
    traumaLevel: 'Tertiary Trauma Hub',
    position: [10.6, 0, -9.2],
  },
};

export const INITIAL_CRASH_CART_MEDS: CrashCartMed[] = [
  {
    id: 'epi',
    name: 'Epinephrine (Adrenaline)',
    dosage: '1 mg / 10 mL (1:10,000)',
    route: 'IV / IO Bolus q3-5 min',
    indication: 'Cardiac Arrest / Anaphylaxis / Severe Hypotension',
    category: 'Cardiac',
    administered: false,
  },
  {
    id: 'atropine',
    name: 'Atropine Sulfate',
    dosage: '1 mg / 10 mL Prefilled',
    route: 'IV Push q3-5 min (Max 3 mg)',
    indication: 'Symptomatic Bradycardia / AV Block',
    category: 'Cardiac',
    administered: false,
  },
  {
    id: 'amiodarone',
    name: 'Amiodarone HCl',
    dosage: '150 mg / 3 mL (or 300 mg Arrest)',
    route: 'IV Infusion over 10 min',
    indication: 'VT / VF / Refractory Arrhythmia Stabilization',
    category: 'Antiarrhythmic',
    administered: false,
  },
  {
    id: 'oxygen',
    name: 'Medical Oxygen (High-Flow)',
    dosage: '10–15 L/min Non-Rebreather / ALS Vent',
    route: 'Inhalation / Endotracheal',
    indication: 'Hypoxemia (SpO2 < 94%) / Trauma Shock',
    category: 'Airway / O2',
    administered: false,
  },
];
