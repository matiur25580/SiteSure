# SiteSure

SiteSure is a multi-tenant workplace safety and compliance platform for factories, warehouses, and field operations.

It helps safety teams manage hazard reports, risk assessments, digital work permits, contractor onboarding, inspections, incident investigations, and corrective actions through auditable workflows.

## Product direction

The platform is being developed as an enterprise-oriented MERN application with a TypeScript monorepo:

- **Web:** React, TypeScript, and Vite.
- **API:** Node.js, Express, and TypeScript.
- **Data:** MongoDB and Mongoose.
- **Quality:** automated tests, linting, formatting, and CI.

## Development

The implementation roadmap and setup instructions will be expanded as the foundation and product capabilities are delivered.

## Security principles

- Validate all untrusted input at API boundaries.
- Keep secrets in environment variables; never commit credentials.
- Enforce tenant isolation and authorization on the server.
- Record security-relevant and business-critical changes in auditable workflows.
