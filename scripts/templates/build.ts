/**
 * Builds the template downloads, previews and data for /templates/.
 * Runs locally, never in the Vercel build. Output is committed.
 *
 *   npm run templates:build -- [--src <dir>] [--examples <dir>] [--out <repo root>]
 */
import { createWriteStream, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join } from "node:path";
import { initializeCanvas, readPsd, writePsdBuffer, type Layer, type Psd } from "ag-psd";
import archiver from "archiver";
import sharp from "sharp";
import { LAYOUT_CODES, OVERLAY_CODE } from "../../src/lib/templates/codes";
import { detectWindows } from "../../src/lib/templates/detect-windows";
import { sizeFromPixels } from "../../src/lib/templates/spec";
import type { DownloadFile, FileFormat, PhotoWindow, PrintSize, TemplateSize } from "../../src/lib/templates/types";
import { setPsdResolution } from "./lib/psd-resolution";
import { buildEps, buildPdf, type BlankDrawing } from "./lib/vector-blank";

const PRINT_DPI = 300;
const PRINT_SAFE_PX = 38;
const OVERLAY_PX = 2048;
const OVERLAY_SAFE_PX = 64;
const PREVIEW_LONG_EDGE = 1200;
const LABEL_TOLERANCE_PX = 2;
const FORMATS: readonly FileFormat[] = ["psd", "pdf", "ai", "eps"];
const PRINT_SIZES: readonly PrintSize[] = ["4x6", "6x4", "2x6", "2x6-h"];

interface Args { src: string; examples: string | null; out: string }
interface Layout {
  salsaName: string; code: string; size: TemplateSize; widthPx: number; heightPx: number;
  windows: readonly PhotoWindow[]; preview: string; downloads: DownloadFile[];
}
interface Example {
  id: string; salsaName: string | null; size: TemplateSize; widthPx: number; heightPx: number;
  windows: readonly PhotoWindow[]; preview: string;
}

// ag-psd needs ImageData; Node has none, so supply a plain object.
initializeCanvas(
  () => { throw new Error("Canvas is not available in the build script"); },
  (width, height) => ({ width, height, data: new Uint8ClampedArray(width * height * 4), colorSpace: "srgb" }) as ImageData,
);

function parseArgs(argv: readonly string[]): Args {
  const get = (flag: string) => {
    const i = argv.indexOf(flag);
    return i >= 0 ? argv[i + 1] ?? null : null;
  };
  return {
    src: get("--src") ?? join(homedir(), "Documents/Selfy/templates-source/blank"),
    examples: get("--examples"),
    out: get("--out") ?? process.cwd(),
  };
}

function fail(message: string): never {
  console.error(`\n✗ ${message}`);
  process.exit(1);
}

function textLayerSizes(layers: readonly Layer[] | undefined): Array<{ w: number; h: number }> {
  return (layers ?? []).flatMap((l) => {
    const own = /^(\d+) x (\d+)$/i.exec(l.name ?? "");
    const mine = own ? [{ w: Number(own[1]), h: Number(own[2]) }] : [];
    return [...mine, ...textLayerSizes(l.children)];
  });
}

function crossCheck(file: string, windows: readonly PhotoWindow[], labels: Array<{ w: number; h: number }>) {
  for (const label of labels) {
    const ok = windows.some(
      (w) => Math.abs(w.w - label.w) <= LABEL_TOLERANCE_PX && Math.abs(w.h - label.h) <= LABEL_TOLERANCE_PX,
    );
    if (!ok) {
      fail(`${file}: label ${label.w} x ${label.h} matches no detected window.\n  Detected: ${JSON.stringify(windows)}`);
    }
  }
}

function readComposite(path: string): Psd & { imageData: ImageData } {
  const psd = readPsd(readFileSync(path), { useImageData: true, skipThumbnail: true, skipLayerImageData: true });
  if (!psd.imageData) fail(`${basename(path)}: no composite image. Re-save with Maximize Compatibility.`);
  return psd as Psd & { imageData: ImageData };
}

async function writePreview(rgba: Uint8ClampedArray, w: number, h: number, file: string) {
  const resize = w >= h ? { width: PREVIEW_LONG_EDGE } : { height: PREVIEW_LONG_EDGE };
  await sharp(Buffer.from(rgba.buffer, rgba.byteOffset, rgba.byteLength), { raw: { width: w, height: h, channels: 4 } })
    .resize(resize)
    .webp({ quality: 80 })
    .toFile(file);
}

function cutLinesFor(size: TemplateSize): BlankDrawing["cutLines"] {
  if (size === "2x6") return "vertical-strip";
  if (size === "2x6-h") return "horizontal-strip";
  return "none";
}

