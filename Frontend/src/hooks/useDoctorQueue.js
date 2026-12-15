
import { useCallback, useEffect, useState } from "react";
import { doctorQueue } from "../services/doctorService";

const getToday = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

export default function useDoctorQueue(doctorId) {
  const [doctor, setDoctor] = useState(null);
  const [tokens, setTokens] = useState([]);
  const [today, setToday] = useState(getToday());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (showLoader = true) => {
    if (showLoader) {
      setLoading(true);
    }

    setError("");

    try {
      const result = await doctorQueue(doctorId);

      setDoctor(result?.doctor || null);
      setTokens(result?.tokens || []);
      setToday(getToday());
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Could not load the doctor queue."
      );

      setDoctor(null);
      setTokens([]);
    } finally {
      setLoading(false);
    }
  }, [doctorId]);

  useEffect(() => {
    load();

    // Refresh queue every 15 seconds.
    const interval = setInterval(() => {
      load(false);
    }, 15000);

    return () => clearInterval(interval);
  }, [load]);

  return {
    doctor,
    tokens,
    today,
    loading,
    error,
    reload: () => load(false),
  };
}
