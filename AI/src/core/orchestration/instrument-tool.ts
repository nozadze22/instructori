import type { PlatformTool } from "../types/tool.js";
import {
  logToolError,
  logToolInvoke,
  logToolResult,
} from "../../observability/tool-log.js";

type ExecuteFn = NonNullable<PlatformTool["execute"]>;

export function instrumentToolForLogging(
  toolId: string,
  platformTool: PlatformTool,
  context: { requestId: string; sessionId?: string },
): PlatformTool {
  const original = platformTool.execute;
  if (!original) {
    return platformTool;
  }

  const wrappedExecute: ExecuteFn = async (input, options) => {
    const started = Date.now();
    logToolInvoke({
      toolId,
      requestId: context.requestId,
      ...(context.sessionId ? { sessionId: context.sessionId } : {}),
      input,
    });
    try {
      const output = await original(input, options);
      logToolResult({
        toolId,
        requestId: context.requestId,
        durationMs: Date.now() - started,
        output,
      });
      return output;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      logToolError({
        toolId,
        requestId: context.requestId,
        durationMs: Date.now() - started,
        message,
      });
      throw err;
    }
  };

  return { ...platformTool, execute: wrappedExecute };
}