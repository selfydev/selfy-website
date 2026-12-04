# Templates Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship an unlisted `/templates/` page on selfy.photo where booked clients find, preview and download blank Selfy print and overlay templates, choose a layout, or ask Selfy to design it, with automatic emails to booking@selfy.photo.

**Architecture:** A local build script reads the blank PSDs, detects photo windows, and writes downloads, previews and a generated JSON file. All of these are committed to the repo. The static Next.js page reads a typed data module (the generated JSON plus a hand-written code table) and does everything else in the browser: filtering, live preview, artwork checks and layout matching. Notifications go to a second Formspree form.

**Tech Stack:**
- Next.js 16 App Router (`output: "export"`), React 19, TypeScript 5, Tailwind 4, `@base-ui/react` Dialog.
- New dev dependencies: `vitest`, `@vitest/coverage-v8`, `tsx`, `ag-psd`, `sharp`, `pdf-lib`, `archiver`, `@types/archiver`.

**Spec:** `docs/plans/templates-page.md` (approved 4 Dec 2026). Read it before starting any task.

## Global Constraints

- The site stays static: `output: "export"`, no route handlers and no server code. The build script runs locally and is never part of `next build`.
- Template notifications post to a **second Formspree form delivering to booking@selfy.photo**. Never use the existing endpoint `https://formspree.io/f/xlgqjlaw`.
- The page is unlisted:
  - metadata `robots: { index: false, follow: false }`;
  - not in `src/app/sitemap.ts`, the Header, the Footer, or as a disallow in `src/app/robots.ts`.
- Download formats are PSD, PDF, AI and EPS only. No PNG downloads.
- 6×6 layouts are excluded everywhere.
- Print specs:
  - 300 DPI;
  - mm = px ÷ 300 × 25.4, rounded to 1 decimal place;
  - safe area 38 px (3.2 mm);
  - bleed is shown as "Built into the template".
- Overlay: 2048 × 2048 px, safe area 64 px, code `OVERLAY`.
- Layout codes are taken from the table in Task 4 and never reused. File names are `selfy-<CODE>.<ext>`.
- Copy has no em dashes. Copy uses UK spelling. Artwork goes to `booking@selfy.photo`. Design by Selfy is free ("Design it for me (free)").
- Styling follows existing pages:
  - Header, Footer, Reveal, FinalCTA;
  - Helvetica Now headings, Inter body;
  - colours `#1D1D1D`, `#F5F5F5`, `#141414`, `#888888`;
  - padding `px-6 lg:px-24`.
- Don't mutate: lib functions return new objects and arrays.
- Client artwork never leaves the browser. Only the email, event date, layout code and brief text are sent.
- Coverage of `src/lib/templates/**` and `scripts/templates/lib/**` is at least 80%.
- Work on branch `feat/templates-page`. Commits use `dev@selfy.photo`, follow the format `<type>: <description>`, and end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Don't push unless Sam asks.

## Review Focus

1. **Bad or stale URL parameters** (`?size=6x6`, `?layout=ZZZ`, `?photos=abc`) are ignored, and the page falls back to its defaults without throwing. Tested in Task 7.
2. **`localStorage` is unavailable or throws** (Safari private mode, blocked storage). The email panel still works for the session and nothing crashes. Tested in Task 6.
3. **An awkward dropped file**: a 60 MB PNG, a HEIC from an iPhone, a PDF, or a PNG with a different aspect ratio. The client gets a clear message, the tab doesn't freeze, and detection runs on a downscaled copy. Tested in Task 5.
4. **Formspree fails** (offline, 4xx or 5xx, rate limit). The client sees the mailto fallback with the details filled in, and the choice is **not** marked as sent, so a retry sends it. Tested in Task 6.
5. **"Not you?" changes the email.** De-duplication is per email, so the new person's choice is still sent. Tested in Task 6.

---

## File Structure

```
scripts/templates/
  build.ts                 # orchestrates the build (Task 3)
  pdf-to-ai.jsx            # Illustrator script: PDF → AI (Task 3)
  README.md                # how to run the build and the Illustrator step
  lib/
    psd-resolution.ts      # set the PSD DPI record in place (Task 2)
    vector-blank.ts        # PDF and EPS blank generation (Task 2)
    __tests__/*.test.ts
src/lib/templates/
  types.ts                 # all shared types (Task 1)
  spec.ts                  # pxToMm, labels, photoShape, filters (Task 1)
  detect-windows.ts        # pixel → PhotoWindow[] and layout matching (Task 1); used by script and browser
  codes.ts                 # layout code table (Task 2)
  check-artwork.ts         # artwork rules (Task 5)
  query.ts                 # URL state parse/serialize (Task 7)
  client-store.ts          # localStorage wrapper (Task 6)
  notify.ts                # Formspree payloads and send (Task 6)
  __tests__/*.test.ts
src/data/
  templates.generated.json # written by the script (Task 3)
  templates.ts             # merges generated + codes + examples → TEMPLATES (Task 4)
src/app/templates/
  layout.tsx, page.tsx     # route (Task 7)
src/components/templates/
  WhichDoINeed.tsx, TemplatesBrowser.tsx, TemplateCard.tsx, FilterBar.tsx      (Task 7)
  TemplatePreviewDialog.tsx, PreviewStage.tsx, SpecList.tsx                    (Task 8)
  ArtworkDrop.tsx, SendToSelfy.tsx                                             (Task 9)
  ClientEmailPanel.tsx, DownloadButtons.tsx, UseLayoutButton.tsx,
  DesignRequestForm.tsx                                                        (Task 10)
  DesignChecklist.tsx, TemplatesFaq.tsx                                        (Task 11)
public/templates/
  blank/selfy-<CODE>.{psd,pdf,eps,ai}, blank/zips/selfy-<size>-blanks.zip
  previews/<id>.webp, samples/{couple,group,solo}.webp
```

---

### Task 1: Test runner, shared types, spec helpers and window detection

