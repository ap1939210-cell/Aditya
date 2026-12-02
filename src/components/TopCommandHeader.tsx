import React from 'react';
import { Volume2, VolumeX, RotateCcw, Radio, ShieldCheck, BatteryCharging, Activity } from 'lucide-react';
import { DispatchState } from '../types/medimo';

interface TopCommandHeaderProps {
  soundEnabled: boolean;
  onToggleSound: () => void;
  onReset: () => void;
  dispatchState: DispatchState;
}

export const TopCommandHeader: React.FC<TopCommandHeaderProps> = ({
  soundEnabled,
  onToggleSound,
  onReset,
  dispatchState,
}) => {
  const isEmergency = dispatchState === 'dispatched' || dispatchState === 'countdown';

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/90 bg-[#070D1D]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Brand Title & Sub-header */}
        <div className="flex items-start gap-3 sm:items-center">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-500/40 bg-gradient-to-br from-rose-600 to-rose-800 shadow-lg shadow-rose-950/50">
            <Activity className="h-5 w-5 text-white" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-base font-bold tracking-tight text-white sm:text-lg">
                Medimo 4.1 <span className="text-slate-500 font-normal">|</span> 3D Mobile Hospital &amp; Trauma Dispatch Operations
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-emerald-300 whitespace-nowrap shrink-0">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                CORRIDOR OPERATIONS ACTIVE
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Greater Noida &amp; Yamuna Expressway Pilot (10 Hospitals, 5 RWAs)
            </p>
          </div>
        </div>

        {/* Right Status Cluster */}
        <div className="flex flex-wrap items-center gap-2.5 lg:justify-end">
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/75 px-3 py-1.5 text-xs text-slate-300">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-medium text-sky-300">
              <Radio className="h-3.5 w-3.5" />
              5G + 2G SMS Mesh
            </span>
            <span className="text-slate-600" aria-hidden="true">|</span>
            <span
              className={`inline-flex items-center gap-1.5 whitespace-nowrap font-bold ${
                isEmergency ? 'text-rose-400' : 'text-emerald-400'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {isEmergency ? 'ALS DISPATCH ACTIVE' : 'FAMILY SHIELD ACTIVE'}
            </span>
            <span className="text-slate-600" aria-hidden="true">|</span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap font-mono tabular-nums text-slate-300">
              <BatteryCharging className="h-3.5 w-3.5 text-emerald-400" />
              Battery: 98%
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleSound}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              soundEnabled
                ? 'border-sky-500/40 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25'
                : 'border-slate-700 bg-slate-800/80 text-slate-400 hover:text-slate-200'
            }`}
            aria-pressed={soundEnabled}
          >
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            Sound Alerts: {soundEnabled ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/90 px-3.5 py-2 text-xs font-semibold text-slate-100 transition-colors hover:border-slate-500 hover:bg-slate-700/80 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5 text-sky-400" />
            Reset Simulation
          </button>
        </div>
      </div>
    </header>
  );
};
