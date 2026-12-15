
import {
  Clock,
  Users,
  BellRing,
  BarChart3,
} from "lucide-react";

const benefits = [
  {
    icon: Clock,
    title: "Less waiting, less crowding",
    text: "Patients arrive close to their turn instead of sitting in a waiting hall for hours.",
  },
  {
    icon: Users,
    title: "Balanced doctor load",
    text: "Separate queues per doctor and department keep consultations moving evenly.",
  },
  {
    icon: BellRing,
    title: "Updates that reach people",
    text: "Booking, queue movement and consultation updates land straight in the patient inbox.",
  },
  {
    icon: BarChart3,
    title: "Clear operational view",
    text: "Reception sees every queue, every emergency case and every completed token in one place.",
  },
];

export default function AboutSection() {
  return (
    <section id="about" className="border-y border-gray-200 bg-gray-50">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-16 md:grid-cols-2 md:py-20">

        {/* About Content */}
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-blue-600">
            About QTrack
          </p>

          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-gray-900 md:text-4xl">
            Built to shorten the wait, not the care
          </h2>

          <div className="mt-5 space-y-4 text-[15px] leading-relaxed text-gray-600">
            <p>
              Long queues are one of the most visible problems in a hospital.
              Patients arrive early, wait without knowing their position, and
              often step out just as their name is called. Staff spend their day
              answering the same question: "how much longer?"
            </p>

            <p>
              QTrack replaces that uncertainty with a digital token and a live
              queue. Patients book a slot, receive a token number, and watch
              their position and estimated wait update as the doctor works
              through the list.
            </p>

            <p>
              For the hospital, every department and doctor has its own managed
              queue, with emergency cases prioritised, consultation timings
              recorded, and the average consultation duration learned from real
              history.
            </p>
          </div>
        </div>

        {/* Benefits Cards */}
        <div className="grid gap-4 sm:grid-cols-2">
          {benefits.map((benefit) => {
            const Icon = benefit.icon;

            return (
              <div
                key={benefit.title}
                className="rounded-2xl border border-gray-200 bg-white p-5 transition-shadow hover:shadow-lg"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Icon className="h-5 w-5" />
                </span>

                <h3 className="mt-4 text-sm font-bold text-gray-900">
                  {benefit.title}
                </h3>

                <p className="mt-1.5 text-[13px] leading-relaxed text-gray-600">
                  {benefit.text}
                </p>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
