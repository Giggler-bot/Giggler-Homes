# Giggler Homes --- User Journey & Listing Data Flow

**Document type:** Frontend product and engineering reference\
**Scope:** Account onboarding, owner/agent/agency pathways, property
creation, listing creation, verification, authorization, review and
publication\
**Status:** Proposed Version 1 workflow --- decisions to be translated
into backend schema and API contracts before implementation

## 1. Purpose

This document describes how a person moves from creating a Giggler Homes
account to submitting and publishing a property listing. It is a
reference for frontend screen design, navigation, backend module
planning, verification and authorization workflows, and property/listing
data handling.

The workflow separates the **physical property** from the **commercial
listing**, while presenting them as one guided experience to the user.

## 2. Core domain concepts

### User account

Every newly registered person starts with the default `USER` role.
Registration does not require the person to decide whether they are an
owner, agent or agency. A user chooses a listing pathway when selecting
**List Your Property**.

### Listing capacity

The listing pathway describes the capacity in which the user is acting:

1.  **Property owner** --- listing a property they own.
2.  **Independent agent** --- representing a property independently.
3.  **Agency owner / agency account** --- acting through an agency they
    own or manage.
4.  **Agent affiliated with an agency** --- acting for an agency with
    active membership.

These are workflow choices, not necessarily mutually exclusive permanent
identities. A user may own property and also operate as an agent.

### Property

A `Property` describes the physical real-estate asset: title,
description, category/type, physical specifications, location,
amenities, media and actual property owner. It is not itself the offer
to rent or sell.

### Listing

A `Listing` describes the commercial offer associated with a property:
sale/rent/short-stay/lease, price, currency, rent period where
applicable, negotiability, availability and publication lifecycle.

### Representation and authorization

The person entering a property is not necessarily its owner. The
platform must distinguish the actual owner, submitting user, agent and
agency. An agent's identity verification does not prove ownership or
authorization to advertise someone else's property. An explicit
representation/authorization workflow and supporting evidence are
required where applicable.

## 3. Agreed product decisions

  -----------------------------------------------------------------------
  Area                                Decision
  ----------------------------------- -----------------------------------
  Initial registration role           Every user starts as `USER`

  Listing pathway selection           Asked when the user initiates
                                      listing, not during ordinary
                                      registration

  Independent agents                  Supported

  Agency ownership                    One agency per agency account

  Agency membership                   Many-to-many; an agent may belong
                                      to multiple agencies simultaneously

  Agency listing publishing           Agency owners and authorized agents

  Independent agent publishing        Supported

  Property ownership                  Distinct from submitting user and
                                      listing representative

  Property and listing creation       Separate database records, created
                                      through one guided frontend wizard

  Verification                        Identity, business, and
                                      ownership/representation checks
                                      remain distinct

  Drafts                              Users should be able to save and
                                      resume incomplete work

  Publication                         Applicable verification,
                                      authorization and moderation
                                      requirements must pass before
                                      public publication
  -----------------------------------------------------------------------

### Role-model note

Do not treat `User.role` as the complete representation of a person's
capabilities. The existing single role field cannot express every
combination of property ownership, independent agency work and agency
membership.

Use domain relationships to represent capabilities: - `Property.ownerId`
identifies the property owner. - `AgentProfile` identifies a user's
professional agent profile. - `Agency.ownerId` identifies the agency
account owner. - `AgencyMember` identifies an agent's membership in an
agency. - Listing attribution identifies the agency and/or agent
representing a listing.

The `AGENT` and `AGENCY` roles may still be used for account-level
authorization where appropriate, but property ownership must not depend
on assigning an `OWNER` role.

## 4. High-level user journey

