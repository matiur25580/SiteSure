# SiteSure API reference

Base path: `/api`. The API currently exposes JSON endpoints; there is no generated OpenAPI specification in this repository.

## Authentication and session endpoints

| Method | Path | Purpose | Access |
|---|---|---|---|
| POST | `/auth/register` | Create a user, initial organization, owner membership and session | Public; password must be at least 12 characters |
| POST | `/auth/login` | Authenticate credentials and create a session | Public |
| POST | `/auth/refresh` | Rotate the refresh session using the `sitesure_refresh` cookie | Valid refresh cookie |
| POST | `/auth/logout` | Revoke the current session and clear refresh cookie | Bearer access token |
| GET | `/auth/me` | Return the current user and active organization memberships | Bearer access token |

Access tokens are sent as `Authorization: Bearer <token>`. Refresh tokens are held in an HttpOnly, SameSite=Strict cookie scoped to `/api/auth`; the API stores a hash of the refresh token. A refresh attempt rotates the old session and rejects reuse.

## Health and service metadata

| Method | Path | Purpose |
|---|---|---|
| GET | `/` | API service name and version |
| GET | `/health/live` | Process liveness; does not require MongoDB |
| GET | `/health` | Readiness including MongoDB connectivity; returns 503 when database is unavailable |

## Organization and membership

All paths below are prefixed with `/api/organizations`.

| Method | Path | Permission | Purpose |
|---|---|---|---|
| GET | `/:organizationId` | `organization:read` | Organization summary and caller role |
| GET | `/:organizationId/members` | `members:read` | List active organization members |
| POST | `/:organizationId/members` | `members:invite` | Add an existing active user with an allowed non-owner role |
| PATCH | `/:organizationId/members/:membershipId/role` | `members:role:update` | Change a non-owner membership role |
| GET | `/:organizationId/audit-events?limit=25` | `audit:read` | Read latest tenant audit events; limit is bounded to 1–100 |

## Hazard register

All paths below are prefixed with `/api/organizations`.

| Method | Path | Permission | Purpose |
|---|---|---|---|
| GET | `/:organizationId/hazards?page=1&limit=20&status=...&category=...&riskLevel=...&search=...` | `safety:read` | Filtered, paginated tenant hazard register |
| POST | `/:organizationId/hazards` | `hazards:create` | Submit a hazard report and calculate deterministic severity × likelihood risk |
| GET | `/:organizationId/hazards/:hazardId` | `safety:read` | Retrieve a tenant-scoped hazard |
| PATCH | `/:organizationId/hazards/:hazardId` | `hazards:review` | Update permitted review fields and validated lifecycle state |

Risk score is severity × likelihood (1–25), classified as low (1–5), moderate (6–11), high (12–19) or critical (20–25). This is a prioritization aid, not a replacement for competent on-site assessment.

## Permit-to-work

All paths below are prefixed with `/api/organizations`.

| Method | Path | Permission | Purpose |
|---|---|---|---|
| GET | `/:organizationId/permits?page=1&limit=20&status=...&permitType=...&search=...` | `safety:read` | Search and paginate permits |
| POST | `/:organizationId/permits` | `permits:manage` | Create a draft permit with work scope, controls, hazards and validity window |
| GET | `/:organizationId/permits/:permitId` | `safety:read` | Retrieve a tenant-scoped permit |
| PATCH | `/:organizationId/permits/:permitId/status` | `permits:manage` | Request a validated lifecycle transition and review note |

Permit types include hot work, confined space, work at height, electrical isolation, excavation, lifting operations and general work. Activation is limited to the approved validity window; linked hazards must belong to the same organization.

## Contractor assurance

All paths below are prefixed with `/api/organizations`.

| Method | Path | Permission | Purpose |
|---|---|---|---|
| GET | `/:organizationId/contractors?page=1&limit=25&status=...&search=...` | `contractors:read` | Search and paginate contractor records |
| POST | `/:organizationId/contractors` | `contractors:manage` | Submit contractor identity, service scope, insurance and HTTPS evidence references |
| GET | `/:organizationId/contractors/:contractorId` | `contractors:read` | Retrieve a tenant-scoped contractor |
| PATCH | `/:organizationId/contractors/:contractorId/review` | `contractors:manage` | Approve, reject, suspend or reinstate with applicable review rationale |

Approval requires current insurance and the required insurance-certificate, safety-policy and competency evidence. Evidence URLs are stored as metadata only: the API does not upload, fetch or verify external documents.

## Inspections and corrective actions

All paths below are prefixed with `/api/organizations`.

| Method | Path | Permission | Purpose |
|---|---|---|---|
| GET | `/:organizationId/inspections?page=1&limit=25&status=...&search=...` | `safety:read` | Paginated inspection register |
| POST | `/:organizationId/inspections` | `inspections:manage` | Create a draft with 1–50 uniquely keyed checklist items |
| GET | `/:organizationId/inspections/:inspectionId` | `safety:read` | Retrieve inspection and linked corrective actions |
| PATCH | `/:organizationId/inspections/:inspectionId` | `inspections:manage` | Edit a draft inspection |
| POST | `/:organizationId/inspections/:inspectionId/submit` | `inspections:manage` | Submit a complete checklist; failed checks create linked corrective actions |
| PATCH | `/:organizationId/inspections/:inspectionId/review` | `inspections:manage` | Review a submitted inspection with a note |
| GET | `/:organizationId/corrective-actions?page=1&limit=25&status=...&priority=...` | `corrective-actions:read` | Paginate actions; worker results are limited to the caller's assignments |
| PATCH | `/:organizationId/corrective-actions/:actionId` | `corrective-actions:update` | Progress, assign, set due date, submit completion note or verify closure |

Checklist results must be explicit before submission. Corrective actions follow open → in progress → ready for verification → closed; workers cannot reassign actions or change due dates, and only owner/admin/safety-manager roles can independently close them.

## Authorization model

The server validates the bearer token and active session, then resolves the active membership for the `:organizationId` path parameter. Data access uses the organization ID from that verified membership; clients cannot choose tenant ownership in request bodies. Permissions are evaluated server-side for every organization route.

Roles are `owner`, `admin`, `safety_manager`, `supervisor`, `worker` and `contractor`. Exact permission grants are maintained in `apps/api/src/modules/organizations/permissions.ts`; consult that source as the authoritative matrix.

## Response and error conventions

- Successful collection endpoints return `items`, `page`, `limit`, `total` and `pages` where implemented.
- Resource endpoints return a named resource object (for example `hazard`, `permit`, `contractor` or `inspection`).
- Validation failures use HTTP 400 with `error.code = VALIDATION_ERROR`; invalid state transitions generally use HTTP 409.
- Missing or invalid authentication returns HTTP 401. A valid user without the required role permission receives HTTP 403. Organization membership/resource lookups may return HTTP 404 to avoid exposing inaccessible tenant records.
- The API applies a 1 MB JSON body limit and a shared API rate limit of 120 requests per minute.

This reference documents routes present in the current codebase. It does not imply an OpenAPI contract, incident-investigation API, file-upload service, external evidence verification or regulatory certification.
