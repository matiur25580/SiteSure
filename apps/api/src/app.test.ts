import { describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "./app.js";
describe("SiteSure API foundation", () => {
  it("exposes service metadata", async () => { const response = await request(app).get("/"); expect(response.status).toBe(200); expect(response.body.name).toBe("SiteSure API"); });
  it("exposes liveness without requiring the database", async () => { const response = await request(app).get("/api/health/live"); expect(response.status).toBe(200); expect(response.body.status).toBe("alive"); });
  it("returns a consistent not-found response", async () => { const response = await request(app).get("/missing-route"); expect(response.status).toBe(404); expect(response.body.error.code).toBe("ROUTE_NOT_FOUND"); });
});

it("requires authentication for contractor onboarding routes",async()=>{const response=await request(app).get("/api/organizations/507f1f77bcf86cd799439011/contractors");expect(response.status).toBe(401);});

it("requires authentication for safety inspection routes",async()=>{const response=await request(app).get("/api/organizations/507f1f77bcf86cd799439011/inspections");expect(response.status).toBe(401);});
it("requires authentication for corrective action routes",async()=>{const response=await request(app).get("/api/organizations/507f1f77bcf86cd799439011/corrective-actions");expect(response.status).toBe(401);});
