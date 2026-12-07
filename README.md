# SiteSure

SiteSure is a multi-tenant workplace safety and compliance platform for factories, warehouses, and field operations.

It helps safety teams manage hazard reports, risk assessments, digital work permits, contractor onboarding, inspections, incident investigations, and corrective actions through auditable workflows.

## Technology
- React, TypeScript, Vite
- Node.js, Express, TypeScript
- MongoDB, Mongoose
- Zod environment validation, Helmet, CORS, rate limiting, Pino logging
- Vitest and Supertest
- Docker Compose and GitHub Actions

## Prerequisites
- Node.js 22+
- npm 10+
- Docker Desktop (optional, for MongoDB and containerized development)

## Local development
1. Copy .env.example to .env and review the values.
2. Start MongoDB locally, or run docker compose up -d mongo.
3. Install dependencies with npm install.
4. Start the API and web application with npm run dev.

The web app is available at http://localhost:5173; the API is available at http://localhost:4000.

## Quality commands
- npm run typecheck
- npm test
- npm run build
- npm run lint
- npm run format:check

## API and security documentation
- [API reference](docs/api-reference.md) — implemented route inventory, authentication, permissions, lifecycle notes and response conventions.
- [Security and test coverage matrix](docs/security-test-matrix.md) — existing automated evidence, explicit coverage limitations and prioritized verification gaps.
- [Architecture notes](docs/ARCHITECTURE.md)
- [Existing milestone API notes](docs/API.md)

## API health
- GET /api/health/live checks process liveness.
- GET /api/health reports API and MongoDB readiness.

## Milestone 1 scope
This milestone establishes the TypeScript monorepo, React web shell, Express API, MongoDB connection lifecycle, validated environment configuration, baseline security middleware, structured logging, health endpoints, automated API tests, Dockerfiles, Compose services, and CI workflow.

Domain modules, authentication, tenant isolation, authorization, and safety workflows are intentionally reserved for subsequent milestones.


## Milestone 3 — Hazard register and risk assessment

The tenant-scoped hazard register supports report submission, filtering and pagination, deterministic severity × likelihood risk scoring, lifecycle transitions and append-only audit events. Risk scores range from 1–25: low 1–5, moderate 6–11, high 12–19, critical 20–25. Scores support prioritization and do not replace a competent on-site safety assessment.

API routes:
- GET/POST /api/organizations/:organizationId/hazards
- GET/PATCH /api/organizations/:organizationId/hazards/:hazardId

Lifecycle: reported → triaged → in progress → resolved → closed. Every request requires authenticated organization membership and the relevant role permission.


## Milestone 4 — Permit-to-work control

The permit-to-work module provides tenant-scoped creation, listing, search, detail retrieval and validated status transitions for hot work, confined space, work at height, electrical isolation, excavation, lifting operations and general work. Each permit records its work scope, location, required control measures, validity window, requester and reviewer.

Permit lifecycle: draft → submitted → approved → active → completed. Rejected, suspended and cancelled states are explicitly modeled. Activation is allowed only inside the approved validity window. Permits are limited to a seven-day window and linked hazard references are validated against the active organization. Every creation and status transition emits an append-only audit event.

Routes:
- `GET /api/organizations/:organizationId/permits`
- `POST /api/organizations/:organizationId/permits`
- `GET /api/organizations/:organizationId/permits/:permitId`
- `PATCH /api/organizations/:organizationId/permits/:permitId/status`

Permit management is restricted by the existing `permits:manage` permission (owner, admin and safety manager). This software workflow does not replace statutory permits, site-specific procedures or competent-person authorization.

## Milestone 5 — Contractor assurance and site onboarding
The contractor register captures tenant-scoped legal identity, service scope, requested site locations, insurance validity and HTTPS evidence references. Contractor onboarding is reviewed by authorized safety leaders, with current insurance, safety policy and competency evidence required for approval. Rejections and suspensions require a rationale. Evidence links are metadata references only; SiteSure does not upload, fetch or verify external documents. Approval is an internal onboarding decision and does not itself grant statutory authorization or replace site induction, permit controls or competent-person checks.

