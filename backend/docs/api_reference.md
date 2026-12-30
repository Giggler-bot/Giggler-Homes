# Giggler Homes API Reference

**Status:** Backend implementation reference  
**API version:** `v1`  
**Base path:** `/api/v1`  
**Source of truth:** The current backend source, route files, validation schemas, controllers, and services. This reference is maintained alongside backend changes.

> This document describes the routes and validation rules present in the reviewed backend source. It is not an OpenAPI specification. Where the route/controller source does not establish a response contract, this document deliberately avoids inventing one. Keep this file synchronized with backend changes.

---

## 1. API conventions

### Base URL

Set the frontend API base URL to the deployed backend origin plus `/api/v1`.

Local example:

```text
http://localhost:<API_PORT>/api/v1
```

The actual port is determined by the backend runtime configuration.

### Request format

- JSON endpoints use `Content-Type: application/json`.
- The Express JSON parser is configured with a 1 MB request limit.
- Upload endpoints use `multipart/form-data`.
- UUID route parameters are validated as UUIDs unless stated otherwise.
- Verification identifiers are validated as CUIDs.
- Query pagination values are generally coerced from query strings to integers.

### Authentication

Protected routes require a valid access token. The access token is short-lived; the authentication implementation uses refresh sessions.

The backend supports two client types:

| Client | Header | Refresh-token transport |
|---|---|---|
| Web | `X-Client-Type: web` (or omitted, which defaults to WEB) | HttpOnly cookie |
| Mobile | `X-Client-Type: mobile` | JSON request/response body |

For browser requests, send credentials so the browser includes the refresh cookie:

```ts
fetch(url, {
  credentials: "include",
});
```

The backend CORS configuration allows the configured frontend origin and credentials. Do not read or manually store the web refresh cookie in frontend JavaScript.

For mobile requests, send `X-Client-Type: mobile` and handle the refresh token using platform secure storage. Do not send the web cookie flow from a mobile client.

### Roles

The route middleware uses these role values:

- `OWNER`
- `AGENCY`
- `HOTEL`
- `ADMIN`

A valid access token alone does not grant access to role-restricted endpoints. Agency endpoints additionally authorize the authenticated user against an active membership in the specific agency. Agency membership roles (`OWNER`, `ADMIN`, `AGENT`) are distinct from global `User.role` values.

### Common response and error handling

The application has global 404 and error-handling middleware. Validation failures, authentication failures, authorization failures, missing records, conflicts, and unexpected server errors are handled centrally or by the relevant controller/service.

The exact response envelope and individual status codes should be taken from the current controller and error-handler implementation. Frontend code should not assume every endpoint returns an identical success payload unless that contract is confirmed from the controller.

---

## 2. Health checks

| Method | Endpoint | Authentication | Purpose |
|---|---|---|---|
| GET | `/health` | Public | API liveness |
| GET | `/health/database` | Public | Database readiness |

`GET /health` returns HTTP 200 when the API process is responding.

`GET /health/database` executes a database query. It returns HTTP 200 when the database is reachable and HTTP 503 when the database connection is unavailable.

---

## 3. Authentication and sessions

Base path: `/auth`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Register a user |
| POST | `/auth/login` | Public | Authenticate and create a session |
| POST | `/auth/refresh` | Refresh credential | Rotate the refresh token and issue a new access token |
| GET | `/auth/me` | Authenticated | Get the current authenticated user |
| POST | `/auth/logout` | Authenticated | Revoke the current session |
| POST | `/auth/logout-all` | Authenticated | Revoke all sessions for the current user |
| GET | `/auth/sessions` | Authenticated | List the current user's sessions |
| DELETE | `/auth/sessions/:sessionId` | Authenticated | Revoke a selected session |

### Registration body

The validation schema requires:

| Field | Type | Rules |
|---|---|---|
| `firstName` | string | Trimmed; 2–50 characters |
| `lastName` | string | Trimmed; 2–50 characters |
| `email` | string | Valid email; normalized by the schema |
| `password` | string | At least 8 characters |
| `phone` | string | Trimmed; 10–20 characters |

### Login body

- `email`: valid email, normalized by the schema.
- `password`: non-empty string.

### Refresh request

- Web: refresh token is read from the HttpOnly cookie. Do not send it in the JSON body.
- Mobile: send the refresh token in the JSON body and include `X-Client-Type: mobile`.
- The refresh token is rotated after successful use. A previously used token triggers reuse detection and revokes the affected session.

### Session path parameter

`sessionId` identifies the session to revoke. The authenticated user can revoke only a session belonging to that user.

---

## 4. Properties

