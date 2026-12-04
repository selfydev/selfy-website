import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { PhotoWindow } from "../../../src/lib/templates/types";

export interface BlankDrawing {
  readonly widthPx: number;
  readonly heightPx: number;
  readonly dpi: number;
  readonly background: { readonly r: number; readonly g: number; readonly b: number } | null;
  readonly windows: readonly PhotoWindow[];
  readonly safePx: number;
  readonly code: string;
  readonly cutLines: "none" | "vertical-strip" | "horizontal-strip";
  readonly faceZone: boolean;
}

const GUIDE = { r: 77 / 255, g: 168 / 255, b: 255 / 255 }; // #4DA8FF
const LABEL_PT = 6;
const CODE_PT = 5;

/** Geometry in points with a bottom-left origin, shared by PDF and EPS. */
function geometry(d: BlankDrawing) {
  const s = 72 / d.dpi;
  const W = Math.round(d.widthPx * s * 100) / 100;
  const H = Math.round(d.heightPx * s * 100) / 100;
  const rect = (r: PhotoWindow) => ({ x: r.x * s, y: H - (r.y + r.h) * s, w: r.w * s, h: r.h * s });
  const safe = rect({ x: d.safePx, y: d.safePx, w: d.widthPx - 2 * d.safePx, h: d.heightPx - 2 * d.safePx });
  const cuts =
    d.cutLines === "vertical-strip"
      ? [[0, 0, 0, H], [W, 0, W, H]]
      : d.cutLines === "horizontal-strip"
        ? [[0, 0, W, 0], [0, H, W, H]]
        : [];
  const face = rect({ x: d.widthPx / 3, y: d.heightPx / 3, w: d.widthPx / 3, h: d.heightPx / 3 });
  return { s, W, H, rect, safe, cuts, face };
}

export async function buildPdf(d: BlankDrawing): Promise<Uint8Array> {
  const g = geometry(d);
  const doc = await PDFDocument.create();
  doc.setTitle(`Selfy template ${d.code}`);
  const page = doc.addPage([g.W, g.H]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const guide = rgb(GUIDE.r, GUIDE.g, GUIDE.b);

  if (d.background) {
    const { r, g: gg, b } = d.background;
    page.drawRectangle({ x: 0, y: 0, width: g.W, height: g.H, color: rgb(r / 255, gg / 255, b / 255) });
  }
  for (const w of d.windows) {
    const r = g.rect(w);
    page.drawRectangle({ x: r.x, y: r.y, width: r.w, height: r.h, color: rgb(1, 1, 1) });
    page.drawText(`${w.w} x ${w.h}`, { x: r.x + 4, y: r.y + r.h - 4 - LABEL_PT, size: LABEL_PT, font, color: rgb(0.5, 0.5, 0.5) });
  }
  // Guides (hide before export)
  page.drawRectangle({
    x: g.safe.x, y: g.safe.y, width: g.safe.w, height: g.safe.h,
    borderColor: guide, borderWidth: 0.5, borderDashArray: [3, 2],
  });
  for (const [x1, y1, x2, y2] of g.cuts) {
    page.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, thickness: 0.75, color: guide, dashArray: [2, 2] });
  }
  if (d.faceZone) {
    page.drawRectangle({
      x: g.face.x, y: g.face.y, width: g.face.w, height: g.face.h,
      borderColor: guide, borderWidth: 0.5, borderDashArray: [3, 2],
    });
  }
  page.drawText(`selfy ${d.code}  ·  Guides: hide before export`, {
    x: g.safe.x + 2, y: g.safe.y + 2, size: CODE_PT, font, color: guide,
  });
  return doc.save();
}

const f = (n: number) => (Math.round(n * 100) / 100).toString();
const psString = (s: string) => `(${s.replace(/[()\\]/g, (c) => `\\${c}`)})`;

export function buildEps(d: BlankDrawing): string {
  const g = geometry(d);
  const lines: string[] = [
    "%!PS-Adobe-3.0 EPSF-3.0",
    `%%BoundingBox: 0 0 ${Math.round(g.W)} ${Math.round(g.H)}`,
    `%%HiResBoundingBox: 0 0 ${f(g.W)} ${f(g.H)}`,
    `%%Title: Selfy template ${d.code}`,
    "%%Creator: selfy templates build",
    "%%EndComments",
  ];
  if (d.background) {
    const { r, g: gg, b } = d.background;
    lines.push(`${f(r / 255)} ${f(gg / 255)} ${f(b / 255)} setrgbcolor 0 0 ${f(g.W)} ${f(g.H)} rectfill`);
  }
  for (const w of d.windows) {
    const r = g.rect(w);
    lines.push(`1 1 1 setrgbcolor ${f(r.x)} ${f(r.y)} ${f(r.w)} ${f(r.h)} rectfill`);
    lines.push(
      `0.5 0.5 0.5 setrgbcolor /Helvetica findfont ${LABEL_PT} scalefont setfont ${f(r.x + 4)} ${f(r.y + r.h - 4 - LABEL_PT)} moveto ${psString(`${w.w} x ${w.h}`)} show`,
    );
  }
  lines.push("% Guides (hide before export)");
  lines.push(`${f(GUIDE.r)} ${f(GUIDE.g)} ${f(GUIDE.b)} setrgbcolor 0.5 setlinewidth [3 2] 0 setdash`);
  lines.push(`${f(g.safe.x)} ${f(g.safe.y)} ${f(g.safe.w)} ${f(g.safe.h)} rectstroke`);
  for (const [x1, y1, x2, y2] of g.cuts) {
    lines.push(`% cut\nnewpath ${f(x1)} ${f(y1)} moveto ${f(x2)} ${f(y2)} lineto stroke`);
  }
  if (d.faceZone) {
    lines.push(`% face zone\n${f(g.face.x)} ${f(g.face.y)} ${f(g.face.w)} ${f(g.face.h)} rectstroke`);
  }
  lines.push(
    `[] 0 setdash /Helvetica findfont ${CODE_PT} scalefont setfont ${f(g.safe.x + 2)} ${f(g.safe.y + 2)} moveto ${psString(`selfy ${d.code}`)} show`,
  );
  lines.push("showpage", "%%EOF");
  return lines.join("\n") + "\n";
}
