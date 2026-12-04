"use client";

import { useTween } from "./use-tween";
import { formatCm, formatFt, type BackdropType, type Size } from "./pricing";

export const DRAWING_ASPECT = 16 / 10;
/** Feet between the backdrop's right edge and the person's centre line. */
const PERSON_GAP = 1.7;
const PERSON_FT = 5.75;
const BLUE = "#4DA8FF";
const INK = "#1D1D1D";

/** Roller banners sit on their base. */
const ROLLER_LIFT = 0.35;
/** Vinyl stands have adjustable legs: raise the banner so its top clears head height. */
const VINYL_TOP_FT = 6.5;
const VINYL_MIN_LIFT = 0.6;

/** How far the printed area sits above the floor. */
const liftFor = (type: BackdropType, h: number) =>
  type === "roller" ? ROLLER_LIFT : Math.max(VINYL_MIN_LIFT, VINYL_TOP_FT - h);

const line = { vectorEffect: "non-scaling-stroke" as const, fill: "none" };

function Person({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <circle cx={0} cy={-(PERSON_FT - 0.4)} r={0.4} fill="#FFFFFF" stroke={INK} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
      <path
        d="M-0.2 -4.95 L-0.2 -4.8 Q-0.85 -4.72 -0.88 -4.25 L-0.9 -2.85 L-0.64 -2.85 L-0.62 -3.85 L-0.5 -3.85 L-0.46 0 L-0.08 0 L-0.04 -2.55 L0.04 -2.55 L0.08 0 L0.46 0 L0.5 -3.85 L0.62 -3.85 L0.64 -2.85 L0.9 -2.85 L0.88 -4.25 Q0.85 -4.72 0.2 -4.8 L0.2 -4.95 Z"
        fill="#FFFFFF"
        stroke={INK}
        strokeWidth={1.5}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </g>
  );
}

/** Eyelets along the top edge, roughly every 2 ft. */
function eyelets(w: number): number[] {
  const count = Math.max(2, Math.round(w / 2) + 1);
  const left = -w / 2 + 0.15;
  return Array.from({ length: count }, (_: unknown, i: number) => left + (i * (w - 0.3)) / (count - 1));
}

function Hardware({ type, w, h, lift }: { type: BackdropType; w: number; h: number; lift: number }) {
  const show = (t: BackdropType) => ({ opacity: type === t ? 1 : 0, transition: "opacity 250ms ease-out" });
  const left = -w / 2;
  const top = -(lift + h);
  return (
    <>
      <g style={show("roller")}>
        <rect x={left - 0.1} y={-lift} width={w + 0.2} height={lift - 0.05} rx={0.06} stroke={INK} strokeWidth={1.5} {...line} />
        <path d={`M${left + 0.2} 0 L${left + 0.2} -0.05 M${-left - 0.2} 0 L${-left - 0.2} -0.05`} stroke={INK} strokeWidth={3} {...line} />
      </g>
      <g style={show("vinyl")}>
        <path
          d={`M${left - 0.3} 0 L${left - 0.3} ${top - 0.35} L${-left + 0.3} ${top - 0.35} L${-left + 0.3} 0 M${left - 0.75} 0 L${left + 0.15} 0 M${-left - 0.15} 0 L${-left + 0.75} 0`}
          stroke={INK}
          strokeWidth={2}
          {...line}
        />
        {eyelets(w).map((cx) => (
          <circle key={cx} cx={cx} cy={top + 0.15} r={0.06} stroke={INK} strokeWidth={1.2} {...line} />
        ))}
      </g>
    </>
  );
}

