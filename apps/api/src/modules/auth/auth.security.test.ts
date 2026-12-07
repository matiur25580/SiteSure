import { describe, expect, it } from "vitest";
import { createAccessToken, createRefreshToken, hashRefreshToken, hashPassword, verifyPassword, verifyAccessToken } from "./auth.security.js";
import { hasPermission, ORGANIZATION_ROLES, PERMISSIONS, type OrganizationRole, type Permission } from "../organizations/permissions.js";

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
  const expected: Record<OrganizationRole, readonly Permission[]> = {
    owner: [...PERMISSIONS],
    admin: [...PERMISSIONS],
    safety_manager: [
      "organization:read", "members:read", "safety:read", "hazards:create", "hazards:review",
      "inspections:manage", "permits:manage", "contractors:read", "contractors:manage",
      "corrective-actions:read", "corrective-actions:update", "corrective-actions:verify", "audit:read",
    ],
    supervisor: [
      "organization:read", "members:read", "safety:read", "hazards:create", "hazards:review",
      "inspections:manage", "contractors:read", "corrective-actions:read", "corrective-actions:update",
    ],
    worker: ["organization:read", "safety:read", "hazards:create", "corrective-actions:read", "corrective-actions:update"],
    contractor: ["organization:read", "safety:read", "hazards:create"],
  };

  it.each(ORGANIZATION_ROLES)("enforces the complete permission contract for %s", (role) => {
    for (const permission of PERMISSIONS) {
      expect(hasPermission(role, permission), `${role} -> ${permission}`).toBe(expected[role].includes(permission));
    }
  });

  it("does not grant a permission to roles outside its explicit grant list", () => {
    for (const role of ORGANIZATION_ROLES) {
      for (const permission of PERMISSIONS) {
        if (!expected[role].includes(permission)) expect(hasPermission(role, permission)).toBe(false);
      }
    }
  });
});