**Files:**
- Modify: `package.json` (add dev dependencies: `vitest`, `@vitest/coverage-v8`, `tsx`. Scripts: `"test": "vitest run"`, `"test:coverage": "vitest run --coverage"`)
- Create: `vitest.config.ts`. Node environment, `@` alias to `./src`, coverage `include: ["src/lib/templates/**", "scripts/templates/lib/**"]`, thresholds 80 for lines, functions and branches.
- Create: `src/lib/templates/types.ts`, `src/lib/templates/spec.ts`, `src/lib/templates/detect-windows.ts`
- Test: `src/lib/templates/__tests__/spec.test.ts`, `src/lib/templates/__tests__/detect-windows.test.ts`

**Interfaces:**
- Produces (in `types.ts`):
  ```ts
  export type TemplateKind = "print" | "digital";
  export type TemplateView = "blank" | "example";
  export type PrintSize = "4x6" | "6x4" | "2x6" | "2x6-h";
  export type TemplateSize = PrintSize | "overlay-1x1";
  export type FileFormat = "psd" | "pdf" | "ai" | "eps";
  export type PhotoShape = "portrait" | "landscape" | "square";
  export type EventType = "wedding" | "corporate" | "brand" | "party" | "exhibition" | "seasonal";
  export interface PhotoWindow { readonly x: number; readonly y: number; readonly w: number; readonly h: number }
  export interface DownloadFile { readonly format: FileFormat; readonly url: string; readonly bytes: number }
  export interface TemplateSpec {
    readonly id: string; readonly code: string; readonly kind: TemplateKind; readonly view: TemplateView;
    readonly size: TemplateSize; readonly widthPx: number; readonly heightPx: number; readonly dpi: 300 | 72;
    readonly safePx: number; readonly windows: readonly PhotoWindow[]; readonly photoShape?: PhotoShape;
    readonly eventTypes?: readonly EventType[]; readonly title?: string; readonly salsaName?: string;
    readonly preview: string; readonly downloads: readonly DownloadFile[];
  }
  export interface TemplateFilters {
    readonly kind: TemplateKind; readonly view: TemplateView; readonly size?: PrintSize;
    readonly photos?: 1 | 2 | 3 | 4; readonly event?: EventType;
  }
  ```
- Produces (in `spec.ts`):
  - `pxToMm(px: number, dpi?: number): number` (default dpi 300)
  - `sizeFromPixels(w: number, h: number): TemplateSize | null`
  - `photoShapeOf(windows: readonly PhotoWindow[]): PhotoShape | undefined`
  - `labelFor(t: TemplateSpec): string`
  - `filterTemplates(all: readonly TemplateSpec[], f: TemplateFilters): readonly TemplateSpec[]`
  - `formatBytes(n: number): string`
- Produces (in `detect-windows.ts`):
  - `detectWindows(rgba: Uint8ClampedArray | Uint8Array, width: number, height: number, opts?: { threshold?: number; minAreaRatio?: number }): readonly PhotoWindow[]`
  - `matchLayout(found: readonly PhotoWindow[], candidates: readonly TemplateSpec[]): { code: string; score: number } | null`

- [ ] **Step 0:** `git checkout -b feat/templates-page`, then `git config user.email` must print `dev@selfy.photo`. Run `npm install`, then `npm i -D vitest @vitest/coverage-v8 tsx`.
- [ ] **Step 1: Write the failing tests.**
  - `spec.test.ts`:
    - `pxToMm(1200) === 101.6`; `pxToMm(1800) === 152.4`; `pxToMm(600) === 50.8`.
    - `sizeFromPixels(1200,1800) === "4x6"`; `(1800,1200) === "6x4"`; `(600,1800) === "2x6"`; `(1800,600) === "2x6-h"`; `(2048,2048) === "overlay-1x1"`; `(1800,1800) === null`.
    - `photoShapeOf([{x:0,y:0,w:542,h:723}]) === "portrait"`; `w:1080,h:808` gives `"landscape"`; `w:480,h:480` gives `"square"`; `[]` gives `undefined`. Shape rule: w/h above 1.1 is landscape, below 0.9 is portrait, anything else is square.
    - `labelFor` on a 4x6 spec with 3 portrait windows returns `"4×6 portrait · 3 photos · portrait photos"`. 6x4 returns `"6×4 landscape · …"`, 2x6 returns `"2×6 strip · …"`, 2x6-h returns `"2×6 strip, horizontal · …"`, and the overlay returns `"Digital overlay · 2048 × 2048"`. One photo is `"1 photo"`.
    - `filterTemplates` keeps only kind and view matches, applies size, photos (= windows.length) and event (examples only), and returns a new array (`result !== input`).
    - `formatBytes(642000) === "627 KB"`; `formatBytes(3_500_000) === "3.3 MB"`.
  - `detect-windows.test.ts`: build a synthetic 400×300 RGBA buffer filled grey (100,100,100,255) with two white rectangles (20,20,150,100) and (200,20,150,100).
    - `detectWindows` returns exactly those two, sorted top-to-bottom and then left-to-right, within ±1 px.
    - A fully transparent rectangle (alpha 0) counts as a window.
    - A white block under `minAreaRatio` (default 0.01 of the image) is ignored.
    - An all-white image returns one window, the whole image.
    - `matchLayout` against candidates `A` (the same two windows) and `B` (one window covering both) returns `{ code: "A" }` with score ≥ 0.9.
    - `matchLayout` returns `null` when the best score is below 0.8.
    - `matchLayout` returns `null` when the window counts differ from every candidate.
- [ ] **Step 2:** `npx vitest run src/lib/templates`. Expected: FAIL (modules missing).
- [ ] **Step 3: Implement the three modules.**
  - `detectWindows`: a pixel is "open" if alpha < 16, or if r, g and b are all > `threshold` (default 235). Label 4-connected open regions with an iterative flood fill (no recursion; use a `Int32Array` queue). Keep bounding boxes whose area is at least `minAreaRatio × width × height`.
  - `matchLayout`: consider only candidates with the same window count. Score = mean IoU of each found window against its best-matching candidate window, with both sides sorted the same way.
- [ ] **Step 4:** `npx vitest run src/lib/templates`. Expected: PASS.
- [ ] **Step 5:** Commit: `test: add vitest and template spec and window detection helpers`.

---

### Task 2: Layout codes, PSD resolution patch and vector blank generation

