import type { Metadata } from "next";

// Unlisted: linked from booking emails only. Not in the nav, sitemap or robots allow list.
export const metadata: Metadata = {
  title: { absolute: "Design Templates | Selfy" },
  description:
    "Blank print and overlay templates for your Selfy photo booth, with exact sizes, previews and downloads.",
  robots: { index: false, follow: false },
  alternates: { canonical: "/templates" },
};

export default function TemplatesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
