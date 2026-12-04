import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { setPsdResolution } from "../psd-resolution";

function fixed(buf: Uint8Array, offset: number): number {
  return new DataView(buf.buffer, buf.byteOffset).getUint32(offset) / 65536;
}

/** Header(26) + colour mode len(4) + resources len(4) + block + 8 trailing bytes. */
function makePsd(withBlock = true): { buf: Uint8Array; dataOffset: number } {
  const block = new Uint8Array(4 + 2 + 2 + 4 + 16);
  const bv = new DataView(block.buffer);
  block.set([0x38, 0x42, 0x49, 0x4d], 0); // 8BIM
  bv.setUint16(4, withBlock ? 0x03ed : 0x0404);
  // pascal name: 00 00 at 6..7
  bv.setUint32(8, 16);
  bv.setUint32(12, 72 * 65536);
  bv.setUint16(16, 1);
  bv.setUint16(18, 1);
  bv.setUint32(20, 72 * 65536);
  bv.setUint16(24, 1);
  bv.setUint16(26, 1);
  const buf = new Uint8Array(26 + 4 + 4 + block.length + 8);
  const v = new DataView(buf.buffer);
  buf.set([0x38, 0x42, 0x50, 0x53], 0); // 8BPS
  v.setUint32(26, 0);
  v.setUint32(30, block.length);
  buf.set(block, 34);
  buf.fill(0xaa, 34 + block.length);
  return { buf, dataOffset: 34 + 12 };
}

describe("setPsdResolution", () => {
  it("sets horizontal and vertical resolution", () => {
    const { buf, dataOffset } = makePsd();
    const out = setPsdResolution(buf, 300);
    expect(fixed(out, dataOffset)).toBe(300);
    expect(fixed(out, dataOffset + 8)).toBe(300);
  });
  it("changes no other byte and leaves the input alone", () => {
    const { buf, dataOffset } = makePsd();
    const copy = buf.slice();
    const out = setPsdResolution(buf, 300);
    expect(buf).toEqual(copy);
    const changed = [...out].flatMap((b, i) => (b !== copy[i] ? [i] : []));
    for (const i of changed) {
      expect(
        (i >= dataOffset && i < dataOffset + 4) || (i >= dataOffset + 8 && i < dataOffset + 12),
      ).toBe(true);
    }
  });
  it("throws without a ResolutionInfo block", () => {
    expect(() => setPsdResolution(makePsd(false).buf, 300)).toThrow("No ResolutionInfo (0x03ED) block");
  });
  it("rejects a non-PSD buffer", () => {
    expect(() => setPsdResolution(new Uint8Array(40), 300)).toThrow("Not a PSD file");
  });

  const real = join(process.env.HOME ?? "", "Documents/Selfy/templates-source/blank");
  it.skipIf(!existsSync(real))("patches a real blank PSD", () => {
    const file = readdirSync(real).find((f) => f.endsWith(".psd"))!;
    const out = setPsdResolution(new Uint8Array(readFileSync(join(real, file))), 300);
    expect(out.length).toBeGreaterThan(0);
  });
});