**Files:**
- Create: `src/lib/templates/codes.ts` (the code table is listed under Task 4, which uses it), `scripts/templates/lib/psd-resolution.ts`, `scripts/templates/lib/vector-blank.ts`
- Test: `src/lib/templates/__tests__/codes.test.ts`, `scripts/templates/lib/__tests__/psd-resolution.test.ts`, `scripts/templates/lib/__tests__/vector-blank.test.ts`

**Interfaces:**
- Consumes: `PhotoWindow`, `TemplateSize` from Task 1.
- Produces:
  - `LAYOUT_CODES: Readonly<Record<string, string>>` (Salsa name → code, from the Task 4 table)
  - `setPsdResolution(psd: Uint8Array, dpi: number): Uint8Array`. Returns a new buffer. Throws `Error("No ResolutionInfo (0x03ED) block")` if the block is missing.
  - `interface BlankDrawing { widthPx: number; heightPx: number; dpi: number; background: { r: number; g: number; b: number } | null; windows: readonly PhotoWindow[]; safePx: number; code: string; cutLines: "none" | "vertical-strip" | "horizontal-strip"; faceZone: boolean }`
  - `buildPdf(d: BlankDrawing): Promise<Uint8Array>`
  - `buildEps(d: BlankDrawing): string`

- [ ] **Step 0:** `npm i -D pdf-lib`.
- [ ] **Step 1: Write the failing tests.**
  - `codes.test.ts`:
    - There are 28 entries.
    - Codes are unique.
    - Every code matches `/^(4x6|6x4|2x6|2x6H)-[A-L]$|^OVERLAY$/`.
    - No key contains `6x6`.
  - `psd-resolution.test.ts`: build a minimal synthetic PSD buffer:
    - 26-byte header with signature `8BPS`;
    - colour mode length 0;
    - an image resources section with one `8BIM` block id `0x03ED`, an empty Pascal name (2 bytes `00 00`) and 16 data bytes giving hRes 72.0 and vRes 72.0 as 16.16 fixed;
    - then 8 trailing bytes.

    Assert:
    - After `setPsdResolution(buf, 300)` the hRes and vRes fixed values read 300.0.
    - Every other byte is unchanged.
    - The input buffer is unchanged.
    - A buffer without the block throws the message above.
    - Run it against `public/templates/blank/` fixtures only if they exist: `it.skipIf(!exists)`.
  - `vector-blank.test.ts`, for a 1800×1200 drawing with two windows and `cutLines: "none"`:
    - `buildPdf` gives a one-page PDF (load with `PDFDocument.load`) sized 432 × 288 pt (px ÷ 300 × 72).
    - `buildEps` starts with `%!PS-Adobe-3.0 EPSF-3.0`, contains `%%BoundingBox: 0 0 432 288`, contains one `rectfill` per window plus the background, and contains the text `selfy 6x4-C`.
    - A drawing with `cutLines: "vertical-strip"` adds stroked lines on both long edges.
    - `faceZone: true` adds a dashed rect from 1/3 to 2/3 of the width.
- [ ] **Step 2:** `npx vitest run scripts/templates`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - **PSD walk:**
    - Skip the 26-byte header.
    - Read the uint32 colour-mode length and skip it.
    - Read the uint32 resources length.
    - Loop over blocks: 4-byte `8BIM`, uint16 id, then a Pascal string (length byte plus chars, padded to an even total), then uint32 size, then data padded to even.
    - In `0x03ED` data, write `dpi × 65536` as uint32 big-endian at offsets 0 and 8. Units are untouched.
  - **Drawing order** (PDF and EPS the same; y flipped for PDF and PostScript):
    1. background (skip if `null`, for the overlay);
    2. white windows;
    3. the window size label `"<w> x <h>"` in Helvetica 6pt, 4pt inside the top-left of each window;
    4. a group named "Guides (hide before export)": safe-area dashed rect inset `safePx`, cut lines, face zone, and `selfy <code>` in 5pt at bottom-left inside the safe area.
