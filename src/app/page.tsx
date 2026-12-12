import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { HeroSection } from "@/components/home/HeroSection";
import { MissionSection } from "@/components/home/MissionSection";
import { SupplyChainSection } from "@/components/home/SupplyChainSection";
import { PortalsSection } from "@/components/home/PortalsSection";

export default function HomePage() {
  return (
    <div id="top" className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <MissionSection />
        <SupplyChainSection />
        <PortalsSection />
      </main>
      <Footer />
    </div>
  );
}
