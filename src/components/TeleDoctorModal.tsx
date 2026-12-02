import React, { useEffect, useState } from 'react';
import { Video, Mic, MicOff, VideoOff, PhoneOff, Stethoscope, ShieldCheck } from 'lucide-react';
import { HospitalInfo, PatientVitals } from '../types/medimo';

interface TeleDoctorModalProps {
  open: boolean;
  onClose: () => void;
  vitals: PatientVitals;
  selectedHospital: HospitalInfo;
  onSendIcuPreAlert: () => void;
}

const TRIAGE_LINES = [
  "Dr. Verma connected: Reviewing Ramesh Sharma's ABHA & live ECG...",
  'AI Voice Triage: Lead-II telemetry synchronized. Blood group O+ and PM-JAY cashless verified.',
  'Dr. Verma: "Paramedic team, maintain 12 L/min high-flow O2 and prepare 12-lead ECG upload."',
  'AI Triage Summary: Trauma pre-alert packet queued for receiving ICU desk.',
];

export const TeleDoctorModal: React.FC<TeleDoctorModalProps> = ({
  open,
  onClose,
  vitals,
  selectedHospital,
  onSendIcuPreAlert,
}) => {
  const [muted, setMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [visibleLines, setVisibleLines] = useState(1);

  useEffect(() => {
    if (!open) {
      setElapsed(0);
      setVisibleLines(1);
      return;
    }
    const timer = window.setInterval(() => {
      setElapsed((prev) => prev + 1);
    }, 1000);

    const lineTimer = window.setInterval(() => {
      setVisibleLines((prev) => (prev < TRIAGE_LINES.length ? prev + 1 : prev));
    }, 2200);

    return () => {
      clearInterval(timer);
      clearInterval(lineTimer);
    };
  }, [open]);

  if (!open) return null;

  const mins = String(Math.floor(elapsed / 60)).padStart(2, '0');
  const secs = String(elapsed % 60).padStart(2, '0');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tele-doctor-title"
    >
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-sky-500/35 bg-[#0A1326] shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/20 text-sky-300">
              <Stethoscope className="h-5 w-5" />
            </div>
            <div>
              <h3 id="tele-doctor-title" className="font-display text-sm font-bold text-white">
                1-Tap Tele-Doctor · Trauma Command Link
              </h3>
              <p className="text-xs text-emerald-400">
                ● Encrypted 5G Video · Call Duration {mins}:{secs}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:bg-slate-800 cursor-pointer"
          >
            Minimize
          </button>
        </div>

        {/* Video Feed Simulation */}
        <div className="relative bg-[#060B18] p-4">
          <div className="relative flex h-56 flex-col items-center justify-center overflow-hidden rounded-xl border border-slate-800 bg-gradient-to-br from-[#102040] via-[#0B152A] to-[#060B16]">
            {camOff ? (
              <div className="text-center">
                <VideoOff className="mx-auto h-8 w-8 text-slate-500" />
                <p className="mt-2 text-xs text-slate-400">Camera Paused — Audio Triage Active</p>
              </div>
            ) : (
              <div className="flex flex-col items-center text-center">
                <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-sky-400/50 bg-sky-950/60 text-4xl shadow-lg shadow-sky-950/60">
                  👨‍⚕️
                </div>
                <div className="mt-2.5 text-sm font-bold text-white">
                  Dr. Arvind Verma, MD (Emergency Trauma)
                </div>
                <div className="text-xs text-sky-300">
                  On-Call Tele-ICU Specialist · {selectedHospital.name}
                </div>

                {/* Live Voice Waveform */}
                <div className="mt-3 flex h-5 items-end gap-1" aria-hidden="true">
                  {[0.4, 0.9, 0.6, 1, 0.5, 0.85, 0.45, 0.75, 0.55].map((h, i) => (
                    <span
                      key={i}
                      className="w-1 rounded-full bg-sky-400 transition-all duration-300"
                      style={{
                        height: `${Math.round(((Math.sin(elapsed * 2 + i) + 1.4) / 2.4) * h * 20)}px`,
                      }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Patient Vitals PiP Overlay */}
            <div className="absolute bottom-2.5 left-2.5 right-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-700/80 bg-[#081020]/90 px-3 py-1.5 font-mono text-[11px]">
              <span className="text-slate-300">
                Patient: <strong className="text-white">Ramesh Sharma (68)</strong>
              </span>
              <div className="flex items-center gap-3 tabular-nums">
                <span className={vitals.status === 'critical' ? 'text-rose-400 font-bold' : 'text-emerald-400'}>
                  HR {vitals.hr} BPM
                </span>
                <span className="text-sky-300">SpO2 {vitals.spo2}%</span>
                <span className="text-slate-300">
                  BP {vitals.bpSystolic}/{vitals.bpDiastolic}
                </span>
              </div>
            </div>
          </div>

          {/* Live AI Voice Triage Transcript */}
          <div className="mt-3 rounded-xl border border-slate-800 bg-[#050914] p-3">
            <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-sky-400">
              <span>LIVE AI VOICE TRIAGE TRANSCRIPT</span>
              <span className="inline-flex items-center gap-1 text-emerald-400">
                <ShieldCheck className="h-3.5 w-3.5" /> ABHA 91-4829-7731 Synced
              </span>
            </div>
            <div className="space-y-1.5 text-xs text-slate-200">
              {TRIAGE_LINES.slice(0, visibleLines).map((line, idx) => (
                <p key={idx} className={idx === 0 ? 'font-semibold text-emerald-300' : 'text-slate-300'}>
                  {line}
                </p>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-[#080F20] px-5 py-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer ${
                muted
                  ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                  : 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
            >
              {muted ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
              {muted ? 'Unmute' : 'Mute'}
            </button>
            <button
              type="button"
              onClick={() => setCamOff((c) => !c)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 cursor-pointer"
            >
              {camOff ? <VideoOff className="h-3.5 w-3.5" /> : <Video className="h-3.5 w-3.5" />}
              {camOff ? 'Start Video' : 'Pause Video'}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onSendIcuPreAlert}
              className="rounded-xl border border-sky-500/50 bg-sky-600/25 px-3 py-2 text-xs font-bold text-sky-200 hover:bg-sky-600/40 cursor-pointer"
            >
              Sync Order to {selectedHospital.shortName} ICU
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-500 cursor-pointer"
            >
              <PhoneOff className="h-3.5 w-3.5" />
              End Call
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
