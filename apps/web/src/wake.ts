import { useCallback, useEffect, useRef, useState } from "react";

// Hosted APIs can be slow to answer (serverless cold start). Opening the site pings the API
// straight away, reports whether AI keys are attached, and the page says so if it is slow.
export type WakeState = "checking" | "waking" | "ready" | "unreachable";

export function useServerWake(apiUrl: string) {
  const [state, setState] = useState<WakeState>("checking");
  const [ai, setAi] = useState<boolean | null>(null);
  const run = useRef(0);

  const check = useCallback(async () => {
    const id = ++run.current;
    setState("checking");
    const slow = setTimeout(() => { if (id === run.current) setState("waking"); }, 2500);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 75_000);
    try {
      const response = await fetch(`${apiUrl}/api/health`, { signal: controller.signal, cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const health = await response.json() as { aiEnabled?: boolean };
      if (id === run.current) { setAi(health.aiEnabled !== false); setState("ready"); }
    } catch {
      if (id === run.current) setState("unreachable");
    } finally {
      clearTimeout(slow); clearTimeout(timeout);
    }
  }, [apiUrl]);

  useEffect(() => { void check(); }, [check]);
  return { state, ai, retry: check };
}
