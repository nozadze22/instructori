import { describe, expect, it } from "vitest";
import {
  sanitizeInstructorCatalog,
  toPublicInstructorCard,
} from "../../src/gateway/sanitize-instructor.js";

describe("sanitize instructor cards", () => {
  it("keeps public card fields and drops contact details", () => {
    const card = toPublicInstructorCard({
      id: "4fca53bd-a925-4652-bc0d-903e38b8bef7",
      fullName: "George Nozadze",
      email: "hidden@example.com",
      phone: "+995551584867",
      avatarUrl: "https://example.com/a.jpg",
      city: "რუსთავი",
      instructorCategories: ["B", "C"],
      hourlyRate: 40,
      studentCount: 4,
      rating: { average: 5, count: 1 },
      vehicles: [],
    });

    expect(card).toEqual({
      id: "4fca53bd-a925-4652-bc0d-903e38b8bef7",
      fullName: "George Nozadze",
      city: "რუსთავი",
      instructorCategories: ["B", "C"],
      bio: null,
      hourlyRate: 40,
      studentCount: 4,
      rating: { average: 5, count: 1 },
    });
    expect(JSON.stringify(card)).not.toContain("hidden@example.com");
    expect(JSON.stringify(card)).not.toContain("+995");
    expect(JSON.stringify(card)).not.toContain("example.com");
  });

  it("drops items without ids", () => {
    const catalog = sanitizeInstructorCatalog({
      items: [{ fullName: "No id" }, { id: "i1", fullName: "Nino" }],
      total: 2,
      limit: 6,
    });
    expect(catalog.items).toHaveLength(1);
    expect(catalog.items[0]?.fullName).toBe("Nino");
  });
});
