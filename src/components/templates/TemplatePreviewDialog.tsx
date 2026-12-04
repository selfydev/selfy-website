"use client";

import { useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { TEMPLATES } from "@/data/templates";
import { labelFor } from "@/lib/templates/spec";
import type { TemplateSpec } from "@/lib/templates/types";
import Segmented from "./Segmented";
import PreviewStage, { type Guides, type SampleName } from "./PreviewStage";
import ArtworkDrop from "./ArtworkDrop";
import ScrollColumn from "./ScrollColumn";
import SpecList from "./SpecList";
import DownloadButtons from "./DownloadButtons";
import UseLayoutButton from "./UseLayoutButton";
import { useClient } from "./TemplatesClient";

export interface TemplatePreviewDialogProps {
  spec: TemplateSpec | null;
  onClose(): void;
  onSwitch(code: string): void;
}

const SAMPLES: ReadonlyArray<readonly [SampleName, string]> = [
  ["couple", "Couple"],
  ["group", "Group"],
  ["solo", "Solo"],
];

interface GuideToggleProps {
  pressed: boolean;
  onChange(next: boolean): void;
  children: React.ReactNode;
}

/** An on/off guide, drawn as a checkbox so it reads differently from the single-choice sample switch. */
function GuideToggle({ pressed, onChange, children }: GuideToggleProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={() => onChange(!pressed)}
      className="inline-flex items-center gap-2 rounded-full px-2.5 py-1.5 text-[13px] font-medium text-[#1D1D1D] hover:bg-[#F5F5F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF]"
    >
      <span
        aria-hidden
        className={`flex h-4 w-4 items-center justify-center rounded-[5px] transition-colors ${
          pressed ? "bg-[#1D1D1D] text-white" : "border border-[#1D1D1D]/25 bg-white"
        }`}
      >
        {pressed && (
          <svg width="10" height="10" viewBox="0 0 10 10">
            <path d="M2 5.2l2 2L8 3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </span>
      {children}
    </button>
  );
}

interface StepProps {
  n: number;
  title: string;
  hint: React.ReactNode;
  children?: React.ReactNode;
}

function Step({ n, title, hint, children }: StepProps) {
  return (
    <li className="grid grid-cols-[24px_minmax(0,1fr)] gap-x-3">
      <span aria-hidden className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1D1D1D] text-[12px] font-medium text-white">
        {n}
      </span>
      <div>
        <h3 className="text-[16px] font-medium leading-6 text-[#1D1D1D]">{title}</h3>
        <p className="mt-0.5 text-[13px] leading-snug text-[#666666]">{hint}</p>
        {children && <div className="mt-3">{children}</div>}
      </div>
    </li>
  );
}

/** Sits beside the overlay's size line: the reassurance comes before anything else. */
function OverlayNote() {
  return (
    <p className="inline-flex items-center gap-2 rounded-2xl bg-[#EAF4FF] px-3 py-1.5 text-[13px] leading-snug text-[#1D1D1D] sm:rounded-full">
      <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden className="shrink-0 text-[#4DA8FF]">
        <circle cx="8" cy="8" r="7" fill="currentColor" />
        <path d="M5 8.2l2 2L11 6" fill="none" stroke="white" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>
        <span className="font-medium">Every event gets the standard Selfy overlay.</span>{" "}
        <span className="text-[#444444]">Nothing to do unless you want your own.</span>
      </span>
    </p>
  );
}

const DESIGN_COPY = {
  print: {
    title: "We'll design it for you, free",
    body: "Send us your names, date and wording. We'll design it on this layout and email you a proof to approve.",
  },
  digital: {
    title: "Want your own overlay? We'll design it, free",
    body: "Send us your names, date and wording. We'll design it and email you a proof to approve.",
  },
} as const;

/** The main way in: most clients have Selfy design their template. */
function DesignForMe({ spec }: { spec: TemplateSpec }) {
  const { requestDesign } = useClient();
  const copy = DESIGN_COPY[spec.kind];
  return (
    <div className="rounded-2xl bg-[#1D1D1D] p-6 text-white">
      <p className="inline-flex rounded-full bg-white/10 px-2.5 py-1 text-[12px] font-medium text-white/80">Most clients choose this</p>
      <h3 className="mt-3 text-[20px] font-medium leading-tight tracking-tight">{copy.title}</h3>
      <p className="mt-2 text-[14px] leading-relaxed text-white/70">{copy.body}</p>
      <button
        type="button"
        onClick={() => requestDesign(spec, spec.view === "example" ? spec.id : undefined)}
        className="press-scale mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-[15px] font-medium text-[#1D1D1D] hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF]"
      >
        Design it for me <span aria-hidden>→</span>
      </button>
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="flex items-center gap-3 text-[12px] font-medium uppercase tracking-[1.5px] text-[#888888]">
      {children}
      <span aria-hidden className="h-px flex-1 bg-black/10" />
    </h3>
  );
}

interface StepItem {
  title: string;
  hint: React.ReactNode;
  body: React.ReactNode;
}

function Steps({ spec, children }: { spec: TemplateSpec; children: React.ReactNode }) {
  const isPrint = spec.kind === "print";
  const steps: Array<StepItem | false> = [
    isPrint && {
      title: "Choose this layout",
      hint: "Tells us which layout to set your prints up with.",
      body: <UseLayoutButton spec={spec} />,
    },
    {
      title: "Download the template",
      hint: "Open it in Photoshop, Illustrator or any design app.",
      body: <DownloadButtons spec={spec} />,
    },
    {
      title: "Check your artwork",
      hint: "Export a PNG or JPG and drop it in to see it on a sample photo.",
      body: children,
    },
    {
      title: "Send it to us",
      hint: (
        <>
          When it&apos;s ready, email it to <span className="font-medium text-[#1D1D1D]">booking@selfy.photo</span> at least
          7 days before your event. Put {spec.code} in the file name so we match it to your layout.
        </>
      ),
      body: null,
    },
  ];
  return (
    <ol className="flex flex-col gap-7">
      {steps.filter((s): s is StepItem => s !== false).map((s, i) => (
        <Step key={s.title} n={i + 1} title={s.title} hint={s.hint}>{s.body}</Step>
      ))}
    </ol>
  );
}

/** Everything inside the popup. Keyed by template id so its state resets when the template changes. */
interface PreviewBodyProps {
  spec: TemplateSpec;
  file: File | null;
  onFile(file: File | null): void;
  onSwitch(code: string): void;
}

function PreviewBody({ spec, file, onFile, onSwitch }: PreviewBodyProps) {
  const isBlank = spec.view === "blank";
  const isStrip = spec.size === "2x6" || spec.size === "2x6-h";
  const [sample, setSample] = useState<SampleName>("couple");
  const [guides, setGuides] = useState<Guides>({ safe: isBlank, windows: isBlank, cut: isBlank });
  const [twoUp, setTwoUp] = useState(false);
  const [artworkUrl, setArtworkUrl] = useState<string | null>(null);
  const sameSize = TEMPLATES.filter((t) => t.view === "blank" && t.size === spec.size);
  const ratio = (spec.widthPx * (twoUp && spec.size === "2x6" ? 2 : 1)) / (spec.heightPx * (twoUp && spec.size === "2x6-h" ? 2 : 1));

  return (
    <div className="grid gap-8 md:min-h-0 md:flex-1 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] md:grid-rows-[minmax(0,1fr)]">
      {/* On desktop only the right column scrolls; the preview stays put. Both columns start at the same line. */}
      <div className="flex min-w-0 flex-col gap-3">
        <div className="t-stage flex items-center justify-center rounded-2xl bg-[#F5F5F5] p-5 md:min-h-0 md:flex-1 md:p-8">
          <div className="t-stage-fit" style={{ "--ratio": ratio } as React.CSSProperties}>
            <PreviewStage spec={spec} artworkUrl={artworkUrl} sample={sample} guides={guides} twoUp={twoUp} />
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <Segmented<SampleName> label="Sample photo" value={sample} options={SAMPLES} onChange={setSample} surface="popup" size="sm" />
          <div role="group" aria-label="Guides" className="flex flex-wrap items-center">
            <GuideToggle pressed={guides.safe} onChange={(safe) => setGuides({ ...guides, safe })}>Safe area</GuideToggle>
            {spec.windows.length > 0 && (
              <GuideToggle pressed={guides.windows} onChange={(windows) => setGuides({ ...guides, windows })}>Photo windows</GuideToggle>
            )}
            {isStrip && <GuideToggle pressed={guides.cut} onChange={(cut) => setGuides({ ...guides, cut })}>Cut line</GuideToggle>}
            {isStrip && <GuideToggle pressed={twoUp} onChange={setTwoUp}>How it prints</GuideToggle>}
          </div>
        </div>
      </div>

      <ScrollColumn className="flex flex-col gap-8 md:-mr-3 md:pb-16 md:pr-3">
        <DesignForMe spec={spec} />
        <SectionLabel>Or design it yourself</SectionLabel>
        <Steps spec={spec}>
          <ArtworkDrop spec={spec} sameSize={sameSize} file={file} onFile={onFile} onArtwork={setArtworkUrl} onSwitch={onSwitch} />
        </Steps>
        <SectionLabel>Template details</SectionLabel>
        <SpecList spec={spec} />
      </ScrollColumn>
    </div>
  );
}

export default function TemplatePreviewDialog({ spec, onClose, onSwitch }: TemplatePreviewDialogProps) {
  // Kept here, not in the body, so the artwork stays when the client switches layout.
  const [file, setFile] = useState<File | null>(null);
  const close = () => {
    setFile(null);
    onClose();
  };
  return (
    <Dialog.Root open={spec !== null} onOpenChange={(open) => { if (!open) close(); }}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[100] bg-black/50 transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <Dialog.Popup
          className="fixed inset-0 z-[101] overflow-y-auto bg-white p-6 transition-[opacity,transform] duration-200 data-[ending-style]:opacity-0 data-[starting-style]:translate-y-2 data-[starting-style]:opacity-0 md:inset-auto md:left-1/2 md:top-1/2 md:flex md:h-[92vh] md:max-h-[900px] md:w-[min(1100px,94vw)] md:flex-col md:overflow-hidden md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-2xl md:p-10"
          style={{ fontFamily: "var(--font-helvetica-now)" }}
        >
          {spec && (
            <>
              <div className="mb-6 flex shrink-0 items-start justify-between gap-4 md:mb-8">
                <div className="min-w-0 flex-1">
                  <Dialog.Title className="text-[32px] font-medium tracking-tight text-[#1D1D1D]">
                    {spec.title ?? spec.code}
                  </Dialog.Title>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-2">
                    <p className="text-[15px] text-[#666666]">{labelFor(spec)}</p>
                    {spec.kind === "digital" && <OverlayNote />}
                  </div>
                </div>
                <Dialog.Close
                  aria-label="Close"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F0F0F0] text-[#1D1D1D] hover:bg-[#E5E5E5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF]"
                >
                  <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
                    <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                  </svg>
                </Dialog.Close>
              </div>
              <PreviewBody key={spec.id} spec={spec} file={file} onFile={setFile} onSwitch={onSwitch} />
            </>
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