Base path: `/properties`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/properties` | OWNER, AGENCY, HOTEL, ADMIN | Create a property |
| PATCH | `/properties/:propertyId` | OWNER, AGENCY, HOTEL, ADMIN; property ownership authorization | Update a property |
| PATCH | `/properties/:propertyId/availability` | OWNER, AGENCY, HOTEL, ADMIN; property ownership authorization | Update property availability |
| POST | `/properties/:propertyId/amenities` | OWNER, AGENCY, HOTEL, ADMIN; property ownership authorization | Assign an amenity to a property |
| GET | `/properties/:propertyId/amenities` | Public | Get a property's amenities |
| DELETE | `/properties/:propertyId/amenities/:amenityId` | OWNER, AGENCY, HOTEL, ADMIN; property ownership authorization | Remove an amenity from a property |
| GET | `/properties/:propertyId/media` | Public | Get property media |
| POST | `/properties/:propertyId/media` | OWNER, AGENCY, HOTEL, ADMIN; property ownership authorization | Upload property media |
| DELETE | `/properties/:propertyId` | OWNER, AGENCY, HOTEL, ADMIN; property ownership authorization | Soft-delete a property |
| GET | `/properties/recently-deleted` | Authenticated property roles | List recently deleted properties |
| POST | `/properties/:propertyId/restore` | Authenticated property roles; ownership authorization allowing deleted property | Restore a soft-deleted property |

### Create property body

The source validation schema defines these fields:

| Field | Type | Rules |
|---|---|---|
| `title` | string | Trimmed; 5–100 characters |
| `description` | string | Trimmed; 10–1,000 characters |
| `locationId` | UUID | Required |
| `propertyTypeId` | UUID | Required |
| `bedrooms` | integer | Optional; minimum 0 |
| `bathrooms` | integer | Optional; minimum 0 |
| `toilets` | integer | Optional; minimum 0 |
| `parkingSpaces` | integer | Optional; minimum 0 |
| `squareMeters` | number or null | Optional; positive when numeric |
| `yearBuilt` | integer | Optional; from 1800 through the current year |
| `isFurnished` | boolean | Defaults to `false` |

The create schema rejects unexpected top-level query and parameter values.

### Update property

`PATCH /properties/:propertyId` accepts one or more supported property fields from the create-property field set. Optional fields include `title`, `description`, `locationId`, `propertyTypeId`, `bedrooms`, `bathrooms`, `toilets`, `parkingSpaces`, `squareMeters`, `yearBuilt`, and `isFurnished`. The property ID is a UUID. Consult `property.validation.ts` for the precise nullability and strict-object rules.

### Availability body

```json
{
  "isAvailable": true
}
```

### Property amenity assignment body

```json
{
  "amenityId": "UUID"
}
```

The amenity removal route takes both `propertyId` and `amenityId` as UUID path parameters.

### Recently deleted properties query

- `page`: positive integer; defaults to `1`.
- `limit`: positive integer, maximum `100`; defaults to `20`.

### Property media upload

- Method: `POST`
- Path: `/properties/:propertyId/media`
- Content type: `multipart/form-data`
- File field: `file`
- Optional body fields: `title`, `altText`, `sortOrder`, `isPrimary`.
- `title` and `altText`: trimmed strings, 1–255 characters when supplied.
- `sortOrder`: integer, minimum `0`, defaults to `0`.
- `isPrimary`: boolean, defaults to `false`.
- The route applies an upload rate limiter and media-file validation.

### Soft deletion and restoration

The delete endpoint is a soft-delete workflow; it is not a public hard-delete operation. Media assets are retained so a property can be restored. Permanent purge is handled by backend cleanup workflows, not this endpoint.

---

## 5. Listings

Base path: `/listings`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/listings` | Public | Browse active listings |
| GET | `/listings/:listingId` | Public | Get an active listing by ID |
| POST | `/listings` | OWNER, AGENCY, HOTEL | Create a listing |
| PATCH | `/listings/:listingId` | OWNER, AGENCY, HOTEL, ADMIN; listing ownership authorization | Update a listing |
| POST | `/listings/:listingId/submit` | OWNER, AGENCY, HOTEL; listing ownership authorization | Submit a listing for review |
| POST | `/listings/:listingId/approve` | ADMIN | Approve a listing |
| POST | `/listings/:listingId/reject` | ADMIN | Reject a listing |
| POST | `/listings/:listingId/expire` | ADMIN | Expire a listing |
| POST | `/listings/:listingId/sold` | ADMIN | Mark a listing as sold |
| POST | `/listings/:listingId/rented` | ADMIN | Mark a listing as rented |
| POST | `/listings/:listingId/archive` | ADMIN | Archive a listing |

### Create listing body

| Field | Type | Rules |
|---|---|---|
| `propertyId` | UUID | Required |
| `listingType` | enum | `RENT`, `SALE`, `SHORT_STAY`, `LEASE` |
| `price` | number | Required; positive |
| `currency` | string | Exactly 3 characters; defaults to `GHS`; normalized to uppercase |
| `rentPeriod` | enum | Optional generally; required for RENT, SHORT_STAY, and LEASE |
| `negotiable` | boolean | Defaults to `false` |
| `expiresAt` | date/string accepted by date coercion | Optional; must resolve to a future date |

