import { useCallback, useEffect, useRef, useState } from "react";

// Free hosts (Render) stop the API after ~15 minutes with no traffic. Opening the site pings it
// straight away so it starts booting while the visitor reads, and the page says so if it is slow.
export type WakeState = "checking" | "waking" | "ready" | "unreachable";

export function useServerWake(apiUrl: string, enabled = true) {
  const [state, setState] = useState<WakeState>("checking");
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
      await response.json();
      if (id === run.current) setState("ready");
    } catch {
      if (id === run.current) setState("unreachable");
    } finally {
      clearTimeout(slow); clearTimeout(timeout);
    }
  }, [apiUrl]);

  useEffect(() => { if (enabled) void check(); else setState("ready"); }, [check, enabled]);
  return { state, retry: check };
}