``` mermaid
flowchart TD
    A[Visitor opens Giggler Homes] --> B{Authenticated?}
    B -- No --> C[Register or log in]
    C --> D[Account created / authenticated as USER]
    B -- Yes --> E[Select List Your Property]
    D --> E
    E --> F[Listing entry: choose capacity]
    F --> G{How are you representing the property?}
    G --> H[Property owner]
    G --> I[Independent agent]
    G --> J[Agency owner / agency account]
    G --> K[Agent with an existing agency]
    H --> L[Owner onboarding and identity checks]
    I --> M[Create or complete AgentProfile]
    M --> N[Agent identity checks]
    J --> O[Create Agency profile]
    O --> P[Business verification]
    K --> Q[Find agency and request membership]
    Q --> R{Agency approves membership?}
    R -- No --> S[Show pending / rejected state]
    R -- Yes --> T[Active agency membership]
    L --> U[Start property and listing wizard]
    N --> U
    P --> U
    T --> U
    U --> V[Capture property information]
    V --> W[Capture location, amenities and media]
    W --> X[Identify actual owner and representation capacity]
    X --> Y[Submit ownership / representation evidence]
    Y --> Z[Capture listing offer details]
    Z --> AA[Review and submit]
    AA --> AB[Backend validation and verification checks]
    AB --> AC{All required checks satisfied?}
    AC -- No --> AD[Pending action / verification / correction]
    AD --> AA
    AC -- Yes --> AE[Moderation review]
    AE --> AF{Approved?}
    AF -- No --> AG[Rejected with reason; edit and resubmit if allowed]
    AF -- Yes --> AH[Publish listing]
    AH --> AI[Public listing page and dashboard status]
```

This is a product-level journey. Exact ordering of identity, business
and property authorization checks may vary by pathway and backend
verification rules. The UI should communicate pending requirements
rather than imply every user must complete every verification type.

## 5. Listing entry and pathway selection

### Entry point

The homepage **List Your Property** call to action leads to a dedicated
listing entry route: `/list-property`.

If the visitor is not authenticated: 1. Redirect to registration or
login. 2. Preserve the intended destination. 3. After successful
authentication, return the user to `/list-property`.

### Pathway selection screen

Suggested heading: **How would you like to list?**

  -----------------------------------------------------------------------
  Option                  Intended user           Next action
  ----------------------- ----------------------- -----------------------
  I'm the property owner  Person listing their    Owner onboarding /
                          own property            identity and ownership
                                                  workflow

  I'm an independent      Agent working           Create or complete
  agent                   independently           agent profile

  I'm listing through my  Agency owner or         Select or create agency
  agency                  authorized agency       context and check
                          representative          permissions

  I work with an existing Agent affiliated with   Find agency and request
  agency                  an agency               membership if not
                                                  already active
  -----------------------------------------------------------------------

Options should be conditional where the account already has a relevant
profile or membership. An existing agency owner should be able to select
their agency without creating another one. Do not force a user to create
an agent or agency profile if simply listing their own property.

## 6. Pathway-specific journeys

### 6.1 Property owner

1.  User selects **I'm the property owner**.
2.  Platform checks identity-verification status.
3.  If identity verification is required and incomplete, direct the user
    to identity verification.
4.  User starts the property/listing wizard.
5.  User enters property details and identifies themselves as actual
    owner.
6.  User submits required ownership evidence.
7.  User enters commercial listing details.
8.  User reviews and submits.
9.  Backend validates ownership-verification and moderation
    requirements.
10. Listing is published only after required checks pass.

The owner does not need an `AgentProfile` or `Agency` record.

### 6.2 Independent agent

1.  User selects **I'm an independent agent**.
2.  Platform checks for an existing `AgentProfile`; create one if
    absent.
3.  Platform checks identity-verification status.
4.  User starts the property/listing wizard.
5.  User enters property details.
6.  User identifies the actual property owner.
7.  User submits evidence of authority to represent or advertise the
    property.
8.  User enters listing details and submits.
9.  Backend validates agent eligibility and representation
    authorization.
10. Listing proceeds through required review and publication.

An agent's identity document is not proof that the agent owns or is
authorized to advertise the property.