## Milestone 6 — Safety inspections and corrective actions
SiteSure now supports tenant-scoped workplace inspections with explicit checklist outcomes, draft editing, controlled submission and safety-leader review. Failed checks generate linked corrective actions with traceable references and default due dates. Actions can be assigned to active organization members, progressed with completion notes and independently verified by an owner, admin or safety manager before closure. Workers can see and update only their assigned actions. The workflow is an auditable follow-up aid, not an automated safety clearance or substitute for competent on-site inspection.


---

## Enterprise project guide

### Product positioning
Workplace safety teams coordinate hazards, risk assessments, permits, contractor onboarding, inspections, investigations and corrective actions.

### Capability map
- Safety operations command center
- Hazard and risk register
- Risk assessment workspace
- Permit-to-work control
- Contractor assurance register
- Site onboarding review
- Safety inspection planner
- Corrective action tracker
- Incident investigation workspace
- Evidence and audit register
- Compliance readiness overview
- Safety performance analytics

### Architecture and engineering approach
The project builds on its existing React, TypeScript, Express and MongoDB/Mongoose foundation. Domain rules belong in the API; validate untrusted input at the boundary, keep authorization server-side, scope organization data from authenticated membership where multi-tenancy is implemented, and preserve auditable lifecycle decisions.

### Security and operational guidance
- Keep production secrets outside source control and inject them through a managed secret store.
- Use HTTPS, least-privilege roles, bounded pagination, validated state transitions and tenant-scoped database queries.
- Treat the frontend as a user-experience layer, never as the authorization boundary.
- Review the scope limitations and security notes documented above before integrating external systems or using the platform operationally.

### Quality gates
Run the repository's documented install, typecheck, test, lint/format and build commands before proposing a release. CI status must be checked against the exact commit under review.

### Industry-aligned roadmap candidates
Potential next-stage investments include SSO/MFA and lifecycle-based provisioning, event-driven integrations with documented retry/idempotency contracts, richer observability and service-level objectives, accessibility verification, data-retention controls, backup/restore exercises and threat-model review. These are roadmap candidates only unless separately listed as delivered milestones above.

## Illustrative dashboard gallery
The following 12 dashboard concepts are presented in a **single-column vertical layout**. All names, counts, charts and records in the illustration are fictional sample data; these are design mockups, not captured product screenshots, live metrics or proof that every pictured workflow is implemented.

![SiteSure — 12 illustrative dashboard concepts](docs/assets/dashboard-gallery.svg)

1. **Safety operations command center** — A concept view for safety operations command center, showing workflow context, operational signals and review priorities.
2. **Hazard and risk register** — A concept view for hazard and risk register, showing workflow context, operational signals and review priorities.
3. **Risk assessment workspace** — A concept view for risk assessment workspace, showing workflow context, operational signals and review priorities.
4. **Permit-to-work control** — A concept view for permit-to-work control, showing workflow context, operational signals and review priorities.
5. **Contractor assurance register** — A concept view for contractor assurance register, showing workflow context, operational signals and review priorities.
6. **Site onboarding review** — A concept view for site onboarding review, showing workflow context, operational signals and review priorities.
7. **Safety inspection planner** — A concept view for safety inspection planner, showing workflow context, operational signals and review priorities.
8. **Corrective action tracker** — A concept view for corrective action tracker, showing workflow context, operational signals and review priorities.
9. **Incident investigation workspace** — A concept view for incident investigation workspace, showing workflow context, operational signals and review priorities.
10. **Evidence and audit register** — A concept view for evidence and audit register, showing workflow context, operational signals and review priorities.
11. **Compliance readiness overview** — A concept view for compliance readiness overview, showing workflow context, operational signals and review priorities.
12. **Safety performance analytics** — A concept view for safety performance analytics, showing workflow context, operational signals and review priorities.
