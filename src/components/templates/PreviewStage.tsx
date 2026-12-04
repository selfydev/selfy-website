/* eslint-disable @next/next/no-img-element -- static export; every layer is a plain positioned image */
import type { PhotoWindow, TemplateSpec } from "@/lib/templates/types";

export type SampleName = "couple" | "group" | "solo";

export interface Guides {
  safe: boolean;
  windows: boolean;
  cut: boolean;
}

export interface PreviewStageProps {
  spec: TemplateSpec;
  artworkUrl: string | null;
  sample: SampleName;
  guides: Guides;
  twoUp: boolean;
}

const GUIDE_COLOUR = "#4DA8FF";
const sampleUrl = (s: SampleName) => `/templates/samples/${s}.webp`;

function pct(w: PhotoWindow, spec: TemplateSpec): React.CSSProperties {
  return {
    left: `${(w.x / spec.widthPx) * 100}%`,
    top: `${(w.y / spec.heightPx) * 100}%`,
    width: `${(w.w / spec.widthPx) * 100}%`,
    height: `${(w.h / spec.heightPx) * 100}%`,
  };
}

function cutLines(spec: TemplateSpec): ReadonlyArray<readonly [number, number, number, number]> {
  const { widthPx: W, heightPx: H } = spec;
  if (spec.size === "2x6") return [[0, 0, 0, H], [W, 0, W, H]];
  if (spec.size === "2x6-h") return [[0, 0, W, 0], [0, H, W, H]];
  return [];
}

function GuideLayer({ spec, guides }: { spec: TemplateSpec; guides: Guides }) {
  const { widthPx: W, heightPx: H, safePx } = spec;
  const stroke = Math.max(W, H) / 400;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
      {guides.safe && (
        <rect
          x={safePx} y={safePx} width={W - 2 * safePx} height={H - 2 * safePx}
          fill="none" stroke={GUIDE_COLOUR} strokeWidth={stroke} strokeDasharray={`${stroke * 4} ${stroke * 3}`}
        />
      )}
      {guides.windows &&
        spec.windows.map((w, i) => (
          <rect key={i} x={w.x} y={w.y} width={w.w} height={w.h} fill="none" stroke={GUIDE_COLOUR} strokeWidth={stroke} />
        ))}
      {guides.cut &&
        cutLines(spec).map(([x1, y1, x2, y2], i) => (
          <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#E5484D" strokeWidth={stroke * 2} strokeDasharray={`${stroke * 6} ${stroke * 4}`} />
        ))}
    </svg>
  );
}

function Sheet({ spec, artworkUrl, sample, guides }: Omit<PreviewStageProps, "twoUp">) {
  const isOverlay = spec.kind === "digital";
  return (
    <div
      className="relative w-full overflow-hidden bg-white shadow-[0_2px_20px_rgba(0,0,0,0.12)]"
      style={{ aspectRatio: `${spec.widthPx} / ${spec.heightPx}` }}
    >
      {isOverlay ? (
        <>
          <img src={sampleUrl(sample)} alt="" className="absolute inset-0 h-full w-full object-cover" />
          {artworkUrl && <img src={artworkUrl} alt="Your overlay" className="absolute inset-0 h-full w-full" />}
        </>
      ) : (
        <>
          <img src={artworkUrl ?? spec.preview} alt={artworkUrl ? "Your artwork" : ""} className="absolute inset-0 h-full w-full" />
          {spec.windows.map((w, i) => (
            <img key={i} src={sampleUrl(sample)} alt="" className="absolute object-cover" style={pct(w, spec)} />
          ))}
        </>
      )}
      <GuideLayer spec={spec} guides={guides} />
    </div>
  );
}

export default function PreviewStage({ twoUp, ...props }: PreviewStageProps) {
  const strip = props.spec.size === "2x6" || props.spec.size === "2x6-h";
  if (!twoUp || !strip) return <Sheet {...props} />;
  const side = props.spec.size === "2x6";
  return (
    <figure className="w-full">
      <div className={`flex ${side ? "flex-row" : "flex-col"} gap-0`}>
        <div className="flex-1"><Sheet {...props} /></div>
        <div className="flex-1"><Sheet {...props} /></div>
      </div>
      <figcaption className="mt-3 text-center text-[13px] text-[#6E6E6E]">
        How it prints: two strips on one {side ? "4×6" : "6×4"} sheet, cut along the red line.
      </figcaption>
    </figure>
  );
}
