# SiteSure architecture — Contractor assurance (Milestone 5)
- Contractor records are tenant-scoped by the authenticated organization membership. The client cannot select or override organization ownership.
- A compound unique index prevents duplicate registration numbers within a tenant; reference and lifecycle indexes support register queries.
- Only owner/admin/safety-manager roles can submit or review; supervisors can read. Workers and contractor memberships do not receive organization-wide contractor-register access.
- Approval requires current insurance, insurance-certificate evidence, safety-policy evidence and competency-certificate evidence. Any expired evidence blocks approval.
- Review updates use a conditional current-status predicate to reject concurrent state changes. Creation and every review decision append an audit event.
- Evidence links are HTTPS metadata references. No file upload, remote retrieval, document authenticity check, site induction, statutory certification or permit activation is implemented by this milestone.

# SiteSure architecture — Inspections and corrective actions (Milestone 6)
- Inspection and corrective-action documents are scoped to the authenticated organization membership; request bodies cannot select tenant ownership.
- Inspections support draft-only editing, explicit checklist outcomes and submission only when every item is resolved to pass, fail or not applicable.
- Each failed checklist item creates one uniquely indexed corrective action linked to its inspection and tenant. Initial due date is seven days after submission; operators remain responsible for adjusting deadlines appropriately.
- Corrective action assignments must reference active members of the same organization. Worker list queries are constrained to the authenticated worker's assignments, and workers cannot reassign or change due dates.
- Completion requires a work note and enters ready-for-verification. Only owner, admin or safety manager can independently verify and close an action.
- Compound indexes support tenant register, status, due-date, assignee and inspection queries. Audit events are append-only.
- No automated hazard detection, remote site telemetry, permit activation or statutory certification is implied.