### 6.3 Agency owner / agency account

1.  User selects the agency pathway.
2.  Platform checks whether the user already owns an agency profile.
3.  If no agency exists, user enters agency details.
4.  User submits business-verification information and documents.
5.  Agency verification proceeds through the existing
    business-verification workflow with `businessType = AGENCY`.
6.  User can complete permitted profile setup while verification is
    pending.
7.  Agency owner starts the property/listing wizard.
8.  User enters property details and identifies the actual property
    owner.
9.  User supplies required ownership or representation evidence.
10. User enters listing details and submits.
11. Backend validates agency status, publishing permission and property
    authorization.
12. Listing proceeds through moderation and publication.

An agency profile may exist before verification is complete, but it must
not be presented publicly as verified until business verification is
approved.

### 6.4 Agent affiliated with an existing agency

1.  User selects **I work with an existing agency**.
2.  User searches for the agency.
3.  User opens the agency profile and requests membership.
4.  Agency owner or authorized manager reviews the request.
5.  Membership becomes `ACTIVE`, or remains pending / is rejected.
6.  Once active, the agent can select that agency as the listing
    context.
7.  Agent enters property details and identifies the actual owner.
8.  Agent supplies required representation evidence.
9.  Agent enters listing details and submits.
10. Backend validates active membership and permission to publish for
    that agency.
11. Listing proceeds through moderation and publication.

An agent may have active memberships in multiple agencies and may also
publish independently.

## 7. Property and listing creation: one wizard, two records

The frontend should present one continuous guided experience. The
backend should preserve the distinction between `Property` and
`Listing`.

### Suggested wizard steps

  -----------------------------------------------------------------------
  Step                    Screen / content        Data primarily captured
  ----------------------- ----------------------- -----------------------
  1                       Property basics         Title, category,
                                                  property type,
                                                  description

  2                       Property details        Bedrooms, bathrooms,
                                                  toilets, parking, area,
                                                  year built, furnishing,
                                                  amenities

  3                       Location and media      Region, district, area,
                                                  landmark, coordinates,
                                                  photos and videos

  4                       Ownership and           Actual owner,
                          representation          submitting user,
                                                  agent/agency context,
                                                  authorization evidence

  5                       Listing offer           Sale/rent/short
                                                  stay/lease, price,
                                                  currency, rent period,
                                                  negotiability,
                                                  availability

  6                       Review and submit       Summary, declarations,
                                                  outstanding
                                                  requirements and
                                                  submission
  -----------------------------------------------------------------------

The steps may be rearranged in final UX after verification and
authorization rules are specified. Property facts and commercial offer
details must remain separate in the data model.

### Conceptual backend sequence

``` mermaid
sequenceDiagram
    actor User
    participant FE as Frontend wizard
    participant API as Listing / Property API
    participant DB as PostgreSQL
    participant V as Verification services
    participant M as Moderation

    User->>FE: Enter property details
    FE->>API: Save property draft
    API->>DB: Create or update Property
    DB-->>API: Return propertyId
    API-->>FE: Property draft saved
    User->>FE: Enter owner / representation details
    FE->>API: Submit authorization evidence
    API->>V: Create or update required verification
    V-->>API: Verification status
    User->>FE: Enter commercial listing details
    FE->>API: Save listing draft with propertyId
    API->>DB: Create or update Listing
    DB-->>API: Return listingId
    API-->>FE: Listing draft saved
    User->>FE: Review and submit
    FE->>API: Submit listing
    API->>API: Validate actor, ownership, representation and agency permissions
    API->>V: Check applicable verification requirements
    V-->>API: Verification result / pending state
    API->>M: Queue eligible listing for moderation
    M-->>API: Approval or rejection
    API->>DB: Update listing status
    API-->>FE: Return submission status
    FE-->>User: Show status and next required action
```

### Persistence and draft behavior

-   Save the property draft before or as part of saving the listing
    draft.
