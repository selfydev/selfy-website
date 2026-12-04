# Templates Page: Design and Build Plan

**Date:** 4 December 2026
**Status:** Approved by Sam, 4 Dec 2026. Built 4 Dec 2026 on branch `feat/templates-page`. Formspree form live (delivers to hello@selfy.photo) and Illustrator (.ai) files added; examples still to add.
**Route:** `/templates/` on selfy.photo (unlisted)

## 1. Why this page exists

Clients who book Selfy don't know which template they need, what a good one looks like, or where to get one. Today, once a booking confirms whether prints are included, someone emails the right blank file by hand. Some clients need to see a range of designs before they can decide on a style. Some want examples to work from and others only want the blank. Many can't tell whether they need a print template or a digital one.

The page fixes this. It is one place, linked from the booking confirmation, where a client can:

1. Find out which template they need, based on what they booked.
2. See what finished templates look like.
3. Download the blank in the editing format they use.
4. Drop in their own finished artwork and see it with photos in place before sending it to Selfy.
5. Tell Selfy exactly which layout they designed for, without having to work out Salsa's layout names.
6. Ask Selfy to design it for them instead, for free, with a short brief.

**What success looks like:** clients pick the right file without asking, send back artwork at the right size, and nobody has to email blanks one at a time.

## 2. Goals, non-goals, anti-goals

**Goals**
- Split the page by **Print** and **Digital**, and within each by **Blank** and **Examples**.
- Every template shows its exact spec: pixels, millimetres, DPI, bleed and safe area.
- Downloads come in editing formats only: PSD, PDF, AI and EPS. No PNG downloads.
- A live preview of every template with sample photos in the photo windows, plus "try your own artwork".
- Blanks are the core. Examples are a curated set of 10 to 20.
- **Digital** is always the same single 2048 × 2048 overlay. **Print** is the client's choice of any 4×6, 6×4 or 2×6 layout, so every print layout needs a code the client can quote back.

**Non-goals**
- A design editor on the site. The booking platform plans one for v2 (Fabric.js); building one here would duplicate it.
- Uploading artwork files to Selfy from this page. That belongs to the platform's approval loop.
- Public discovery. The page isn't meant for search traffic or lead capture.
- 6×6 prints. Selfy only does 4×6, 6×4 and 2×6 strips.

**Anti-goals** (it would count as a failure even if it works)
- A client downloads the wrong template because the page made print and digital look interchangeable.
- The page offers a format that doesn't open properly in the client's software.
- A client's artwork leaves their device without them knowing. The preview must stay entirely local.
- The page's specs disagree with the files themselves.
- Artwork arrives and nobody can tell which Salsa layout it was made for.
- A sales enquiry from the contact form is lost because template notifications used up the form service's monthly allowance.

## 3. Constraints

- **Static site.** `next.config.ts` uses `output: "export"`. There is no server runtime, no API routes and no database. Everything is built ahead of time or runs in the browser.
- **Hosting.** Vercel, auto-deployed from GitHub `main`.
- **`public/` stays lean.** It was cut from 196MB to 23MB in July 2026. Large source files don't go in the repo.
- **No paid services.** Free tiers are fine.
- **Design language.** Use the existing Header, Footer, Reveal animations, Helvetica Now headings and Inter body text. `design-tokens.tokens.json` uses EB Garamond, which belongs to a different brand surface. Follow the site, not that file.
- **Copy rules.** No em dashes in page copy.
- **The booth app.** Booths run Salsa on iPad. Print templates are a background image, with the photo windows set in Salsa. Overlays are transparent PNGs that sit over the camera image.

## 4. What exists today

All source files live in Sam's Dropbox and on Sam's Mac. Nothing is in a git repo.

### Blank print templates (`Templates/Blank Templates/PSDs`)

34 PSDs, 20.5MB in total, about 0.6MB each. Seven are 6×6 and are left out, which leaves **27 blank print layouts**:

| Sheet | Pixels | Layouts |
|---|---|---|
| 4×6 portrait | 1200×1800 | 8 |
| 6×4 landscape | 1800×1200 | 12 |
| 2×6 strip, vertical | 600×1800 | 4 |
| 2×6 strip, horizontal | 1800×600 | 3 |

