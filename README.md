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