- [ ] **Step 4:** `npx vitest run scripts/templates`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: add layout codes, PSD resolution patch and vector blank generators`.

---

### Task 3: Build script and generated assets

**Files:**
- Create: `scripts/templates/build.ts`, `scripts/templates/pdf-to-ai.jsx`, `scripts/templates/README.md`
- Modify: `package.json` (add dev dependencies `ag-psd`, `sharp`, `archiver`, `@types/archiver`; script `"templates:build": "tsx scripts/templates/build.ts"`)
- Generated, committed: `src/data/templates.generated.json`, `public/templates/blank/**`, `public/templates/previews/**`

**Interfaces:**
- Consumes:
  - `detectWindows`, `sizeFromPixels`, `photoShapeOf` (Task 1)
  - `setPsdResolution`, `buildPdf`, `buildEps` (Task 2)
  - `LAYOUT_CODES` (Task 2)
- Produces `templates.generated.json`:
  ```ts
  { "generatedAt": string, "layouts": Array<{ salsaName: string; code: string; size: TemplateSize;
     widthPx: number; heightPx: number; windows: PhotoWindow[]; preview: string;
     downloads: DownloadFile[] }> ,
    "examples": Array<{ id: string; salsaName: string | null; size: TemplateSize; widthPx: number; heightPx: number; windows: PhotoWindow[]; preview: string }>,
    "zips": Record<PrintSize, { url: string; bytes: number }> }
  ```

- [ ] **Step 0:**
  - `npm i -D ag-psd sharp archiver @types/archiver`.
  - Download the Dropbox folder `Templates/Blank Templates/PSDs` (34 PSDs, 20.5 MB) to `~/Documents/Selfy/templates-source/blank/`. Selfy's shared Dropbox folder is the one linked in the spec conversation; Sam can re-share it.
- [ ] **Step 1: Implement `build.ts`.**
  - CLI: `tsx scripts/templates/build.ts --src <dir> [--examples <dir>] [--out .]`. Default src is `~/Documents/Selfy/templates-source/blank`.
  - For each `*.psd`:
    1. Skip names containing `6x6`.
    2. Look the Salsa name up in `LAYOUT_CODES`. Fail if it's missing.
    3. `readPsd(buf, { useImageData: true })`. Fail with the file name if there's no composite: "re-save with Maximize Compatibility".
    4. `sizeFromPixels`. Fail on `null`.
    5. Run `detectWindows` at full resolution. Cross-check it against the text layers named like `/^\d+ x \d+$/i`. Each must match a detected window's w×h within 2 px, otherwise fail and print both.
    6. Write `setPsdResolution(buf, 300)` to `public/templates/blank/selfy-<CODE>.psd`.
    7. Sample the background colour at pixel (4,4). Write `selfy-<CODE>.pdf` and `.eps` from a `BlankDrawing` with `safePx` 38, and `cutLines` set to `vertical-strip` for 2x6, `horizontal-strip` for 2x6-h, `none` otherwise.
    8. Write the preview with `sharp(rawRGBA, { raw }).resize({ width/height: 1200 long edge }).webp({ quality: 80 })` to `public/templates/previews/<code-lowercase>.webp`.
  - **Overlay blank:** create a 2048×2048 transparent PSD with `writePsd`. It has two layers: "Artwork" (empty) and "Guides (hide before export)", which holds the 64 px safe rect and the face zone drawn as 4 px outlines in `#4DA8FF` at 60% opacity. Save it as `selfy-OVERLAY.psd`, plus PDF and EPS with `background: null`, `faceZone: true`, `safePx: 64`. The preview is the guides on a checkerboard.
  - **Zips:** for each PrintSize, `archiver` zips every `selfy-<CODE>.*` of that size into `public/templates/blank/zips/selfy-<size>-blanks.zip`. AI files are included if they exist (re-run after the Illustrator step).
  - **Examples (optional `--examples`):** write previews only, to `previews/ex-<slug>.webp`. Record the dimensions and detected windows. `salsaName` comes from the file-name suffix after the last `_` (e.g. `80's Grid_Square-4x6-3` gives `Square-4x6-3`), or `null`.
  - Write `src/data/templates.generated.json` with byte sizes from `fs.stat`. Print a summary table (code, Salsa name, size, windows).
- [ ] **Step 2:** Run `npm run templates:build`. Expected: 27 print layouts plus OVERLAY, no failures. The summary prints window counts matching this list:
  - 4x6: A1 B1 C2 D3 E4 F4 G4 H4
  - 6x4: A1 B1 C2 D2 E2 F3 G3 H3 I3 J3 K3 L4
  - 2x6: A2 B3 C3 D4
  - 2x6H: A–C as detected; if Square-2x6-1 reports 2, open the PSD and confirm.
- [ ] **Step 3:** Write `pdf-to-ai.jsx`. It is an ExtendScript loop over `public/templates/blank/*.pdf`: `app.open(file)`, then `doc.saveAs(new File(same path .ai), new IllustratorSaveOptions())` with `pdfCompatible = true`, then close. Document the run in `README.md`: Illustrator, File > Scripts > Other Script…, choose the folder. Then Sam runs it and re-runs `npm run templates:build` to refresh the zips and JSON.
- [ ] **Step 4: Verify.**
  - Open `selfy-6x4-J.psd`. Photoshop reports 300 ppi and all layers are intact.
  - Open the `.pdf`, `.eps` and `.ai` in Illustrator. The guides group is separate and the size labels are correct.
  - `du -sh public/templates` reports under 60 MB.
- [ ] **Step 5:** Commit: `feat: add template build script and generated blank assets`.

---

### Task 4: The TEMPLATES data module

**Files:**
- Create: `src/data/templates.ts`
- Test: `src/lib/templates/__tests__/templates-data.test.ts`

**Interfaces:**
- Consumes: `LAYOUT_CODES` (Task 2), `templates.generated.json` (Task 3), `photoShapeOf` (Task 1).
- Produces:
  - `TEMPLATES: readonly TemplateSpec[]`
  - `getTemplate(id: string): TemplateSpec | undefined`
  - `getByCode(code: string): TemplateSpec | undefined` (blank only)
  - `EXAMPLES` is entered inside `templates.ts` as `readonly ExampleEntry[]`, where `ExampleEntry = { id: string; title: string; kind: TemplateKind; code: string; eventTypes: readonly EventType[]; downloads: readonly DownloadFile[] }`. It starts empty and is filled in Task 12.

**The code table, implemented in `codes.ts` in Task 2 (fixed; ordered by photo count, then Salsa name):**

| Code | Salsa name | Code | Salsa name |
|---|---|---|---|
| 4x6-A | New Layout Type 1_Square-4x6 | 6x4-A | New Layout Type 4_Landscape-6x4 |
| 4x6-B | New Layout Type 3_Portrait-4x6 | 6x4-B | New Layout Type 6_Square-6x4 |
| 4x6-C | Portrait-4x6-2 | 6x4-C | Landscape-6x4-1 |
| 4x6-D | Landscape-6x4-2 | 6x4-D | Layout Type 3_Landscape-6x4 |
| 4x6-E | New Layout Type 5_Square-4x6 | 6x4-E | Square-4x6-1 |
| 4x6-F | New Layout Type 9_Square-4x6 | 6x4-F | Layout Type 1_Landscape-6x4 |
| 4x6-G | Portrait-4x6-3 | 6x4-G | Layout Type 2_Landscape-6x4 |
| 4x6-H | Square-4x6-3 | 6x4-H | New Layout Type 11_Landscape-6x4 |
| 2x6-A | Portrait-2x6-1 | 6x4-I | New Layout Type 2_Portrait-6x4 |
| 2x6-B | New Layout Type 7_Landscape-2x6 | 6x4-J | Portrait-4x6-1 |
| 2x6-C | Square-2x6-2 | 6x4-K | Square-4x6-2 |
| 2x6-D | Landscape-2x6-2 | 6x4-L | New Layout Type 8_Square-6x4 |
| 2x6H-A | Square-2x6-1 | 2x6H-C | Landscape-2x6-1 |
| 2x6H-B | Portrait-2x6-2 | OVERLAY | (generated) |

- [ ] **Step 1: Write the failing tests.**
  - `templates-data.test.ts`:
    - Every generated layout has a code.
    - 27 print blanks plus 1 digital blank.
    - Every blank has `psd`, `pdf` and `eps` downloads, whose URLs start `/templates/blank/selfy-`.
    - `getByCode("4x6-C")?.salsaName === "Portrait-4x6-2"`.
    - Print blanks have `safePx` 38 and `dpi` 300; the overlay has `safePx` 64.
    - Each example's `code` resolves through `getByCode`.
- [ ] **Step 2:** `npx vitest run src/lib/templates`. Expected: FAIL.
- [ ] **Step 3:** Implement `templates.ts`. Import the JSON, map each layout to a `TemplateSpec`, then append the examples, merging generated preview, size and windows by `id`. `photoShape` comes from `photoShapeOf`. The arrays are frozen.
- [ ] **Step 4:** `npx vitest run src/lib/templates`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: add templates data module`.

---

### Task 5: Artwork checks

**Files:**
- Create: `src/lib/templates/check-artwork.ts`
- Test: `src/lib/templates/__tests__/check-artwork.test.ts`

**Interfaces:**
- Consumes: `TemplateSpec`, `PhotoWindow`, `matchLayout`.
- Produces:
  ```ts
  export interface ArtworkInfo { readonly mime: string; readonly bytes: number; readonly widthPx: number; readonly heightPx: number; readonly hasTransparency: boolean }
  export type CheckId = "type" | "too-large" | "size-match" | "scale" | "aspect" | "no-transparency" | "layout-mismatch" | "layout-unknown";
  export interface ArtworkCheck { readonly id: CheckId; readonly level: "ok" | "warn" | "error"; readonly message: string; readonly switchTo?: string }
  export const MAX_ARTWORK_BYTES = 50 * 1024 * 1024;
  export function checkFileType(mime: string, bytes: number): ArtworkCheck | null;   // runs before decoding
  export function checkArtwork(info: ArtworkInfo, spec: TemplateSpec): readonly ArtworkCheck[];
  export function checkLayout(found: readonly PhotoWindow[], spec: TemplateSpec, sameSize: readonly TemplateSpec[]): ArtworkCheck;
  ```

- [ ] **Step 1: Write the failing tests.** Messages must match exactly. In the messages below, `{code}` and `{size}` are placeholders.
  - `checkFileType("image/heic", 1e6)` gives error `"type"` with message `"Export a PNG or JPG from your PSD, AI or PDF to preview it."`. The same goes for `application/pdf` and `image/vnd.adobe.photoshop`.
  - `checkFileType("image/png", 60e6)` gives error `"too-large"`: `"This file is over 50 MB. Export a smaller PNG or JPG."`
  - `checkFileType("image/jpeg", 1e6)` gives `null`.
  - 1200×1800 on a 4x6 spec gives ok `"size-match"`: `"1200 × 1800 px, the right size."`
  - 2400×3600 on a 4x6 spec gives warn `"scale"`: `"Right shape, wrong size. Scale it to 1200 × 1800 px."`
  - 1800×1200 on a 4x6 spec gives error `"aspect"`: `"This is a 6×4 file, but you've picked a 4×6 template."` Otherwise the generic message is `"This file's shape doesn't match this template."`
  - The overlay spec with `hasTransparency: false` gives warn `"no-transparency"`: `"Your overlay has no see-through area, so guests' photos won't show."`
  - The overlay with transparency adds no transparency check.
  - The 72-DPI tag is never checked: `ArtworkInfo` has no dpi field.
  - `checkLayout` where found matches 4x6-E while the open spec is 4x6-C gives warn `"layout-mismatch"`, `switchTo: "4x6-E"`: `"This looks like 4x6-E, not 4x6-C."`
  - Found matches the open spec gives ok `"layout-mismatch"`: `"Matches layout {code}."`
  - No match gives warn `"layout-unknown"`: `"We couldn't spot the photo windows. Make sure you used layout {code}."`
  - Results are new arrays; the input spec is unchanged.
- [ ] **Step 2:** `npx vitest run src/lib/templates/__tests__/check-artwork.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement. The aspect comparison uses a tolerance of 0.01 on w/h.
- [ ] **Step 4:** Run again. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: add artwork checks for template preview`.

---

### Task 6: Client store and notifications

**Files:**
- Modify: `src/lib/forms.ts`. Add `export const TEMPLATES_FORMSPREE_ENDPOINT = "https://formspree.io/f/<NEW_ID>";` with a comment that this is the second form, delivering to booking@selfy.photo.
- Create: `src/lib/templates/client-store.ts`, `src/lib/templates/notify.ts`
- Test: `src/lib/templates/__tests__/client-store.test.ts`, `src/lib/templates/__tests__/notify.test.ts`

**Interfaces:**
- Produces:
  ```ts
  // client-store.ts. Keys: "selfy.templates.client", "selfy.templates.choice", "selfy.templates.sent"
  export interface ClientInfo { readonly email: string; readonly eventDate?: string }   // eventDate "YYYY-MM-DD"
  export interface Storage { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }
  export function createClientStore(storage: Storage | null): {
    getClient(): ClientInfo | null; setClient(c: ClientInfo): void; clearClient(): void;
    getChoice(): string | null; setChoice(code: string): void;
    wasSent(email: string, code: string): boolean; markSent(email: string, code: string): void;
  };
  export function browserStorage(): Storage | null;   // returns null if window.localStorage throws
  export function isValidEmail(s: string): boolean;

  // notify.ts
  export interface ChoicePayload { form: "template-choice"; email: string; event_date: string; code: string; layout: string; salsa_name: string; previous_code: string; _subject: string; _replyto: string; _gotcha: string }
  export interface DesignBrief { email: string; eventDate: string; code: string | "you-choose"; overlay: boolean; wording: string; colours: string; exampleId?: string; notes: string }
  export function buildChoicePayload(client: ClientInfo, spec: TemplateSpec, previousCode: string | null): ChoicePayload;
  export function buildDesignPayload(brief: DesignBrief, spec: TemplateSpec | null): Record<string, string>;
  export function buildMailtoFallback(subject: string, fields: Record<string, string>): string;
  export type SendResult = { ok: true } | { ok: false; mailto: string };
  export function sendNotification(payload: Record<string, string>, fetchImpl?: typeof fetch): Promise<SendResult>;
  ```

- [ ] **Step 0:** Ask Sam to create the second Formspree form (notification email: booking@selfy.photo) and share its ID. Also check the plan's monthly limit and number of forms in the Formspree dashboard. If no second free form is possible, stop and raise it with Sam. Put the ID in `TEMPLATES_FORMSPREE_ENDPOINT`.
- [ ] **Step 1: Write the failing tests.**
  - `client-store.test.ts`, with an in-memory `Storage`:
    - Round-trips the client and the choice.
    - `markSent("a@x.com","4x6-C")` makes `wasSent("a@x.com","4x6-C")` true and `wasSent("b@x.com","4x6-C")` false (Review Focus 5).
    - `createClientStore(null)` works for the session, using an in-memory fallback, and never throws (Review Focus 2).
    - A storage whose `setItem` throws `QuotaExceededError` doesn't throw.
    - Corrupt JSON in storage reads as `null`.
    - `isValidEmail` accepts `jane@example.co.uk` and rejects `jane@`, `@x.com` and `""`.
  - `notify.test.ts`:
    - The choice subject is `"Template choice: 4x6-C"` with no previous choice, and `"Template changed: 4x6-C → 4x6-E"` with one.
    - `layout` is `labelFor(spec)` and `salsa_name` is set.
    - `_gotcha` is `""`.
    - The design payload subject is `"Design request: 4x6-C"`, or `"Design request: layout to be chosen"` for `you-choose`, and contains every brief field.
    - `sendNotification` posts `FormData` to `TEMPLATES_FORMSPREE_ENDPOINT` with `Accept: application/json` and returns `{ ok: true }` on 200.
    - On a 429, a 500 or a thrown fetch it returns `{ ok: false, mailto }`, where `mailto` starts `mailto:booking@selfy.photo?subject=` and the body contains the fields (Review Focus 4).
    - A test asserts the endpoint is not `xlgqjlaw`.
- [ ] **Step 2:** `npx vitest run src/lib/templates`. Expected: FAIL.
- [ ] **Step 3:** Implement. `markSent` is called by the UI only after `{ ok: true }`. Store values as JSON strings.
- [ ] **Step 4:** Run again. Expected: PASS. Then `npm run test:coverage` shows 80% or more for `src/lib/templates`.
- [ ] **Step 5:** Commit: `feat: add template client store and Formspree notifications`.

---

### Task 7: Route, URL state, grid and filters

**Files:**
- Create: `src/lib/templates/query.ts`, `src/app/templates/layout.tsx`, `src/app/templates/page.tsx`, `src/components/templates/{WhichDoINeed,TemplatesBrowser,FilterBar,TemplateCard}.tsx`
- Test: `src/lib/templates/__tests__/query.test.ts`

**Interfaces:**
- Consumes: `TEMPLATES`, `filterTemplates`, `labelFor`, `formatBytes`.
- Produces:
  - `parseQuery(params: URLSearchParams): TemplateFilters & { layout?: string }`
  - `serializeQuery(f: TemplateFilters & { layout?: string }): string`. Defaults are omitted, so the default state is `""`.
  - `TemplatesBrowser` props: `{ templates: readonly TemplateSpec[] }`.
  - `TemplateCard` props: `{ template: TemplateSpec; isChosen: boolean; onOpen(id: string): void }`.

- [ ] **Step 1: Write failing `query.test.ts`.**
  - An empty query gives `{ kind: "print", view: "blank" }`.
  - `?type=digital&view=example&event=wedding` parses.
  - `?size=6x6`, `?photos=abc`, `?photos=9`, `?event=foo` and `?type=xyz` are each dropped to the defaults (Review Focus 1).
  - `?layout=4x6-C` is kept. `?layout=ZZZ` is kept by the parser, and the browser ignores unknown codes.
  - `size` and `photos` are dropped when `type=digital`.
  - `serializeQuery(parseQuery(x))` round-trips for valid input.
- [ ] **Step 2:** `npx vitest run src/lib/templates/__tests__/query.test.ts`. Expected: FAIL. Implement `query.ts`. Expected: PASS.
- [ ] **Step 3: Build the route.**
  - `layout.tsx` metadata:
    - title `"Design Templates | Selfy"`;
    - description `"Blank print and overlay templates for your Selfy photo booth, with exact sizes, previews and downloads."`;
    - `robots: { index: false, follow: false }`;
    - `alternates.canonical: "/templates"`.
  - `page.tsx`: Header, then hero (H1 `"Design templates"`, line `"Everything you need to design your prints and on-screen overlay."`), then `WhichDoINeed`, then `<Suspense>` with `<TemplatesBrowser templates={TEMPLATES} />`, then the slots for Task 11, then FinalCTA and Footer.
  - `WhichDoINeed` has two cards:
    - "Prints in your package": Print template + Overlay. Sets `type=print`.
    - "Digital only": Overlay. Sets `type=digital`.
  - `TemplatesBrowser` reads `useSearchParams` → `parseQuery`, writes with `router.replace("?" + serializeQuery(...), { scroll: false })`.
  - Controls:
    - Print | Digital tabs;
    - Blank | Examples toggle;
    - FilterBar: size and photos chips (Print only); event chips (Examples only).
  - Grid of cards. Each card shows the preview `<img loading="lazy">` with width and height, the code (large), `labelFor`, px and mm, and format badges.
  - Empty state: `"No templates match. Clear filters"`.
  - Below the print blank grid: the "Download all {size} blanks (.zip)" link for the selected size. In Task 10 it is gated by the email panel.
- [ ] **Step 4: Verify.**
  - `npm run lint` passes.
  - `npm run build` passes, then `grep -c noindex out/templates/index.html` reports ≥ 1.
  - `grep -c templates out/sitemap.xml` reports 0.
  - `npm run dev`, then at `/templates/?size=4x6` the grid shows 8 cards, and `?type=digital` shows the overlay.
- [ ] **Step 5:** Commit: `feat: add unlisted templates page with filters and grid`.

---

### Task 8: Preview dialog, stage and guides

**Files:**
- Create: `src/components/templates/{TemplatePreviewDialog,PreviewStage,SpecList}.tsx`
- Create: `public/templates/samples/{couple,group,solo}.webp`. Crop from `public/images/gallery/` with `sharp`, 1200 px long edge, q80. Sam approves the picks.

**Interfaces:**
- Consumes: `TemplateSpec`, `pxToMm`, `getTemplate`.
- Produces:
  - `PreviewStage` props: `{ spec: TemplateSpec; artworkUrl: string | null; sample: "couple" | "group" | "solo"; guides: { safe: boolean; windows: boolean; cut: boolean }; twoUp: boolean }`
  - `TemplatePreviewDialog` props: `{ spec: TemplateSpec | null; onClose(): void; onSwitch(code: string): void }`. It hosts the Task 9 and 10 slots.

- [ ] **Step 1:** Write `PreviewStage`.
  - A relative box with `aspect-ratio: widthPx / heightPx`. Every layer is absolutely positioned using percentages (`x / widthPx × 100%`).
  - **Print:** bottom is the artwork (or the blank preview), on top are sample photos in the windows (`object-fit: cover`).
  - **Overlay:** bottom is the sample photo, full frame; on top is the artwork (or the guides preview).
  - Guides are an SVG with `viewBox="0 0 widthPx heightPx"`: safe rect dashed, inset `safePx`; window outlines; cut lines for 2x6 and 2x6-h.
  - All guides default on for blanks and off for examples.
  - `twoUp` (2x6 only) renders the strip twice side by side (2x6-h: stacked) with the cut between, labelled "How it prints".
- [ ] **Step 2:** Write `SpecList`. Rows:
  - code;
  - size label;
  - px;
  - mm (print) or "Screen only" (overlay);
  - DPI 300 (print);
  - "Bleed: built into the template" (print);
  - safe area (`38 px (3.2 mm)` or `64 px`);
  - photo windows (`w × h` deduplicated, e.g. `542 × 723 (×3)`).
- [ ] **Step 3:** Write `TemplatePreviewDialog`.
  - Uses `@base-ui/react/dialog` (Root, Portal, Backdrop, Popup, Title, Close).
  - Opening a card sets `?layout=<code or id>`; closing removes it. A deep link opens it.
  - Contains: sample switcher (Couple, Group, Solo), guide toggles, and the "How it prints" toggle for strips.
  - Mobile: the popup is full-screen below `md`, and the content scrolls.
- [ ] **Step 4: Verify.**
  - `npm run dev`. Open 6x4-J: three sample photos sit exactly inside the windows, and the guides line up at 100% and at mobile width.
  - Open 2x6-C with "How it prints" on.
  - Tab, Escape and focus return work.
  - `npm run lint` passes.
- [ ] **Step 5:** Commit: `feat: add template preview dialog with sample photos and guides`.

---

### Task 9: Artwork drop, layout match and send-to-Selfy

**Files:**
- Create: `src/components/templates/{ArtworkDrop,SendToSelfy}.tsx`

**Interfaces:**
- Consumes:
  - `checkFileType`, `checkArtwork`, `checkLayout`, `MAX_ARTWORK_BYTES` (Task 5)
  - `detectWindows` (Task 1)
  - `buildMailtoFallback` (Task 6)
- Produces:
  - `ArtworkDrop` props: `{ spec: TemplateSpec; sameSize: readonly TemplateSpec[]; onArtwork(url: string | null): void; onSwitch(code: string): void }`
  - `SendToSelfy` props: `{ spec: TemplateSpec }`

- [ ] **Step 1:** Write `ArtworkDrop`.
  - A drop zone plus a "Choose file" button (`<input type="file" accept="image/png,image/jpeg">`, so it works on mobile without drag and drop).
  - Copy under the zone: `"Your file stays on your device. Nothing is uploaded."`
  - On a file:
    1. `checkFileType` first.
    2. Then `createImageBitmap`. On failure show the `"type"` message.
    3. Read the natural size.
    4. Draw to a canvas downscaled to at most 600 px on the long edge. Read the pixels.
    5. Find transparency (any alpha < 255).
    6. Scale the detected windows back up to full size.
  - Show the `checkArtwork` and `checkLayout` results as a list: ok ✓, warn ⚠, error ✗, with text, not colour alone.
  - `switchTo` renders a "Switch to {code}" button, which calls `onSwitch`.
  - Revoke the object URL on replace and on unmount. "Remove artwork" clears it.
- [ ] **Step 2:** Write `SendToSelfy`.
  - A link built as `mailto:booking@selfy.photo?subject=Artwork for my event, layout {code}&body=Name:%0AEvent date:%0A%0AI've attached my artwork for layout {code}.`
  - Helper text: `"Remember to attach your PNG or JPG."`
- [ ] **Step 3: Verify manually** with fixtures in the scratch folder:
  - the exported PNG of `selfy-4x6-E.psd` dropped on 4x6-E gives "Matches layout 4x6-E";
  - the same file on 4x6-C gives the mismatch with a Switch button;
  - a 1800×1200 PNG on 4x6 gives the aspect error;
  - a `.heic` gives the type error;
  - a 60 MB PNG gives too-large without hanging the tab (Review Focus 3);
  - an overlay JPG gives the no-transparency warning.

  `npm run lint` passes.
- [ ] **Step 4:** Commit: `feat: add artwork drop with size checks and layout matching`.

---

### Task 10: Email panel, downloads, layout choice and design requests

**Files:**
- Create: `src/components/templates/{ClientEmailPanel,DownloadButtons,UseLayoutButton,DesignRequestForm}.tsx`
- Modify: `src/components/templates/{TemplatesBrowser,TemplateCard,TemplatePreviewDialog}.tsx`. Wire these in, plus a hero button "Design it for me (free)".

**Interfaces:**
- Consumes:
  - `createClientStore`, `browserStorage`, `isValidEmail` (Task 6)
  - `buildChoicePayload`, `buildDesignPayload`, `sendNotification` (Task 6)
- Produces:
  - `useClient(): { client: ClientInfo | null; requireClient(): Promise<ClientInfo | null>; clear(): void; store: ReturnType<typeof createClientStore> }`. This is a context provider in `TemplatesBrowser`; `requireClient` opens the panel and resolves on submit, or `null` on cancel.
  - `DownloadButtons` props: `{ spec: TemplateSpec }`
  - `UseLayoutButton` props: `{ spec: TemplateSpec }`
  - `DesignRequestForm` props: `{ spec: TemplateSpec | null; exampleId?: string; onDone(): void }`

- [ ] **Step 1:** Write `ClientEmailPanel`.
  - Fields: email (required), event date (optional, `type="date"`).
  - Line: `"No password. We'll only use this to sort out your templates."` with a link to `/privacy-policy#templates`.
  - Inline errors use `isValidEmail`.
  - "Not you?" calls `clear()`.
- [ ] **Step 2:** Write `DownloadButtons`.
  - One `<a download>` per format, labelled `PSD · 627 KB` etc.
  - First click: `await requireClient()`, then start the download.
  - **Downloads send no notification.**
  - After a download in the dialog, show the prompt: `"Is this the one you'll use?"` with `[Yes, use {code}]`.
- [ ] **Step 3:** Write `UseLayoutButton`.
  - Labels: "Use this layout", or "Switch to this layout" when another code is chosen, or "✓ Your layout" when this one is chosen.
  - On click:
    1. `requireClient()`.
    2. `previous = store.getChoice()`.
    3. If `store.wasSent(email, code)`, just `setChoice` and stop.
    4. Otherwise `sendNotification(buildChoicePayload(...))`.
    5. On ok: `setChoice` + `markSent`, then a toast `"Thanks, we've noted layout {code}."`
    6. On fail: a message `"Couldn't send. Email us instead"` with the returned mailto link. Do **not** `markSent` (Review Focus 4).
  - Overlay: label "I'll design my own overlay". Same flow, code `OVERLAY`.
- [ ] **Step 4:** Write `DesignRequestForm`.
  - Fields:
    - email (pre-filled, editable);
    - event date;
    - layout (select of print codes plus "You choose", pre-filled);
    - overlay too (checkbox);
    - names and wording (textarea);
    - colours or theme;
    - the example they liked (hidden, pre-filled);
    - notes;
    - honeypot `_gotcha` (visually hidden).
  - Static line: `"Have a logo? Email it to booking@selfy.photo."`
  - Success: `"Request received. We'll be in touch."` Failure: the mailto fallback.
  - Opened from the hero, cards and the dialog.
- [ ] **Step 5: Verify.**
  - With the real endpoint, send one choice, one change and one design request. All three arrive at booking@selfy.photo with the subjects from Task 6.
  - Offline (DevTools) shows the mailto fallback, and a later retry sends.
  - In Safari private mode the page works.
  - `npm run lint` passes.
- [ ] **Step 6:** Commit: `feat: add client email, layout choice and design request flows`.

---

### Task 11: Checklist, FAQ, privacy and CSP

**Files:**
- Create: `src/components/templates/{DesignChecklist,TemplatesFaq}.tsx`
- Modify:
  - `src/app/templates/page.tsx` (add both sections);
  - `src/app/privacy-policy/page.tsx` (new paragraph with `id="templates"` under section 3, "How do we use your information?");
  - `vercel.json` (CSP, only if the new form isn't on `https://formspree.io`; it normally is, so confirm and leave it unchanged).

- [ ] **Step 1:** `DesignChecklist`, titled `"Before you send it"`. Use the 8 items from spec section 10 verbatim. Item 8's button scrolls to or opens SendToSelfy.
- [ ] **Step 2:** `TemplatesFaq`, 5 questions:
  - "Print or digital, which do I need?"
  - "Can I change my layout later?" (Yes, choose another and we'll be told.)
  - "What file should I send back?"
  - "Can Selfy design it for me?" (Yes, free.)
  - "Why does Photoshop say 72 DPI?" Answer: we've set the files to 300 DPI; go by the pixel size.
- [ ] **Step 3:** Privacy paragraph text: `"Design templates. When you download a template, choose a layout or ask us to design yours, we collect your email address and, if you give it, your event date. We use them only to prepare your templates and booking. They are sent to us through Formspree and are not added to any marketing list."`
- [ ] **Step 4:** Check:
  - `grep -n "—" src/app/templates src/components/templates -r` gives no results;
  - `npm run lint`;
  - `npm run build`.
- [ ] **Step 5:** Commit: `feat: add design checklist, FAQ and privacy note for templates`.

---

### Task 12: Examples, QA and roll-out

**Files:**
- Modify: `src/data/templates.ts` (fill `EXAMPLES`), `public/templates/previews/ex-*.webp` (generated), `docs/plans/templates-page.md` (status line)

- [ ] **Step 1 (Sam):**
  - Pick 10 to 20 examples from the parent-company pack: about 8 print across 4x6, 6x4 and 2x6, and about 8 overlays. Only pick layouts that map to a code (no 6x6).
  - Change US placeholder text to neutral or UK text, then save to `~/Documents/Selfy/templates-source/examples/`.
  - Create a Dropbox share link per file.
- [ ] **Step 2:** Run `npm run templates:build -- --examples ~/Documents/Selfy/templates-source/examples`. Then fill `EXAMPLES`:
  - `id`, `title`, `kind`, `code` (from the Salsa suffix via `LAYOUT_CODES`), `eventTypes`;
  - downloads with `url` = the Dropbox link with `dl=1`, and `bytes`.

  `npx vitest run` must pass (the examples test from Task 4).
- [ ] **Step 3: QA.**
  - `npm run test:coverage` (80% or more);
  - `npm run lint`;
  - `npm run build`;
  - visual pass at 1440 px and 390 px on every section;
  - keyboard-only pass through filters, a card, the dialog, the artwork drop and the forms;
  - Lighthouse on `/templates/` (performance and accessibility at 90 or above);
  - every download format for 3 random codes opens in Photoshop or Illustrator;
  - a test example's Dropbox link downloads directly.
- [ ] **Step 4: Roll out.**
  - Give Sam the deep links per package for the booking confirmation email: `/templates/?type=print` and `/templates/?type=digital`.
  - Add the link to `~/.claude/projects/-Users-samsantos-Documents-Selfy/memory/selfy-enquiry-reply-template.md` only if Sam asks.
  - Set the spec status to "Built".
- [ ] **Step 5:** Commit: `feat: add curated template examples`. Then ask Sam before pushing (push as selfydev: `gh auth switch -u selfydev`, push, `gh auth switch -u santosdojo`).
