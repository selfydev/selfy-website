"use client";

import { useEffect, useState } from "react";
import { fetchSupportStatus, type SupportStatus } from "@/lib/support-status";

export const SUPPORT_STATUS_REFRESH_MS = 60_000;

/**
 * The team's live chat status, checked on mount and every minute after.
 * Null until the first check, so nothing is rendered on the server or before the browser knows.
 */
export const useSupportStatus = (): { status: SupportStatus | null; checkedAt: Date | null } => {
  const [result, setResult] = useState<{ status: SupportStatus | null; checkedAt: Date | null }>({
    status: null,
    checkedAt: null,
  });

  useEffect(() => {
    let cancelled = false;
    const check = async () => {
      const now = new Date();
      const status = await fetchSupportStatus(now);
      if (!cancelled) setResult({ status, checkedAt: now });
    };
    void check();
    const interval = setInterval(() => void check(), SUPPORT_STATUS_REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  return result;
};
