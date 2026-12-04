/** A ready-made email to booking@. Without a layout code the client fills it in. */
export function artworkMailto(code: string | null): string {
  const subject = encodeURIComponent(code ? `Artwork for my event, layout ${code}` : "Artwork for my event, layout ");
  const body = encodeURIComponent(
    `Name:\nEvent date:\n\nI've attached my artwork${code ? ` for layout ${code}` : ""}.`,
  );
  return `mailto:booking@selfy.photo?subject=${subject}&body=${body}`;
}
