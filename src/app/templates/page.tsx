import { Suspense } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import FinalCTA from "@/components/FinalCTA";
import TemplatesBrowser from "@/components/templates/TemplatesBrowser";
import WhichDoINeed from "@/components/templates/WhichDoINeed";
import DesignChecklist from "@/components/templates/DesignChecklist";
import TemplatesFaq from "@/components/templates/TemplatesFaq";
import { DesignForMeButton, TemplatesClientProvider } from "@/components/templates/TemplatesClient";
import { TEMPLATES } from "@/data/templates";

export default function TemplatesPage() {
  return (
    <>
      <Header />
      <main className="bg-[#F5F5F5]" style={{ fontFamily: "var(--font-helvetica-now)" }}>
        <TemplatesClientProvider>
        <section className="relative w-full bg-[#1D1D1D] px-6 lg:px-24 pt-40 pb-20">
          <div className="mx-auto max-w-7xl">
            <p className="mb-6 text-[14px] font-medium uppercase tracking-[2px] text-white/50">For Selfy clients</p>
            <h1 className="text-[clamp(48px,8vw,80px)] font-medium leading-[1.1] tracking-[-2px] text-white">
              Design templates
            </h1>
            <p className="mt-6 max-w-xl text-[18px] leading-relaxed text-white/60">
              Everything you need to design your prints and on-screen overlay.
            </p>
            <DesignForMeButton className="mt-10 inline-flex items-center rounded-full bg-white px-7 py-3.5 text-[16px] font-medium text-[#1D1D1D] hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF]" />
          </div>
        </section>

        <WhichDoINeed />

        <Suspense fallback={<div className="min-h-[60vh]" aria-hidden />}>
          <TemplatesBrowser templates={TEMPLATES} />
        </Suspense>

        <DesignChecklist />
        <TemplatesFaq />
        </TemplatesClientProvider>
      </main>
      <FinalCTA />
      <Footer />
    </>
  );
}
