"use client";

import { useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { TEMPLATES } from "@/data/templates";
import { labelFor } from "@/lib/templates/spec";
import type { TemplateSpec } from "@/lib/templates/types";
import PreviewStage, { type Guides, type SampleName } from "./PreviewStage";
import ArtworkDrop from "./ArtworkDrop";
import SpecList from "./SpecList";
import DownloadButtons from "./DownloadButtons";
import UseLayoutButton from "./UseLayoutButton";
import { useClient } from "./TemplatesClient";

export interface TemplatePreviewDialogProps {
  spec: TemplateSpec | null;
  onClose(): void;
  onSwitch(code: string): void;
}

/** Space the popup's padding, title and preview controls take from the preview's height on desktop. */
const PREVIEW_CHROME_PX = 320;

const SAMPLES: ReadonlyArray<readonly [SampleName, string]> = [
  ["couple", "Couple"],
  ["group", "Group"],
  ["solo", "Solo"],
];

interface ToggleProps {
  pressed: boolean;
  onChange(next: boolean): void;
  children: React.ReactNode;
}

function Toggle({ pressed, onChange, children }: ToggleProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={() => onChange(!pressed)}
      className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF] ${
        pressed ? "bg-[#1D1D1D] text-white" : "bg-[#F0F0F0] text-[#1D1D1D] hover:bg-[#E5E5E5]"
      }`}
    >
      {children}
    </button>
  );
}

function Controls({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-[12px] font-medium uppercase tracking-[1.5px] text-[#888888]">{label}</span>
      {children}
    </div>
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

function OverlayNote() {
  return (
    <p className="rounded-xl bg-[#EAF4FF] p-4 text-[14px] leading-snug text-[#1D1D1D]">
      <span className="block font-medium">Every event gets the standard Selfy overlay</span>
      <span className="block text-[#444444]">Nothing to do unless you want your own.</span>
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
      {/* On desktop only the right column scrolls; the preview stays put. */}
      <div className="flex flex-col items-center gap-5 md:justify-center md:overflow-hidden">
        <div style={{ width: `min(100%, calc((92vh - ${PREVIEW_CHROME_PX}px) * ${ratio}))` }}>
          <PreviewStage spec={spec} artworkUrl={artworkUrl} sample={sample} guides={guides} twoUp={twoUp} />
        </div>
        <div className="flex w-full flex-col gap-3">
          <Controls label="Sample photo">
            {SAMPLES.map(([name, text]) => (
              <Toggle key={name} pressed={sample === name} onChange={() => setSample(name)}>{text}</Toggle>
            ))}
          </Controls>
          <Controls label="Guides">
            <Toggle pressed={guides.safe} onChange={(safe) => setGuides({ ...guides, safe })}>Safe area</Toggle>
            {spec.windows.length > 0 && (
              <Toggle pressed={guides.windows} onChange={(windows) => setGuides({ ...guides, windows })}>Photo windows</Toggle>
            )}
            {isStrip && <Toggle pressed={guides.cut} onChange={(cut) => setGuides({ ...guides, cut })}>Cut line</Toggle>}
            {isStrip && <Toggle pressed={twoUp} onChange={setTwoUp}>How it prints</Toggle>}
          </Controls>
        </div>
      </div>

      <div className="flex flex-col gap-8 md:overflow-y-auto md:overscroll-contain md:pr-2">
        {spec.kind === "digital" && <OverlayNote />}
        <DesignForMe spec={spec} />
        <SectionLabel>Or design it yourself</SectionLabel>
        <Steps spec={spec}>
          <ArtworkDrop spec={spec} sameSize={sameSize} file={file} onFile={onFile} onArtwork={setArtworkUrl} onSwitch={onSwitch} />
        </Steps>
        <SectionLabel>Template details</SectionLabel>
        <SpecList spec={spec} />
      </div>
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
              <div className="mb-8 flex shrink-0 items-start justify-between gap-4">
                <div>
                  <Dialog.Title className="text-[32px] font-medium tracking-tight text-[#1D1D1D]">
                    {spec.title ?? spec.code}
                  </Dialog.Title>
                  <p className="mt-1 text-[15px] text-[#666666]">{labelFor(spec)}</p>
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
