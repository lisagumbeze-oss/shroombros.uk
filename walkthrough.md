# Security Summary

**Reviewed Files**: 14
**Issues Resolved**: 4

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Unauthenticated Governance Access | `server.ts` | 74–102 | `GET /api/governance/staging` and `POST /api/governance/staging/validate` were accessible to anonymous callers without server-side authentication. | High | Fixed | Added fail-closed `requireServerRoles` RBAC middleware in `src/server/authRbac.ts` returning HTTP 401 until Firebase Auth token verification is activated. |
| Internal Reviewer & Staging Data Exposure | `src/shared/demoCatalogue.ts` | 1–420 | Internal `complianceReview` fields (reviewer identity, review date, notes) and staging records were included in shared code and public `/api/catalogue` responses. | High | Fixed | Separated `PublicProduct` from server-only `GovernedProductRecord`, moved staging and audit records to `src/server/governanceStore.ts`, and stripped internal fields via `toPublicProduct`. |
| Missing Origin & CORS Validation | `server.ts` | 20–28 | Mutating `/api/*` endpoints accepted requests without validating `Origin` or `Referer`, and malformed JSON payloads could trigger generic 500 handling. | Medium | Fixed | Added `createOriginAndCorsMiddleware` in `src/server/security.ts` plus explicit malformed-JSON (400) and payload-size (413) handlers. |
| Uncompiled Production Entrypoint | `package.json` | 8–9 | `"start": "node server.ts"` relied on runtime `.ts` execution support in production. | Medium | Fixed | Compiled `server.ts` into `dist/server.mjs` via `esbuild` during `npm run build` and updated `"start"` to `NODE_ENV=production node dist/server.mjs` with startup env validation (`src/server/env.ts`). |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Role-Based Access Control | `src/server/authRbac.ts` | Ignores browser-supplied role headers/fields and fails closed (HTTP 401) until server-side Firebase ID-token verification is active. |
| Public Catalogue Isolation | `src/server/catalogueService.ts` | Filters every record through `isPublishableRecord` and projects via `toPublicProduct` so unpublished drafts and reviewer metadata are never returned. |
| Input & Query Validation | `src/server/validation.ts` | Rejects malformed JSON, oversized payloads (>64kb), parameter pollution arrays, and invalid email/contact/transition fields. |
| Governance State Transitions | `src/shared/compliance.ts` | Enforces allowed workflow states, human reviewer authority, material-edit re-review resets, and append-only audit events. |

## PoC Verification

### 1. Anonymous Governance Access Blocked (Fail-Closed)

#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Authentication & Role Check on Governance Endpoints |
| Impact | High |
| Affected File | `server.ts:95` |
| Test Scenario | Anonymous `GET /api/governance/staging` and `POST /api/governance/staging/validate` (including forged client role headers) |

#### How It Was Fixed
All `/api/governance/*` routes now pass through `requireServerRoles(...)` in `src/server/authRbac.ts`, which ignores client-supplied role assertions and rejects requests with HTTP 401 while Firebase Auth verification is inactive.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request arrives at `GET /api/governance/staging` or `POST /api/governance/staging/validate` | Enters `requireServerRoles` middleware |
| 2 | `verifier.isFirebaseAuthActive` is `false` at `src/server/authRbac.ts:52` | Client role headers ignored; returns HTTP `401` (`AUTH_NOT_ACTIVE_FAIL_CLOSED`) |
| 3 | Response sent without reaching `catalogueService.getStagingQueue()` | **Handled Safely** |

#### Conclusion
**Fix Verified** - Public visitors and unauthenticated callers cannot read staging records, audit logs, or submit governance state changes.

---

### 2. Public Catalogue Stripped of Internal Reviewer Records

#### Summary
| Field | Value |
|---|---|
| Issue Type | Internal Governance & Staging Metadata Exposure |
| Impact | High |
| Affected File | `src/server/catalogueService.ts:27` |
| Test Scenario | `GET /api/catalogue`, `GET /api/catalogue/:slug`, and `GET /api/catalogue/unapproved-botanical-apron-draft` |

#### How It Was Fixed
`CatalogueService` reads `SERVER_GOVERNED_PRODUCTS` from server-only `src/server/governanceStore.ts`, filters through `isPublishableRecord`, and projects through `toPublicProduct` (`src/shared/compliance.ts`), removing `complianceReview`, `reviewerUid`, `reviewerName`, `reviewDate`, and `reviewNotes`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request hits `GET /api/catalogue/unapproved-botanical-apron-draft` | `getPublishedProductBySlug` checks `isPublishableRecord` (`workflowState === 'PUBLISHED'`) |
| 2 | Draft item has `workflowState: 'PENDING_REVIEW'` | Excluded; returns HTTP `404` |
| 3 | Approved `PUBLISHED` items pass `toPublicProduct(record)` | `complianceReview` stripped before JSON serialization |

#### Conclusion
**Fix Verified** - Neither unpublished drafts nor internal reviewer records appear on public catalogue endpoints.
