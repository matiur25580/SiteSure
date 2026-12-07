export const ORGANIZATION_ROLES = ["owner", "admin", "safety_manager", "supervisor", "worker", "contractor"] as const;
export type OrganizationRole = typeof ORGANIZATION_ROLES[number];
export const PERMISSIONS = [
  "organization:read", "organization:update", "members:read", "members:invite", "members:role:update",
  "safety:read", "hazards:create", "hazards:review", "inspections:manage", "permits:manage", "contractors:read", "contractors:manage", "corrective-actions:read", "corrective-actions:update", "corrective-actions:verify", "audit:read",
] as const;
export type Permission = typeof PERMISSIONS[number];

const grants: Record<OrganizationRole, readonly Permission[]> = {
  owner: PERMISSIONS,
  admin: PERMISSIONS,
  safety_manager: ["organization:read", "members:read", "safety:read", "hazards:create", "hazards:review", "inspections:manage", "permits:manage", "contractors:read", "contractors:manage", "corrective-actions:read", "corrective-actions:update", "corrective-actions:verify", "audit:read"],
  supervisor: ["organization:read", "members:read", "safety:read", "hazards:create", "hazards:review", "inspections:manage", "contractors:read", "corrective-actions:read", "corrective-actions:update"],
  worker: ["organization:read", "safety:read", "hazards:create", "corrective-actions:read", "corrective-actions:update"],
  contractor: ["organization:read", "safety:read", "hazards:create"],
};
export function hasPermission(role: OrganizationRole, permission: Permission): boolean {
  return grants[role]?.includes(permission) ?? false;
}
