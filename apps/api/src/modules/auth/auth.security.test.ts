import { describe, expect, it } from "vitest";
import { createAccessToken, createRefreshToken, hashRefreshToken, hashPassword, verifyPassword, verifyAccessToken } from "./auth.security.js";
import { hasPermission } from "../organizations/permissions.js";

describe("authentication security primitives", () => {
  it("hashes passwords and verifies only the matching password", async () => {
    const hash = await hashPassword("StrongPassphrase!2026");
    expect(hash).not.toBe("StrongPassphrase!2026");
    expect(await verifyPassword("StrongPassphrase!2026", hash)).toBe(true);
    expect(await verifyPassword("wrong-password", hash)).toBe(false);
  });
  it("creates high-entropy refresh tokens and stores only deterministic hashes", () => {
    const token = createRefreshToken();
    expect(token.length).toBeGreaterThan(50);
    expect(hashRefreshToken(token)).toHaveLength(64);
    expect(hashRefreshToken(token)).not.toBe(token);
  });
  it("issues short-lived signed access claims", () => {
    const token = createAccessToken("507f1f77bcf86cd799439011", "507f191e810c19729de860ea");
    expect(verifyAccessToken(token)).toEqual({ sub: "507f1f77bcf86cd799439011", sid: "507f191e810c19729de860ea", typ: "access" });
  });
});
describe("organization permission matrix", () => {
  it("limits worker capabilities", () => {
    expect(hasPermission("worker", "hazards:create")).toBe(true);
    expect(hasPermission("worker", "members:invite")).toBe(false);
    expect(hasPermission("worker", "audit:read")).toBe(false);
  });
  it("grants owner administration capabilities", () => {
    expect(hasPermission("owner", "members:role:update")).toBe(true);
    expect(hasPermission("owner", "audit:read")).toBe(true);
  });
});