-   Use the returned `propertyId` when creating the listing.
-   Persist wizard progress so the user can resume later.
-   Avoid duplicate property records when a user resumes an existing
    draft.
-   Use server-side validation for every step; frontend validation is
    not a substitute.
-   Use a transaction or carefully designed service workflow where
    multiple database writes must succeed together.
-   Do not mark a listing publicly active merely because the user
    completed the wizard.

## 8. Property ownership and representation authorization

This is a required domain concern, not an optional UI field.

Example: a homeowner owns a property in East Legon and an independent
agent is authorized to advertise it.

  Responsibility                 Person / record
  ------------------------------ -------------------------------
  Actual owner                   Homeowner's user account
  Person entering the property   Agent's user account
  Property record owner          Homeowner
  Listing representative         Agent
  Agency attribution             None for an independent agent

For an agency-affiliated agent, the listing may additionally reference
the agency, provided the agent has an active membership and publishing
permission.

The backend needs an explicit representation/authorization record or
workflow that can establish: - Which property is being represented. -
Who the actual owner is. - Which user or agency is authorized to
represent it. - What evidence or authorization was supplied. - Review
status and reviewer, where applicable. - Validity, revocation or expiry
where required.

Do not treat `OwnershipVerification` as automatically equivalent to
agent authorization. The existing ownership-verification and
business-verification models serve different purposes.

## 9. Verification model and when it is needed

  -----------------------------------------------------------------------
  Verification            Applies to              Purpose
  ----------------------- ----------------------- -----------------------
  Identity verification   Individual owner /      Establish the person's
                          agent and relevant      identity
                          agency representative   

  Business verification   Agency                  Establish business
                                                  registration and
                                                  legitimacy

  Ownership verification  Actual property owner / Establish evidence of
                          property                ownership

  Representation          Agent or agency acting  Establish permission to
  authorization           for an owner            advertise or manage the
                                                  property
  -----------------------------------------------------------------------

Reuse existing `userVerification`, `OwnershipVerification`,
`BusinessVerification`, `VerificationDocument` and
`VerificationAuditLog` services and records where their purposes match.
Representation authorization is a separate requirement to design; do not
assume the existing ownership record covers it.

### Frontend status states

Every verification-dependent screen should communicate: - Not started. -
Draft / incomplete. - Pending review. - Verified / approved. - Rejected,
with reason and next action. - Expired or revoked, if supported by the
eventual policy.

The frontend must not infer approval from document upload success.
Uploading a document and having it approved are different events.

## 10. Listing lifecycle and user feedback

The frontend should distinguish a saved draft from a submitted listing
and a published listing.

Proposed user-facing progression: 1. **Draft** --- user is still
preparing the property or listing. 2. **Awaiting verification** ---
required identity, business, ownership or representation checks are
pending. 3. **Pending review** --- eligible submission is awaiting
moderation. 4. **Published** --- approved and publicly visible. 5.
**Action required / rejected** --- user must correct information or
provide additional evidence.

These are UX concepts, not a replacement for the existing
`ListingStatus` enum. Map backend lifecycle states to understandable UI
labels after service rules are finalized.

The dashboard should show the next required action and avoid displaying
a generic error when a listing is simply awaiting review.

## 11. Proposed frontend screen and route inventory

