import type { TemplateSpec } from "@/lib/templates/types";

export function artworkMailto(code: string): string {
  const subject = encodeURIComponent(`Artwork for my event, layout ${code}`);
  const body = encodeURIComponent(`Name:\nEvent date:\n\nI've attached my artwork for layout ${code}.`);
  return `mailto:booking@selfy.photo?subject=${subject}&body=${body}`;
}

export default function SendToSelfy({ spec }: { spec: TemplateSpec }) {
  return (
    <div className="flex flex-col gap-2">
      <a
        href={artworkMailto(spec.code)}
        className="inline-flex items-center justify-center gap-2 self-start rounded-full border border-[#1D1D1D]/15 px-5 py-2.5 text-[14px] font-medium text-[#1D1D1D] hover:border-[#1D1D1D]/40"
      >
        Send your artwork to Selfy
      </a>
      <p className="text-[12px] text-[#888888]">Remember to attach your PNG or JPG.</p>
    </div>
  );
}
