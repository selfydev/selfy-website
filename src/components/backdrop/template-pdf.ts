/**
 * Builds a print template as a small vector PDF: finished size at 1:1, 3 mm bleed, a safe area
 * and short instructions, all on one "guides" layer the client can hide before exporting.
 * No dependencies; standard Helvetica needs no embedding.
 */

export interface TemplateSpec {
  /** Shown on the template, e.g. "Roller banner". */
  readonly product: string;
  /** Finished (trim) size in mm. */
  readonly w: number;
  readonly h: number;
  /** Text and logos stay this far inside the trim, in mm. */
  readonly safe: number;
  /** Optional band at the bottom to keep key text out of, in mm (roller banner base). */
  readonly lowZone?: number;
}

export const BLEED_MM = 3;
const PT_PER_MM = 72 / 25.4;
const BLUE = "0.302 0.659 1";
const INK = "0.114 0.114 0.114";

const pt = (mm: number) => +(mm * PT_PER_MM).toFixed(2);
const esc = (s: string) => s.replace(/[\\()]/g, (c) => `\\${c}`);
const ftLabel = (mm: number) => (Math.round((mm / 304.8) * 10) / 10).toString();

export function templateLines(spec: TemplateSpec): string[] {
  const lines = [
    `${spec.product}, ${spec.w} x ${spec.h} mm (${ftLabel(spec.w)} x ${ftLabel(spec.h)} ft) finished size.`,
    `Artwork size with bleed: ${spec.w + BLEED_MM * 2} x ${spec.h + BLEED_MM * 2} mm. Scale 1:1.`,
    "",
    `Blue band: ${BLEED_MM} mm bleed. Run backgrounds out to the outer edge.`,
    "Dashed line: safe area. Keep text and logos inside it.",
  ];
  if (spec.lowZone) lines.push("Grey band: near the floor and the base. Keep key text above it.");
  lines.push(
    "Images: 150 dpi or more at full size. CMYK if you can.",
    "Hide or delete the Selfy guides layer before you export.",
    "Send a print-ready PDF to booking@selfy.photo",
  );
  return lines;
}

function content(spec: TemplateSpec): string {
  const W = pt(spec.w + BLEED_MM * 2);
  const H = pt(spec.h + BLEED_MM * 2);
  const b = pt(BLEED_MM);
  const tw = pt(spec.w);
  const th = pt(spec.h);
  const s = pt(spec.safe);
  const low = spec.lowZone ? pt(spec.lowZone) : 0;
  const stroke = +Math.max(1, Math.min(tw, th) / 800).toFixed(2);
  const dash = +(stroke * 8).toFixed(2);
  const base = Math.min(tw, th);
  const titleSize = +(base * 0.04).toFixed(1);
  const bodySize = +(base * 0.02).toFixed(1);
  const x = b + s + bodySize;
  let y = H - b - s - titleSize * 1.6;

  const ops = [
    "/OC /OC1 BDC",
    `${BLUE} rg 0 0 ${W} ${H} re ${b} ${b} ${tw} ${th} re f*`,
    low ? `0.92 0.92 0.92 rg ${b} ${b} ${tw} ${low} re f` : "",
    `${INK} RG ${stroke} w ${b} ${b} ${tw} ${th} re S`,
    `${BLUE} RG [${dash} ${dash}] 0 d ${b + s} ${b + s + low} ${tw - s * 2} ${th - s * 2 - low} re S [] 0 d`,
    `BT ${INK} rg /F2 ${titleSize} Tf ${x} ${y.toFixed(2)} Td (Selfy backdrop template) Tj ET`,
  ];
  y -= titleSize * 1.4;
  for (const line of templateLines(spec)) {
    y -= bodySize * 1.5;
    if (line) ops.push(`BT ${INK} rg /F1 ${bodySize} Tf ${x} ${y.toFixed(2)} Td (${esc(line)}) Tj ET`);
  }
  ops.push("EMC");
  return ops.filter(Boolean).join("\n");
}

/** The PDF as a binary string (ASCII only). */
export function templatePdf(spec: TemplateSpec): string {
  const W = pt(spec.w + BLEED_MM * 2);
  const H = pt(spec.h + BLEED_MM * 2);
  const b = pt(BLEED_MM);
  const stream = content(spec);
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R /OCProperties << /OCGs [5 0 R] /D << /Order [5 0 R] /ON [5 0 R] >> >> >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /BleedBox [0 0 ${W} ${H}] /TrimBox [${b} ${b} ${+(W - b).toFixed(2)} ${+(H - b).toFixed(2)}] /Resources << /Font << /F1 6 0 R /F2 7 0 R >> /Properties << /OC1 5 0 R >> >> /Contents 4 0 R >>`,
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /OCG /Name (Selfy guides) >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
  ];
  let out = "%PDF-1.5\n";
  const offsets = objects.map((body, i) => {
    const at = out.length;
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return at;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  out += offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return out;
}

export function templateFileName(product: string, w: number, h: number): string {
  return `selfy-${product.toLowerCase().replace(/\s+/g, "-")}-${w}x${h}mm-template.pdf`;
}
