
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import {
  AlertTriangle,
  CheckCircle,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const SOCKET_URL =
  import.meta.env.VITE_API_URL?.replace(/\/api\/?$/, "") ||
  "http://localhost:5000";

export default function EmergencyAlert() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [alerts, setAlerts] = useState([]);

  const audioContextRef = useRef(null);
  const seenAlertsRef = useRef(new Set());
  const pendingSoundRef = useRef(false);

  // Play three short emergency alert beeps.
  const playAlertSound = () => {
    const context = audioContextRef.current;

    if (!context || context.state !== "running") return;

    pendingSoundRef.current = false;

    [0, 0.35, 0.7].forEach((delay) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();

      oscillator.type = "sine";
      oscillator.frequency.value = 880;

      gain.gain.setValueAtTime(
        0.001,
        context.currentTime + delay
      );

      gain.gain.exponentialRampToValueAtTime(
        0.25,
        context.currentTime + delay + 0.03
      );

      gain.gain.exponentialRampToValueAtTime(
        0.001,
        context.currentTime + delay + 0.18
      );

      oscillator.connect(gain);
      gain.connect(context.destination);

      oscillator.start(context.currentTime + delay);
      oscillator.stop(context.currentTime + delay + 0.2);
    });
  };

  useEffect(() => {
    if (user?.role !== "doctor") return;

    const token = localStorage.getItem("qtrack_token");
    if (!token) return;

    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;

    if (AudioContextClass) {
      try {
        audioContextRef.current = new AudioContextClass();
      } catch (error) {
        console.error("Audio initialization failed:", error);
      }
    }

    // Unlock audio after normal user interaction.
    const unlockAudio = async () => {
      const context = audioContextRef.current;

      if (!context || context.state === "running") return;

      try {
        await context.resume();

        if (
          context.state === "running" &&
          pendingSoundRef.current
        ) {
          playAlertSound();
        }
      } catch (error) {
        console.warn("Emergency audio is not available:", error);
      }
    };

    window.addEventListener("pointerdown", unlockAudio);
    window.addEventListener("keydown", unlockAudio);

    // Connect to backend Socket.IO.
    const socket = io(SOCKET_URL, {
      auth: { token },
    });

    socket.on("connect", () => {
      console.log("Emergency alert connection established");
    });

    socket.on("connect_error", (error) => {
      console.error("Emergency socket error:", error.message);
    });

    // Handle both registered and assigned emergencies.
    const handleEmergency = (data) => {
      const caseId = data?.caseId;

      if (!caseId || seenAlertsRef.current.has(caseId)) {
        return;
      }

      // Prevent duplicate alerts.
      seenAlertsRef.current.add(caseId);

      setAlerts((previous) => [data, ...previous]);

      const context = audioContextRef.current;

      if (context?.state === "running") {
        playAlertSound();
      } else if (context) {
        pendingSoundRef.current = true;

        context.resume()
          .then(() => {
            if (
              context.state === "running" &&
              pendingSoundRef.current
            ) {
              playAlertSound();
            }
          })
          .catch(() => {
            console.warn("Waiting for browser audio interaction.");
          });
      }
    };

    socket.on("emergency:registered", handleEmergency);
    socket.on("emergency:assigned", handleEmergency);

    return () => {
      socket.off("emergency:registered", handleEmergency);
      socket.off("emergency:assigned", handleEmergency);

      socket.disconnect();

      window.removeEventListener("pointerdown", unlockAudio);
      window.removeEventListener("keydown", unlockAudio);

      if (audioContextRef.current) {
        audioContextRef.current.close().catch(() => {});
        audioContextRef.current = null;
      }
    };
  }, [user?.role]);

  const acknowledgeAlert = (caseId) => {
    setAlerts((previous) =>
      previous.filter((alert) => alert.caseId !== caseId)
    );
  };

  if (user?.role !== "doctor") return null;

  return (
    <>
      <div className="fixed right-4 top-20 z-50 flex w-[calc(100%-2rem)] max-w-md flex-col gap-3">
        {alerts.map((alert) => (
          <div
            key={alert.caseId}
            role="alert"
            className="rounded-xl border-2 border-red-500 bg-white p-4 shadow-2xl"
          >
            <div className="flex items-start gap-3">
              <div className="rounded-full bg-red-100 p-2 text-red-600">
                <AlertTriangle className="h-6 w-6" />
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="font-bold text-red-700">
                  New Emergency Case!
                </h3>

                <p className="mt-1 text-sm text-slate-700">
                  {alert.message}
                </p>

                <div className="mt-3 space-y-1 text-sm text-slate-600">
                  <p>
                    <strong>Case:</strong> {alert.caseNumber}
                  </p>

                  <p>
                    <strong>Patient:</strong> {alert.patientName}
                  </p>

                  <p>
                    <strong>Priority:</strong>{" "}
                    <span className="font-bold uppercase text-red-600">
                      {alert.clinicalPriority}
                    </span>
                  </p>

                  <p>
                    <strong>Reason:</strong> {alert.emergencyReason}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      acknowledgeAlert(alert.caseId);
                      navigate("/doctor/EmergencyCases");
                    }}
                    className="flex items-center gap-2 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700"
                  >
                    <AlertTriangle className="h-4 w-4" />
                    Review Emergency
                  </button>

                  <button
                    type="button"
                    onClick={() => acknowledgeAlert(alert.caseId)}
                    className="flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <CheckCircle className="h-4 w-4" />
                    Acknowledge
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => acknowledgeAlert(alert.caseId)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
                aria-label="Dismiss alert"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
