import { describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "./app.js";

describe("SiteSure API foundation", () => {
  it("exposes service metadata", async () => {
    const response = await request(app).get("/");
    expect(response.status).toBe(200);
    expect(response.body.name).toBe("SiteSure API");
  });

  it("exposes liveness without requiring the database", async () => {
    const response = await request(app).get("/api/health/live");
    expect(response.status).toBe(200);
    expect(response.body.status).toBe("alive");
  });

  it("returns a consistent not-found response", async () => {
    const response = await request(app).get("/missing-route");
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("ROUTE_NOT_FOUND");
  });
});

describe("protected organization API routes", () => {
  const organizationId = "507f1f77bcf86cd799439011";
  const protectedRoutes = [
    "/api/organizations/" + organizationId,
    "/api/organizations/" + organizationId + "/members",
    "/api/organizations/" + organizationId + "/audit-events",
    "/api/organizations/" + organizationId + "/hazards",
    "/api/organizations/" + organizationId + "/permits",
    "/api/organizations/" + organizationId + "/contractors",
    "/api/organizations/" + organizationId + "/inspections",
    "/api/organizations/" + organizationId + "/corrective-actions",
  ];

  it.each(protectedRoutes)("rejects unauthenticated access to %s", async (path) => {
    const response = await request(app).get(path);
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("AUTHENTICATION_REQUIRED");
  });
});
