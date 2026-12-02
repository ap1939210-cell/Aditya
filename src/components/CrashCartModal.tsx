import React from 'react';
import { Pill, CheckCircle2, ShieldCheck, X } from 'lucide-react';
import { CrashCartMed } from '../types/medimo';

interface CrashCartModalProps {
  open: boolean;
  onClose: () => void;
  unsealed: boolean;
  meds: CrashCartMed[];
  onToggleMed: (id: string) => void;
}

export const CrashCartModal: React.FC<CrashCartModalProps> = ({
  open,
  onClose,
  unsealed,
  meds,
  onToggleMed,
}) => {
  if (!open) return null;

  const administeredCount = meds.filter((m) => m.administered).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="crash-cart-title"
    >
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-emerald-500/35 bg-[#0A1326] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
              <Pill className="h-5 w-5" />
            </div>
            <div>
              <h3 id="crash-cart-title" className="font-display text-sm font-bold text-white">
                On-Board Crash-Cart Pharmacy Inventory
              </h3>
              <p className="text-xs text-emerald-400">
                {unsealed ? '● UNSEALED & ACTIVE · Schedule H1 Digital Log' : 'Sealed Standby'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
            aria-label="Close Crash Cart"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Checklist */}
        <div className="space-y-2.5 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#060B18] px-3.5 py-2.5 text-xs">
            <span className="text-slate-300">
              ALS Unit: <strong className="text-white">Type-D Trauma Bay #04</strong>
            </span>
            <span className="font-mono font-semibold text-emerald-400 tabular-nums">
              {administeredCount}/{meds.length} Administered / Verified
            </span>
          </div>

          <div className="space-y-2">
            {meds.map((med) => (
              <button
                key={med.id}
                type="button"
                onClick={() => onToggleMed(med.id)}
                className={`flex w-full items-start justify-between gap-3 rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                  med.administered
                    ? 'border-emerald-500/50 bg-emerald-950/30'
                    : 'border-slate-800 bg-[#080F20] hover:border-slate-700'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                      med.administered
                        ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                        : 'border-slate-600 bg-slate-900 text-transparent'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-white">{med.name}</span>
                      <span className="font-mono text-[11px] font-semibold text-sky-300">
                        {med.dosage}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {med.route} · {med.indication}
                    </p>
                  </div>
                </div>

                <span
                  className={`shrink-0 rounded-md px-2 py-0.5 font-mono text-[11px] font-bold ${
                    med.administered
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {med.administered ? 'LOGGED' : 'READY'}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-800 bg-[#080F20] px-5 py-3">
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            Synced with Step 2 Readiness &amp; Hospital ER
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 cursor-pointer"
          >
            Done &amp; Keep Active
          </button>
        </div>
      </div>
    </div>
  );
};
