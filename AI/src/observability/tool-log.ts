import { logEvent } from "./logger.js";

const MAX_PREVIEW_CHARS = 800;

export function previewForLog(value: unknown): string {
  try {
    const text =
      typeof value === "string" ? value : JSON.stringify(value, null, 0);
    if (text.length <= MAX_PREVIEW_CHARS) {
      return text;
    }
    return `${text.slice(0, MAX_PREVIEW_CHARS)}…`;
  } catch {
    return "[unserializable]";
  }
}

export function logToolInvoke(options: {
  toolId: string;
  requestId: string;
  sessionId?: string;
  input: unknown;
}): void {
  const { toolId, requestId, sessionId, input } = options;
  const inputPreview = previewForLog(input);
  logEvent("info", "tool.invoke", {
    requestId,
    sessionId,
    toolId,
    inputPreview,
  });
  console.log(
    `\n── ai tool ▶ ${toolId} (request ${requestId}) ──\ninput: ${inputPreview}\n`,
  );
}

export function logToolResult(options: {
  toolId: string;
  requestId: string;
  durationMs: number;
  output: unknown;
}): void {
  const { toolId, requestId, durationMs, output } = options;
  const outputPreview = previewForLog(output);
  logEvent("info", "tool.result", {
    requestId,
    toolId,
    durationMs,
    outputPreview,
  });
  console.log(
    `── ai tool ✓ ${toolId} (${durationMs}ms) ──\noutput: ${outputPreview}\n`,
  );
}

export function logToolError(options: {
  toolId: string;
  requestId: string;
  durationMs: number;
  message: string;
}): void {
  const { toolId, requestId, durationMs, message } = options;
  logEvent("warn", "tool.error", {
    requestId,
    toolId,
    durationMs,
    detail: message,
  });
  console.warn(
    `── ai tool ✗ ${toolId} (${durationMs}ms) ──\n${message}\n`,
  );
}