import { useCallback, useEffect, useRef, useState } from 'react';
import { TopCommandHeader } from './components/TopCommandHeader';
import { ClinicalTriggersBar } from './components/ClinicalTriggersBar';
import { PatientShieldPanel } from './components/PatientShieldPanel';
import { CorridorViewport3D } from './components/CorridorViewport3D';
import { ReadinessPipeline } from './components/ReadinessPipeline';
import { OperationsConsole } from './components/OperationsConsole';
import { TeleDoctorModal } from './components/TeleDoctorModal';
import { CrashCartModal } from './components/CrashCartModal';
import {
  CrashCartMed,
  DispatchState,
  HOSPITALS,
  HospitalId,
  INITIAL_CRASH_CART_MEDS,
  LogEntry,
  PatientVitals,
} from './types/medimo';
import { audioEngine } from './utils/audioEngine';

function formatTimestamp(): string {
  const now = new Date();
  return now.toLocaleTimeString('en-IN', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

const INITIAL_VITALS: PatientVitals = {
  hr: 78,
  spo2: 98,
  bpSystolic: 122,
  bpDiastolic: 80,
  status: 'normal',
};

const INITIAL_LOG: LogEntry = {
  id: 'init-log',
  timestamp: '00:00:00',
  message: '[Medimo Operations Active] 90-Day Pilot Corridor (Kailash, Yatharth, Sharda) initialized.',
  type: 'info',
};

export default function App() {
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [vitals, setVitals] = useState<PatientVitals>(INITIAL_VITALS);
  const [dispatchState, setDispatchState] = useState<DispatchState>('standby');
  const [countdownSeconds, setCountdownSeconds] = useState(15);
  const [alertHeading, setAlertHeading] = useState('HIGH-G CRASH DETECTED!');
  const [activeTrigger, setActiveTrigger] = useState<string | null>(null);
  const [ambulanceMoving, setAmbulanceMoving] = useState(false);
  const [dispatchProgress, setDispatchProgress] = useState(0);

  const [selectedHospitalId, setSelectedHospitalId] = useState<HospitalId>('kailash');
  const [crashCartUnsealed, setCrashCartUnsealed] = useState(false);
  const [crashCartMeds, setCrashCartMeds] = useState<CrashCartMed[]>(INITIAL_CRASH_CART_MEDS);
  const [teleDoctorOpen, setTeleDoctorOpen] = useState(false);
  const [crashCartOpen, setCrashCartOpen] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([INITIAL_LOG]);

  const countdownTimerRef = useRef<number | null>(null);

  const appendLog = useCallback((message: string, type: LogEntry['type'] = 'info') => {
    setLogs((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: formatTimestamp(),
        message,
        type,
      },
      ...prev,
    ]);
  }, []);

  const clearCountdownTimer = useCallback(() => {
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
  }, []);

  // Sync audio mute state
  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      audioEngine.setEnabled(next);
      return next;
    });
  }, []);

  // Smoothly move 3D ambulance along the corridor when dispatched
  useEffect(() => {
    if (!ambulanceMoving) return;

    let animId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      setDispatchProgress((prev) => {
        const next = prev + dt * 0.065; // ~15.4 seconds corridor transit
        if (next >= 1) {
          setAmbulanceMoving(false);
          setDispatchState('arrived');
          clearCountdownTimer();
          audioEngine.playConfirmTone('connect');
          appendLog(
            `ALS Type-D Unit arrived at ${HOSPITALS[selectedHospitalId].name} — ICU Stabilization & Handover complete.`,
            'success'
          );
          return 1;
        }
        return next;
      });

      animId = requestAnimationFrame(step);
    };

    animId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animId);
  }, [ambulanceMoving, appendLog, clearCountdownTimer, selectedHospitalId]);

  // Helper to run 15s countdown
  const startCountdown = useCallback(
    (heading: string, escalateLog: string) => {
      clearCountdownTimer();
      setAlertHeading(heading);
      setCountdownSeconds(15);
      setDispatchState('countdown');

      countdownTimerRef.current = window.setInterval(() => {
        setCountdownSeconds((prev) => {
          if (prev <= 1) {
            clearCountdownTimer();
            setDispatchState('dispatched');
            setAmbulanceMoving(true);
            audioEngine.playEmergencyChime();
            appendLog(escalateLog, 'critical');
            return 0;
          }
          audioEngine.playCountdownTick(prev <= 5);
          return prev - 1;
        });
      }, 1000);
    },
    [appendLog, clearCountdownTimer]
  );

  // Trigger 1: Highway Crash (15s ALS)
  const handleTriggerCrash = useCallback(() => {
    setActiveTrigger('crash');
    setDispatchProgress(0.02);
    setAmbulanceMoving(true);
    audioEngine.playEmergencyChime();
    appendLog(
      `HIGH-G CRASH DETECTED at Alpha-1 RWA: 15s safety countdown started & ALS Type-D Unit dispatched toward ${HOSPITALS[selectedHospitalId].name}.`,
      'critical'
    );
    startCountdown(
      'HIGH-G CRASH DETECTED!',
      `15s countdown elapsed — Full Trauma Code confirmed en route to ${HOSPITALS[selectedHospitalId].name} ICU.`
    );
  }, [appendLog, selectedHospitalId, startCountdown]);

  // Trigger 2: Vitals / Cardiac Spike
  const handleTriggerCardiac = useCallback(() => {
    setActiveTrigger('cardiac');
    setVitals({
      hr: 148,
      spo2: 89,
      bpSystolic: 178,
      bpDiastolic: 110,
      status: 'critical',
    });
    audioEngine.playEmergencyChime();
    const hospital = HOSPITALS[selectedHospitalId];
    appendLog(
      `CARDIAC SPIKE ALERT: HR 148 BPM, BP 178/110, SpO2 89% — Partner ICU (${hospital.name}) auto-alerted.`,
      'critical'
    );
    startCountdown(
      'CRITICAL CARDIAC SPIKE DETECTED!',
      `Cardiac emergency escalated — ALS Type-D Unit dispatched to ${hospital.name} ICU.`
    );
  }, [appendLog, selectedHospitalId, startCountdown]);

  // Trigger 3: 1-Tap Tele-Doctor
  const handleOpenTeleDoctor = useCallback(() => {
    setTeleDoctorOpen(true);
    audioEngine.playConfirmTone('connect');
    appendLog(
      "Tele-Doctor connected: Dr. Verma reviewing Ramesh Sharma's ABHA (91-4829-7731) & live ECG telemetry.",
      'info'
    );
  }, [appendLog]);

  // Trigger 4: Crash-Cart Pharmacy
  const handleOpenCrashCart = useCallback(() => {
    setCrashCartOpen(true);
    if (!crashCartUnsealed) {
      setCrashCartUnsealed(true);
      audioEngine.playConfirmTone('unseal');
      appendLog(
        'On-Board Crash-Cart UNSEALED: Epinephrine, Atropine, Amiodarone, and Medical O2 active (Step 2 updated).',
        'warning'
      );
    } else {
      audioEngine.playConfirmTone('connect');
    }
  }, [appendLog, crashCartUnsealed]);

  // Quick Action: I AM OKAY — CANCEL ALARM
  const handleCancelAlarm = useCallback(() => {
    clearCountdownTimer();
    setAmbulanceMoving(false);
    setDispatchProgress(0);
    setDispatchState('standby');
    setCountdownSeconds(15);
    setActiveTrigger(null);
    setVitals(INITIAL_VITALS);
    audioEngine.playConfirmTone('cancel');
    appendLog(
      'False alarm cancelled ("I AM OKAY"): Countdown stopped, vitals normalized, and ALS unit returned to standby.',
      'success'
    );
  }, [appendLog, clearCountdownTimer]);

  // Quick Action: SOS 1-TAP ALS
  const handleSosDispatch = useCallback(() => {
    clearCountdownTimer();
    setActiveTrigger('crash');
    setAlertHeading('HIGH-G CRASH DETECTED!');
    setDispatchState('dispatched');
    setAmbulanceMoving(true);
    audioEngine.playEmergencyChime();
    appendLog(
      `🚨 SOS 1-TAP ALS: Immediate Type-D Ambulance dispatched along corridor to ${HOSPITALS[selectedHospitalId].name} (${HOSPITALS[selectedHospitalId].vacantIcuBeds} Vacant ICU Beds).`,
      'critical'
    );
  }, [appendLog, clearCountdownTimer, selectedHospitalId]);

  // Hospital Selector
  const handleSelectHospital = useCallback(
    (id: HospitalId) => {
      setSelectedHospitalId(id);
      const h = HOSPITALS[id];
      audioEngine.playConfirmTone('connect');
      appendLog(
        `Target ICU switched to ${h.name} (${h.sector}) — ${h.vacantIcuBeds} Vacant ICU Beds · ${h.distanceKm.toFixed(1)} km.`,
        'info'
      );
    },
    [appendLog]
  );

  // Toggle Crash Cart Medication Administered
  const handleToggleMed = useCallback(
    (id: string) => {
      setCrashCartMeds((prev) =>
        prev.map((med) => {
          if (med.id !== id) return med;
          const nextState = !med.administered;
          audioEngine.playConfirmTone(nextState ? 'unseal' : 'cancel');
          appendLog(
            `Crash-Cart Med ${nextState ? 'ADMINISTERED' : 'UNCHECKED'}: ${med.name} (${med.dosage}).`,
            nextState ? 'warning' : 'info'
          );
          return { ...med, administered: nextState };
        })
      );
    },
    [appendLog]
  );

  // Tele-Doctor Sync Pre-Order
  const handleSendIcuPreAlert = useCallback(() => {
    const h = HOSPITALS[selectedHospitalId];
    audioEngine.playConfirmTone('connect');
    appendLog(
      `Dr. Verma synced trauma pre-orders & ABHA 91-4829-7731 packet to ${h.name} ICU Desk.`,
      'success'
    );
  }, [appendLog, selectedHospitalId]);

  // Reset Simulation
  const handleReset = useCallback(() => {
    clearCountdownTimer();
    setAmbulanceMoving(false);
    setDispatchProgress(0);
    setDispatchState('standby');
    setCountdownSeconds(15);
    setAlertHeading('HIGH-G CRASH DETECTED!');
    setActiveTrigger(null);
    setVitals(INITIAL_VITALS);
    setSelectedHospitalId('kailash');
    setCrashCartUnsealed(false);
    setCrashCartMeds(INITIAL_CRASH_CART_MEDS);
    setTeleDoctorOpen(false);
    setCrashCartOpen(false);
    setLogs([
      {
        ...INITIAL_LOG,
        id: `reset-${Date.now()}`,
        timestamp: formatTimestamp(),
      },
    ]);
    audioEngine.playConfirmTone('cancel');
  }, [clearCountdownTimer]);

  useEffect(() => {
    return () => clearCountdownTimer();
  }, [clearCountdownTimer]);

  const selectedHospital = HOSPITALS[selectedHospitalId];
  const administeredCount = crashCartMeds.filter((m) => m.administered).length;

  return (
    <div className="min-h-screen bg-[#060B19] text-slate-100">
      <TopCommandHeader
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        onReset={handleReset}
        dispatchState={dispatchState}
      />

      <ClinicalTriggersBar
        activeTrigger={activeTrigger}
        onTriggerCrash={handleTriggerCrash}
        onTriggerCardiac={handleTriggerCardiac}
        onOpenTeleDoctor={handleOpenTeleDoctor}
        onOpenCrashCart={handleOpenCrashCart}
        crashCartUnsealed={crashCartUnsealed}
        teleDoctorOpen={teleDoctorOpen}
      />

      <main className="mx-auto grid max-w-[1440px] grid-cols-1 gap-5 px-4 pt-4 sm:px-6 lg:grid-cols-[390px_minmax(0,1fr)] lg:items-start">
        <PatientShieldPanel
          vitals={vitals}
          dispatchState={dispatchState}
          countdownSeconds={countdownSeconds}
          alertHeading={alertHeading}
          soundEnabled={soundEnabled}
          onCancelAlarm={handleCancelAlarm}
          onSosDispatch={handleSosDispatch}
          onOpenTeleDoctor={handleOpenTeleDoctor}
          onOpenCrashCart={handleOpenCrashCart}
        />

        <div className="flex flex-col gap-4">
          <CorridorViewport3D
            selectedHospitalId={selectedHospitalId}
            onSelectHospital={handleSelectHospital}
            dispatchState={dispatchState}
            dispatchProgress={dispatchProgress}
            crashCartUnsealed={crashCartUnsealed}
            isCardiacCritical={vitals.status === 'critical'}
          />

          <ReadinessPipeline
            dispatchState={dispatchState}
            crashCartUnsealed={crashCartUnsealed}
            administeredCount={administeredCount}
            selectedHospital={selectedHospital}
            isCardiacCritical={vitals.status === 'critical'}
          />
        </div>
      </main>

      <OperationsConsole logs={logs} />

      <TeleDoctorModal
        open={teleDoctorOpen}
        onClose={() => setTeleDoctorOpen(false)}
        vitals={vitals}
        selectedHospital={selectedHospital}
        onSendIcuPreAlert={handleSendIcuPreAlert}
      />

      <CrashCartModal
        open={crashCartOpen}
        onClose={() => setCrashCartOpen(false)}
        unsealed={crashCartUnsealed}
        meds={crashCartMeds}
        onToggleMed={handleToggleMed}
      />
    </div>
  );
}
