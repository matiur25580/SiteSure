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
