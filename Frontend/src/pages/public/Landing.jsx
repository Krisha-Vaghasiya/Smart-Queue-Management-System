
import SiteHeader from "../../components/landing/SiteHeader";
import Hero from "../../components/landing/Hero";
import AboutSection from "../../components/landing/AboutSection";
import HowItWorks from "../../components/landing/HowItWorks";
import ContactSection from "../../components/landing/ContactSection";
import SiteFooter from "../../components/landing/SiteFooter";

function HospitalLocation() {
  const address =
    "KD Hospital, Vaishnodevi Circle, SG Highway, Ahmedabad, Gujarat 382421";

  const mapUrl = `https://www.google.com/maps?q=${encodeURIComponent(
    address
  )}&output=embed`;

  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    address
  )}`;

  return (
    <section id="hospital-location" className="bg-gray-50 py-16 md:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-blue-600">
            Visit Us
          </p>

          <h2 className="text-3xl font-bold text-gray-900 md:text-4xl">
            Find Our Hospital
          </h2>

          <p className="mx-auto mt-3 max-w-2xl text-gray-600">
            Visit KD Hospital for quality healthcare. Find our location
            and get directions easily.
          </p>
        </div>

        <div className="grid overflow-hidden rounded-2xl bg-white shadow-lg md:grid-cols-2">
          {/* Hospital Information */}
          <div className="flex flex-col justify-center p-8 md:p-10">
            <h3 className="text-2xl font-bold text-gray-900">
              KD Hospital
            </h3>

            <p className="mt-2 text-sm font-medium text-blue-600">
              Kusum Dhirajlal Hospital
            </p>

            <div className="mt-6 flex gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                <span className="text-lg">📍</span>
              </div>

              <div>
                <h4 className="font-semibold text-gray-900">
                  Hospital Address
                </h4>

                <p className="mt-1 text-sm leading-6 text-gray-600">
                  Vaishnodevi Circle, SG Highway,
                  Ahmedabad - 382421, Gujarat, India.
                </p>
              </div>
            </div>

            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-8 inline-flex w-fit items-center justify-center rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700"
            >
              Get Directions →
            </a>
          </div>

          {/* Google Map */}
          <div className="min-h-[320px] md:min-h-[400px]">
            <iframe
              src={mapUrl}
              title="KD Hospital Location on Google Maps"
              width="100%"
              height="100%"
              style={{ border: 0, minHeight: "320px" }}
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Landing() {
  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />

      <main>
        <Hero />
        <AboutSection />
        <HowItWorks />
        <HospitalLocation />
        <ContactSection />
      </main>

      <SiteFooter />
    </div>
  );
}
