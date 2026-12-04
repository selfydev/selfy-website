import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import BackdropBuilder from "@/components/backdrop/BackdropBuilder";

export const metadata: Metadata = {
  title: "Custom backdrop (prototype)",
  robots: { index: false, follow: false },
};

/** PROTOTYPE. Throwaway page to try the backdrop flow before it joins /templates. */
export default function BackdropPrototypePage() {
  return (
    <>
      <Header />
      <main className="bg-[#F5F5F5]" style={{ fontFamily: "var(--font-helvetica-now)" }}>
        <section className="relative w-full bg-[#1D1D1D] px-6 pb-14 pt-36 lg:px-24">
          <div className="mx-auto max-w-7xl">
            <p className="mb-6 text-[14px] font-medium uppercase tracking-[2px] text-white/50">For Selfy clients</p>
            <h1 className="text-[clamp(48px,8vw,80px)] font-medium leading-[1.1] tracking-[-2px] text-white">Custom backdrop</h1>
            <p className="mt-6 max-w-xl text-[18px] leading-relaxed text-white/60">
              Every event includes our sequin backdrop. Want one printed with your own design? Pick a type and size to see a price guide.
            </p>
          </div>
        </section>
        <section className="px-6 py-12 lg:px-24 lg:py-16">
          <div className="mx-auto max-w-7xl">
            <p className="mb-4 inline-flex rounded-full bg-[#EAF4FF] px-3 py-1 text-[13px] text-[#1D1D1D]">
              Prototype. Roller banner prices use our printer&apos;s current rates plus our markup. Vinyl banner prices use a general UK trade rate plus our markup.
            </p>
            <BackdropBuilder />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