What the files are like:
- Each is a grey background with white photo windows. Every window carries a text layer giving its size (for example "542 x 723").
- The file names follow Salsa's layout names, `{photo shape}-{print size}-{n}` (for example `Portrait-4x6-1`) or `Layout Type N_...`. The first word is the **shape of the photos**, not the sheet orientation. `Portrait-4x6-1` is a landscape 1800×1200 sheet holding three portrait photos. The page must not present these names as they are; it uses plain labels instead (see 6.3).
- **Bleed is built into every print PSD.** Selfy's designers handle it, and Sam has confirmed nobody needs to change it. The page doesn't give a separate bleed figure. It says "Bleed: built into the template" and tells clients to take their background right to the edge. The pixel sizes match 300 DPI, but the DPI tag reads 72. This is harmless because Salsa works in pixels, but the page tells clients to go by pixel size.
- The colour profile is sRGB, which suits dye-sub booth printers.
- An automatic check has already found the photo windows in all 27 layouts to within about 4px (see 8.2). So photo-window data doesn't have to be measured by hand.

### Digital overlays (`Overlays/Square 2048x2048`)

302 PSDs in 47 themed folders (Wedding 69, Christmas 20, Spring 19, New Year 15 and so on). 1.6GB in total, median 2.7MB, largest 100MB. They are finished designs with placeholder text ("A Night Full of Stars, Kings Theater Ballroom"). They come from Selfy's **parent company**, which made this Dropbox available for Selfy to use, so they can be used here. They are aimed at the US (US holidays and venues in the placeholder text). They are a source for **examples**, not blanks.

### Themed print designs (`Templates`)

