
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  Ticket,
  ListOrdered,
  CheckCircle2,
  ArrowRight,
  Bell,
  Clock,
  Users,
  Sparkles,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { myQueue } from "../../services/tokenService";
import { listNotifications } from "../../services/notificationService";

const getDate = (date) => {
  if (!date) return "Date not available";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const getFirstName = (user) => {
  return (
    user?.fullName?.split(" ")[0] ||
    user?.full_name?.split(" ")[0] ||
    user?.name?.split(" ")[0] ||
    user?.email?.split("@")[0] ||
    "Patient"
  );
};

const getStatusStyle = (status) => {
  switch (status) {
    case "waiting":
      return "bg-yellow-100 text-yellow-800";

    case "in_progress":
      return "bg-blue-100 text-blue-800";

    case "completed":
      return "bg-green-100 text-green-800";

    case "cancelled":
      return "bg-red-100 text-red-800";

    default:
      return "bg-gray-100 text-gray-700";
  }
};

export default function PatientDashboard() {
  const { user } = useAuth();

  const [tokens, setTokens] = useState([]);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        const [tokenResponse, notificationResponse] =
          await Promise.all([
            myQueue(),
            listNotifications(),
          ]);

        // Support both array and object API responses.
        const tokenList = Array.isArray(tokenResponse)
          ? tokenResponse
          : tokenResponse?.tokens || tokenResponse?.items || [];

        const notificationList = Array.isArray(notificationResponse)
          ? notificationResponse
          : notificationResponse?.notifications ||
            notificationResponse?.items ||
            [];

        setTokens(tokenList);
        setNotes(notificationList.slice(0, 5));
      } catch (err) {
        console.error("Dashboard loading error:", err);

        setError(
          err.response?.data?.message ||
            "Unable to load dashboard information."
        );
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  const active = tokens.filter((token) =>
    ["waiting", "in_progress"].includes(token.status)
  );

  const upcoming = tokens.filter(
    (token) =>
      token.status === "waiting" &&
      token.appointmentDate?.slice(0, 10) >= today
  );

  const completed = tokens.filter(
    (token) => token.status === "completed"
  );

  const current =
    active.find((token) => token.status === "in_progress") ||
    upcoming[0] ||
    active[0];

  const doctorName =
    current?.doctorName ||
    current?.doctorId?.name ||
    current?.doctorId?.fullName ||
    "Doctor";

  const departmentName =
    current?.departmentName ||
    current?.departmentId?.name ||
    "Department";

  return (
    <div className="space-y-6">

      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Welcome, {getFirstName(user)}
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Your appointments, tokens and live queue in one place.
          </p>
        </div>

        <Link
          to="/patient/book"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          <Ticket size={18} />
          Book Token
        </Link>
      </div>

      {/* Error Message */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">

        <StatCard
          icon={CalendarDays}
          label="Total Appointments"
          value={tokens.length}
        />

        <StatCard
          icon={Ticket}
          label="Upcoming"
          value={upcoming.length}
          color="yellow"
        />

        <StatCard
          icon={ListOrdered}
          label="Active Tokens"
          value={active.length}
          color="blue"
        />

        <StatCard
          icon={CheckCircle2}
          label="Completed"
          value={completed.length}
          color="green"
        />

      </div>

      {/* Current Token and Assistant */}
      <div className="grid gap-6 lg:grid-cols-5">

        <div className="lg:col-span-3">

          {loading ? (
            <div className="h-56 animate-pulse rounded-2xl bg-gray-100" />
          ) : current ? (

            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">

              <div className="flex items-start justify-between gap-3">

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Current token
                  </p>

                  <h2 className="mt-1 text-3xl font-extrabold text-blue-600">
                    {current.tokenId || "Token"}
                  </h2>
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${getStatusStyle(current.status)}`}
                >
                  {current.status?.replace("_", " ")}
                </span>

              </div>

              {/* Queue Information */}
              <div className="mt-5 grid grid-cols-2 gap-3">

                <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
                  <div className="flex items-center gap-2 text-gray-500">
                    <Users size={15} />
                    <p className="text-xs">Queue position</p>
                  </div>

                  <p className="mt-2 text-xl font-bold text-gray-900">
                    {current.queuePosition ?? "—"}
                  </p>
                </div>

                <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
                  <div className="flex items-center gap-2 text-gray-500">
                    <Clock size={15} />
                    <p className="text-xs">Estimated wait</p>
                  </div>

                  <p className="mt-2 text-xl font-bold text-gray-900">
                    {current.estimatedWaitingTime != null
                      ? `${current.estimatedWaitingTime} min`
                      : "Not available"}
                  </p>
                </div>

              </div>

              {/* Appointment Details */}
              <div className="mt-4 space-y-2 text-sm text-gray-500">

                <p>
                  <span className="font-semibold text-gray-900">
                    {doctorName}
                  </span>
                  {" · "}
                  {departmentName}
                </p>

               <p>
                {getDate(current.appointmentDate)}
              </p> 
              </div>

              <Link
                to="/patient/queue"
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg border border-gray-300 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
              >
                Track my queue
                <ArrowRight size={16} />
              </Link>

            </div>

          ) : (

            <div className="flex min-h-56 flex-col items-center justify-center rounded-2xl border border-gray-200 bg-white p-6 text-center shadow-sm">

              <Ticket size={35} className="text-blue-500" />

              <h3 className="mt-3 text-lg font-bold text-gray-900">
                No active token
              </h3>

              <p className="mt-2 max-w-sm text-sm text-gray-500">
                Book an appointment to receive a digital token and join the queue.
              </p>

              <Link
                to="/patient/book"
                className="mt-4 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Book Token
              </Link>

            </div>
          )}

        </div>

        
{/* AI Assistant */}
<div className="flex flex-col justify-between rounded-2xl border border-blue-100 bg-white p-5 shadow-sm lg:col-span-2">

  <div>
    <div className="flex items-center gap-3">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
        <Sparkles size={22} />
      </div>

      <div>
        <h3 className="text-base font-bold text-gray-900">
          QTrack AI Assistant
        </h3>
        <p className="text-xs text-green-600 font-medium">
          AI Powered Hospital Assistance
        </p>
      </div>
    </div>

    <p className="mt-4 text-sm leading-relaxed text-gray-600">
      Have questions about your appointments or queue?
      Our AI Assistant can help you understand QTrack and
      suggest a suitable hospital department based on your symptoms.
    </p>

    <div className="mt-4 space-y-2 rounded-xl bg-blue-50 p-4 text-sm text-blue-800">
      <p>✓ Get help with appointment booking</p>
      <p>✓ Understand your queue and waiting time</p>
      <p>✓ Find a suitable hospital department</p>
    </div>

    <p className="mt-3 text-xs text-gray-400">
      Department suggestions are general guidance, not medical advice.
    </p>
  </div>

  <Link
    to="/patient/ai-assistant"
    className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
  >
    <Sparkles size={17} />
    Chat with AI Assistant
    <ArrowRight size={16} />
  </Link>

</div>


      </div>

      {/* Latest Notifications */}
      <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">

        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">

          <h3 className="flex items-center gap-2 text-sm font-bold text-gray-900">
            <Bell size={17} className="text-blue-600" />
            Latest notifications
          </h3>

          <Link
            to="/patient/notifications"
            className="text-xs font-semibold text-blue-600 hover:underline"
          >
            View all
          </Link>

        </div>

        <div className="divide-y divide-gray-100">

          {loading ? (
            <p className="px-5 py-8 text-center text-sm text-gray-500">
              Loading notifications...
            </p>
          ) : notes.length === 0 ? (

            <p className="px-5 py-8 text-center text-sm text-gray-500">
              Nothing here yet.
            </p>

          ) : (

            notes.map((note) => (

              <div
                key={note._id || note.id}
                className="flex gap-3 px-5 py-4"
              >

                <span
                  className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                    note.isRead ? "bg-gray-300" : "bg-blue-600"
                  }`}
                />

                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900">
                    {note.title}
                  </p>

                  <p className="mt-1 text-xs text-gray-500">
                    {note.message}
                  </p>
                </div>

              </div>

            ))

          )}

        </div>

      </div>

    </div>
  );
}

function StatCard({ icon: Icon, label, value, color = "gray" }) {
  const colors = {
    gray: "bg-gray-100 text-gray-600",
    yellow: "bg-yellow-100 text-yellow-700",
    blue: "bg-blue-100 text-blue-700",
    green: "bg-green-100 text-green-700",
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">

      <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${colors[color]}`}>
        <Icon size={18} />
      </div>

      <p className="mt-3 text-xs font-medium text-gray-500">
        {label}
      </p>

      <p className="mt-1 text-2xl font-bold text-gray-900">
        {value}
      </p>

    </div>
  );
}
