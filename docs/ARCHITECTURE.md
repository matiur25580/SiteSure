# SiteSure architecture — Contractor assurance (Milestone 5)
- Contractor records are tenant-scoped by the authenticated organization membership. The client cannot select or override organization ownership.
- A compound unique index prevents duplicate registration numbers within a tenant; reference and lifecycle indexes support register queries.
- Only owner/admin/safety-manager roles can submit or review; supervisors can read. Workers and contractor memberships do not receive organization-wide contractor-register access.
- Approval requires current insurance, insurance-certificate evidence, safety-policy evidence and competency-certificate evidence. Any expired evidence blocks approval.
- Review updates use a conditional current-status predicate to reject concurrent state changes. Creation and every review decision append an audit event.
- Evidence links are HTTPS metadata references. No file upload, remote retrieval, document authenticity check, site induction, statutory certification or permit activation is implemented by this milestone.