function Dimensions({ w, h, lift, unit }: { w: number; h: number; lift: number; unit: number }) {
  const left = -w / 2;
  const top = -(lift + h);
  const tick = unit * 0.5;
  const font = unit * 1.1;
  const dimX = left - unit * 1.6;
  return (
    <g fontFamily="var(--font-helvetica-now)" fontSize={font} fill={INK}>
      <path d={`M${left} ${unit * 1.6} L${-left} ${unit * 1.6} M${left} ${unit * 1.6 - tick} L${left} ${unit * 1.6 + tick} M${-left} ${unit * 1.6 - tick} L${-left} ${unit * 1.6 + tick}`} stroke={BLUE} strokeWidth={1.5} {...line} />
      <text x={0} y={unit * 3.4} textAnchor="middle" fontWeight={500}>
        {formatFt(Math.round(w * 10) / 10)} <tspan fill="#6E6E6E" fontWeight={400}>· {formatCm(w)}</tspan>
      </text>
      <path d={`M${dimX} ${-lift} L${dimX} ${top} M${dimX - tick} ${-lift} L${dimX + tick} ${-lift} M${dimX - tick} ${top} L${dimX + tick} ${top}`} stroke={BLUE} strokeWidth={1.5} {...line} />
      <text x={dimX - unit * 0.8} y={-(lift + h / 2)} textAnchor="end" dominantBaseline="middle" fontWeight={500}>
        {formatFt(Math.round(h * 10) / 10)}
        <tspan x={dimX - unit * 0.8} dy={font * 1.25} fill="#6E6E6E" fontWeight={400}>{formatCm(h)}</tspan>
      </text>
    </g>
  );
}

export interface BackdropDrawingProps {
  type: BackdropType;
  size: Size;
  /** Width / height of the box the drawing fills. */
  aspect?: number;
}

/** A line drawing of the backdrop at scale next to a 5ft 9in person. Resizes and re-frames smoothly. */
export default function BackdropDrawing({ type, size, aspect = DRAWING_ASPECT }: BackdropDrawingProps) {
  const [w, h, lift] = useTween([size.w, size.h, liftFor(type, size.h)]);
  // Frame the scene around whatever is bigger: the backdrop or the person.
  // The person stands just to the right, so the design is never hidden. Centre on backdrop + person.
  const personX = w / 2 + PERSON_GAP;
  const centerX = PERSON_GAP / 2 + 0.2;
  const needW = Math.max(w, 4) + PERSON_GAP + 6.5;
  const needH = Math.max(h + lift, PERSON_FT) + 3.4;
  const viewW = Math.max(needW, needH * aspect);
  const viewH = viewW / aspect;
  const unit = viewW / 60;
  // In a box taller than the scene, lift the floor so the scene sits just below the middle.
  const slack = Math.max(0, viewH - needH);
  const floorFromBottom = unit * 5 + slack * 0.45;

  return (
    <svg
      viewBox={`${centerX - viewW / 2} ${-(viewH - floorFromBottom)} ${viewW} ${viewH}`}
      className="block h-full w-full"
      role="img"
      aria-label={`Backdrop ${formatFt(size.w)} wide by ${formatFt(size.h)} high, shown next to a person 5 feet 9 inches tall`}
    >
      <line x1={-viewW} x2={viewW} y1={0} y2={0} stroke="rgb(0 0 0 / 0.12)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
      <rect x={-w / 2} y={-(lift + h)} width={w} height={h} fill="#FFFFFF" stroke={INK} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
      <rect
        x={-w / 2 + Math.min(0.25, w * 0.05)}
        y={-(lift + h) + Math.min(0.25, h * 0.05)}
        width={Math.max(0, w - Math.min(0.5, w * 0.1))}
        height={Math.max(0, h - Math.min(0.5, h * 0.1))}
        fill="none"
        stroke={BLUE}
        strokeWidth={1}
        strokeDasharray="4 4"
        vectorEffect="non-scaling-stroke"
        opacity={0.7}
      />
      <text x={0} y={-(lift + h * 0.72)} textAnchor="middle" fontSize={unit * 1.1} fill="#6E6E6E" fontFamily="var(--font-helvetica-now)">
        Your design
      </text>
      <Hardware type={type} w={w} h={h} lift={lift} />
      <Person x={personX} />
      <Dimensions w={w} h={h} lift={lift} unit={unit} />
    </svg>
  );
}
