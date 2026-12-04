import type { TemplateSpec } from "@/lib/templates/types";

/** A ready-made email to booking@. Without a layout code the client fills it in. */
export function artworkMailto(code: string | null): string {
  const subject = encodeURIComponent(code ? `Artwork for my event, layout ${code}` : "Artwork for my event, layout ");
  const body = encodeURIComponent(
    `Name:\nEvent date:\n\nI've attached my artwork${code ? ` for layout ${code}` : ""}.`,
  );
  return `mailto:booking@selfy.photo?subject=${subject}&body=${body}`;
}

export default function SendToSelfy({ spec }: { spec: TemplateSpec }) {
  return (
    <div className="flex flex-col gap-2">
      <a
        href={artworkMailto(spec.code)}
        className="inline-flex items-center justify-center gap-2 self-start rounded-full border border-[#1D1D1D]/15 px-5 py-2.5 text-[14px] font-medium text-[#1D1D1D] hover:border-[#1D1D1D]/40"
      >
        Email it to Selfy
      </a>
      <p className="text-[12px] text-[#888888]">Remember to attach your PNG or JPG.</p>
    </div>
  );
}
