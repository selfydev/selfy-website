"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  checkArtwork,
  checkFileType,
  checkLayout,
  hasTransparency,
  previewScale,
  scaleWindows,
  type ArtworkCheck,
  type ArtworkInfo,
} from "@/lib/templates/check-artwork";
import { detectWindows } from "@/lib/templates/detect-windows";
import type { PhotoWindow, TemplateSpec } from "@/lib/templates/types";

export interface ArtworkDropProps {
  spec: TemplateSpec;
  sameSize: readonly TemplateSpec[];
  /** The client's file, kept by the dialog so it survives a layout switch. */
  file: File | null;
  onFile(file: File | null): void;
  onArtwork(url: string | null): void;
  onSwitch(code: string): void;
}

interface Analysis {
  readonly file: File;
  readonly info: ArtworkInfo;
  /** Windows found on the small copy, in its own pixels. */
  readonly found: readonly PhotoWindow[];
  readonly smallWidth: number;
}

const TYPE_ERROR: ArtworkCheck = {
  id: "type",
  level: "error",
  message: "Export a PNG or JPG from your PSD, AI or PDF to preview it.",
};

async function analyse(file: File): Promise<Analysis> {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = previewScale(bitmap.width, bitmap.height);
    const w = Math.max(1, Math.round(bitmap.width * scale));
    const h = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("Canvas unavailable");
    ctx.drawImage(bitmap, 0, 0, w, h);
    const { data } = ctx.getImageData(0, 0, w, h);
    return {
      file,
      info: { mime: file.type, bytes: file.size, widthPx: bitmap.width, heightPx: bitmap.height, hasTransparency: hasTransparency(data) },
      found: detectWindows(data, w, h),
      smallWidth: w,
    };
  } finally {
    bitmap.close();
  }
}

const MARK: Record<ArtworkCheck["level"], { symbol: string; label: string; colour: string }> = {
  ok: { symbol: "✓", label: "OK", colour: "text-[#1E7F4F]" },
  warn: { symbol: "⚠", label: "Check", colour: "text-[#A15C00]" },
  error: { symbol: "✗", label: "Problem", colour: "text-[#C62828]" },
};

function CheckList({ checks, onSwitch }: { checks: readonly ArtworkCheck[]; onSwitch(code: string): void }) {
  return (
    <ul className="flex flex-col gap-2" aria-live="polite">
      {checks.map((c) => (
        <li key={c.id} className="flex items-start gap-2 text-[14px] text-[#1D1D1D]">
          <span className={`${MARK[c.level].colour} font-medium`} aria-hidden>{MARK[c.level].symbol}</span>
          <span>
            <span className="sr-only">{MARK[c.level].label}: </span>
            {c.message}
            {c.switchTo && (
              <button
                type="button"
                onClick={() => onSwitch(c.switchTo as string)}
                className="ml-2 font-medium underline underline-offset-4 hover:no-underline"
              >
                Switch to {c.switchTo}
              </button>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

export default function ArtworkDrop({ spec, sameSize, file, onFile, onArtwork, onSwitch }: ArtworkDropProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [rejection, setRejection] = useState<ArtworkCheck | null>(null);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [failedFile, setFailedFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);

  // Show the file and analyse it. The URL is revoked when the file changes or this unmounts.
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    onArtwork(url);
    let cancelled = false;
    analyse(file).then(
      (a) => { if (!cancelled) setAnalysis(a); },
      () => { if (!cancelled) setFailedFile(file); },
    );
    return () => {
      cancelled = true;
      onArtwork(null);
      URL.revokeObjectURL(url);
    };
  }, [file, onArtwork]);

  const checks = useMemo((): readonly ArtworkCheck[] => {
    if (rejection) return [rejection];
    if (!file) return [];
    if (failedFile === file) return [TYPE_ERROR];
    if (analysis?.file !== file) return [];
    const base = checkArtwork(analysis.info, spec);
    const shapeOk = base.some((c) => c.id === "size-match" || c.id === "scale");
    if (spec.kind !== "print" || !shapeOk) return base;
    const found = scaleWindows(analysis.found, spec.widthPx / analysis.smallWidth);
    return [...base, checkLayout(found, spec, sameSize)];
  }, [rejection, file, failedFile, analysis, spec, sameSize]);

  const accept = (next: File | undefined) => {
    if (!next) return;
    const problem = checkFileType(next.type, next.size);
    setRejection(problem);
    if (!problem) onFile(next);
  };

  const remove = () => {
    setRejection(null);
    onFile(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const busy = file !== null && !rejection && failedFile !== file && analysis?.file !== file;

  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-[13px] font-medium uppercase tracking-[1.5px] text-[#888888]">Try your artwork</h3>
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); accept(e.dataTransfer.files[0]); }}
        className={`flex flex-col items-center gap-3 rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
          dragging ? "border-[#4DA8FF] bg-[#4DA8FF]/5" : "border-[#D5D5D5]"
        }`}
      >
        <p className="text-[14px] text-[#444444]">Drop a PNG or JPG here</p>
        <label
          htmlFor={inputId}
          className="cursor-pointer rounded-full bg-[#1D1D1D] px-5 py-2.5 text-[14px] font-medium text-white hover:bg-black focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#4DA8FF]"
        >
          Choose file
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept="image/png,image/jpeg"
            className="sr-only"
            onChange={(e) => accept(e.target.files?.[0])}
          />
        </label>
        <p className="text-[12px] text-[#888888]">Your file stays on your device. Nothing is uploaded.</p>
      </div>
      {busy && <p className="text-[14px] text-[#666666]" aria-live="polite">Checking your file…</p>}
      {checks.length > 0 && <CheckList checks={checks} onSwitch={onSwitch} />}
      {(file || rejection) && (
        <button type="button" onClick={remove} className="self-start text-[14px] font-medium text-[#1D1D1D] underline underline-offset-4 hover:no-underline">
          Remove artwork
        </button>
      )}
    </div>
  );
}
