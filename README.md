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
