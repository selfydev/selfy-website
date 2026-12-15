"use client";

import { useClient } from "./TemplatesClient";

/** "Linked to booking SB-…" under the hero, when the page was opened from a Selfy booking link. */
export default function LinkedBooking() {
  const { bookingNumber, platform } = useClient();
  if (!bookingNumber) return null;
  return (
    <p role="status" className="t-enter mt-6 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-[14px] text-white">
      <span aria-hidden className="h-2 w-2 rounded-full bg-[#4DA8FF]" />
      {platform?.closed
        ? `Linked to booking ${bookingNumber}. ${platform.closed}`
        : `Linked to booking ${bookingNumber}. Your choice is saved to it.`}
    </p>
  );
}
