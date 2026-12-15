
import { Link } from "react-router-dom";
import qtrackLogo from "../../assets/QTrack.png";

export default function SiteFooter() {
  return (
    <footer className="border-t border-gray-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 md:flex-row md:items-center md:justify-between">

        {/* QTrack Logo */}
        <div className="flex items-center">
          <img
            src={qtrackLogo}
            alt="QTrack - Smart Hospital Queue Management System"
            className="h-14 w-auto object-contain"
          />
        </div>

        {/* Footer Navigation */}
        <div className="flex flex-wrap items-center gap-5 text-[13px] font-medium text-gray-500">
          <a href="#about" className="transition hover:text-blue-600">
            About
          </a>

          <a href="#how-it-works" className="transition hover:text-blue-600">
            How It Works
          </a>

          <a href="#contact" className="transition hover:text-blue-600">
            Contact
          </a>

          <Link to="/login" className="transition hover:text-blue-600">
            Login
          </Link>

          <Link to="/register" className="transition hover:text-blue-600">
            Signup
          </Link>
        </div>
      </div>

      {/* Copyright */}
      <div className="border-t border-gray-200 py-4 text-center text-[11px] text-gray-500">
        QTrack · Academic project demonstration build
      </div>
    </footer>
  );
}