`rentPeriod` values:

- `DAILY`
- `WEEKLY`
- `MONTHLY`
- `YEARLY`

For `SALE`, `rentPeriod` must not be supplied.

### Browse listings query

| Parameter | Type / allowed values |
|---|---|
| `listingType` | `RENT`, `SALE`, `SHORT_STAY`, `LEASE` |
| `region` | Ghana region enum (see below) |
| `propertyTypeId` | UUID |
| `minPrice` | Non-negative number |
| `maxPrice` | Non-negative number; must be >= `minPrice` |
| `bedrooms` | Non-negative integer |
| `bathrooms` | Non-negative integer |
| `isFurnished` | `true` or `false` |
| `page` | Integer >= 1; defaults to `1` |
| `limit` | Integer 1–100; defaults to `20` |

Ghana region values accepted by the listing query:

`GREATER_ACCRA`, `ASHANTI`, `CENTRAL`, `EASTERN`, `WESTERN`, `WESTERN_NORTH`, `VOLTA`, `OTI`, `NORTHERN`, `NORTH_EAST`, `SAVANNAH`, `UPPER_EAST`, `UPPER_WEST`, `BONO`, `BONO_EAST`, `AHAFO`.

### Update listing body

At least one field is required:

- `price`: positive number.
- `currency`: 3-character string, normalized to uppercase.
- `rentPeriod`: `DAILY`, `WEEKLY`, `MONTHLY`, or `YEARLY`; may be `null`.
- `negotiable`: boolean.
- `expiresAt`: date/string accepted by date coercion; may be `null`.

All listing action routes use a UUID `listingId` path parameter. The action routes do not define additional request-body fields in their route validation schemas.

---

## 6. Media

Base path: `/media`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/media/:mediaId` | Public | Get media metadata |
| PATCH | `/media/:mediaId` | OWNER, AGENCY, HOTEL, ADMIN; media authorization | Update media metadata |
| DELETE | `/media/:mediaId` | OWNER, AGENCY, HOTEL, ADMIN; media authorization | Soft-delete media |
| PATCH | `/media/:mediaId/restore` | OWNER, AGENCY, HOTEL, ADMIN; media authorization | Restore soft-deleted media |

`mediaId` is a UUID.

### Update media body

Supported optional fields:

- `title`: trimmed string, 1–255 characters; may be `null`.
- `altText`: trimmed string, 1–255 characters; may be `null`.
- `sortOrder`: integer, minimum `0`.
- `isPrimary`: boolean.

The media routes operate on media already associated with a property. New media uploads are handled through `POST /properties/:propertyId/media`.

---

## 7. Amenities

Base path: `/amenities`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/amenities` | Public | List amenities; optional category filter |
| GET | `/amenities/:amenityId` | Public | Get an amenity |
| POST | `/amenities` | ADMIN | Create an amenity |
| PATCH | `/amenities/:amenityId` | ADMIN | Update an amenity |
| PATCH | `/amenities/:amenityId/reactivate` | ADMIN | Reactivate an amenity |
| DELETE | `/amenities/:amenityId` | ADMIN | Deactivate/delete an amenity |

### Create amenity body

- `name`: trimmed string, 1–100 characters.
- `icon`: optional trimmed string, 1–100 characters.
- `category`: optional enum:
  `SECURITY`, `UTILITIES`, `COMFORT`, `OUTDOOR`, `PARKING`, `CONNECTIVITY`.

### Update amenity body

Any non-empty combination of `name`, `icon`, and `category`, following the create-field rules. Unexpected fields are rejected.

---

## 8. Favorites

Base path: `/favorites`  
All routes require authentication.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/favorites/:listingId` | Authenticated | Add a listing to favorites |
| GET | `/favorites` | Authenticated | List the current user's favorites |
| GET | `/favorites/:listingId` | Authenticated | Get favorite status for a listing |
| DELETE | `/favorites/:listingId` | Authenticated | Remove a listing from favorites |

`listingId` is a UUID.

List query:

- `page`: optional integer >= 1.
- `limit`: optional integer 1–100.

---

## 9. Inquiries

Base path: `/inquiries`  
All routes require authentication.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/inquiries/listings/:listingId` | Authenticated | Send an inquiry about a listing |
| GET | `/inquiries/sent` | Authenticated | List inquiries sent by the current user |
| GET | `/inquiries/received` | Authenticated | List inquiries received by the current user |
| GET | `/inquiries/:inquiryId` | Authenticated; service-level access rules | Get an inquiry |
| PATCH | `/inquiries/:inquiryId/respond` | Authenticated; service-level access rules | Respond to an inquiry |
| PATCH | `/inquiries/:inquiryId/close` | Authenticated; service-level access rules | Close an inquiry |

### Create inquiry body