function downloadsFor(blankDir: string, code: string): DownloadFile[] {
  return FORMATS.flatMap((format) => {
    const file = join(blankDir, `selfy-${code}.${format}`);
    return existsSync(file)
      ? [{ format, url: `/templates/blank/selfy-${code}.${format}`, bytes: statSync(file).size }]
      : [];
  });
}

async function buildPrintLayout(path: string, dirs: { blank: string; previews: string }): Promise<Layout | null> {
  const file = basename(path);
  const salsaName = file.replace(/\.psd$/i, "");
  if (salsaName.includes("6x6")) return null;
  const code = LAYOUT_CODES[salsaName] ?? fail(`${file}: no layout code. Add it to src/lib/templates/codes.ts.`);
  const psd = readComposite(path);
  const size = sizeFromPixels(psd.width, psd.height) ?? fail(`${file}: unsupported size ${psd.width}×${psd.height}.`);
  const windows = detectWindows(psd.imageData.data, psd.width, psd.height);
  crossCheck(file, windows, textLayerSizes(psd.children));

  writeFileSync(join(dirs.blank, `selfy-${code}.psd`), setPsdResolution(new Uint8Array(readFileSync(path)), PRINT_DPI));
  const d = psd.imageData.data;
  const at = (4 * psd.width + 4) * 4;
  const drawing: BlankDrawing = {
    widthPx: psd.width, heightPx: psd.height, dpi: PRINT_DPI,
    background: { r: d[at], g: d[at + 1], b: d[at + 2] },
    windows, safePx: PRINT_SAFE_PX, code, cutLines: cutLinesFor(size), faceZone: false,
  };
  writeFileSync(join(dirs.blank, `selfy-${code}.pdf`), await buildPdf(drawing));
  writeFileSync(join(dirs.blank, `selfy-${code}.eps`), buildEps(drawing));
  const preview = `${code.toLowerCase()}.webp`;
  await writePreview(d, psd.width, psd.height, join(dirs.previews, preview));
  return {
    salsaName, code, size, widthPx: psd.width, heightPx: psd.height, windows,
    preview: `/templates/previews/${preview}`, downloads: downloadsFor(dirs.blank, code),
  };
}

/** RGBA buffer with the overlay guides (safe area and face zone) as 4px outlines. */
function overlayGuides(background: (x: number, y: number) => [number, number, number, number]): Uint8ClampedArray {
  const px = new Uint8ClampedArray(OVERLAY_PX * OVERLAY_PX * 4);
  for (let y = 0; y < OVERLAY_PX; y++)
    for (let x = 0; x < OVERLAY_PX; x++) px.set(background(x, y), (y * OVERLAY_PX + x) * 4);
  const guide: [number, number, number, number] = [77, 168, 255, 153];
  const outline = (r: PhotoWindow) => {
    for (let t = 0; t < 4; t++) {
      for (let x = r.x; x < r.x + r.w; x++) {
        px.set(guide, ((r.y + t) * OVERLAY_PX + x) * 4);
        px.set(guide, ((r.y + r.h - 1 - t) * OVERLAY_PX + x) * 4);
      }
      for (let y = r.y; y < r.y + r.h; y++) {
        px.set(guide, (y * OVERLAY_PX + r.x + t) * 4);
        px.set(guide, (y * OVERLAY_PX + r.x + r.w - 1 - t) * 4);
      }
    }
  };
  const third = Math.round(OVERLAY_PX / 3);
  outline({ x: OVERLAY_SAFE_PX, y: OVERLAY_SAFE_PX, w: OVERLAY_PX - 2 * OVERLAY_SAFE_PX, h: OVERLAY_PX - 2 * OVERLAY_SAFE_PX });
  outline({ x: third, y: third, w: third, h: third });
  return px;
}

