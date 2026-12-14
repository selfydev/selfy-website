"use client";

import { useState } from "react";
import Link from "next/link";
import Reveal from "@/components/Reveal";
import PricingTiers from "@/components/pricing/PricingTiers";
import { corporateTiers, privateTiers, SETUP_NOTE } from "@/lib/pricing-data";

export default function Pricing() {
  const [isCorporate, setIsCorporate] = useState(true);
  const tiers = isCorporate ? corporateTiers : privateTiers;

  return (
    <section id="pricing" className="relative w-full min-h-screen bg-[#F5F5F5] py-24 px-6 lg:px-24">
      {/* Header */}
      <Reveal className="text-center mb-16">
        <h2
          className="reveal-item"
          style={{
            fontFamily: "var(--font-helvetica-now)",
            fontSize: "72px",
            fontWeight: 500,
            color: "#1D1D1D",
            lineHeight: 1.1,
            "--reveal-index": 0,
          } as React.CSSProperties}
        >
          Simple pricing
        </h2>
        <p
          className="mt-4 max-w-xl mx-auto reveal-item"
          style={{
            fontFamily: "var(--font-helvetica-now)",
            fontSize: "20px",
            fontWeight: 400,
            color: "#6E6E6E",
            lineHeight: 1.5,
            "--reveal-index": 1,
          } as React.CSSProperties}
        >
          Transparent pricing for every occasion. No hidden fees, and no VAT to add.
        </p>

        {/* Toggle */}
        <div
          className="mt-10 flex items-center justify-center gap-4 reveal-item"
          style={{ "--reveal-index": 2 } as React.CSSProperties}
        >
          <span
            style={{
              fontFamily: "var(--font-helvetica-now)",
              fontSize: "16px",
              fontWeight: 500,
              color: !isCorporate ? "#1D1D1D" : "#6E6E6E",
              transition: "color 0.3s ease",
            }}
          >
            Private
          </span>
          <button
            onClick={() => setIsCorporate(!isCorporate)}
            aria-label="Toggle between events and corporate pricing"
            aria-pressed={isCorporate}
            className="relative w-16 h-8 rounded-full press-scale"
            style={{
              backgroundColor: isCorporate ? "#1D1D1D" : "rgba(29, 29, 29, 0.2)",
            }}
          >
            <div
              className="absolute top-1 w-6 h-6 bg-white rounded-full transition-transform duration-300"
              style={{
                transform: isCorporate ? "translateX(34px)" : "translateX(4px)",
              }}
            />
          </button>
          <span
            style={{
              fontFamily: "var(--font-helvetica-now)",
              fontSize: "16px",
              fontWeight: 500,
              color: isCorporate ? "#1D1D1D" : "#6E6E6E",
              transition: "color 0.3s ease",
            }}
          >
            Corporate
          </span>
        </div>
      </Reveal>

      {/* Pricing Cards */}
      <PricingTiers key={isCorporate ? "corporate" : "private"} tiers={tiers} animate className="max-w-6xl mx-auto" />

      {/* Bottom note */}
      <Reveal>
      <p
        className="text-center mt-12 reveal-item"
        style={{
          fontFamily: "var(--font-helvetica-now)",
          fontSize: "14px",
          fontWeight: 400,
          color: "#6E6E6E",
        }}
      >
        {SETUP_NOTE}
        <br />
        Need something custom?{" "}
        <Link
          href="/contact"
          className="underline hover:opacity-70 transition-opacity"
          style={{ color: "#1D1D1D" }}
        >
          Get in touch
        </Link>
      </p>
      </Reveal>
    </section>
  );
}
