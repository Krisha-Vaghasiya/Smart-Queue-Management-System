
import { useState } from "react";
import {
  FileText,
  FileDown,
  CalendarDays,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

import { todayISO } from "../../utils/qtrack";
import { downloadSuperAdminReport } from "../../services/reportService";

export default function Reports() {
  const today = todayISO();

  const [fromDate, setFromDate] = useState(
    `${today.slice(0, 7)}-01`
  );
  const [toDate, setToDate] = useState(today);

  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleDownload = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!fromDate || !toDate) {
      setError("Please select both dates.");
      return;
    }

    if (fromDate > toDate) {
      setError("From date cannot be after To date.");
      return;
    }

    try {
      setDownloading(true);

      const blob = await downloadSuperAdminReport(
        fromDate,
        toDate
      );

      // Create a temporary download link.
      const url = window.URL.createObjectURL(
        new Blob([blob], { type: "application/pdf" })
      );

      const link = document.createElement("a");
      link.href = url;
      link.download = `qtrack-hospital-report-${fromDate}-to-${toDate}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);

      setSuccess("Hospital report downloaded successfully.");
    } catch (err) {
      console.error("Report download error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to generate the report. Please try again."
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">

      {/* Heading */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Hospital Reports
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Generate detailed hospital activity reports for a selected period.
        </p>
      </div>

      {/* Report generation card */}
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">

        <div className="flex items-center gap-3 border-b border-gray-100 pb-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <FileText size={23} />
          </div>

          <div>
            <h2 className="font-bold text-gray-900">
              Hospital Activity Report
            </h2>

            <p className="text-xs text-gray-500">
              Download the hospital report in PDF format.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleDownload}
          className="mt-6 space-y-5"
        >
          {/* Date selection */}
          <div className="grid gap-4 sm:grid-cols-2">

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                From Date
              </label>

              <div className="relative">
                <CalendarDays
                  size={18}
                  className="absolute left-3 top-3 text-gray-400"
                />

                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  max={toDate}
                  className="w-full rounded-xl border border-gray-300 py-3 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  required
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                To Date
              </label>

              <div className="relative">
                <CalendarDays
                  size={18}
                  className="absolute left-3 top-3 text-gray-400"
                />

                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  min={fromDate}
                  className="w-full rounded-xl border border-gray-300 py-3 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  required
                />
              </div>
            </div>

          </div>

          {/* PDF contents */}
          <div className="rounded-xl bg-gray-50 p-5">
            <h3 className="mb-3 text-sm font-bold text-gray-800">
              This PDF will include:
            </h3>

            <div className="grid gap-3 sm:grid-cols-2">
              {[
                "Hospital appointment summary",
                "Doctor-wise appointment report",
                "Department-wise appointment report",
                "Daily appointment breakdown",
                "Completed, cancelled and missed tokens",
                "Emergency and walk-in statistics",
                "Individual appointment details",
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

          {/* Messages */}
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

          {/* Download button */}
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
              : "Download Hospital Report PDF"}
          </button>
        </form>
      </section>

      <p className="text-xs text-gray-500">
        The report is generated using appointment dates within your selected
        date range. It includes future pre-booked appointments when their
        appointment dates fall within that range.
      </p>

    </div>
  );
}