```json
{
  "message": "I would like to know whether this property is still available."
}
```

`message` is trimmed and must contain 1–2,000 characters.

### List query

- `page`: integer >= 1; defaults to `1`.
- `limit`: integer 1–100; defaults to `20`.
- `status`: optional `OPEN`, `RESPONDED`, or `CLOSED`.

The route requires authentication. The service enforces who may view, respond to, or close a particular inquiry.

---

## 10. Verification

Base path: `/verifications`  
All routes require authentication. Business verification routes additionally require `AGENCY` or `HOTEL`. The agency FIRM licence document route is a separate route and authorizes through active agency OWNER membership rather than the global `AGENCY` role.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/verifications/user` | Authenticated | Submit user identity verification |
| GET | `/verifications/user/me` | Authenticated | Get current user's identity verification |
| POST | `/verifications/ownership/properties/:propertyId` | Authenticated; service-level property authorization | Submit ownership verification for a property |
| GET | `/verifications/ownership/properties/:propertyId` | Authenticated; service-level authorization | Get ownership verification for a property |
| POST | `/verifications/business` | AGENCY, HOTEL | Submit business verification |
| GET | `/verifications/business/me` | AGENCY, HOTEL | Get current business verification |
| POST | `/verifications/user/:verificationId/documents` | Authenticated; verification/document authorization | Upload identity document |
| POST | `/verifications/ownership/:verificationId/documents` | Authenticated; verification/document authorization | Upload ownership document |
| POST | `/verifications/business/:verificationId/documents` | Authenticated; verification/document authorization | Upload business document |
| GET | `/verifications/documents/:documentId` | Authenticated; document authorization | Retrieve a verification document |

### User identity verification body

- `idType`: `NATIONAL_ID`, `PASSPORT`, `VOTERS_ID`, or `DRIVERS_LICENSE`.
- `idNumber`: trimmed string, 1–100 characters.

### Ownership verification body

- `proofType`: `PROPERTY_DEED`, `UTILITY_BILL`, or `LEASE_AGREEMENT`.
- `propertyId` is a UUID path parameter.

### Business verification body

- `businessType`: `AGENCY` or `HOTEL`.
- `businessName`: trimmed string, 1–200 characters.
- `registrationNumber`: trimmed string, 1–100 characters.

### Verification document upload

- Content type: `multipart/form-data`.
- File field: `file`.
- Additional body field: `docType`.
- Existing user, ownership, and business document routes accept:
  `NATIONAL_ID`, `PASSPORT`, `VOTERS_ID`, `DRIVERS_LICENSE`, `PROPERTY_DEED`, `UTILITY_BILL`, `LEASE_AGREEMENT`, `BUSINESS_REGISTRATION`.
- The separate agency FIRM licence upload route accepts only `REAC_LICENCE`.
- Existing verification record IDs and document IDs are CUIDs, not UUIDs. The agency FIRM upload route's `agencyId` and `licenceId` parameters are UUIDs.
- The upload route applies file validation.

---

## 11. Agency management

Agency management routes are mounted under:

```text
/api/v1/agencies
```

The agency domain is protected by authentication and service-level checks against the user's membership in the specific agency. Do not use the global `User.role` as a substitute for checking `AgencyMember`.

### Agency membership roles

| Agency role | Permission boundary |
|---|---|
| `OWNER` | Full agency management within the implemented scope; owner-only membership and FIRM licence operations |
| `ADMIN` | Limited operational and member-management permissions; may manage permitted AGENT invitations/members, but cannot perform OWNER-only actions or manage the FIRM licence |
| `AGENT` | Cannot perform agency administration or invite members; access is limited to permitted agent activities |

Membership statuses are `ACTIVE`, `SUSPENDED`, and `REMOVED`. Agency statuses are `DRAFT`, `ACTIVE`, `SUSPENDED`, and `CLOSED`.

### Agency foundation

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/agencies` | Authenticated; active user with verified email | Create an agency and its initial OWNER membership |

The initial agency status is `DRAFT`. Agency creation creates the Agency and initial OWNER `AgencyMember` in one transaction.

### FIRM professional licence

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/agencies/:agencyId/professional-licences/firm` | Authenticated; active agency OWNER | Submit a FIRM professional licence |
| GET | `/agencies/:agencyId/professional-licences/firm` | Authenticated; active agency OWNER | Retrieve FIRM licence submissions |

Submission fields:

- `licenceNumber`: trimmed string, 1–100 characters.
- `issuedAt`: optional date value.
- `expiresAt`: optional date value; must be later than `issuedAt` when both are supplied.

The licence is issued by `REAC` and begins with status `PENDING_VERIFICATION`. One pending FIRM submission is allowed per agency. DRAFT and ACTIVE agencies may submit; SUSPENDED and CLOSED agencies are blocked. Duplicate `(issuer, licenceNumber)` values are rejected.

The active agency OWNER is the only agency member permitted to submit or retrieve FIRM licence records. ADMIN and AGENT membership does not grant this permission.

### FIRM licence document upload

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/verifications/agencies/:agencyId/professional-licences/:licenceId/documents` | Authenticated; active agency OWNER | Upload private REAC FIRM licence evidence |

