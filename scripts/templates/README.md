# Template build

Builds the blank templates, previews and data behind the unlisted `/templates/` page. It runs on a Mac, not in the Vercel build. Commit what it writes.

## What it writes

- `public/templates/blank/selfy-<CODE>.psd`, `.pdf`, `.eps` (and `.ai` once made in Illustrator)
- `public/templates/blank/zips/selfy-<size>-blanks.zip`, one per print size
- `public/templates/previews/<code>.webp`, plus `ex-<slug>.webp` for examples
- `src/data/templates.generated.json`, which the page reads

## Run it

1. Put the blank Salsa PSDs in `~/Documents/Selfy/templates-source/blank/`. They come from Dropbox: Templates > Blank Templates > PSDs. 6x6 files are skipped.
2. Run:

   ```bash
   npm run templates:build
   ```

   Options: `--src <folder>` for another PSD folder, `--examples <folder>` for example PSDs, `--out <repo root>`.

3. Check the table it prints. Each layout shows its code, Salsa name, size and number of photo windows.

The script stops with a clear message when:

- a PSD has no code in `src/lib/templates/codes.ts` (add one, never reuse a code);
- a PSD has no composite image (re-save it in Photoshop with Maximize Compatibility on);
- a PSD is not 4x6, 6x4, 2x6 or 2x6 landscape at 300 DPI pixel size;
- a frame size label (like `542 x 723`) matches no white photo window.

## Make the AI files

1. Run the build once so the PDFs exist.
2. In Illustrator: File > Scripts > Other Script..., pick `scripts/templates/pdf-to-ai.jsx`.
3. Choose the `public/templates/blank` folder. It saves an `.ai` beside each PDF.
4. Run `npm run templates:build` again so the zips and JSON include the AI files.

## Examples

Put 10 to 20 example PSDs in a folder and pass `--examples <folder>`. Only previews are written, the PSDs stay out of the repo. Name each file `<Title>_<Salsa name>.psd` (for example `80's Grid_Square-4x6-3.psd`) so the page can link it to its blank layout. The download links for examples live in `src/lib/templates/templates.ts` and point at Dropbox.
