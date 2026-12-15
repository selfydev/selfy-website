import { Suspense } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import FinalCTA from "@/components/FinalCTA";
import TemplatesBrowser from "@/components/templates/TemplatesBrowser";
import TemplatesGate from "@/components/templates/TemplatesGate";
import TemplatesFaq from "@/components/templates/TemplatesFaq";
import { TemplatesClientProvider } from "@/components/templates/TemplatesClient";
import LinkedBooking from "@/components/templates/LinkedBooking";
import { TEMPLATES } from "@/data/templates";

export default function TemplatesPage() {
  return (
    <>
      <Header />
      <main className="bg-[#F5F5F5]" style={{ fontFamily: "var(--font-helvetica-now)" }}>
        <TemplatesClientProvider>
        <section className="relative w-full bg-[#1D1D1D] px-6 lg:px-24 pt-36 pb-14">
          <div className="mx-auto max-w-7xl">
            <p className="mb-6 text-[14px] font-medium uppercase tracking-[2px] text-white/50">For Selfy clients</p>
            <h1 className="text-[clamp(48px,8vw,80px)] font-medium leading-[1.1] tracking-[-2px] text-white">
              Design templates
            </h1>
            <p className="mt-6 max-w-xl text-[18px] leading-relaxed text-white/60">
              Blank templates for your digital overlay and, if your package has them, your prints. Design your own, or we&apos;ll design it for free. You can also add a printed backdrop.
            </p>
            <LinkedBooking />
          </div>
        </section>

        <TemplatesGate>
          <Suspense fallback={<div className="min-h-[60vh]" aria-hidden />}>
            <TemplatesBrowser templates={TEMPLATES}>
              <TemplatesFaq />
            </TemplatesBrowser>
          </Suspense>
        </TemplatesGate>
        </TemplatesClientProvider>
      </main>
      <FinalCTA />
      <Footer />
      {/* Room for the fixed "Your layout" bar on small screens. */}
      <div aria-hidden className="h-20 bg-[#141414] lg:hidden" />
    </>
  );
}