Routes are proposals, not confirmed existing routes.

  -----------------------------------------------------------------------------------------
  Screen                  Proposed route                            Purpose
  ----------------------- ----------------------------------------- -----------------------
  Registration            `/register`                               Create a normal account

  Login                   `/login`                                  Authenticate

  Listing entry           `/list-property`                          Explain process and
                                                                    select listing capacity

  Owner onboarding        `/list-property/owner`                    Owner-specific guidance
                                                                    and checks

  Agent onboarding        `/list-property/agent`                    Create or complete
                                                                    agent profile

  Agency onboarding       `/list-property/agency`                   Create agency profile

  Agency search           `/agencies` or `/agencies/search`         Find an agency

  Join agency             `/agencies/:slug/join`                    Request membership

  Identity verification   `/verification/identity`                  Submit identity
                                                                    information and
                                                                    documents

  Business verification   `/verification/business`                  Submit agency
                                                                    registration details
                                                                    and documents

  Property wizard         `/properties/new`                         Create property
                                                                    information

  Property edit           `/properties/:propertyId/edit`            Resume or update
                                                                    property draft

  Ownership /             `/properties/:propertyId/authorization`   Submit ownership or
  authorization                                                     representation evidence

  Listing wizard          `/listings/new`                           Create commercial
                                                                    listing details

  Listing edit            `/listings/:listingId/edit`               Resume or update
                                                                    listing draft

  Submission status       `/listings/:listingId/status`             Show verification,
                                                                    moderation and next
                                                                    actions

  My properties           `/dashboard/properties`                   Manage property records

  My listings             `/dashboard/listings`                     Manage listing offers

  Agent dashboard         `/dashboard/agent`                        Manage agent profile
                                                                    and work

  Agency dashboard        `/dashboard/agency`                       Manage agency,
                                                                    memberships and
                                                                    listings
  -----------------------------------------------------------------------------------------

Use route guards for authentication and authorization, but always
revalidate permissions on the backend.

## 12. Frontend navigation map

``` mermaid
flowchart TD
    HOME[Homepage: List Your Property] --> AUTH{Authenticated?}
    AUTH -- No --> LOGIN[Login / Register]
    LOGIN --> ENTRY[Listing entry]
    AUTH -- Yes --> ENTRY
    ENTRY --> CHOICE{Listing capacity}
    CHOICE --> OWNER[Owner pathway]
    CHOICE --> INDEPENDENT[Independent agent pathway]
    CHOICE --> AGENCY[Agency pathway]
    CHOICE --> MEMBER[Existing agency agent pathway]
    OWNER --> IDENTITY[Identity verification if required]
    INDEPENDENT --> AGENTPROFILE[Agent profile]
    AGENTPROFILE --> IDENTITY
    AGENCY --> AGENCYPROFILE[Agency profile]
    AGENCYPROFILE --> BUSINESS[Business verification]
    MEMBER --> SEARCH[Search agency]
    SEARCH --> REQUEST[Membership request]
    REQUEST --> MEMBERSTATUS[Membership status]
    MEMBERSTATUS --> WIZARD[Listing wizard when authorized]
    IDENTITY --> WIZARD
    BUSINESS --> WIZARD
    WIZARD --> PROPERTY[Property information]
    PROPERTY --> AUTHZ[Ownership / representation]
    AUTHZ --> OFFER[Listing offer]
    OFFER --> REVIEW[Review and submit]
    REVIEW --> STATUS[Submission status]
    STATUS --> DASH[Relevant dashboard]
```

## 13. Dashboard requirements

### Owner dashboard

-   My properties.
-   My listings.
-   Property ownership-verification status.
-   Listing review status.
-   Inquiries associated with owned listings.
-   Resume draft.

### Agent dashboard

-   Agent profile.
-   Independent listings.
-   Agency memberships.
-   Membership requests and status.
-   Listings represented for each agency.
-   Inquiries and listing status.
-   Resume draft.

### Agency dashboard

-   Agency profile and public visibility status.
-   Business-verification status.
-   Agency members.
-   Membership requests.
-   Agency listings.
-   Listing performance and inquiries.
-   Resume draft.

The same user may have access to more than one dashboard capability.
Dashboard navigation should be based on actual records and permissions,
not solely on one mutually exclusive role value.

