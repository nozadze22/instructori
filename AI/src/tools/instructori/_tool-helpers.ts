import type { z } from "zod";
import { errResult, okResult } from "../../gateway/errors/error-mapping.js";
import type { GatewayToolResult } from "../../core/interfaces/instructori-gateway.js";

export async function runGatewayTool<TOutput>(
  outputSchema: z.ZodType<TOutput> | undefined,
  action: () => Promise<TOutput>,
): Promise<GatewayToolResult<TOutput>> {
  try {
    const data = await action();
    if (outputSchema) {
      return okResult(outputSchema.parse(data));
    }
    return okResult(data);
  } catch (err) {
    return errResult(err);
  }
}