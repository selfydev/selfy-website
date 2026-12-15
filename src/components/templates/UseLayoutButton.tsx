"use client";

import { useState } from "react";
import { chooseLayout } from "@/lib/templates/choose-layout";
import { sendNotification } from "@/lib/templates/notify";
import type { TemplateSpec } from "@/lib/templates/types";
import { primaryButtonClass } from "./ClientEmailPanel";
import { useClient } from "./TemplatesClient";
import SendFailed from "./SendFailed";
import { emitClientChange, useChoice } from "./use-client-store";

type Status = { kind: "idle" } | { kind: "sending" } | { kind: "noted" } | { kind: "failed"; mailto: string } | { kind: "closed"; message: string };

export interface UseLayoutButtonProps {
  /** A print layout. The overlay has nothing to choose: every event has one. */
  spec: TemplateSpec;
}

function Chosen({ code, justNow }: { code: string; justNow: boolean }) {
  return (
    <div role="status" className="t-enter flex items-start gap-3 rounded-xl bg-[#EAF7EF] p-4">
      <span aria-hidden className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#1E7F4F] text-white">
        <svg width="10" height="10" viewBox="0 0 10 10"><path d="M1.5 5.2l2.2 2.2L8.5 2.6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </span>
      <span className="text-[14px] leading-snug text-[#1D1D1D]">
        <span className="block font-medium">{code} is your print layout</span>
        <span className="block text-[#444444]">
          {justNow ? "We've let the Selfy team know." : "The Selfy team has it."} You can switch any time before your event.
        </span>
      </span>
    </div>
  );
}

/** Step 1 for a print layout: tell Selfy this is the one, or see that it already is. */
export default function UseLayoutButton({ spec }: UseLayoutButtonProps) {
  const { requireClient, store, platform } = useClient();
  const chosen = useChoice();
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  if (chosen === spec.code) return <Chosen code={spec.code} justNow={status.kind === "noted"} />;

  const choose = async () => {
    if (status.kind === "sending") return;
    const client = await requireClient();
    if (!client) return;
    setStatus({ kind: "sending" });
    const result = await chooseLayout({ store, client, spec, send: (p) => sendNotification(p), platform });
    emitClientChange();
    setStatus(result.status === "noted" ? { kind: "noted" } : result.status === "closed" ? { kind: "closed", message: result.message } : { kind: "failed", mailto: result.mailto });
  };

  return (
    <div className="flex flex-col items-start gap-3">
      {chosen && <p className="text-[14px] text-[#444444]">Your print layout is {chosen} right now.</p>}
      {/* aria-disabled, not disabled, so focus stays on the button while it sends. */}
      <button
        type="button"
        onClick={choose}
        aria-disabled={status.kind === "sending" || undefined}
        className={`${primaryButtonClass} aria-disabled:cursor-default aria-disabled:opacity-50`}
      >
        {status.kind === "sending" ? "Saving…" : chosen ? `Switch to ${spec.code}` : `Choose ${spec.code} for my prints`}
      </button>
      {status.kind === "failed" && (
        <p className="text-[14px]"><SendFailed mailto={status.mailto} /></p>
      )}
      {status.kind === "closed" && (
        <p role="alert" className="text-[14px] text-[#1D1D1D]">{status.message}</p>
      )}
    </div>
  );
}