Over 12GB. It has `2x6`, `4x6` and `6x6` folders using the **same themes as the overlay pack** (80's, Art Deco, Baby Shower, Christmas, Corporate, Eid, Fall Wedding and so on), plus a `Mock Up` folder of 15 JPGs. A partial listing of about 1,270 entries found only PSDs, JPGs and one GIF, with no AI, PDF or EPS. The overlays and the themed prints are one pack, from the parent company.

### Client work (`Selfy/Clients/`)

Not used on the page. Sam has decided that examples will be ones Selfy makes or curates, not real client work.

## 5. Approaches considered

**A. Static gallery.** Pre-rendered preview images with lightbox, specs and downloads. Quickest. No "try your own artwork". Every new template needs a hand-made preview image.

**B. Gallery plus in-browser preview (chosen by Sam).** The template list also stores each layout's photo-window positions, bleed and safe area. The preview builds the image live in the browser: the template, sample photos in the windows, and switchable guides. Clients can drop in their exported PNG or JPG and see it with photos in place, plus a warning if the size is wrong. Nothing is uploaded. It costs about twice the build of A. The window data can be reused by the platform's automatic upload check.

**C. Design-in-browser editor.** Ruled out. The platform already plans this as a locked-down Fabric.js editor in v2, and it is by far the most work.

The gallery in A is the first half of B, so B can be built in that order.

## 6. The page

### 6.1 Access

- Open URL with no password or account. The files are blank templates, not sensitive.
- **Email only, asked once.** The first time a client downloads, chooses a layout or asks for a design, a small panel asks for their email address (required) and event date (optional, to help match the booking). The browser remembers it (`localStorage`), so they aren't asked again on that device. The email identifies the client; it doesn't protect anything. See 6.5.
- **Unlisted.** Not in the header, footer or `sitemap.ts`. The page sets `robots: { index: false, follow: false }` in its metadata. It is **not** added to `robots.ts` as a disallow, because a disallowed page can't have its `noindex` tag read and can still be indexed from links.
- Clients reach it from the booking confirmation email, which deep-links to their format (for example `/templates/?type=print&size=4x6`). Later the platform's event page links to it too.

### 6.2 Structure

```
┌───────────────────────────────────────────────────────────┐
│ Header (standard)                                         │
├───────────────────────────────────────────────────────────┤
│ HERO   Design templates                                   │
│        Everything you need to design your prints and      │
│        on-screen overlay.                                 │
│                                                           │
│ WHICH DO I NEED?                                          │
│ ┌─────────────────────────┐ ┌─────────────────────────┐   │
│ │ Prints in your package  │ │ Digital only            │   │
│ │ → Print template        │ │ → Overlay               │   │
│ │ + Overlay               │ │                         │   │
│ └─────────────────────────┘ └─────────────────────────┘   │
├───────────────────────────────────────────────────────────┤
│ [ Print | Digital ]                  [ Blank | Examples ] │
│ Size: (All) (4×6) (6×4) (2×6)    Photos: (1) (2) (3) (4)  │
│ Event: (Wedding) (Corporate) ...  ← Examples only         │
│                                                           │
│ ┌──────┐ ┌──────────┐ ┌──┐ ┌──────┐                       │
│ │      │ │          │ │  │ │      │  card: preview,       │
│ │      │ └──────────┘ │  │ │      │  "4×6 · 3 photos",    │
│ └──────┘              └──┘ └──────┘  px / mm, formats     │
│                                                           │
│ [ Download all 4×6 blanks (.zip) ]                        │
├───────────────────────────────────────────────────────────┤
│ BEFORE YOU SEND IT: checklist (size, safe area, strip     │
│ cut, fonts, export as PNG/JPG, deadline)                  │
├───────────────────────────────────────────────────────────┤
│ Short FAQ  ·  "Want us to design it?" → /contact          │
│ Footer (standard)                                         │
└───────────────────────────────────────────────────────────┘

Card click → preview dialog:
┌───────────────────────────────────────────────────────────┐
│ ┌───────────────────────────┐  4×6 portrait · 3 photos    │
│ │  template + sample photos │  1200 × 1800 px             │
│ │  [guides: safe · trim ·   │  101.6 × 152.4 mm · 300 DPI │
│ │   cut line]               │  Bleed: built in            │
│ │                           │  Safe area: 38 px / 3.2 mm  │
│ └───────────────────────────┘  Photo windows: 542 × 723   │
│ Sample photos: (Couple) (Group) (Solo)                    │
│ [ Try your artwork: drop PNG or JPG ]                     │
│   ✓ 1200 × 1800, matches   ⚠ text inside safe area?       │
│ Download: [PSD] [PDF] [AI] [EPS]                          │
└───────────────────────────────────────────────────────────┘
```

**Defaults:** Print tab, Blank view. Blanks matter most. The Digital tab shows the one overlay blank first, then overlay examples. It has no size filter.

**URL state:** the `type`, `view`, `size`, `photos` and `event` query parameters mirror the controls, so emails and staff can link straight to a filtered view. Because the site is a static export, these are read on the client with `useSearchParams` inside a `Suspense` boundary.

### 6.3 Naming and specs shown

Cards use plain labels built from the data, never the Salsa file names: `4×6 portrait · 3 photos · portrait photos`. The Salsa name is kept in the data for staff, as `salsaName`.

| Format | Pixels | Millimetres | DPI | Bleed | Safe area |
|---|---|---|---|---|---|
| 4×6 portrait | 1200 × 1800 | 101.6 × 152.4 | 300 | built into template | 38 px (3.2 mm) |
| 6×4 landscape | 1800 × 1200 | 152.4 × 101.6 | 300 | built into template | 38 px (3.2 mm) |
| 2×6 strip | 600 × 1800 | 50.8 × 152.4 | 300 | built into template | 38 px (3.2 mm); keep clear of the cut |
| 2×6 strip, horizontal | 1800 × 600 | 152.4 × 50.8 | 300 | built into template | as above |
| Digital overlay (1:1) | 2048 × 2048 | screen only | n/a | n/a | keep text 64 px in (builder's call) |

- Millimetres are worked out from pixels at 300 DPI, not stored separately.
- **2×6 strips** print two to a 4×6 sheet and are cut down the middle. The preview's "cut line" guide shows this, and the checklist says to keep important content away from the strip edges. *My call: Salsa prints the same strip twice, so the client designs one 600 × 1800 strip and the cut falls on its long edges. The 1800 × 600 horizontal strips print two to a 6×4 sheet in the same way. The preview has a "how it prints" toggle that shows the two-up sheet.*
- **Bleed:** built into the print PSDs and handled by Selfy's designers. The page tells clients to take the background to the edge and keep text and logos inside the safe area. No other bleed rule is shown.

### 6.4 Preview: how it works

A stack of absolutely positioned layers in a box with the template's aspect ratio. Every position is stored in template pixels and turned into percentages, so it stays sharp at any size:

1. **Print templates:** the client's artwork or the blank's background goes at the bottom. Sample photos go **on top**, in the photo windows, with `object-fit: cover`. This matches how Salsa composes a print.
2. **Overlays:** the sample photo goes at the **bottom** and the overlay artwork on top. The artwork must be transparent where the photo shows through.
3. **Guides** are an SVG layer: trim edge, safe area (dashed), photo windows (outline), and the strip cut line on 2×6. Each can be switched on and off. All are on by default for blanks and off for examples.

**"Try your artwork"**
- Accepts PNG and JPG (drag and drop or file picker). The file is read with `URL.createObjectURL` and never leaves the browser. A line under the drop zone says so.
- Checks and messages (pure functions, unit tested):
  - Pixel size matches exactly: ✓. Same aspect ratio but a different size: ⚠ "Scale to 1200 × 1800". Different aspect ratio: ✗ "This is a 6×4 file, you've picked a 4×6 template".
  - Overlay with no transparency: ⚠ "Your overlay has no see-through area, guests' photos won't show".
  - File type not PNG or JPG: ✗ "Export a PNG or JPG from your PSD, AI or PDF to preview it".
  - The 72-DPI tag is not flagged; only pixels count.
- PSD, AI, EPS and PDF can't be previewed in the browser. The message tells clients to export a PNG.

**Layout codes and sending artwork** (Sam asked for a smart way for clients to say which print layout they used):

- **Every print layout gets a short code:** `4x6-A` to `4x6-H`, `6x4-A` to `6x4-L`, `2x6-A` to `2x6-D`, and `2x6H-A` to `2x6H-C` for horizontal strips. The overlay is just `OVERLAY`. Codes are stored in `data/templates.ts` and never reused. The Salsa name sits next to each code for staff (`4x6-C` → `Portrait-4x6-2`; the full table is in the implementation plan).
- **The code travels with the files:**
  - It is shown large on the card and in the preview.
  - It is built into the download file name, so the PSD for that layout is `selfy-4x6-C.psd`.
  - It is printed on the guides layer of the generated PDF and EPS.
  - The checklist asks clients to keep the code in their exported file name (`selfy-4x6-C-smith-wedding.png`).
- **The preview checks the match.** When artwork is dropped into a template's preview, the browser looks for its photo windows: plain white or transparent rectangles, using the same detection as the build script. It compares them with every layout of that size.
  - If the artwork fits a different layout from the one open, the page says so: "This looks like 4x6-E, not 4x6-C. [Switch to 4x6-E]".
  - If no windows can be found (for example the client filled them with a design), the page relies on the code the client chose instead.
- **"Email it to Selfy" button** in the preview. It opens a `mailto:booking@selfy.photo` message with the layout code already in the subject ("Artwork for my event, layout 4x6-C") and a short body asking for name, event date and the attachment.
  - A mailto link can't attach the file, so the button's helper text reminds clients to attach their PNG or JPG.
  - Staff then know which Salsa layout to load straight from the subject line.
- When the booking platform exists, the same code goes along with the upload, and the mailto button is replaced.

**Sample photos:** three sets (couple, group, solo) taken from Selfy event photos already published on the site, cropped to suit. No new stock photos are needed.

### 6.5 Layout choice and design requests

There are two paths. A client either **designs it themselves** or **asks Selfy to design it** (free). Both send Selfy an automatic email. No server is needed; the site posts to a form service, as the contact form already does.

**Path 1: design it yourself**
- Downloading needs the email (6.1), but a download on its own **sends nothing**. Clients can download as many layouts as they like to compare.
- Every print card and preview has a **"Use this layout"** button. After a download, the preview also asks "Is this the one you'll use? [Yes, use 4x6-C]".
- Choosing sends Selfy an email: "jane@… chose **4x6-C** (4×6 sheet, 2 portrait photos, Salsa: Portrait-4x6-2), event 14 Feb".
- **Changing their mind is expected.** Picking another layout sends a new email marked "**Changed** from 4x6-C to 4x6-E". The latest email is the one that counts. The page shows the current choice with a tick ("Your layout") and every other card offers "Switch to this layout".
- Only exact repeats are held back (same email, same layout, already sent from this browser), so a double click doesn't send twice.
- Digital needs no choice email, because there is only one overlay. The overlay "Use this" button is only there to record that they're designing their own.

**Path 2: design it for me (free)**
- A **"Design it for me (free)"** button on every card and preview, and in the hero.
- It opens a short brief form:
  - email (pre-filled)
  - event date
  - print layout code (pre-filled from where they clicked, or "You choose")
  - overlay yes or no
  - names and wording
  - colours or theme
  - the example they liked (pre-filled if they came from an example)
  - notes, and a reminder to email logos to booking@selfy.photo
- Selfy gets an email headed "**Design request**", with every field. The client sees "Request received. We'll be in touch."

**Where the emails go and the monthly allowance**
- Template notifications must **not** share the site's existing Formspree endpoint (`xlgqjlaw`), which carries the contact, partner and newsletter forms. A rush of template choices could use up the shared monthly allowance and block real enquiries.
- Use a **second Formspree form that delivers to booking@selfy.photo** (Sam's decision: keep Formspree). Builder checks at setup that the current Formspree plan allows a second form with enough monthly headroom. If it doesn't, raise it with Sam before building, as it must still cost £0.
- **Expected volume:** about one choice email, plus one or two changes, plus maybe one design request per booked client. That is roughly 2 to 4 emails per booking per month.
- The `connect-src` and `form-action` rules in `vercel.json` must allow the chosen service.
- Spam: a honeypot field, a basic email format check and the service's own filter. No CAPTCHA unless spam actually shows up.
- If sending fails, the client sees "Couldn't send, please email booking@selfy.photo" with the details pre-filled in a mailto link. Nothing is lost silently.

**Privacy:** add a short paragraph to `/privacy-policy`. The email address and event date are used only to handle the client's templates and booking, are not added to marketing lists, and are stored by the form service. The email panel links to it.

### 6.6 Components

| Component | Where | What it does |
|---|---|---|
| `app/templates/layout.tsx` | route | Metadata: title, description, `noindex`, canonical |
| `app/templates/page.tsx` | route | Server component: Header, hero, `<TemplatesBrowser>` inside `Suspense`, checklist, FAQ, FinalCTA, Footer |
| `templates/WhichDoINeed.tsx` | components | Two cards; clicking one sets the Print or Digital tab |
| `templates/TemplatesBrowser.tsx` | client | Tabs, view toggle, filter chips, URL sync, grid |
| `templates/TemplateCard.tsx` | client | Preview thumbnail, label, key specs, format badges |
| `templates/TemplatePreviewDialog.tsx` | client | `@base-ui/react` Dialog with stage, specs, downloads, artwork drop |
| `templates/PreviewStage.tsx` | client | Layer stack (artwork, photos, guides); layer order depends on kind |
| `templates/ArtworkDrop.tsx` | client | File input and drop zone, runs `checkArtwork`, shows results |
| `templates/SpecList.tsx` | shared | px, mm, DPI, bleed, safe area, windows |
| `templates/DownloadButtons.tsx` | shared | One button per available format, with file size; file names include the layout code |
| `templates/ClientEmailPanel.tsx` | client | Asks once for email and event date, stores them in `localStorage`, can be edited ("Not you?") |
| `templates/UseLayoutButton.tsx` | client | Records the choice, sends the "chose" or "changed" notification, shows "Your layout" |
| `templates/DesignRequestForm.tsx` | client | The free design brief (6.5), with success, error and mailto fallback |
| `lib/templates/notify.ts` | lib | Builds the notification payloads (chosen, changed, design request), dedupes, posts to the endpoint; payload building is unit tested |
| `templates/SendToSelfy.tsx` | client | Pre-filled `mailto:booking@selfy.photo` button with the layout code, plus a reminder to attach the file |
| `lib/templates/detect-layout.ts` | lib | Finds photo windows in dropped artwork (canvas pixels) and matches them to layouts by overlap; pure function on pixel data, unit tested |
| `templates/DesignChecklist.tsx` | server | The "before you send it" list |
| `lib/templates/spec.ts` | lib | `pxToMm`, `labelFor`, `aspectOf`, filter helpers |
| `lib/templates/check-artwork.ts` | lib | Validation rules above, returns typed results |
| `data/templates.generated.json` | data | Written by the build script (dimensions, windows, files) |
| `data/templates.ts` | data | Hand-written layer: labels, ordering, event tags, example links. Merged with the generated JSON and typed |

**Data shape:**

```ts
type TemplateKind = "print" | "digital";
type TemplateView = "blank" | "example";
type PrintSize = "4x6" | "6x4" | "2x6" | "2x6-h";
type FileFormat = "psd" | "pdf" | "ai" | "eps";

interface PhotoWindow { x: number; y: number; w: number; h: number } // template px

interface TemplateSpec {
  id: string;                      // "print-4x6-3up-portrait-a"
  kind: TemplateKind;
  view: TemplateView;
  size: PrintSize | "overlay-1x1";
  widthPx: number;
  heightPx: number;
  dpi: 300 | 72;
  bleedPx: number;                 // 0 today
  safePx: number;                  // 38 print, 64 overlay
  windows: readonly PhotoWindow[]; // [] for overlays
  photoShape?: "portrait" | "landscape" | "square";
  eventTypes?: readonly EventType[]; // examples only
  code: string;                    // "4x6-C", shown to clients, never reused
  salsaName?: string;              // staff reference
  preview: string;                 // /templates/previews/<id>.webp
  downloads: readonly { format: FileFormat; url: string; bytes: number }[];
}
```

Everything is `readonly`, and filtering returns new arrays.

## 7. Where files live and how they're served

| What | Where | Size | Why |
|---|---|---|---|
| Master PSDs (all) | Dropbox, as today | n/a | Sam's single source; outside the repo |
| Blank downloads (27 print + 1 overlay, in PSD, PDF, EPS and maybe AI) | `public/templates/blank/<id>.<ext>` | about 20MB PSD plus about 3MB vector | Small, versioned with the page, served by Vercel's CDN, no outside dependency |
| "Download all" zips per size | `public/templates/blank/zips/` | about 25MB | Built by the script |
| Preview images (blanks and examples) | `public/templates/previews/<id>.webp` | about 30–60KB each | Fast grid; made by the script |
| Example downloads (10–20 PSDs, some up to 100MB) | Dropbox direct links (`?dl=1`) | stays in Dropbox | Too large for the repo. Overwriting a file in Dropbox keeps its link, so updates need no deploy |
| Sample photos | `public/templates/samples/` | about 300KB | Cropped from existing site images |

No server or database is needed. The page's only "database" is the typed data file. If Dropbox links become unreliable, only the `url` fields for examples change. Cloudflare R2 (free tier, no download fees) is the fallback.

`public/` grows by about 50MB. This keeps the July target spirit, because the images the page loads stay small and the downloads are only fetched on click. If repo size becomes a concern, the zips are the first thing to drop.

## 8. The build script

`scripts/templates/build.mjs`, run on Sam's or a developer's machine, **not** during the Vercel build. Its output is committed. Dev dependencies: `ag-psd` (MIT, reads PSD layers and composite) and `sharp` (previews and zips via `archiver`, or a similar MIT package).

### 8.1 Steps

1. Read every PSD in a local source folder (path passed as an argument; defaults to `~/Documents/Selfy/templates-source/`).
2. Skip 6×6.
3. Record width, height and colour profile. Fail loudly if a file isn't one of the known sizes.
4. Find the photo windows (8.2).
5. Set the PSD's resolution tag to 300 DPI by changing only the resolution record in the file header, in place. Layers are never re-encoded. Then re-open the file to check it, so the downloads agree with the page.
6. Write a WebP preview at about 800px on the long edge.
7. Generate vector **PDF** and **EPS** blanks from the dimensions and windows: grey background, white windows with size labels, and a guides layer (safe area and cut line) clearly marked "delete before export".
8. Copy the PSD as the PSD download.
9. Generate the **overlay blank**: a transparent 2048 × 2048 canvas with a guides layer (safe area, and a face zone in the middle third) in PSD, PDF and EPS. *(My call: no blank overlay file was found in Dropbox. If Sam has one, use it instead.)*
10. Build one zip per size.
11. Write `data/templates.generated.json`.

### 8.2 Finding photo windows

The windows are near-white rectangles on a grey background. The script finds them by thresholding the composite and labelling connected regions at full resolution. It then cross-checks each region against the window's text layer ("542 x 723"). If they disagree by more than 2px, the build stops and names the file.

A trial run on the 27 layouts (at quarter resolution) found every window to within about 4px. Full resolution plus the text-layer check makes them exact.

### 8.3 AI files

A real `.ai` file needs Illustrator to save it. Sam has Illustrator, so the script's PDFs are batch-saved as AI once with an Illustrator action, then committed. The action is recorded in `scripts/templates/README.md` so it can be repeated when layouts change.

## 9. Examples

- **10 to 20 curated examples**, not the whole 300-file pack. Suggested split: about 8 print (spread across 4×6, 6×4 and 2×6, and across weddings, corporate, birthday and brand) and about 8 overlays, covering the same events.
- Each example is tagged with event types. This is the only place the event filter appears.
- Placeholder text in examples should read as UK and Selfy-made. The current pack says "Kings Theater, Miami, July 4". Either edit the text in the chosen PSDs or have Selfy make its own (Sam's earlier preference was to design examples for this purpose).
- Source: the parent company's pack, which Selfy may use. Examples are downloadable through Dropbox links like any other file.
- *My call:* choose examples whose placeholder text is easy to edit, and change US references (venues, July 4, Thanksgiving) to neutral or UK ones before publishing.

## 10. Design checklist content (on the page)

1. Use the blank for your package's size. Check the pixel size, not the DPI tag.
2. Design to the edge. Keep text and logos at least 38px (3.2mm) inside the trim.
3. On 2×6 strips, keep important content off the outer edges. Two strips print side by side and get cut down the middle.
4. Leave the photo windows clear. Guests' photos go there.
5. Overlays: keep the photo area transparent, and keep text away from where faces usually are (the middle third).
6. Turn text into shapes or flatten it, or send us the fonts.
7. Export a PNG (overlays must be PNG with transparency) or a JPG (prints) at the exact pixel size. Keep the layout code in the file name, for example `selfy-4x6-C-smith-wedding.png`.
8. Email it to **booking@selfy.photo** at least 7 days before your event, with the layout code in the subject. The "Email it to Selfy" button fills this in for you.

## 11. Build order

0. Nothing left to settle. Sam has Illustrator, so AI files are made (8.3).
1. **Collect the sources.** Copy the 27 blank print PSDs and the overlay blank into the local source folder.
2. **Build script** (8). Run it, check the generated JSON and previews by eye, and commit the output.
3. **Pure logic, test first:** `spec.ts` (mm, labels, filters) and `check-artwork.ts`. Add `vitest` as the repo's first test runner, with tests for every rule in 6.4 and for filter combinations.
4. **Route shell:** `layout.tsx` with `noindex`, plus the `page.tsx` hero and WhichDoINeed. Confirm the route stays out of `sitemap.ts` and the nav.
5. **Browser and grid:** tabs, view toggle, filters, URL sync and cards. **At this point the page is usable as approach A**, and it can ship if the preview needs more time.
6. **Preview dialog:** stage layers, guides and sample-photo switcher.
7. **Artwork drop:** wired to `check-artwork` and `detect-layout`, with messages, plus the `SendToSelfy` mailto button.
8. **Downloads:** per-format buttons with file sizes, and zip per size, behind the email panel.
8a. **Layout choice and design requests (6.5):** set up the separate form endpoint to booking@selfy.photo; build `notify.ts` test first; then the "Use this layout" button, change handling and the design brief form; update the `vercel.json` CSP; add the privacy policy paragraph. Send test submissions and confirm they land in booking@.
9. **Checklist, FAQ and CTA sections.**
10. **Examples:** Sam picks 10 to 20; fix placeholder text; make previews; add Dropbox links and event tags.
11. **QA:**
    - `npm run lint` and `npm run build`.
    - Tests pass, with 80% or more coverage on `lib/templates`.
    - Every download opens in Photoshop, and in Illustrator for PDF, EPS and AI.
    - Visual pass at desktop and mobile widths.
    - Keyboard and focus check on the dialog.
    - `noindex` present in the built HTML.
    - Lighthouse on the page.
12. **Roll out:** add the link to the booking confirmation email and the enquiry reply template, with a deep link per package.

**Size:** a project rather than a small change. Roughly 3 to 5 working days of build, plus Sam's time choosing and editing examples.

## 12. v1 and later, with ideas ranked

Ranked by value to clients against cost to build.

**In v1**
1. **"Which do I need?" guide and deep links from booking emails.** Goes straight at the main problem, and costs little.
1a. **Layout choice and "design it for me" notifications (6.5).** Selfy knows each client's layout, or that they want it designed, before any artwork arrives.
2. **Live preview with sample photos and guides.** Shows what a finished print looks like.
3. **Artwork check on drop.** Catches wrong sizes and missing transparency before the file reaches Selfy.
4. **"Before you send it" checklist.** Prevents the common print mistakes. Copy only.
5. **Download all blanks for a size (zip).** Cheap, and saves clicks for designers.
6. **Sample-photo switcher (couple, group, solo).** Small, and helps with judging layouts.

**Later**
7. **Canva templates.** Many clients without Photoshop use Canva, and Canva can't open PSDs. High value. It needs a Canva account to publish template links.
8. **Upload artwork to Selfy from the preview.** v1 uses a pre-filled email. A real upload needs storage and belongs to the booking platform's approval loop. When that exists, it replaces the email button and carries the layout code.
9. **One spec source shared with the platform.** Move `TemplateSpec` and the window data into a shared package so the platform's upload check and this page can't drift apart.
10. **3:4 overlay (2048 × 2732).** Listed in the platform spec for portrait camera setups. Add it when Selfy uses it.
11. **Start-screen templates.** The FAQ says start screens can be customised, but no spec exists yet (iPad size and safe area for Salsa's start screen). Needs a spec first.
12. **Figma community file.** Lower demand than Canva among event clients.
13. **Download counts.** Vercel Web Analytics custom events need a paid plan. A free option is a privacy-friendly counter, if Sam wants the numbers.

## 13. Open questions for Sam

All answered by Sam on 4 Dec 2026:

1. **Which layout?** Digital is always the single 2048 × 2048 overlay. For print, the client picks any layout. Solved with layout codes, the match check and the pre-filled email (6.4). *The mechanism is my proposal and needs Sam's OK.*
2. **Bleed:** built into the print PSDs and handled by Selfy's designers. The page says "built into the template".
3. **Themed pack:** from the parent company, which provided the Dropbox for Selfy's use. Examples can be downloaded.
4. **Artwork email:** booking@selfy.photo.
5. **AI files:** Sam has Illustrator, so AI files are made (8.3).
6. **Client email and notifications:** Sam wants clients to give an email (no password). Choosing a layout or asking for a design sends Selfy an automatic email. Clients must be able to change their choice. Design by Selfy is **free**. The design is in 6.5.

## 14. Calls made without Sam (please check)

- The page is unlisted with `noindex` and has no robots.txt entry.
- Blanks are hosted in the repo; examples link to Dropbox.
- The Print tab and Blank view are the defaults.
- The overlay safe area is 64px.
- Sample photos come from existing site images.
- The build script runs locally, and its output is committed.
- `vitest` is added for the pure logic only. No end-to-end test framework in v1.
- The overlay blank is generated by the script.
- On 2×6, the same strip prints twice and is cut down the middle. Horizontal strips print two to a 6×4 sheet.
- PSD downloads are re-tagged to 300 DPI in place. Layers are not touched.
- The layout code scheme (`4x6-A` and so on) and the email button in place of an upload.
- US placeholder text in examples is changed to neutral or UK text before publishing.
- Downloads ask for the email but send no notification. Only "Use this layout", changes and design requests send emails.
- Template notifications use their own Formspree form delivering to booking@selfy.photo, separate from the contact form's.
