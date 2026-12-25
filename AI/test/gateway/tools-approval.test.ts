import { describe, expect, it } from "vitest";
import { instructoriToolDefinitions } from "../../src/tools/instructori/register-instructori-tools.js";

describe("Instructori tool policies", () => {
  it("requires approval for write/destructive booking tools", () => {
    const create = instructoriToolDefinitions.find(
      (t) => t.id === "booking.create",
    );
    const cancel = instructoriToolDefinitions.find(
      (t) => t.id === "booking.cancel",
    );
    expect(create?.requiresApproval).toBe(true);
    expect(create?.effect).toBe("write");
    expect(cancel?.requiresApproval).toBe(true);
    expect(cancel?.effect).toBe("destructive");
  });

  it("declares permissions on read tools", () => {
    const search = instructoriToolDefinitions.find(
      (t) => t.id === "instructor.search",
    );
    expect(search?.requiredPermissions).toContain("instructor:read");
  });
});