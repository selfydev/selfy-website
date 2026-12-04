/**
 * Salsa layout name → Selfy layout code. Codes are shown to clients and
 * used in file names, so they are fixed: never renumber or reuse one.
 * Order within a size: photo count, then Salsa name.
 */
export const LAYOUT_CODES: Readonly<Record<string, string>> = Object.freeze({
  "New Layout Type 1_Square-4x6": "4x6-A",
  "New Layout Type 3_Portrait-4x6": "4x6-B",
  "Portrait-4x6-2": "4x6-C",
  "Landscape-6x4-2": "4x6-D",
  "New Layout Type 5_Square-4x6": "4x6-E",
  "New Layout Type 9_Square-4x6": "4x6-F",
  "Portrait-4x6-3": "4x6-G",
  "Square-4x6-3": "4x6-H",
  "New Layout Type 4_Landscape-6x4": "6x4-A",
  "New Layout Type 6_Square-6x4": "6x4-B",
  "Landscape-6x4-1": "6x4-C",
  "Layout Type 3_Landscape-6x4": "6x4-D",
  "Square-4x6-1": "6x4-E",
  "Layout Type 1_Landscape-6x4": "6x4-F",
  "Layout Type 2_Landscape-6x4": "6x4-G",
  "New Layout Type 11_Landscape-6x4": "6x4-H",
  "New Layout Type 2_Portrait-6x4": "6x4-I",
  "Portrait-4x6-1": "6x4-J",
  "Square-4x6-2": "6x4-K",
  "New Layout Type 8_Square-6x4": "6x4-L",
  "Portrait-2x6-1": "2x6-A",
  "New Layout Type 7_Landscape-2x6": "2x6-B",
  "Square-2x6-2": "2x6-C",
  "Landscape-2x6-2": "2x6-D",
  "Square-2x6-1": "2x6H-A",
  "Portrait-2x6-2": "2x6H-B",
  "Landscape-2x6-1": "2x6H-C",
  "Selfy Overlay 2048": "OVERLAY",
});

export const OVERLAY_CODE = "OVERLAY";
