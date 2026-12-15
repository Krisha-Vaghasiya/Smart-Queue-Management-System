
import { useState } from "react";
import {
  FileText,
  FileDown,
  CalendarDays,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import { todayISO } from "../../utils/qtrack";
import {
  downloadReceptionistReport,
} from "../../services/reportService";

export default function ReceptionistReports() {
  const [date, setDate] = useState(todayISO());
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleDownload = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!date) {
      setError("Please select a report date.");
      return;
    }

    try {
      setDownloading(true);

      const blob = await downloadReceptionistReport(date);

      if (blob.type !== "application/pdf") {
        throw new Error("The server did not return a valid PDF.");
      }

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `qtrack-daily-report-${date}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);

      setSuccess("Daily report downloaded successfully.");
    } catch (err) {
      console.error("Daily report download error:", err);

      setError(
        err.message || "Unable to generate the daily report."
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Daily Reports
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Generate daily hospital operational reports in PDF format.
        </p>
      </div>

      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3 border-b border-gray-100 pb-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <FileText size={23} />
          </div>

          <div>
            <h2 className="font-bold text-gray-900">
              Daily Hospital Report
            </h2>

            <p className="text-xs text-gray-500">
              Select a date to generate its operational report.
            </p>
          </div>
        </div>

        <form onSubmit={handleDownload} className="mt-6 space-y-5">
          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700">
              Report Date
            </label>

            <div className="relative">
              <CalendarDays
                size={18}
                className="absolute left-3 top-3 text-gray-400"
              />

              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-gray-300 py-3 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                required
              />
            </div>
          </div>

          <div className="rounded-xl bg-gray-50 p-5">
            <h3 className="mb-3 text-sm font-bold text-gray-800">
              This PDF will include:
            </h3>

            <div className="space-y-3">
              {[
                "Daily token summary",
                "Waiting, in-progress and completed tokens",
                "Cancelled and missed tokens",
                "Doctor-wise daily activity",
                "Department-wise daily activity",
                "Emergency and walk-in statistics",
                "Individual patient appointment details",
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-start gap-2 text-sm text-gray-600"
                >
                  <CheckCircle2
                    size={16}
                    className="mt-0.5 shrink-0 text-green-600"
                  />
                  {item}
                </div>
              ))}
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              <AlertCircle size={17} />
              {error}
            </div>
          )}

          {success && (
            <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">
              <CheckCircle2 size={17} />
              {success}
            </div>
          )}

          <button
            type="submit"
            disabled={downloading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {downloading ? (
              <Loader2 size={19} className="animate-spin" />
            ) : (
              <FileDown size={19} />
            )}

            {downloading
              ? "Generating PDF..."
              : "Download Daily Report PDF"}
          </button>
        </form>
      </section>
    </div>
  );
}
