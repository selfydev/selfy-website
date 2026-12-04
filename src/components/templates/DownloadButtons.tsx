import { formatBytes } from "@/lib/templates/spec";
import type { TemplateSpec } from "@/lib/templates/types";

export interface DownloadButtonsProps {
  spec: TemplateSpec;
}

/** The template in every format. Downloads never notify Selfy. */
export default function DownloadButtons({ spec }: DownloadButtonsProps) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {spec.downloads.map((d) => (
        <a
          key={d.format}
          href={d.url}
          download
          className="press-scale inline-flex items-center justify-center gap-2 rounded-full border border-[#1D1D1D]/15 px-4 py-2.5 text-[14px] font-medium text-[#1D1D1D] hover:border-[#1D1D1D]/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF]"
        >
          <span aria-hidden>↓</span>
          {d.format.toUpperCase()}
          <span className="text-[#6E6E6E]">{formatBytes(d.bytes)}</span>
        </a>
      ))}
    </div>
  );
}
