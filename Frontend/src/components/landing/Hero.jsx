
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarCheck,
  ShieldCheck,
  Ticket,
} from "lucide-react";

import QueuePreviewCard from "./QueuePreviewCard";

const highlights = [
  { icon: Ticket, label: "Digital tokens" },
  { icon: CalendarCheck, label: "Slot booking" },
  { icon: ShieldCheck, label: "Secure records" },
];

export default function Hero() {
  return (
    <section id="home" className="relative overflow-hidden bg-white">
      <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-white to-green-50 opacity-70" />

      <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 py-16 md:grid-cols-2 md:py-24">

        {/* Left Content */}
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-gray-600">
            <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
            Queue management for hospitals
          </span>

          <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight text-gray-900 md:text-5xl lg:text-6xl">
            Smart Hospital <br className="hidden sm:block" />
            <span className="text-blue-600">
              Queue Management
            </span>{" "}
            System
          </h1>

          <p className="mt-5 max-w-lg text-base leading-relaxed text-gray-600">
            QTrack lets patients book appointments and receive a digital token,
            then track their live queue position and estimated waiting time —
            so nobody has to stand in a corridor for hours.
          </p>

          {/* Action Buttons */}
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to="/register"
              className="inline-flex h-12 items-center gap-2 rounded-lg bg-blue-600 px-6 font-semibold text-white transition hover:bg-blue-700"
            >
              Get Started
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              to="/login"
              className="inline-flex h-12 items-center rounded-lg border border-gray-300 bg-white px-6 font-semibold text-gray-700 transition hover:bg-gray-50"
            >
              Book Appointment
            </Link>
          </div>

          {/* Highlights */}
          <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-3">
            {highlights.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.label}
                  className="flex items-center gap-2 text-sm font-medium text-gray-600"
                >
                  <Icon className="h-4 w-4 text-blue-600" />
                  {item.label}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Content */}
        <div className="lg:pl-6">
          <QueuePreviewCard />
        </div>

      </div>
    </section>
  );
}
