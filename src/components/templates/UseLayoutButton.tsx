"use client";

import { useState } from "react";
import { chooseLayout } from "@/lib/templates/choose-layout";
import { sendNotification } from "@/lib/templates/notify";
import type { TemplateSpec } from "@/lib/templates/types";
import { primaryButtonClass } from "./ClientEmailPanel";
import { useClient } from "./TemplatesClient";
import SendFailed from "./SendFailed";
import { emitClientChange, useChoice, useOwnOverlay } from "./use-client-store";

type Status = { kind: "idle" } | { kind: "sending" } | { kind: "noted" } | { kind: "failed"; mailto: string };

export interface UseLayoutButtonProps {
  spec: TemplateSpec;
}

interface ChooseButtonProps extends UseLayoutButtonProps {
  /** Overrides the label, e.g. "Yes, use 4x6-C" after a download. */
  label?: string;
  /** Smaller button for template cards. */
  compact?: boolean;
}

const COMPACT_CLASS =
  "inline-flex items-center justify-center rounded-full bg-[#1D1D1D] px-4 py-2 text-[13px] font-medium text-white hover:bg-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF]";

function defaultLabel(spec: TemplateSpec, chosen: string | null, ownOverlay: boolean): string {
  if (spec.kind === "digital") return ownOverlay ? "✓ Designing my own overlay" : "I'll design my own overlay";
  if (chosen === spec.code) return "✓ Your layout";
  return chosen ? "Switch to this layout" : "Use this layout";
}

export function ChooseButton({ spec, label, compact }: ChooseButtonProps) {
  const { requireClient, store } = useClient();
  const chosen = useChoice();
  const ownOverlay = useOwnOverlay();
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const isChosen = spec.kind === "digital" ? ownOverlay : chosen === spec.code;

  // aria-disabled, not disabled, so focus stays on the button while it sends.
  const inactive = status.kind === "sending" || (isChosen && !label);

  const choose = async () => {
    if (inactive) return;
    const client = await requireClient();
    if (!client) return;
    setStatus({ kind: "sending" });
    const result = await chooseLayout({ store, client, spec, send: (p) => sendNotification(p) });
    emitClientChange();
    setStatus(result.status === "noted" ? { kind: "noted" } : { kind: "failed", mailto: result.mailto });
  };

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        onClick={choose}
        aria-disabled={inactive || undefined}
        aria-pressed={isChosen}
        className={`${compact ? COMPACT_CLASS : primaryButtonClass} aria-disabled:cursor-default aria-disabled:opacity-50`}
      >
        {status.kind === "sending" ? "Sending…" : label ?? defaultLabel(spec, chosen, ownOverlay)}
      </button>
      <p aria-live="polite" className={compact ? "text-[13px]" : "text-[14px]"}>
        {status.kind === "noted" && (
          <span className="text-[#1E7F4F]">
            {spec.kind === "digital" ? "Noted. You're designing your own overlay." : `Thanks, we've noted layout ${spec.code}.`}
          </span>
        )}
        {status.kind === "failed" && <SendFailed mailto={status.mailto} />}
      </p>
    </div>
  );
}

export default function UseLayoutButton({ spec }: UseLayoutButtonProps) {
  return <ChooseButton spec={spec} />;
}
