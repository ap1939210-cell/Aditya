import React from 'react';
import { Activity, Pill, Building2, CheckCircle2 } from 'lucide-react';
import { DispatchState, HospitalInfo } from '../types/medimo';

interface ReadinessPipelineProps {
  dispatchState: DispatchState;
  crashCartUnsealed: boolean;
  administeredCount: number;
  selectedHospital: HospitalInfo;
  isCardiacCritical: boolean;
}

export const ReadinessPipeline: React.FC<ReadinessPipelineProps> = ({
  dispatchState,
  crashCartUnsealed,
  administeredCount,
  selectedHospital,
  isCardiacCritical,
}) => {
  const alsActive = dispatchState === 'dispatched' || dispatchState === 'arrived';

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
      {/* Step 1 */}
      <div
        className={`rounded-xl border p-3.5 transition-colors ${
          alsActive
            ? 'border-emerald-500/45 bg-emerald-950/25'
            : 'border-slate-800 bg-[#080F20]/90'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-rose-400">
            <Activity className="h-3.5 w-3.5" />
            1. ALS STABILIZATION
          </span>
          {alsActive && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
        </div>
        <div className="mt-1.5 text-sm font-semibold text-white">
          {dispatchState === 'arrived'
            ? 'ALS Unit On-Site & Stabilized'
            : alsActive
              ? 'ALS Type-D En Route · Ventilator Active'
              : 'Biphasic Defibrillator & Ventilator Ready'}
        </div>
        <div className="mt-1 text-xs text-slate-400">
          {alsActive ? 'Paramedic & Trauma Telemetry Streaming' : 'Type-D Mobile ICU Standby at Alpha-1 Hub'}
        </div>
      </div>

      {/* Step 2 */}
      <div
        className={`rounded-xl border p-3.5 transition-colors ${
          crashCartUnsealed
            ? 'border-emerald-500/45 bg-emerald-950/25'
            : 'border-slate-800 bg-[#080F20]/90'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-sky-400">
            <Pill className="h-3.5 w-3.5" />
            2. EMERGENCY PHARMACY
          </span>
          {crashCartUnsealed && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
        </div>
        <div className="mt-1.5 text-sm font-semibold text-white">
          {crashCartUnsealed ? 'On-Board Crash-Cart (Unsealed & Active)' : 'On-Board Crash-Cart (Sealed)'}
        </div>
        <div className="mt-1 text-xs text-slate-400">
          {crashCartUnsealed
            ? `${administeredCount} emergency dose${administeredCount === 1 ? '' : 's'} logged · Schedule H1 ready`
            : 'Epinephrine, Atropine, Amiodarone, O2 ready'}
        </div>
      </div>

      {/* Step 3 */}
      <div
        className={`rounded-xl border p-3.5 transition-colors ${
          alsActive || isCardiacCritical
            ? 'border-sky-500/45 bg-sky-950/25'
            : 'border-slate-800 bg-[#080F20]/90'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-emerald-400">
            <Building2 className="h-3.5 w-3.5" />
            3. HOSPITAL ICU HANDOVER
          </span>
          {(alsActive || isCardiacCritical) && <CheckCircle2 className="h-4 w-4 text-sky-400" />}
        </div>
        <div className="mt-1.5 text-sm font-semibold text-white">
          {alsActive || isCardiacCritical
            ? `${selectedHospital.name} ICU Bed Reserved`
            : 'Live Vitals & ABHA Pre-Alert Synced'}
        </div>
        <div className="mt-1 text-xs text-slate-400">
          {selectedHospital.shortName}: {selectedHospital.vacantIcuBeds} Vacant ICU Beds · Cashless ABHA Ready
        </div>
      </div>
    </div>
  );
};
