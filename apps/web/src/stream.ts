/** Reads a text/event-stream response and calls `handle(event, data)` for each complete event. */
export async function readSSE(response: Response, handle: (event: string, data: Record<string, unknown>) => void): Promise<void> {
  if (!response.ok || !response.body) throw new Error("The generated screen stream is unavailable.");
  const reader = response.body.getReader(); const decoder = new TextDecoder(); let buffer = "";
  const onBlock = (block: string) => {
    const event = block.match(/^event:\s*(.+)$/m)?.[1]?.trim(); const dataLine = block.match(/^data:\s*(.+)$/m)?.[1];
    if (!event || !dataLine) return;
    try { handle(event, JSON.parse(dataLine) as Record<string, unknown>); } catch { /* Malformed payloads are ignored; local output stays reliable. */ }
  };
  while (true) {
    const next = await reader.read(); if (next.done) break;
    buffer += decoder.decode(next.value, { stream: true });
    const events = buffer.split("\n\n"); buffer = events.pop() || ""; events.forEach(onBlock);
  }
}
