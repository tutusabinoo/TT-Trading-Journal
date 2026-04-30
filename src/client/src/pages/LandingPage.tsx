import { Navbar } from "@/components/landing/Navbar";
import { Hero } from "@/components/landing/Hero";
import { ModesSection } from "@/components/landing/ModesSection";
import { AISection } from "@/components/landing/AISection";
import { FeaturesGrid } from "@/components/landing/FeaturesGrid";
import { MentorshipSection } from "@/components/landing/MentorshipSection";
import { CTA } from "@/components/landing/CTA";
import { Footer } from "@/components/landing/Footer";

function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground landing-page-root">
      <Navbar />
      <main>
        <Hero />
        <ModesSection />
        <AISection />
        <FeaturesGrid />
        <MentorshipSection />
        <CTA />
      </main>
      <Footer />
    </div>
  );
}

export default LandingPage;