Request:

- Content type: `multipart/form-data`.
- File field: `file`.
- Body field: `docType=REAC_LICENCE`.
- Supported formats: JPEG, PNG, WebP, PDF.
- Maximum file size: 10 MB.
- `agencyId` and `licenceId` are UUID path parameters.

The document is stored in Cloudinary as a raw authenticated asset. The database stores its private storage key and keeps `fileUrl` null. Uploading a document does not verify or activate the licence.

The existing secure document retrieval route is:

```http
GET /verifications/documents/:documentId
```

For a FIRM licence document, the agency OWNER and platform ADMIN can retrieve a short-lived private download URL. Agency ADMIN, AGENT, unrelated users, and unauthenticated callers are denied. Access is recorded in `VerificationAuditLog` as a `LICENCE` document URL issuance against the agency subject.

### Agency invitations, members, and property representations

The following route modules are mounted by the application under `/api/v1/agencies`:

- `agency-invitation.routes.ts`
- `agency-member.routes.ts`
- `agency-representation.routes.ts`

Their service-level business rules are summarized here, but the individual route paths and request schemas must be copied from the current route and validation source files before frontend implementation. Do not infer endpoint paths from module names.

Implemented invitation rules:

- Invitation tokens are stored as hashes.
- Invitations expire after seven days.
- OWNER may invite ADMIN and AGENT.
- ADMIN may invite AGENT only.
- AGENT cannot invite.
- An ordinary invitation cannot grant OWNER.
- Duplicate pending invitations and self-invitations are rejected.

Implemented member-management rules:

- Members can be listed and permitted roles/statuses managed.
- OWNER-only operations remain restricted to OWNER.
- ADMIN member-management permissions are limited to AGENT members and AGENT invitations.
- OWNER cannot use ordinary suspension, removal, or leave operations.
- Ownership transfer is transactional and requires an eligible active member.
- Suspension, removal, or leaving clears pending/active representation assignments in the same transaction; reactivation does not restore assignments automatically.

Implemented representation rules:

- Representation statuses: `PENDING`, `ACTIVE`, `DECLINED`, `REVOKED`, `EXPIRED`.
- Only the primary property owner (`Property.ownerId`) can approve or decline a request.
- Agency OWNER/ADMIN can perform permitted agency-side request, assignment, and revocation actions.
- Pending requests expire after seven days.
- A partial unique index prevents more than one ACTIVE representation for a property.
- The expiry worker is registered every minute; actual timed execution has not been independently verified.

### Professional licence and verification boundaries

`ProfessionalLicence` supports `FIRM`, `BROKER`, and `AGENT` kinds, with statuses `PENDING_VERIFICATION`, `ACTIVE`, `SUSPENDED`, `EXPIRED`, and `REVOKED`. The FIRM workflow is implemented in this phase. Individual BROKER and AGENT licence workflows are part of the next planned Agent Management phase.

REAC verification is manual. Uploading a licence document is evidence submission only and must not be displayed as successful verification.

---

## 12. Admin verification management

Base path: `/admin`  
All routes require authentication and the `ADMIN` role.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/admin/dashboard` | Admin dashboard response |
| GET | `/admin/verifications/users` | List pending user verifications |
| GET | `/admin/verifications/users/:verificationId` | Get a user verification |
| PATCH | `/admin/verifications/users/:verificationId/approve` | Approve user verification |
| PATCH | `/admin/verifications/users/:verificationId/reject` | Reject user verification |
| GET | `/admin/verifications/ownership` | List pending ownership verifications |
| GET | `/admin/verifications/ownership/:verificationId` | Get an ownership verification |
| PATCH | `/admin/verifications/ownership/:verificationId/approve` | Approve ownership verification |
| PATCH | `/admin/verifications/ownership/:verificationId/reject` | Reject ownership verification |
| GET | `/admin/verifications/business` | List pending business verifications |
| GET | `/admin/verifications/business/:verificationId` | Get a business verification |
| PATCH | `/admin/verifications/business/:verificationId/approve` | Approve business verification |
| PATCH | `/admin/verifications/business/:verificationId/reject` | Reject business verification |

Verification queue query:

- `page`: integer >= 1; defaults to `1`.
- `limit`: integer 1–100; defaults to `20`.

Rejection body:

```json
{
  "rejectionReason": "Reason for rejecting the verification"
}
```

`rejectionReason` is trimmed and must contain 1–1,000 characters. Verification IDs are CUIDs.

---

## 13. User reports

Base path: `/reports`  
All routes require authentication.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/reports/listings/:listingId` | Report a listing |
| GET | `/reports/me` | List reports submitted by the current user |
| GET | `/reports/me/:reportId` | Get one of the current user's reports |

