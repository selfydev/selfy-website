const QUESTIONS: ReadonlyArray<readonly [string, string]> = [
  [
    "Print or digital, which do I need?",
    "If prints are in your package, you need a print template for your print size, plus an overlay for the screen. If your package is digital only, you just need the overlay.",
  ],
  [
    "Can I change my layout later?",
    "Yes. Open another layout and choose it instead, and we'll be told.",
  ],
  [
    "What file should I send back?",
    "A PNG or JPG at the exact pixel size of your template. Overlays must be a PNG with a transparent photo area. Keep the layout code in the file name.",
  ],
  [
    "Can Selfy design it for me?",
    "Yes, for free. Use \"Design it for me\" and tell us your names, wording and colours.",
  ],
  [
    "Why does Photoshop say 72 DPI?",
    "We've set the files to 300 DPI, but some apps show 72 anyway. Go by the pixel size: if it matches the template, it will print sharp.",
  ],
];

export default function TemplatesFaq() {
  return (
    <section aria-labelledby="templates-faq-title" className="px-6 lg:px-24 pb-24">
      <div className="mx-auto max-w-4xl">
        <h2 id="templates-faq-title" className="mb-8 text-[32px] font-medium tracking-tight text-[#1D1D1D]">Questions</h2>
        <div className="flex flex-col gap-4">
          {QUESTIONS.map(([q, a]) => (
            <details key={q} className="group rounded-2xl bg-white">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-6 text-[17px] font-medium text-[#1D1D1D] [&::-webkit-details-marker]:hidden">
                {q}
                <span aria-hidden className="text-[22px] leading-none text-[#888888] transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="px-6 pb-6 text-[16px] leading-relaxed text-[#666666]">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
