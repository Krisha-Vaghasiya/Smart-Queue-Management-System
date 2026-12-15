
import {
  Clock,
  Users,
  Ticket,
  CheckCircle2,
} from "lucide-react";

export default function QueuePreviewCard() {
  return (
    <div className="relative">
      <div className="absolute -inset-4 rounded-[2rem] bg-blue-100/70 blur-2xl" />

      <div className="relative rounded-3xl border border-gray-200 bg-white p-6 shadow-xl">

        {/* Token Information */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-500">
              Your token
            </p>

            <p className="text-3xl font-extrabold text-blue-600">
              A-14
            </p>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
            <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
            Now serving A-08
          </span>
        </div>

        {/* Queue Statistics */}
        <div className="mt-5 grid grid-cols-2 gap-3">

          <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-gray-500">
              <Users className="h-3.5 w-3.5" />
              Position
            </p>

            <p className="mt-1 text-xl font-bold text-gray-900">
              3rd in queue
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-gray-500">
              <Clock className="h-3.5 w-3.5" />
              Est. wait
            </p>

            <p className="mt-1 text-xl font-bold text-gray-900">
              24 min
            </p>
          </div>
        </div>

        {/* Queue Progress */}
        <div className="mt-5">
          <div className="flex items-center justify-between text-xs font-medium text-gray-500">
            <span>Cardiology · Dr. Mehra</span>
            <span>2 patients done</span>
          </div>

          <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-100">
            <div className="h-full w-[55%] rounded-full bg-blue-600" />
          </div>

          <div className="mt-2 flex justify-between text-[11px] text-gray-500">
            <span>Waiting</span>
            <span>In consultation</span>
            <span>Done</span>
          </div>
        </div>

        {/* Information Message */}
        <div className="mt-5 flex items-center gap-3 rounded-xl bg-blue-50 p-3">
          <Ticket className="h-4 w-4 text-blue-600" />

          <p className="text-xs font-medium text-blue-900">
            Walk in only when your turn is near.
          </p>

          <CheckCircle2 className="ml-auto h-4 w-4 text-green-600" />
        </div>

      </div>

      <p className="mt-3 text-center text-[11px] text-gray-500">
        Sample token view
      </p>
    </div>
  );
}
