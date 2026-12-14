"use client";

import { useEffect, useRef } from "react";

interface LazyVideoProps {
  src: string;
  className?: string;
}

// Start loading a little before the video scrolls into view.
const LOAD_MARGIN = "300px 0px";

// A muted background loop that downloads nothing until it nears the viewport,
// plays only while on screen, and fades in once frames are ready. Copies hidden
// with display:none (mobile vs desktop layouts) never intersect, so they never load.
const LazyVideo = ({ src, className = "" }: LazyVideoProps) => {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const markPlaying = () => video.setAttribute("data-playing", "");
    video.addEventListener("playing", markPlaying, { once: true });

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (!video.src) video.src = src;
          video.play().catch(() => {
            // Autoplay refused (e.g. low power mode): the poster area stays as is.
          });
        } else if (video.src) {
          video.pause();
        }
      },
      { rootMargin: LOAD_MARGIN },
    );
    observer.observe(video);
    return () => {
      observer.disconnect();
      video.removeEventListener("playing", markPlaying);
    };
  }, [src]);

  // The dark wrapper holds the space while the video loads, so it fades in from
  // the page's dark tone rather than from white.
  const position = className.includes("absolute") ? "" : "relative";
  return (
    <div className={`${position} overflow-hidden bg-[#141414] ${className}`} aria-hidden="true">
      <video
        ref={ref}
        muted
        loop
        playsInline
        preload="none"
        className="t-video absolute inset-0 h-full w-full object-cover"
      />
    </div>
  );
};

export default LazyVideo;
