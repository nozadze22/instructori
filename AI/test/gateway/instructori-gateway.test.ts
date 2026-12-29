import { describe, expect, it, vi } from "vitest";
import { InstructoriApiClient, LicenseApiClient } from "../../src/gateway/client/instructori-api-client.js";
import {
  createInstructoriGateway,
} from "../../src/gateway/instructori-gateway.js";
import type { GatewayConfig } from "../../src/gateway/config.js";
import { PERMISSIONS } from "../../src/gateway/auth/authorization-service.js";

const config: GatewayConfig = {
  instructoriApiBaseUrl: "http://api.test",
  licenseApiBaseUrl: "http://license.test",
  requestTimeoutMs: 5_000,
  maxRetries: 0,
  allowDevHeaderAuth: true,
};

const permissions = Object.values(PERMISSIONS);

describe("InstructoriGatewayImpl", () => {
  it("maps booking.get to API contract gap", async () => {
    const gateway = createInstructoriGateway({
      config,
      permissions,
      principal: {
        source: "jwt",
        accessToken: "t",
        user: {
          userId: "u1",
          email: "a@b.co",
          fullName: "A",
          role: "USER",
          accessStatus: "ACTIVE",
          accessSource: null,
        },
      },
      apiClient: new InstructoriApiClient({ config, accessToken: "t" }),
      licenseClient: new LicenseApiClient(config),
    });

    await expect(
      gateway.getBooking({ bookingId: "booking-123" }),
    ).rejects.toMatchObject({ code: "API_NOT_AVAILABLE" });
  });

  it("calls public instructor catalog endpoint", async () => {
    const fetchImpl = vi.fn(async (url: string) => {
      if (url.includes("/public/instructors/catalog-preview")) {
        return Response.json({ items: [{ id: "i1" }], total: 1, limit: 10 });
      }
      return new Response("not found", { status: 404 });
    });

    const apiClient = new InstructoriApiClient({
      config,
      fetchImpl: fetchImpl as typeof fetch,
    });

    const gateway = createInstructoriGateway({
      config,
      permissions,
      principal: {
        source: "dev-headers",
        userId: "dev",
        role: "USER",
      },
      apiClient,
      licenseClient: new LicenseApiClient(config, fetchImpl as typeof fetch),
    });

    const result = await gateway.instructorSearch({ limit: 5 });
    expect(result.total).toBe(1);
    expect(result.items[0]).toMatchObject({ id: "i1", fullName: "ინსტრუქტორი" });
    expect(
      fetchImpl.mock.calls.some(([u]) => String(u).includes("sort=rating")),
    ).toBe(true);
  });

  it("sanitizes authenticated instructor search and applies limit", async () => {
    const fetchImpl = vi.fn(async (url: string) => {
      if (url.includes("/instructors") && !url.includes("/public/")) {
        return Response.json([
          {
            id: "i1",
            fullName: "Nino",
            email: "nino@example.com",
            phone: "555",
            avatarUrl: "https://example.com/nino.jpg",
            city: "თბილისი",
            instructorCategories: ["B"],
            studentCount: 2,
            rating: { average: 4.5, count: 8 },
          },
          {
            id: "i2",
            fullName: "Giorgi",
            email: "giorgi@example.com",
            avatarUrl: null,
            city: "ბათუმი",
            instructorCategories: ["C"],
            studentCount: 1,
          },
        ]);
      }
      return new Response("not found", { status: 404 });
    });

    const gateway = createInstructoriGateway({
      config,
      permissions,
      principal: {
        source: "jwt",
        accessToken: "t",
        user: {
          userId: "u1",
          email: "a@b.co",
          fullName: "A",
          role: "USER",
          accessStatus: "ACTIVE",
          accessSource: null,
        },
      },
      apiClient: new InstructoriApiClient({
        config,
        accessToken: "t",
        fetchImpl: fetchImpl as typeof fetch,
      }),
      licenseClient: new LicenseApiClient(config),
    });

    const result = await gateway.instructorSearch({ limit: 1 });
    expect(result.total).toBe(2);
    expect(result.limit).toBe(1);
    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({
      id: "i1",
      fullName: "Nino",
      city: "თბილისი",
    });
    expect(JSON.stringify(result.items[0])).not.toContain("example.com");
    expect(JSON.stringify(result)).not.toContain("nino@example.com");
    expect(JSON.stringify(result)).not.toContain("555");
  });

  it("userProfile always uses token subject (security)", async () => {
    const fetchImpl = vi.fn(async (url: string) => {
      if (url.endsWith("/auth/me")) {
        return Response.json({
          userId: "real-user",
          email: "a@b.co",
          fullName: "A",
          role: "USER",
          accessStatus: "ACTIVE",
          accessSource: null,
        });
      }
      if (url.endsWith("/profile")) {
        return Response.json({ userId: "real-user", bio: "hi" });
      }
      return new Response("err", { status: 500 });
    });

    const gateway = createInstructoriGateway({
      config,
      permissions,
      principal: {
        source: "jwt",
        accessToken: "t",
        user: {
          userId: "real-user",
          email: "a@b.co",
          fullName: "A",
          role: "USER",
          accessStatus: "ACTIVE",
          accessSource: null,
        },
      },
      apiClient: new InstructoriApiClient({
        config,
        accessToken: "t",
        fetchImpl: fetchImpl as typeof fetch,
      }),
      licenseClient: new LicenseApiClient(config),
    });

    const profile = await gateway.userProfile();
    expect((profile.account as { userId: string }).userId).toBe("real-user");
    expect(fetchImpl.mock.calls.some(([u]) => String(u).includes("/profile"))).toBe(
      true,
    );
  });
});