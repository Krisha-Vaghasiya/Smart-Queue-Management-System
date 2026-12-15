
import SiteHeader from "../../components/landing/SiteHeader";
import Hero from "../../components/landing/Hero";
import AboutSection from "../../components/landing/AboutSection";
import HowItWorks from "../../components/landing/HowItWorks";
import ContactSection from "../../components/landing/ContactSection";
import SiteFooter from "../../components/landing/SiteFooter";

export default function Landing() {
  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />

      <main>
        <Hero />
        <AboutSection />
        <HowItWorks />
        <ContactSection />
      </main>

      <SiteFooter />
    </div>
  );
}