### Create report body

```json
{
  "reason": "WRONG_PRICE",
  "description": "The advertised price does not match the price provided by the agent."
}
```

Allowed `reason` values:

- `FRAUD`
- `SCAM`
- `MISLEADING_INFORMATION`
- `DUPLICATE_LISTING`
- `WRONG_PRICE`
- `WRONG_LOCATION`
- `ALREADY_UNAVAILABLE`
- `INAPPROPRIATE_CONTENT`
- `OTHER`

`description` is optional, trimmed, and limited to 1,000 characters. It is required when `reason` is `OTHER`.

List query:

- `page`: integer >= 1; defaults to `1`.
- `limit`: integer 1–100; defaults to `20`.
- `status`: optional `PENDING`, `UNDER_REVIEW`, `RESOLVED`, or `DISMISSED`.
- `reason`: optional report reason from the list above.

Backend business rules include preventing users from reporting their own listing, limiting submissions to 10 reports per UTC day, and allowing one active report per reporter/listing while an earlier report is pending or under review.

---

## 14. Admin reports and moderation

Base path: `/admin/reports`  
All routes require authentication and the `ADMIN` role.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/admin/reports` | Get moderation queue |
| GET | `/admin/reports/:reportId` | Get report details |
| PATCH | `/admin/reports/:reportId/review` | Move a pending report into review |
| PATCH | `/admin/reports/:reportId/resolve` | Resolve a report |
| PATCH | `/admin/reports/:reportId/dismiss` | Dismiss a report |
| POST | `/admin/reports/:reportId/actions` | Apply and record a moderation action |
| GET | `/admin/reports/:reportId/history` | Get moderation history |

Queue query:

- `page`: integer >= 1; defaults to `1`.
- `limit`: integer 1–100; defaults to `20`.
- `status`: optional report status.
- `reason`: optional report reason.

### Create moderation action body

```json
{
  "actionType": "SUSPEND_LISTING",
  "reason": "The listing contains materially misleading information."
}
```

Allowed `actionType` values:

- `SUSPEND_LISTING`
- `REMOVE_LISTING`
- `RESTORE_LISTING`
- `WARN_USER`
- `SUSPEND_USER`
- `BAN_USER`

`reason` is required, trimmed, and limited to 1–1,000 characters.

Workflow constraints:

- Only a `PENDING` report can be moved into `UNDER_REVIEW`.
- Only an `UNDER_REVIEW` report can be resolved or dismissed.
- Resolving or dismissing a report does not automatically change listing status.
- Moderation actions are validated against the current target state and recorded with the report history.

---

## 15. Frontend integration notes

1. Centralize the API base URL and request client. Do not scatter absolute URLs through components.
2. Keep access-token handling separate from refresh-token handling. Web refresh tokens are HttpOnly cookies; frontend JavaScript must not attempt to read them.
3. Set `credentials: "include"` for browser requests that need the cookie flow.
4. Set `X-Client-Type: mobile` for mobile authentication requests.
5. Treat `401` as an authentication/session failure and use the refresh workflow where appropriate. Avoid infinite refresh loops.
6. Treat `403` as an authorization failure; do not assume the user can access a resource merely because they are logged in.
7. Use the enum values exactly as defined by the backend. Do not send display labels in place of enum values.
8. Send numeric JSON fields as numbers where the schema uses `z.number()` (for example, create-listing `price` and property numeric fields). Some query and update fields explicitly use coercion.
9. For uploads, use `FormData`; let the browser/client set the multipart boundary. Use the exact file field name `file`.
10. Do not expose admin routes in the user interface to non-admin users. Backend authorization remains authoritative.
11. Treat property deletion as soft deletion. Use the restore endpoint where the UI supports restoration; do not model the normal API as permanent deletion.
12. Build frontend screens against the endpoint contracts and actual controller response payloads. If a response field is not documented here, inspect the corresponding controller before depending on it.

---

## 16. Backend source files used

The route inventory and request validation details in this reference were derived from:

- `src/app.ts`
- `src/modules/auth/auth.routes.ts` and `auth.validation.ts`
- `src/modules/properties/property.routes.ts` and `property.validation.ts`
- `src/modules/listings/listing.routes.ts` and `listing.validation.ts`
- `src/modules/media/media.routes.ts` and `media.validation.ts`
- `src/modules/amenity/amenity.routes.ts` and `amenity.validation.ts`
- `src/modules/favorites/favorite.routes.ts` and `favorite.validation.ts`
- `src/modules/inquiries/inquiry.routes.ts` and `inquiry.validation.ts`
- `src/modules/verification/verification.routes.ts` and `verification.validation.ts`
- `src/modules/agency/agency.routes.ts`, `agency-invitation.routes.ts`, `agency-member.routes.ts`, `agency-representation.routes.ts`, and `professional-licence.routes.ts`, with their matching validation/controller/service files
- `src/modules/admin/admin.routes.ts`
- `src/modules/reports/report.routes.ts`, `report.admin.routes.ts`, and `report.validation.ts`

**Maintenance rule:** When a route, validation schema, role restriction, authentication flow, or controller response changes, update this reference in the same change set. The individual invitation, member, and representation route paths are intentionally not guessed here; inspect the current route files and complete this inventory before implementing those frontend flows.


---

## 17. Response contracts and examples

This section records the response envelopes written by the controllers and the global error handler. Values such as IDs, dates, and nested database records below are illustrative; the envelope and field names reflect the controller implementation.

### Success response patterns

The backend does not use one identical success envelope for every endpoint. These patterns are present in the controllers:

**Resource response with message**

```json
{
  "success": true,
  "message": "Property created successfully",
  "data": {
    "property": {
      "id": "PROPERTY_UUID",
      "title": "Two-bedroom apartment"
    }
  }
}
```

**Resource response without message**

```json
{
  "success": true,
  "data": {
    "id": "RESOURCE_ID"
  }
}
```

**List response with pagination**

```json
{
  "success": true,
  "data": [
    {
      "id": "RESOURCE_ID"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "totalPages": 1
  }
}
```

The pagination object above illustrates the shape used by list services/controllers; use the exact returned pagination values rather than calculating them independently in the UI.

**Action response without resource data**

```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

### Authentication response examples

#### Register — `201 Created`

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "user": {
      "id": "USER_ID"
    }
  }
}
```

The `user` object contains the user fields returned by the registration service. The example intentionally omits fields not needed to illustrate the response envelope.

#### Login — `200 OK`, web client

The refresh token is set as an HttpOnly cookie. It is not included in the JSON response.

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "accessToken": "ACCESS_TOKEN",
    "user": {
      "id": "USER_ID"
    }
  }
}
```

