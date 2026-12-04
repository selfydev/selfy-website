const RESOLUTION_INFO_ID = 0x03ed;
const HEADER_BYTES = 26;
const FIXED_ONE = 65536;

/**
 * Returns a copy of the PSD with its ResolutionInfo (0x03ED) set to `dpi`
 * horizontally and vertically. Only those 8 bytes change: layers and
 * pixel data are never re-encoded.
 */
export function setPsdResolution(psd: Uint8Array, dpi: number): Uint8Array {
  const out = psd.slice();
  const view = new DataView(out.buffer, out.byteOffset, out.byteLength);
  if (out.length < HEADER_BYTES + 8 || view.getUint32(0) !== 0x38425053) {
    throw new Error("Not a PSD file");
  }
  let p = HEADER_BYTES;
  p += 4 + view.getUint32(p); // colour mode data
  const end = p + 4 + view.getUint32(p);
  p += 4;
  while (p + 12 <= end) {
    const id = view.getUint16(p + 4);
    const nameLen = out[p + 6];
    const namePadded = (1 + nameLen) % 2 === 0 ? 1 + nameLen : 2 + nameLen;
    const sizeAt = p + 6 + namePadded;
    const size = view.getUint32(sizeAt);
    const data = sizeAt + 4;
    if (id === RESOLUTION_INFO_ID) {
      view.setUint32(data, dpi * FIXED_ONE);
      view.setUint32(data + 8, dpi * FIXED_ONE);
      return out;
    }
    p = data + size + (size % 2);
  }
  throw new Error("No ResolutionInfo (0x03ED) block");
}
