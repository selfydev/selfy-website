# Email signatures

HTML signatures for the `@selfy.photo` accounts. One template, three fills.

| File | Account | Identity |
|---|---|---|
| `signature-hello.html` | `hello@selfy.photo` | Selfy — General Enquiries |
| `signature-booking.html` | `booking@selfy.photo` | Craig West — Customer Service Manager |
| `signature-sam.html` | `sam@selfy.photo` | Sam Santos — Founder |

## Installing

1. Open the `.html` file in a browser, select all (`⌘A`), copy (`⌘C`).
2. **Spark** → Settings → Signatures → **+**, click into the editor, paste (`⌘V`).
3. Assign to the matching account; enable for new mail *and* replies.

Gmail and Outlook take the same paste into their signature editors.

Do not paste the raw markup as text — it has to be pasted as rendered rich text.

## Regenerating

```bash
python3 build_sigs.py     # rewrites all three .html files
```

Edit the `ACCOUNTS` list to add a person or change a role. Everything else — palette,
type stack, phone, offices, socials — lives in the constants at the top of the file, so
a change there propagates to all three.

## Design decisions

These are non-obvious and easy to undo by accident.

### Palette matches this repo's brand, not selfy-v3's

Monochrome only: `#1d1d1d` ink, `#525252` body, `#737373` muted, `#a1a1a1` labels,
`#e5e5e5` rules. **There is no accent colour** — the site has none, and `--accent` in the
compiled CSS is a neutral surface (`#f5f5f5`/`#262626`), not a hue.

The `selfy-v3` repo's `globals.css` defines an orange (`#ff5c02`) and EB Garamond. That is
a **different project** and does not describe this brand. Don't build brand-facing assets
from it.

### Type degrades on purpose

Email cannot load webfonts — Outlook and Gmail ignore `@font-face` entirely. Helvetica Now
Display is named first so anyone with it installed gets it, then the stack falls to
Helvetica Neue → Helvetica → Arial, the closest widely-installed neo-grotesque. Body text
names Inter first for the same reason.

Never replace text with an image to preserve a typeface — it breaks under image blocking
and cannot be selected, scaled, or read by screen readers.

### The logo is grey (`#7a7a7a`), deliberately

`public/images/logo-email-grey.png`, referenced by absolute URL.

- **Why PNG, not the existing SVG** — Gmail and Outlook strip `<img src="*.svg">`.
- **Why grey, not brand black** — dark-mode clients remap text colours but never touch
  images, so the logo was the only element that could vanish. `#7a7a7a` is the luminance
  where contrast is equal on both grounds:

  | Logo | On `#ffffff` | On `#171717` |
  |---|---|---|
  | `#1d1d1d` | 16.86:1 | **1.06:1 — invisible** |
  | `#7a7a7a` | 4.29:1 | 4.18:1 |
  | `#8a8a8a` | 3.45:1 | 5.19:1 |

  One asset, both themes, no `prefers-color-scheme` swap — which Gmail strips anyway.

  The cost: the wordmark sits softer on white than solid black. Shift to `#6b6b6b` to
  favour light mode, `#8a8a8a` to favour dark.

To re-render after changing the colour, edit the fill in `logo-email-grey.svg` and:

```bash
rsvg-convert -w 312 -h 121 -b none logo-email-grey.svg -o ../../public/images/logo-email-grey.png
```

312×121 is 3× the 104×40 display size, for retina.

### Table layout, inline styles

Outlook's renderer has no flexbox or grid, and Gmail strips `<style>` blocks. Everything is
nested tables with inline `style` attributes and explicit `width`/`height` on the image.
It looks dated because it has to be.

## Changing shared details

Phone, offices, and socials are constants in `build_sigs.py` (`PHONE`/`TEL`, the `office()`
calls, `SOCIALS`). Change once, regenerate, redistribute. The phone `+44 203 488 2312`
matches `/contact`; keep them in sync.
