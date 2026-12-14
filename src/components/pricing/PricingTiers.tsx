"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Reveal from "@/components/Reveal";
import type { PricingTier } from "@/lib/pricing-data";

// Shared by the homepage pricing section and the pricing page. The first three tiers are the main
// cards: on large screens each card spans five rows of one shared grid (subgrid), so names,
// descriptions, prices, feature lists and buttons line up across cards whatever their length.
// Any further tiers sit underneath as wide cards.

const MAIN_COUNT = 3;
const font = { fontFamily: "var(--font-helvetica-now)" };
const INK = "#1D1D1D";
const MUTED = "#6E6E6E";

function useAnimatedPrice(target: number, enabled: boolean, duration = 600) {
  const [shown, setShown] = useState(target);
  const shownRef = useRef(target);

  useEffect(() => {
    if (!enabled) {
      shownRef.current = target;
      return;
    }
    const start = shownRef.current;
    let startTime: number | null = null;
    let frame = 0;
    const step = (now: number) => {
      if (startTime === null) startTime = now;
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = Math.round(start + (target - start) * eased);
      shownRef.current = value;
      setShown(value);
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, enabled, duration]);

  return enabled ? shown : target;
}

function Price({ tier, dark, animate, size = 48 }: { tier: PricingTier; dark: boolean; animate: boolean; size?: number }) {
  const shown = useAnimatedPrice(tier.price, animate);
  return (
    <div>
      <p style={{ ...font, fontSize: `${size}px`, fontWeight: 600, lineHeight: 1.1, color: dark ? "#FFFFFF" : INK }}>
        {tier.prefix ? (
          <span style={{ fontSize: "16px", fontWeight: 500, marginRight: "6px" }}>{tier.prefix}</span>
        ) : null}
        £{shown.toLocaleString("en-GB")}
      </p>
      <p className="mt-2" style={{ ...font, fontSize: "14px", color: dark ? "rgba(255, 255, 255, 0.6)" : MUTED }}>
        {tier.unit}
      </p>
    </div>
  );
}

function Features({ features, dark, className = "" }: { features: string[]; dark: boolean; className?: string }) {
  return (
    <ul className={`gap-y-3 ${className}`}>
      {features.map((feature) => (
        <li key={feature} className="flex items-start gap-3">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="flex-shrink-0 mt-0.5" aria-hidden="true">
            <path
              d="M16.667 5L7.5 14.167 3.333 10"
              stroke={dark ? "#FFFFFF" : INK}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span style={{ ...font, fontSize: "15px", color: dark ? "rgba(255, 255, 255, 0.8)" : INK }}>{feature}</span>
        </li>
      ))}
    </ul>
  );
}

function Cta({ tier, dark, href, className = "" }: { tier: PricingTier; dark: boolean; href: string; className?: string }) {
  return (
    <Link
      href={href}
      className={`block py-4 px-8 rounded-full text-sm font-medium text-center press-scale hover:opacity-80 ${className}`}
      style={{ ...font, backgroundColor: dark ? "#FFFFFF" : INK, color: dark ? INK : "#FFFFFF" }}
    >
      {tier.cta}
    </Link>
  );
}

function MainCard({ tier, index, surface, animate, href }: CardProps) {
  const dark = Boolean(tier.highlighted);
  return (
    <div
      className="relative flex flex-col rounded-2xl p-8 reveal-item lg:grid lg:grid-rows-subgrid lg:row-span-5 lg:gap-y-0"
      style={{ backgroundColor: dark ? INK : surface, "--reveal-index": Math.min(index, 5) } as React.CSSProperties}
    >
      {dark && (
        <div
          className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full text-xs font-medium whitespace-nowrap"
          style={{ ...font, backgroundColor: "#FFFFFF", color: INK, boxShadow: "0 1px 2px rgba(0, 0, 0, 0.08)" }}
        >
          Most Popular
        </div>
      )}
      <h3 style={{ ...font, fontSize: "24px", fontWeight: 500, color: dark ? "#FFFFFF" : INK }}>{tier.name}</h3>
      <p className="mt-2 mb-6" style={{ ...font, fontSize: "14px", color: dark ? "rgba(255, 255, 255, 0.6)" : MUTED }}>
        {tier.description}
      </p>
      <div className="mb-8">
        <Price tier={tier} dark={dark} animate={animate} />
      </div>
      <Features features={tier.features} dark={dark} className="flex flex-col mb-8" />
      <Cta tier={tier} dark={dark} href={href} className="w-full self-end" />
    </div>
  );
}

function WideCard({ tier, index, surface, animate, href, alone }: CardProps & { alone: boolean }) {
  const header = (
    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-6">
      <div>
        <h3 style={{ ...font, fontSize: "24px", fontWeight: 500, color: INK }}>{tier.name}</h3>
        <p className="mt-2" style={{ ...font, fontSize: "14px", color: MUTED }}>
          {tier.description}
        </p>
      </div>
      <div className="sm:text-right">
        <Price tier={tier} dark={false} animate={animate} size={36} />
      </div>
    </div>
  );
  const style = { backgroundColor: surface, "--reveal-index": Math.min(index, 5) } as React.CSSProperties;
  if (alone) {
    return (
      <div className="rounded-2xl p-8 reveal-item flex flex-col gap-8" style={style}>
        {header}
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <Features features={tier.features} dark={false} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 lg:flex-1 gap-x-6" />
          <Cta tier={tier} dark={false} href={href} className="lg:w-64 lg:flex-shrink-0" />
        </div>
      </div>
    );
  }
  // Side by side: header, features and button share rows with the neighbouring card (subgrid).
  return (
    <div className="rounded-2xl p-8 reveal-item flex flex-col gap-8 md:grid md:grid-rows-subgrid md:row-span-3 md:gap-y-8" style={style}>
      {header}
      <Features features={tier.features} dark={false} className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 content-start" />
      <Cta tier={tier} dark={false} href={href} className="w-full self-end" />
    </div>
  );
}

type CardProps = { tier: PricingTier; index: number; surface: string; animate: boolean; href: string };

export default function PricingTiers({
  tiers,
  surface = "#FFFFFF",
  animate = false,
  href = "/contact",
  className = "",
}: {
  tiers: PricingTier[];
  /** Card colour for the light cards: white on grey sections, light grey on white ones. */
  surface?: string;
  /** Count the prices up when the tiers change (the homepage toggle). */
  animate?: boolean;
  href?: string;
  className?: string;
}) {
  const main = tiers.slice(0, MAIN_COUNT);
  const extra = tiers.slice(MAIN_COUNT);
  return (
    <div className={`flex flex-col gap-6 ${className}`}>
      <Reveal className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {main.map((tier, index) => (
          <MainCard key={tier.name} tier={tier} index={index} surface={surface} animate={animate} href={href} />
        ))}
      </Reveal>
      {extra.length > 0 && (
        <Reveal className={`grid grid-cols-1 gap-6 ${extra.length > 1 ? "md:grid-cols-2" : ""}`}>
          {extra.map((tier, index) => (
            <WideCard
              key={tier.name}
              tier={tier}
              index={index}
              surface={surface}
              animate={animate}
              href={href}
              alone={extra.length === 1}
            />
          ))}
        </Reveal>
      )}
    </div>
  );
}
