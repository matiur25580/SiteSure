# SiteSure API — Contractor assurance (Milestone 5)
All routes require a valid access token and an active membership in the organization named in the path. The server derives tenant scope from the verified membership; organization identifiers in request bodies are not accepted.

- `GET /api/organizations/:organizationId/contractors?page=1&limit=25&status=pending_review&search=...` — list tenant-scoped contractor records. Owner, admin, safety manager and supervisor roles can read.
- `POST /api/organizations/:organizationId/contractors` — owner, admin or safety manager submits a contractor company for review. Required fields: legal name, registration number, primary contact, service categories, insurance expiry, and HTTPS evidence references. The submission must include insurance certificate, safety policy and competency certificate evidence before approval. Up to 30 requested site locations and 20 evidence references are accepted.
- `GET /api/organizations/:organizationId/contractors/:contractorId` — retrieve one contractor record and evidence metadata within the active tenant.
- `PATCH /api/organizations/:organizationId/contractors/:contractorId/review` — owner, admin or safety manager can approve/reject a pending submission, suspend an approved contractor, or reinstate a suspended contractor. Rejection and suspension require a rationale. Approval is blocked by expired insurance or evidence, or missing mandatory evidence.

Lifecycle: `pending_review → approved | rejected`; `approved → suspended`; `suspended → approved`. Rejected records are terminal; create a corrected submission after resolving issues.

Evidence references are HTTPS URLs stored as metadata only. The service does not fetch remote resources or upload files. Approval is an internal contractor qualification decision, not a statutory permit, site induction, competency verification or work authorization. Site access and permit-to-work controls remain independent.

# SiteSure API — Inspections and corrective actions (Milestone 6)
All endpoints require an access token and active organization membership. Organization scope is resolved from the authenticated membership, never from a body field.

- `GET /api/organizations/:organizationId/inspections?page=1&limit=25&status=draft&search=...` — paginated tenant register; members with safety read access.
- `POST /api/organizations/:organizationId/inspections` — create a draft inspection with 1–50 uniquely keyed checklist items (each result is pending, pass, fail or not applicable).
- `GET /api/organizations/:organizationId/inspections/:inspectionId` — inspection detail and linked corrective actions.
- `PATCH /api/organizations/:organizationId/inspections/:inspectionId` — edit a draft title, location or checklist only.
- `POST /api/organizations/:organizationId/inspections/:inspectionId/submit` — submit only when every checklist item has an explicit result; each failed check creates a tenant-scoped corrective action with a seven-day default due date.
- `PATCH /api/organizations/:organizationId/inspections/:inspectionId/review` — safety leader review with a required note.
- `GET /api/organizations/:organizationId/corrective-actions` — paginated action register. Workers see only actions assigned to them.
- `PATCH /api/organizations/:organizationId/corrective-actions/:actionId` — progress action, assign an active organization member, set a future due date, submit completion note for verification, or independently close.

Inspection lifecycle: `draft → submitted → reviewed`. Corrective action lifecycle: `open → in_progress → ready_for_verification → closed`. Workers may update only their assigned actions; owner/admin/safety manager roles verify closure. Every inspection and action change appends an audit event. This workflow supports recordkeeping and follow-up, not an automated safety clearance or substitute for competent site inspection.
