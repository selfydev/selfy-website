"use client";

import { useEffect, useRef } from "react";
import { preload } from "react-dom";
import Link from "next/link";

const features = [
  {
    title: "Award-winning design",
    subtitle: "Built for modern events",
  },
  {
    title: "Seamless guest experience",
    subtitle: "SmartCapture™ technology",
  },
  {
    title: "Live insights & analytics",
    subtitle: "Know your users",
  },
];

// Autoplay can start before hydration, so check the current state as well as listening.
const useFadeInWhenPlaying = () => {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const markPlaying = () => video.setAttribute("data-playing", "");
    if (!video.paused && video.readyState >= 3) {
      markPlaying();
      return;
    }
    video.addEventListener("playing", markPlaying, { once: true });
    return () => video.removeEventListener("playing", markPlaying);
  }, []);
  return ref;
};

const HERO_POSTER = "/videos/hero-poster.JPG";

const Hero = () => {
  // Fetch the poster first, ahead of scripts and lower images, so the hero paints quickly.
  preload(HERO_POSTER, { as: "image", fetchPriority: "high" });
  const videoRef = useFadeInWhenPlaying();
  return (
    <section className="relative w-full h-[100svh] lg:h-screen overflow-hidden">
      {/* Video Background */}
      {/* Poster underneath; the video fades in over it once frames are playing. */}
      <div
        className="absolute inset-0 bg-[#141414] bg-cover bg-center"
        style={{ backgroundImage: `url(${HERO_POSTER})` }}
        aria-hidden="true"
      />
      <video
        autoPlay
        muted
        loop
        playsInline
        aria-hidden="true"
        className="t-video absolute inset-0 w-full h-full object-cover"
        poster={HERO_POSTER}
        ref={videoRef}
      >
        <source src="/videos/hero.mp4" type="video/mp4" />
      </video>

      {/* Black Overlay */}
      <div className="absolute inset-0 bg-black/30" aria-hidden="true" />

      {/* Content Container */}
      <div className="relative z-10 h-full flex flex-col justify-between px-6 lg:px-24">
        {/* Main Content - Centered vertically with offset */}
        <div className="flex-1 flex items-center pt-16 lg:pt-20">
          <div>
            {/* Headline */}
            <h1 className="animate-fade-in-up font-[family-name:var(--font-helvetica-now)] text-5xl sm:text-6xl md:text-7xl lg:text-[120px] font-medium text-white leading-[0.95] tracking-[-3px] max-w-4xl">
              Moments,
              <br />
              reinvented
            </h1>

            {/* Subheadline */}
            <p
              className="animate-fade-in-up animation-delay-100 mt-4 lg:mt-6 text-base sm:text-lg md:text-xl max-w-md leading-relaxed"
              style={{ color: "rgba(248, 248, 245, 0.6)" }}
            >
              Meet the open-air photo booth that captures joy, connection, and
              insights - effortlessly.
            </p>

            {/* CTA Button */}
            <Link
              href="/#discover"
              className="animate-fade-in-up animation-delay-200 press-scale inline-block mt-6 lg:mt-8 px-8 py-4 bg-white text-black text-sm font-medium rounded-full hover:bg-white/90"
            >
              Discover Selfy
            </Link>
          </div>
        </div>

        {/* Bottom Features Bar */}
        <div className="pb-5 md:pb-6 animate-fade-in-up animation-delay-300">
          <div
            className="h-px w-full mb-4 md:mb-5"
            style={{ backgroundColor: "rgba(248, 248, 245, 0.15)" }}
            aria-hidden="true"
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-8">
            {features.map((feature, index) => (
              <div key={index} className="flex items-center sm:items-start gap-3">
                {/* Feature Icon Placeholder */}
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white/10 flex items-center justify-center flex-shrink-0">
                  <div className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-white/30" />
                </div>
                <div>
                  <h2 className="text-white text-sm font-semibold">
                    {feature.title}
                  </h2>
                  <p className="text-white/60 text-sm">{feature.subtitle}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
