import React, { useEffect, useRef } from 'react';
import { ShieldAlert, HeartPulse, Wind, Gauge, CheckCircle2, PhoneCall, Pill, AlertTriangle } from 'lucide-react';
import { DispatchState, PatientVitals } from '../types/medimo';
import { audioEngine } from '../utils/audioEngine';

interface PatientShieldPanelProps {
  vitals: PatientVitals;
  dispatchState: DispatchState;
  countdownSeconds: number;
  alertHeading: string;
  soundEnabled: boolean;
  onCancelAlarm: () => void;
  onSosDispatch: () => void;
  onOpenTeleDoctor: () => void;
  onOpenCrashCart: () => void;
}

export const PatientShieldPanel: React.FC<PatientShieldPanelProps> = ({
  vitals,
  dispatchState,
  countdownSeconds,
  alertHeading,
  soundEnabled,
  onCancelAlarm,
  onSosDispatch,
  onOpenTeleDoctor,
  onOpenCrashCart,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const vitalsRef = useRef(vitals);
  const soundRef = useRef(soundEnabled);
  const dispatchRef = useRef(dispatchState);

  useEffect(() => {
    vitalsRef.current = vitals;
  }, [vitals]);

  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    dispatchRef.current = dispatchState;
  }, [dispatchState]);

  // Real-time 60fps ECG Waveform synced to current BPM
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let lastTime = performance.now();
    let sweepX = 0;
    let phase = 0;
    let lastBeatIndex = -1;

    // Buffer of Y values across width for crisp phosphor trail
    const width = 340;
    const height = 84;
    canvas.width = width;
    canvas.height = height;
    const trace = new Float32Array(width).fill(height * 0.56);

    const ecgSample = (p: number): number => {
      // p in [0, 1) represents one cardiac cycle
      // P wave around 0.12, QRS around 0.28..0.38, T wave around 0.58
      let v = 0;
      // P wave
      if (p > 0.08 && p < 0.18) {
        const t = (p - 0.13) / 0.03;
        v += 0.14 * Math.exp(-t * t);
      }
      // Q dip
      if (p >= 0.24 && p < 0.28) {
        const t = (p - 0.26) / 0.012;
        v -= 0.18 * Math.exp(-t * t);
      }
      // R spike
      if (p >= 0.27 && p < 0.34) {
        const t = (p - 0.305) / 0.013;
        v += 0.95 * Math.exp(-t * t);
      }
      // S dip
      if (p >= 0.32 && p < 0.38) {
        const t = (p - 0.35) / 0.015;
        v -= 0.28 * Math.exp(-t * t);
      }
      // T wave
      if (p >= 0.48 && p < 0.68) {
        const t = (p - 0.57) / 0.055;
        v += 0.24 * Math.exp(-t * t);
      }
      return v;
    };

    const renderFrame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const currentVitals = vitalsRef.current;
      const isCritical = currentVitals.status === 'critical';
      const beatsPerSec = currentVitals.hr / 60;
      const pxPerSec = 95;
      const stepPx = Math.max(1, Math.round(pxPerSec * dt));

      for (let i = 0; i < stepPx; i++) {
        const stepDt = dt / stepPx;
        phase += beatsPerSec * stepDt;
        const currentBeat = Math.floor(phase);
        const frac = phase - currentBeat;

        // Trigger QRS beep right at R peak (0.305) when alert/cardiac active
        if (frac >= 0.3 && currentBeat !== lastBeatIndex) {
          lastBeatIndex = currentBeat;
          if (soundRef.current && (isCritical || dispatchRef.current !== 'standby')) {
            audioEngine.playEcgBeep(isCritical);
          }
        }

        const amp = ecgSample(frac);
        const jitter = isCritical ? (Math.random() - 0.5) * 0.04 : 0;
        const y = height * 0.62 - (amp + jitter) * (height * 0.42);
        sweepX = (sweepX + 1) % width;
        trace[sweepX] = y;
      }

      // Draw background & subtle clinical ECG grid
      ctx.fillStyle = '#050A15';
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = isCritical ? 'rgba(239, 68, 68, 0.12)' : 'rgba(16, 185, 129, 0.10)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let gx = 0; gx < width; gx += 20) {
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
      }
      for (let gy = 0; gy < height; gy += 20) {
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
      }
      ctx.stroke();

      // Draw ECG trace with sweep gap
      const lineColor = isCritical ? '#EF4444' : '#10B981';
      ctx.strokeStyle = lineColor;
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.shadowColor = lineColor;
      ctx.shadowBlur = 6;

      ctx.beginPath();
      let drawing = false;
      for (let x = 0; x < width; x++) {
        const distFromSweep = (x - sweepX + width) % width;
        if (distFromSweep < 14) {
          drawing = false;
          continue;
        }
        if (!drawing) {
          ctx.moveTo(x, trace[x]);
          drawing = true;
        } else {
          ctx.lineTo(x, trace[x]);
        }
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Glowing leading dot
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(sweepX, trace[sweepX], 2.5, 0, Math.PI * 2);
      ctx.fill();

      animId = requestAnimationFrame(renderFrame);
    };

    animId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(animId);
  }, []);

  const isCritical = vitals.status === 'critical';
  const showAlertBanner = dispatchState !== 'standby' || isCritical;

  return (
    <aside className="flex flex-col gap-3.5 rounded-2xl border border-slate-800/90 bg-[#0A1122]/95 p-4 shadow-xl">
      {/* Patient Identity & ABHA Card */}
      <div className="rounded-xl border border-sky-500/25 bg-[#101B33] p-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-sky-400/30 bg-slate-900 text-2xl">
              👴
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-white">Ramesh Sharma (68 Yrs)</h2>
              <p className="mt-0.5 text-xs font-medium text-emerald-400">
                📍 Alpha-1 RWA, Greater Noida
              </p>
            </div>
          </div>
          <span
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-rose-500/40 bg-rose-600/20 font-mono text-xs font-bold text-rose-300"
            title="Blood Group O Positive"
          >
            O+
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-700/60 pt-2.5 text-xs">
          <span className="font-mono font-semibold text-sky-300">
            🆔 ABHA: 91-4829-7731 | Cashless Ready
          </span>
          <span className="text-[11px] font-medium text-slate-400">PM-JAY Linked</span>
        </div>
      </div>

      {/* Live Wearable Vitals Telemetry */}
      <div
        className={`rounded-xl border p-3.5 transition-colors ${
          isCritical
            ? 'border-rose-500/50 bg-rose-950/20'
            : 'border-slate-800 bg-[#060B16]'
        }`}
      >
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold tracking-wide text-sky-400">
            WEARABLE LIVE VITALS TELEMETRY
          </span>
          <span
            className={`text-[11px] font-bold ${
              isCritical ? 'text-rose-400' : 'text-emerald-400'
            }`}
          >
            ● {isCritical ? 'CRITICAL SPIKE DETECTED' : 'SYNCED TO ER'}
          </span>
        </div>

        {/* Real-Time Canvas ECG Waveform */}
        <div className="relative overflow-hidden rounded-lg border border-slate-800 bg-[#050A15]">
          <canvas
            ref={canvasRef}
            className="block h-[84px] w-full"
            aria-label={`Live ECG waveform at ${vitals.hr} BPM`}
          />
          <div className="pointer-events-none absolute left-2 top-1.5 font-mono text-[10px] font-semibold text-slate-400">
            LEAD II · 25mm/s
          </div>
          <div
            className={`pointer-events-none absolute right-2 top-1.5 font-mono text-[11px] font-bold tabular-nums ${
              isCritical ? 'text-rose-400' : 'text-emerald-400'
            }`}
          >
            {vitals.hr} BPM
          </div>
        </div>

        {/* 3 Large Metric Cards */}
        <div className="mt-2.5 grid grid-cols-3 gap-2">
          <div
            className={`rounded-lg border p-2.5 text-center ${
              isCritical ? 'border-rose-500/50 bg-rose-950/35' : 'border-slate-800 bg-[#0F172A]'
            }`}
          >
            <div className="flex items-center justify-center gap-1 text-[11px] font-medium text-slate-400">
              <HeartPulse className="h-3 w-3 text-rose-400" />
              Heart Rate
            </div>
            <div
              className={`mt-1 font-mono text-base font-bold tabular-nums ${
                isCritical ? 'text-rose-400' : 'text-white'
              }`}
            >
              {vitals.hr} BPM
            </div>
          </div>

          <div
            className={`rounded-lg border p-2.5 text-center ${
              isCritical ? 'border-amber-500/50 bg-amber-950/30' : 'border-slate-800 bg-[#0F172A]'
            }`}
          >
            <div className="flex items-center justify-center gap-1 text-[11px] font-medium text-slate-400">
              <Wind className="h-3 w-3 text-sky-400" />
              SpO2
            </div>
            <div
              className={`mt-1 font-mono text-base font-bold tabular-nums ${
                isCritical ? 'text-amber-300' : 'text-sky-300'
              }`}
            >
              {vitals.spo2}%
            </div>
          </div>

          <div
            className={`rounded-lg border p-2.5 text-center ${
              isCritical ? 'border-rose-500/50 bg-rose-950/35' : 'border-slate-800 bg-[#0F172A]'
            }`}
          >
            <div className="flex items-center justify-center gap-1 text-[11px] font-medium text-slate-400">
              <Gauge className="h-3 w-3 text-emerald-400" />
              BP
            </div>
            <div
              className={`mt-1 font-mono text-base font-bold tabular-nums ${
                isCritical ? 'text-rose-400' : 'text-emerald-300'
              }`}
            >
              {vitals.bpSystolic}/{vitals.bpDiastolic}
            </div>
          </div>
        </div>
      </div>

      {/* Emergency Alert & Quick-Action Module */}
      <div
        className={`rounded-xl border p-3.5 transition-colors ${
          showAlertBanner
            ? 'border-rose-500 bg-rose-950/50 shadow-lg shadow-rose-950/40'
            : 'border-slate-800 bg-[#0D1528]'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle
              className={`h-4 w-4 shrink-0 ${showAlertBanner ? 'text-rose-400' : 'text-amber-400'}`}
            />
            <span
              className={`text-xs font-extrabold tracking-wide ${
                showAlertBanner ? 'text-rose-200' : 'text-slate-200'
              }`}
            >
              {showAlertBanner ? alertHeading : 'HIGH-G CRASH & FALL GUARD STANDBY'}
            </span>
          </div>
          <span
            className={`rounded-md border px-2 py-0.5 font-mono text-sm font-bold tabular-nums ${
              dispatchState === 'countdown'
                ? 'border-rose-400 bg-rose-600 text-white'
                : dispatchState === 'dispatched' || dispatchState === 'arrived'
                  ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                  : 'border-slate-700 bg-slate-900 text-slate-300'
            }`}
          >
            {dispatchState === 'dispatched'
              ? 'EN ROUTE'
              : dispatchState === 'arrived'
                ? 'ARRIVED'
                : `${countdownSeconds} s`}
          </span>
        </div>

        <p className="mt-1.5 text-xs text-slate-300">
          {dispatchState === 'countdown'
            ? 'ALS Type-D unit mobilized. Tap "I AM OKAY" within timer to cancel false alarm.'
            : dispatchState === 'dispatched'
              ? 'ALS Type-D Unit dispatched along Greater Noida Corridor with live vitals streaming.'
              : dispatchState === 'arrived'
                ? 'ALS Team on-site. Patient stabilization and Partner ICU handover active.'
                : 'Auto-triggers 15s countdown on High-G impact, cardiac spike, or 1-Tap SOS.'}
        </p>

        {/* 4 Clear Action Buttons */}
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={onCancelAlarm}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/50 bg-emerald-600 px-3 py-2.5 text-xs font-bold text-white transition-colors hover:bg-emerald-500 cursor-pointer"
          >
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            <span>✅ I AM OKAY — CANCEL ALARM</span>
          </button>

          <button
            type="button"
            onClick={onSosDispatch}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-rose-400/60 bg-rose-600 px-3 py-2.5 text-xs font-bold text-white shadow-md shadow-rose-950/60 transition-colors hover:bg-rose-500 cursor-pointer"
          >
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
            <span>🚨 SOS 1-TAP ALS</span>
          </button>

          <button
            type="button"
            onClick={onOpenTeleDoctor}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-600/20 px-3 py-2.5 text-xs font-bold text-sky-200 transition-colors hover:bg-sky-600/35 cursor-pointer"
          >
            <PhoneCall className="h-3.5 w-3.5 shrink-0" />
            <span>👨‍⚕️ On-Call Doctor</span>
          </button>

          <button
            type="button"
            onClick={onOpenCrashCart}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-600/20 px-3 py-2.5 text-xs font-bold text-emerald-200 transition-colors hover:bg-emerald-600/35 cursor-pointer"
          >
            <Pill className="h-3.5 w-3.5 shrink-0" />
            <span>💊 Crash Cart</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
