# SiteSure security and test coverage matrix

This document distinguishes automated checks present in the repository from security work that remains unverified. It is not a penetration-test report or a production security certification.

## Existing automated evidence

| Area | Existing test evidence | What it does not prove |
|---|---|---|
| API foundation | Service metadata, liveness and consistent 404 response in `apps/api/src/app.test.ts` | Full readiness behavior against a live MongoDB instance |
| Route authentication | Supertest requests without a bearer token to organization, hazard, permit, contractor, inspection and corrective-action routes return 401 (covered by the route-auth regression cases) | Valid-token authorization, membership isolation or role-specific route access |
| Authentication primitives | Password hash/verify, refresh-token entropy/hash, signed access claims | End-to-end registration/login/refresh/logout against MongoDB |
| Permission matrix | Worker capability restrictions and owner administrative grants | Exhaustive role × permission coverage or route-level authorization matrix |
| Hazard risk scoring | Deterministic score boundaries and invalid input rejection | Domain persistence, audit transaction behavior or concurrent updates |
| Permit workflow | Explicit transition rules and invalid/excessive validity windows | Database-backed authorization, tenant isolation or race behavior |
| Inspection workflow | Checklist completeness and inspection/corrective-action transition rules | Full HTTP/database workflow, concurrent submissions or independent reviewer identity |
| Contractor evidence | Required evidence types and expired insurance/evidence rejection | External document authenticity, upload security or real-world contractor validation |

## Prioritized gaps

| Priority | Gap | Recommended next verification |
|---|---|---|
| P0 | Cross-tenant object access | Integration tests with two organizations proving every list/detail/update query is scoped to the authenticated membership |
| P0 | Role enforcement at HTTP boundary | Exercise each protected route with owner, safety manager, supervisor, worker and contractor tokens; assert allowed and denied outcomes |
| P0 | Session lifecycle | Database-backed tests for refresh rotation, replay rejection, expiry, logout revocation and disabled users |
| P1 | Audit integrity | Verify tenant-scoped append-only audit records for each material lifecycle transition and failure handling |
| P1 | Concurrent workflow changes | Race tests for permit transitions, inspection submission/review and corrective-action verification |
| P1 | Input and query abuse | Test malformed identifiers, oversized fields, pagination bounds, regex/search abuse and unexpected object properties |
| P1 | Contractor evidence boundaries | Confirm HTTPS-only metadata validation and that no server-side remote fetch or unsafe upload is reachable |
| P2 | Operational controls | Verify rate-limit behavior, security headers, CORS allowlist, secret rotation, backup/restore and log redaction |
| P2 | Browser/session security | Add CSRF-focused tests for cookie-authenticated refresh flows and verify production cookie flags |

## Current test commands

Run from the repository root:

```bash
npm run typecheck
npm test
npm run build
npm run lint
npm run format:check
```

The current CI workflow validates the repository with its configured checks. A green run is evidence for those checks on that commit only; it does not close the gaps above.
