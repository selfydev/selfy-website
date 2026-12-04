import Link from "next/link";

const OPTIONS = [
  {
    title: "Prints in your package",
    lines: ["A print template, plus", "an overlay for the screen"],
    href: "/templates/#browse",
  },
  {
    title: "Digital only",
    lines: ["An overlay for the screen", "and your digital photos"],
    href: "/templates/?type=digital#browse",
  },
] as const;

export default function WhichDoINeed() {
  return (
    <section aria-labelledby="which-heading" className="px-6 lg:px-24 pt-20">
      <div className="mx-auto max-w-7xl">
        <h2 id="which-heading" className="text-[13px] font-medium uppercase tracking-[2px] text-[#888888]">
          Which do I need?
        </h2>
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {OPTIONS.map((o) => (
            <Link
              key={o.title}
              href={o.href}
              scroll={false}
              className="group rounded-2xl bg-white p-8 transition-shadow hover:shadow-[0_8px_30px_rgba(0,0,0,0.08)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF]"
            >
              <span className="block text-[24px] font-medium tracking-tight text-[#1D1D1D]">{o.title}</span>
              {o.lines.map((line) => (
                <span key={line} className="block text-[16px] leading-relaxed text-[#666666]">{line}</span>
              ))}
              <span className="mt-6 inline-flex items-center gap-2 text-[14px] font-medium text-[#1D1D1D]">
                Show templates
                <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
