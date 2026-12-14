"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

interface LazyBackgroundProps {
  src: string;
  className?: string;
  style?: CSSProperties;
}

// Start fetching a little before the image scrolls into view.
const LOAD_MARGIN = "400px 0px";

// A cover background image that downloads only when it nears the viewport,
// then fades in once decoded instead of painting top to bottom.
const LazyBackground = ({ src, className = "", style }: LazyBackgroundProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let cancelled = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const image = new window.Image();
        image.src = src;
        image
          .decode()
          .catch(() => undefined)
          .then(() => {
            if (!cancelled) setLoadedSrc(src);
          });
      },
      { rootMargin: LOAD_MARGIN },
    );
    observer.observe(el);
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [src]);

  return (
    <div ref={ref} className={className} style={style}>
      <div
        className="t-img absolute inset-0 bg-cover bg-center"
        data-loaded={loadedSrc ? "" : undefined}
        style={loadedSrc ? { backgroundImage: `url(${loadedSrc})` } : undefined}
      />
    </div>
  );
};

export default LazyBackground;