## 14. Backend module responsibilities

  -----------------------------------------------------------------------
  Module                              Responsibility
  ----------------------------------- -----------------------------------
  Auth                                Registration, login, sessions and
                                      authenticated identity

  Users                               Account details and account status

  Agents                              Agent profile and independent-agent
                                      capabilities

  Agencies                            Agency profile and ownership

  Agency memberships                  Requests, approval and membership
                                      status

  Properties                          Physical property records, owner
                                      relationship and drafts

  Listings                            Commercial offers, lifecycle and
                                      attribution

  Media                               Property media and supported agency
                                      / agent image asset workflows

  Verification                        Identity, ownership and business
                                      verification

  Representation authorization        Owner-to-agent / agency
                                      authorization and revocation

  Inquiries                           Buyer / tenant inquiries and
                                      routing

  Reports                             Listing reports and moderation
                                      evidence

  Admin / moderation                  Review, approval, rejection,
                                      suspension and audit trail
  -----------------------------------------------------------------------

This is a logical responsibility map. It does not imply every row must
become a separate deployable service. The existing modular-monolith
architecture remains appropriate.

## 15. Security and integrity requirements

1.  Never trust a frontend-supplied `ownerId`, `agencyId` or `agentId`
    without checking the authenticated actor's authority.
2.  The property owner must remain distinct from the user submitting the
    property.
3.  An agent must have a valid agent profile before acting as an agent.
4.  An agency must be active and eligible for the requested operation.
5.  An agency-affiliated agent must have an active membership in the
    selected agency.
6.  Membership in one agency must not imply membership in another.
7.  A user must not assign themselves to an agency without its approval.
8.  An agent's identity verification must not be treated as proof of
    property ownership.
9.  An agency's business verification must not be treated as proof of
    ownership of every property it lists.
10. Representation authorization must be checked for the property and
    representative concerned.
11. Verification document upload must not automatically mark
    verification as approved.
12. Drafts and pending submissions must not be exposed as public active
    listings.
13. Listing publication must be controlled by backend lifecycle rules.
14. Preserve verification, moderation and authorization history when
    profiles or memberships are suspended or removed.
15. Use transactions and idempotent operations where retries could
    otherwise create duplicate properties, listings or membership
    requests.

## 16. Open decisions before implementation

The high-level journey is agreed, but these details still require
explicit product/backend decisions:

-   What evidence is accepted as authorization for an agent or agency to
    advertise a property?
-   Must the actual owner have a Giggler Homes account to authorize a
    representative?
-   If the owner does not have an account, how is authorization
    collected and verified?
-   Can one property have multiple active representatives at the same
    time?
-   Can a property have multiple active listings with different listing
    types or representatives?
-   Who can revoke representation authorization, and what happens to
    existing listings afterward?
-   Which agency membership roles can create, edit, submit and withdraw
    listings?
-   Does every agency listing require business verification approval
    before submission, or only before publication?
-   What is the exact publication policy for pending ownership or
    representation checks?
-   How should a property draft be handled if the owner or
    representative changes?

Resolve these questions before implementing the representation model and
listing permissions. Do not silently assume answers in the frontend.

## 17. Recommended implementation order

1.  Review the existing Prisma schema and service behavior.
2.  Finalize Agency, AgentProfile and AgencyMember schema changes.
3.  Design property representation and authorization records.
4.  Finalize ownership, agent, agency and membership permission rules.
5.  Update Property and Listing relationships without changing existing
    property ownership semantics.
6.  Review verification and document workflows for reuse.
7.  Implement backend modules and tests.
8.  Define and document API request/response contracts.
9.  Design listing entry, onboarding and wizard screens in Figma.
10. Implement frontend routes, forms, draft handling and dashboards.
11. Integrate the frontend with verified API contracts.
12. Test complete journeys for owner, independent agent, agency owner
    and agency-affiliated agent.

## 18. Final product principle

**Giggler Homes should allow different kinds of property professionals
to use one consistent property-and-listing system without confusing who
owns a property, who represents it and who is offering it to the
market.**

The frontend should feel like one guided process. The backend should
preserve separate, auditable records for users, properties, listings,
agencies, agents, memberships, verification and representation
authorization.