#### Login — `200 OK`, mobile client

The mobile response includes the refresh token and its expiry in `data`.

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "accessToken": "ACCESS_TOKEN",
    "user": {
      "id": "USER_ID"
    },
    "refreshToken": "OPAQUE_REFRESH_TOKEN",
    "refreshTokenExpiresAt": "2026-12-20T12:00:00.000Z"
  }
}
```

#### Refresh — `200 OK`

Web refresh sets a replacement HttpOnly cookie and returns the access-token response data without a refresh token in JSON. Mobile refresh returns the replacement refresh token and `refreshTokenExpiresAt` in `data`.

#### Current user — `200 OK`

```json
{
  "success": true,
  "message": "Current user retrieved successfully",
  "data": {
    "user": {
      "id": "USER_ID"
    }
  }
}
```

#### Active sessions — `200 OK`

```json
{
  "success": true,
  "message": "Active sessions retrieved successfully",
  "data": {
    "sessions": [
      {
        "id": "SESSION_ID",
        "isCurrent": true
      }
    ]
  }
}
```

The session objects include service-returned session metadata. `isCurrent` is added by the controller.

### Property response examples

#### Create property — `201 Created`

```json
{
  "success": true,
  "message": "Property created successfully",
  "data": {
    "property": {
      "id": "PROPERTY_UUID",
      "title": "Two-bedroom apartment"
    }
  }
}
```

#### Update property — `200 OK`

```json
{
  "success": true,
  "message": "Property updated successfully",
  "data": {
    "property": {
      "id": "PROPERTY_UUID",
      "title": "Updated property title"
    }
  }
}
```

#### Update availability — `200 OK`

```json
{
  "success": true,
  "message": "Property availability updated successfully",
  "data": {
    "propertyId": "PROPERTY_UUID",
    "isAvailable": true
  }
}
```

#### Delete property — `200 OK`

```json
{
  "success": true,
  "message": "Property deleted successfully",
  "data": {
    "property": {
      "id": "PROPERTY_UUID"
    }
  }
}
```

This is a soft-delete response, not confirmation of permanent database deletion.

### Listing response examples

#### Create listing — `201 Created`

```json
{
  "success": true,
  "message": "Listing created successfully",
  "data": {
    "id": "LISTING_UUID",
    "status": "DRAFT"
  }
}
```

#### Browse listings — `200 OK`

```json
{
  "success": true,
  "message": "Listings retrieved successfully",
  "data": {
    "listings": [],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 0,
      "totalPages": 0
    }
  }
}
```

The `data` value is the listing service's result object. Use its actual properties returned by the service.

#### Listing workflow action — `200 OK`

Submit, approve, reject, expire, sold, rented, and archive actions return a status summary in `data`:

```json
{
  "success": true,
  "message": "Listing approved successfully",
  "data": {
    "listingId": "LISTING_UUID",
    "status": "ACTIVE"
  }
}
```

The message and resulting status depend on the action.

### Media response examples

Media controllers wrap the returned media object in `data.media`.

```json
{
  "success": true,
  "message": "Media created successfully",
  "data": {
    "media": {
      "id": "MEDIA_UUID"
    }
  }
}
```

The same `data.media` structure is used for get, update, delete, and restore operations. Property media retrieval returns:

```json
{
  "success": true,
  "message": "Property media retrieved successfully",
  "data": {
    "media": []
  }
}
```

### Favorites response examples

Add favorite — `201 Created`:

```json
{
  "success": true,
  "data": {
    "id": "FAVORITE_ID"
  }
}
```

Favorite status and favorites list return the service result directly in `data`. Remove favorite — `200 OK`:

```json
{
  "success": true,
  "message": "Favorite removed successfully"
}
```

### Inquiry response examples

Create inquiry — `201 Created`:

```json
{
  "success": true,
  "data": {
    "id": "INQUIRY_ID"
  }
}
```

Sent and received inquiry lists — `200 OK`:

```json
{
  "success": true,
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 0,
    "totalPages": 0
  }
}
```

Get, respond, and close return the inquiry object directly in `data`.

### Verification response examples

Verification submission — `201 Created`:

```json
{
  "success": true,
  "message": "User verification submitted successfully",
  "data": {
    "id": "VERIFICATION_CUID"
  }
}
```

Some verification submission handlers return `message` and `data` without a `success` property in the controller source. In particular, the user-verification submission response is:

```json
{
  "message": "User verification submitted successfully",
  "data": {
    "id": "VERIFICATION_CUID"
  }
}
```

Do not assume that every verification response has the same envelope.

Verification document upload — `201 Created`:

```json
{
  "success": true,
  "data": {
    "id": "DOCUMENT_CUID",
    "docType": "NATIONAL_ID",
    "uploadedAt": "2026-12-06T12:00:00.000Z"
  }
}
```

The document upload controller returns these selected metadata fields, not the uploaded file bytes.

### Report response examples

Create report — `201 Created`:

```json
{
  "success": true,
  "data": {
    "id": "REPORT_ID"
  }
}
```

Report list — `200 OK`:

```json
{
  "success": true,
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 0,
    "totalPages": 0
  }
}
```

Report details, moderation action, and moderation history return their service result directly in `data`.

### Admin dashboard response

```json
{
  "success": true,
  "message": "Welcome to the admin dashboard",
  "data": {
    "user": {
      "id": "ADMIN_USER_ID"
    }
  }
}
```

The current dashboard controller returns the authenticated admin user. It does not currently return analytics or dashboard statistics.

---

## 18. Error response contracts

The global error handler defines these response formats.

### Validation error — `400 Bad Request`

```json
{
  "success": false,
  "message": "Validation error",
  "errors": [
    {
      "field": "email",
      "message": "Invalid email"
    }
  ]
}
```

`errors` is an array of Zod issues reduced to `field` and `message`. Nested field paths are joined with dots.

### Malformed JSON — `400 Bad Request`

```json
{
  "success": false,
  "message": "Invalid JSON request body"
}
```

### Request body too large — `413 Payload Too Large`

```json
{
  "success": false,
  "message": "Request body is too large"
}
```

### Application error

The HTTP status is the `AppError.statusCode`.

```json
{
  "success": false,
  "message": "Human-readable error message"
}
```

Examples include authentication, authorization, missing-resource, and business-rule errors. The exact message and status are determined by the route middleware or service that raises the error.

### Duplicate database record — `409 Conflict`

```json
{
  "success": false,
  "message": "A record with these values already exists"
}
```

### Database unavailable — `503 Service Unavailable`

```json
{
  "success": false,
  "message": "Database service is temporarily unavailable"
}
```

### Upload errors — `400 Bad Request`

The handler provides specific messages for file-size, file-count, field-count, and unexpected-file-field failures. For example:

```json
{
  "success": false,
  "message": "File size exceeds the 50 MB limit"
}
```

The current upload handler also reports:

- `Only one file can be uploaded at a time`
- `Too many form fields`
- `Unexpected file field`
- `Invalid file upload`

### Unexpected server error — `500 Internal Server Error`

```json
{
  "success": false,
  "message": "Internal server error"
}
```

In development only, the handler may also include a `stack` property. Production clients should not rely on or display stack traces.

### Suggested frontend error handling

- Use `success` and the HTTP status as the primary signals; do not infer success solely from the presence of `data`.
- If `errors` exists, map each `field` to the corresponding form field and display its `message`.
- Otherwise display the returned `message` where appropriate.
- Treat `401` as an authentication/session failure, `403` as an authorization or origin failure, `409` as a conflict, `413` as an oversized request, and `503` as temporary service unavailability.
- Do not display raw development stack traces to end users.
- Some controllers do not return `success` consistently (notably the user-verification submission handler), so status codes and endpoint-specific contracts must also be respected.
