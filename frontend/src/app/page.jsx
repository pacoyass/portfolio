'use client';

import WaveAnimation from '@/components/WaveAnimation';
import PortfolioNav from '@/components/PortfolioNav';
import PortfolioHero from '@/components/PortfolioHero';
import ProblemAgitation from '@/components/ProblemAgitation';
import ServicesOffer from '@/components/ServicesOffer';
import ResultsSection from '@/components/ResultsSection';
import MethodologySection from '@/components/MethodologySection';
import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="min-h-screen relative overflow-x-hidden bg-black text-white font-sans selection:bg-white selection:text-black">
      {/* Wave Animation Background - Fixed to viewport */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <WaveAnimation />
      </div>

      {/* Navigation */}
      <PortfolioNav />

      {/* Page Content */}
      <main className="relative z-10">
        <PortfolioHero />
        <ProblemAgitation />
        <MethodologySection />
        <ServicesOffer />
        <ResultsSection />

        {/* Footer / Contact Preview */}
        <section id="contact-section" className="w-full bg-black px-6 md:px-12 lg:px-16 py-24 md:py-48 border-t border-white/5 flex flex-col items-center justify-center text-center">
          <p className="text-[9px] md:text-[10px] font-bold tracking-[0.5em] text-white/40 uppercase mb-6 md:mb-8">
            // NEXT STEP
          </p>
          <h2 className="text-[clamp(2rem,10vw,8rem)] font-black tracking-tighter leading-[0.8] uppercase mb-10 md:mb-12">
            START THE <br />
            <span className="text-white/20">INVASION</span>
          </h2>
          <Link
            href="/contact"
            className="group relative text-[10px] md:text-sm font-black tracking-[0.5em] uppercase px-8 md:px-12 py-5 md:py-6 border border-white/20 hover:border-white transition-all duration-500 w-full md:w-auto overflow-hidden text-center"
          >
            <span className="relative z-10 group-hover:text-black transition-colors duration-500 whitespace-nowrap">INITIATE CONSULTATION</span>
            <div className="absolute inset-0 bg-white translate-y-full group-hover:translate-y-0 transition-transform duration-500" />
          </Link>

          <p className="mt-8 md:mt-12 text-[8px] md:text-[10px] font-bold tracking-[0.4em] text-white/20 uppercase">
            limited availability for Q1 2026.
          </p>
        </section>
      </main>

      {/* Custom Styles for better typography control */}
      <style jsx global>{`
        ::selection {
          background: white;
          color: black;
        }
        
        body {
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
          overflow-x: hidden;
        }

        /* Fluid heights for mobile svh support */
        .min-h-screen {
          min-height: 100vh;
          min-height: 100svh;
        }
      `}</style>
    </div>
  );
}
