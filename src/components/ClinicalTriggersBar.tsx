import React from 'react';

interface ClinicalTriggersBarProps {
  activeTrigger: string | null;
  onTriggerCrash: () => void;
  onTriggerCardiac: () => void;
  onOpenTeleDoctor: () => void;
  onOpenCrashCart: () => void;
  crashCartUnsealed: boolean;
  teleDoctorOpen: boolean;
}

export const ClinicalTriggersBar: React.FC<ClinicalTriggersBarProps> = ({
  activeTrigger,
  onTriggerCrash,
  onTriggerCardiac,
  onOpenTeleDoctor,
  onOpenCrashCart,
  crashCartUnsealed,
  teleDoctorOpen,
}) => {
  return (
    <section aria-label="Pilot Clinical Triggers" className="mx-auto max-w-[1440px] px-4 pt-4 sm:px-6">
      <div className="rounded-2xl border border-slate-800/90 bg-[#0B1224]/90 p-3.5">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold tracking-wide text-sky-400">
            PILOT CLINICAL TRIGGERS — CORRIDOR SIMULATION MODES
          </span>
          <span className="text-xs text-slate-400">
            Select a clinical trigger to test real-time 3D dispatch, ECG telemetry, and hospital ICU sync
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
          <button
            type="button"
            onClick={onTriggerCrash}
            className={`group flex items-center justify-between rounded-xl border px-4 py-3 text-left transition-all cursor-pointer active:translate-y-0.5 ${
              activeTrigger === 'crash'
                ? 'border-rose-400 bg-rose-600/25 shadow-lg shadow-rose-950/50'
                : 'border-rose-500/35 bg-rose-950/30 hover:border-rose-400/70 hover:bg-rose-900/40'
            }`}
          >
            <div>
              <div className="text-sm font-bold text-white">🚗 1. Highway Crash (15s ALS)</div>
              <div className="mt-0.5 text-xs text-rose-200/80">High-G impact · Auto-countdown &amp; ALS dispatch</div>
            </div>
            <span className="ml-2 rounded-lg border border-rose-400/40 bg-rose-500/20 px-2 py-1 font-mono text-[11px] font-bold text-rose-200">
              SOS
            </span>
          </button>

          <button
            type="button"
            onClick={onTriggerCardiac}
            className={`group flex items-center justify-between rounded-xl border px-4 py-3 text-left transition-all cursor-pointer active:translate-y-0.5 ${
              activeTrigger === 'cardiac'
                ? 'border-amber-400 bg-amber-500/20 shadow-lg shadow-amber-950/40'
                : 'border-amber-500/35 bg-amber-950/25 hover:border-amber-400/70 hover:bg-amber-900/30'
            }`}
          >
            <div>
              <div className="text-sm font-bold text-white">❤️🔥 2. Vitals / Cardiac Spike</div>
              <div className="mt-0.5 text-xs text-amber-200/80">148 BPM · SpO2 89% · ICU Pre-Alert</div>
            </div>
            <span className="ml-2 rounded-lg border border-amber-400/40 bg-amber-500/20 px-2 py-1 font-mono text-[11px] font-bold text-amber-200">
              ECG
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenTeleDoctor}
            className={`group flex items-center justify-between rounded-xl border px-4 py-3 text-left transition-all cursor-pointer active:translate-y-0.5 ${
              teleDoctorOpen
                ? 'border-sky-400 bg-sky-500/25 shadow-lg shadow-sky-950/40'
                : 'border-sky-500/35 bg-sky-950/25 hover:border-sky-400/70 hover:bg-sky-900/35'
            }`}
          >
            <div>
              <div className="text-sm font-bold text-white">👨‍⚕️ 3. 1-Tap Tele-Doctor</div>
              <div className="mt-0.5 text-xs text-sky-200/80">Dr. Verma · Live AI Voice Triage &amp; ABHA</div>
            </div>
            <span className="ml-2 rounded-lg border border-sky-400/40 bg-sky-500/20 px-2 py-1 font-mono text-[11px] font-bold text-sky-200">
              LIVE
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenCrashCart}
            className={`group flex items-center justify-between rounded-xl border px-4 py-3 text-left transition-all cursor-pointer active:translate-y-0.5 ${
              crashCartUnsealed
                ? 'border-emerald-400 bg-emerald-500/20 shadow-lg shadow-emerald-950/40'
                : 'border-emerald-500/35 bg-emerald-950/25 hover:border-emerald-400/70 hover:bg-emerald-900/35'
            }`}
          >
            <div>
              <div className="text-sm font-bold text-white">💊 4. Crash-Cart Pharmacy</div>
              <div className="mt-0.5 text-xs text-emerald-200/80">
                {crashCartUnsealed ? 'Unsealed & Active · Schedule H1 Logged' : 'Unseal On-Board Cardiac & Trauma Kit'}
              </div>
            </div>
            <span className="ml-2 rounded-lg border border-emerald-400/40 bg-emerald-500/20 px-2 py-1 font-mono text-[11px] font-bold text-emerald-200">
              {crashCartUnsealed ? 'OPEN' : 'RX'}
            </span>
          </button>
        </div>
      </div>
    </section>
  );
};
