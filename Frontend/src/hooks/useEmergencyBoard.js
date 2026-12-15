
import { useCallback, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { board } from "../services/emergencyService";

const EMPTY = {
  cases: [],
  stats: null,
  doctor: null,
  isClinicalStaff: false,
  role: null,
};

const SOCKET_URL =
  import.meta.env.VITE_API_URL?.replace(/\/api\/?$/, "") ||
  "http://localhost:5000";

export default function useEmergencyBoard() {
  const [data, setData] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load emergency cases from the backend.
  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError("");

    try {
      const result = await board();
      const cases = result?.cases || [];

      const awaitingAssessment = cases.filter(
        (item) => item.status === "awaiting_assessment"
      ).length;

      setData({
        cases,
        stats: {
          ...(result?.stats || {}),
          awaitingAssessment,
          awaiting_assessment: awaitingAssessment,
          total: result?.total ?? cases.length,
        },
        doctor: null,
        isClinicalStaff: true,
        role: "doctor",
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Could not load emergency cases."
      );

      // Keep existing data during a background refresh.
      if (!silent) setData(EMPTY);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  
  
 
useEffect(() => {
  // Load existing emergency cases when dashboard opens.
  load();

  const token = localStorage.getItem("qtrack_token");

  if (!token) return;

  // Establish real-time emergency connection.
  const socket = io(SOCKET_URL, {
    auth: { token },
  });

  socket.on("connect", () => {
    console.log("Doctor emergency board connected");
  });

  socket.on("connect_error", (err) => {
    console.error("Emergency socket error:", err.message);
  });

  // Handle both newly registered and assigned emergencies.
  const handleEmergency = (eventData) => {
    console.log("Emergency event received:", eventData);
    load({ silent: true });
  };

  socket.on("emergency:registered", handleEmergency);
  socket.on("emergency:assigned", handleEmergency);

  return () => {
    socket.off("emergency:registered", handleEmergency);
    socket.off("emergency:assigned", handleEmergency);
    socket.disconnect();
  };
}, [load]);


  return {
    ...data,
    loading,
    error,
    reload: load,
  };
}
