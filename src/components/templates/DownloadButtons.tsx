"use client";

import { useState } from "react";
import { formatBytes } from "@/lib/templates/spec";
import type { DownloadFile, TemplateSpec } from "@/lib/templates/types";
import { useClient } from "./TemplatesClient";
import { ChooseButton } from "./UseLayoutButton";
import { useChoice } from "./use-client-store";

export interface DownloadButtonsProps {
  spec: TemplateSpec;
}

function startDownload(file: DownloadFile): void {
  const a = document.createElement("a");
  a.href = file.url;
  a.download = "";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/** Downloads never notify Selfy. The first one asks for the client's email. */
export default function DownloadButtons({ spec }: DownloadButtonsProps) {
  const { client, requireClient } = useClient();
  const chosen = useChoice();
  // Decided at download time, so the thank-you stays on screen after they choose.
  const [prompt, setPrompt] = useState(false);
  const downloaded = () => setPrompt(spec.kind === "print" && chosen !== spec.code);

  const onClick = async (e: React.MouseEvent<HTMLAnchorElement>, file: DownloadFile) => {
    if (client) {
      downloaded();
      return;
    }
    e.preventDefault();
    const c = await requireClient();
    if (!c) return;
    startDownload(file);
    downloaded();
  };

  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-[13px] font-medium uppercase tracking-[1.5px] text-[#888888]">Download</h3>
      <div className="flex flex-wrap gap-2">
        {spec.downloads.map((d) => (
          <a
            key={d.format}
            href={d.url}
            download
            onClick={(e) => onClick(e, d)}
            className="inline-flex items-center gap-2 rounded-full border border-[#1D1D1D]/15 px-4 py-2.5 text-[14px] font-medium text-[#1D1D1D] hover:border-[#1D1D1D]/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF]"
          >
            {d.format.toUpperCase()}
            <span className="text-[#888888]">· {formatBytes(d.bytes)}</span>
          </a>
        ))}
      </div>
      {prompt && (
        <div className="flex flex-col gap-3 rounded-xl bg-[#F5F5F5] p-4">
          <p className="text-[15px] text-[#1D1D1D]">Is this the one you&apos;ll use?</p>
          <ChooseButton spec={spec} label={`Yes, use ${spec.code}`} />
        </div>
      )}
    </div>
  );
}
