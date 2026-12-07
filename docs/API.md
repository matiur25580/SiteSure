# SiteSure API — Contractor assurance (Milestone 5)
All routes require a valid access token and an active membership in the organization named in the path. The server derives tenant scope from the verified membership; organization identifiers in request bodies are not accepted.

- `GET /api/organizations/:organizationId/contractors?page=1&limit=25&status=pending_review&search=...` — list tenant-scoped contractor records. Owner, admin, safety manager and supervisor roles can read.
- `POST /api/organizations/:organizationId/contractors` — owner, admin or safety manager submits a contractor company for review. Required fields: legal name, registration number, primary contact, service categories, insurance expiry, and HTTPS evidence references. The submission must include insurance certificate, safety policy and competency certificate evidence before approval. Up to 30 requested site locations and 20 evidence references are accepted.
- `GET /api/organizations/:organizationId/contractors/:contractorId` — retrieve one contractor record and evidence metadata within the active tenant.
- `PATCH /api/organizations/:organizationId/contractors/:contractorId/review` — owner, admin or safety manager can approve/reject a pending submission, suspend an approved contractor, or reinstate a suspended contractor. Rejection and suspension require a rationale. Approval is blocked by expired insurance or evidence, or missing mandatory evidence.

Lifecycle: `pending_review → approved | rejected`; `approved → suspended`; `suspended → approved`. Rejected records are terminal; create a corrected submission after resolving issues.

Evidence references are HTTPS URLs stored as metadata only. The service does not fetch remote resources or upload files. Approval is an internal contractor qualification decision, not a statutory permit, site induction, competency verification or work authorization. Site access and permit-to-work controls remain independent.