async function buildOverlay(dirs: { blank: string; previews: string }): Promise<Layout> {
  const code = OVERLAY_CODE;
  const empty = (): ImageData =>
    ({ width: OVERLAY_PX, height: OVERLAY_PX, data: new Uint8ClampedArray(OVERLAY_PX * OVERLAY_PX * 4), colorSpace: "srgb" }) as ImageData;
  const guides = overlayGuides(() => [0, 0, 0, 0]);
  const guidesImage = { ...empty(), data: guides } as ImageData;
  const psd: Psd = {
    width: OVERLAY_PX, height: OVERLAY_PX, imageData: guidesImage,
    imageResources: { resolutionInfo: { horizontalResolution: 72, horizontalResolutionUnit: "PPI", widthUnit: "Inches", verticalResolution: 72, verticalResolutionUnit: "PPI", heightUnit: "Inches" } },
    children: [
      { name: "Artwork", top: 0, left: 0, imageData: empty() },
      { name: "Guides (hide before export)", top: 0, left: 0, imageData: guidesImage },
    ],
  };
  writeFileSync(join(dirs.blank, `selfy-${code}.psd`), writePsdBuffer(psd, { generateThumbnail: false }));
  const drawing: BlankDrawing = {
    widthPx: OVERLAY_PX, heightPx: OVERLAY_PX, dpi: 72, background: null, windows: [],
    safePx: OVERLAY_SAFE_PX, code, cutLines: "none", faceZone: true,
  };
  writeFileSync(join(dirs.blank, `selfy-${code}.pdf`), await buildPdf(drawing));
  writeFileSync(join(dirs.blank, `selfy-${code}.eps`), buildEps(drawing));
  const checker = overlayGuides((x, y) => ((Math.floor(x / 64) + Math.floor(y / 64)) % 2 ? [235, 235, 235, 255] : [250, 250, 250, 255]));
  const preview = `${code.toLowerCase()}.webp`;
  await writePreview(checker, OVERLAY_PX, OVERLAY_PX, join(dirs.previews, preview));
  return {
    salsaName: "Selfy Overlay 2048", code, size: "overlay-1x1", widthPx: OVERLAY_PX, heightPx: OVERLAY_PX,
    windows: [], preview: `/templates/previews/${preview}`, downloads: downloadsFor(dirs.blank, code),
  };
}

async function buildExamples(dir: string, previews: string): Promise<Example[]> {
  const files = readdirSync(dir).filter((f) => f.toLowerCase().endsWith(".psd")).sort();
  const out: Example[] = [];
  for (const f of files) {
    const psd = readComposite(join(dir, f));
    const size = sizeFromPixels(psd.width, psd.height) ?? fail(`${f}: unsupported size ${psd.width}×${psd.height}.`);
    const stem = f.replace(/\.psd$/i, "");
    const suffix = stem.includes("_") ? stem.slice(stem.lastIndexOf("_") + 1) : stem;
    const id = `ex-${stem.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
    await writePreview(psd.imageData.data, psd.width, psd.height, join(previews, `${id}.webp`));
    out.push({
      id, salsaName: LAYOUT_CODES[suffix] ? suffix : null, size, widthPx: psd.width, heightPx: psd.height,
      windows: size === "overlay-1x1" ? [] : detectWindows(psd.imageData.data, psd.width, psd.height),
      preview: `/templates/previews/${id}.webp`,
    });
  }
  return out;
}

function zip(files: readonly string[], target: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const stream = createWriteStream(target);
    const archive = archiver("zip", { zlib: { level: 9 } });
    stream.on("close", () => resolve(archive.pointer()));
    archive.on("error", reject);
    archive.pipe(stream);
    for (const f of files) archive.file(f, { name: basename(f) });
    void archive.finalize();
  });
}

async function buildZips(layouts: readonly Layout[], blank: string) {
  const zipsDir = join(blank, "zips");
  mkdirSync(zipsDir, { recursive: true });
  const entries = await Promise.all(
    PRINT_SIZES.map(async (size) => {
      const files = layouts
        .filter((l) => l.size === size)
        .flatMap((l) => l.downloads.map((d) => join(blank, basename(d.url))));
      const name = `selfy-${size}-blanks.zip`;
      const bytes = await zip(files, join(zipsDir, name));
      return [size, { url: `/templates/blank/zips/${name}`, bytes }] as const;
    }),
  );
  return Object.fromEntries(entries);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!existsSync(args.src)) fail(`Source folder not found: ${args.src}`);
  const dirs = { blank: join(args.out, "public/templates/blank"), previews: join(args.out, "public/templates/previews") };
  mkdirSync(dirs.blank, { recursive: true });
  mkdirSync(dirs.previews, { recursive: true });

  const psds = readdirSync(args.src).filter((f) => f.toLowerCase().endsWith(".psd")).sort();
  const layouts: Layout[] = [];
  for (const f of psds) {
    const layout = await buildPrintLayout(join(args.src, f), dirs);
    if (layout) layouts.push(layout);
  }
  layouts.push(await buildOverlay(dirs));
  const examples = args.examples ? await buildExamples(args.examples, dirs.previews) : [];
  const zips = await buildZips(layouts, dirs.blank);

  const json = { generatedAt: new Date().toISOString(), layouts: [...layouts].sort((a, b) => a.code.localeCompare(b.code)), examples, zips };
  writeFileSync(join(args.out, "src/data/templates.generated.json"), JSON.stringify(json, null, 2) + "\n");
  console.table(json.layouts.map((l) => ({ code: l.code, salsa: l.salsaName, size: l.size, windows: l.windows.length, files: l.downloads.map((d) => d.format).join(",") })));
  console.log(`✓ ${layouts.length} layouts, ${examples.length} examples`);
}

main().catch((e: unknown) => fail(e instanceof Error ? e.stack ?? e.message : String(e)));
