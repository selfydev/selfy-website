"use client";

import { useState } from "react";
import { chooseLayout } from "@/lib/templates/choose-layout";
import { sendNotification } from "@/lib/templates/notify";
import type { TemplateSpec } from "@/lib/templates/types";
import { primaryButtonClass } from "./ClientEmailPanel";
import { useClient } from "./TemplatesClient";
import { emitClientChange, useChoice } from "./use-client-store";

type Status = { kind: "idle" } | { kind: "sending" } | { kind: "noted" } | { kind: "failed"; mailto: string };

export interface UseLayoutButtonProps {
  spec: TemplateSpec;
}

interface ChooseButtonProps extends UseLayoutButtonProps {
  /** Overrides the label, e.g. "Yes, use 4x6-C" after a download. */
  label?: string;
}

function defaultLabel(spec: TemplateSpec, chosen: string | null): string {
  if (spec.kind === "digital") return "I'll design my own overlay";
  if (chosen === spec.code) return "✓ Your layout";
  return chosen ? "Switch to this layout" : "Use this layout";
}

export function ChooseButton({ spec, label }: ChooseButtonProps) {
  const { requireClient, store } = useClient();
  const chosen = useChoice();
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const isChosen = chosen === spec.code;

  // aria-disabled, not disabled, so focus stays on the button while it sends.
  const inactive = status.kind === "sending" || (isChosen && spec.kind === "print" && !label);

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
        aria-pressed={spec.kind === "print" ? isChosen : undefined}
        className={`${primaryButtonClass} aria-disabled:cursor-default aria-disabled:opacity-50`}
      >
        {status.kind === "sending" ? "Sending…" : label ?? defaultLabel(spec, chosen)}
      </button>
      <p aria-live="polite" className="text-[14px]">
        {status.kind === "noted" && <span className="text-[#1E7F4F]">Thanks, we&apos;ve noted layout {spec.code}.</span>}
        {status.kind === "failed" && (
          <span className="text-[#C62828]">
            Couldn&apos;t send.{" "}
            <a href={status.mailto} className="font-medium underline underline-offset-4">Email us instead</a>
          </span>
        )}
      </p>
    </div>
  );
}

export default function UseLayoutButton({ spec }: UseLayoutButtonProps) {
  return <ChooseButton spec={spec} />;
}
