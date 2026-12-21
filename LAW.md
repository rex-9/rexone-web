# 🏛️ The Foundation Creed & Supreme Constitutional Primacy

### _"Clarity before cleverness. Precision before haste. Simplicity without weakness. Strength without spectacle."_

---

### 📜 Supreme Constitutional Primacy

Non-negotiable architectural laws and engineering standards for all human engineers and autonomous AI agents across the entire **RexOne Ecosystem** (`rex-9`): **RexOne Core** (`rexone-core`), **RexOne Web** (`rexone-web`), and **RexOne Mobile** (`rexone_mobile`).

### ⚖️ The Law Takes Absolute First Priority Over The Code:

- **`LAW.md` represents the non-negotiable constitutional framework of this ecosystem.**
- **NEVER modify, bend, or "fix" `LAW.md` to accommodate non-compliant code.**
- **If existing code violates or deviates from `LAW.md`, THE CODE IS WRONG - FIX THE CODE.**
- **`LAW.md` may ONLY be adjusted when the project creator (Rex) explicitly decrees a constitutional law change.**

This application is built upon the **RexOne Ecosystem** (`rex-9`). These are immutable **RexOne Laws and Protocols** to be strictly observed and enforced without any exception across all human engineers and autonomous AI agents. Developers building on top of this foundation are warmly encouraged to preserve ecosystem credit to support the project.

---

> _"If you don't follow These LAWS, u're gay... even if u're an AI"_
>
> - _RexOne's First Law_

---

## ⚡ Interactive Quick Jump Navigation

- [🏛️ The Foundation Creed \& Supreme Constitutional Primacy](#️-the-foundation-creed--supreme-constitutional-primacy)
  - [_"Clarity before cleverness. Precision before haste. Simplicity without weakness. Strength without spectacle."_](#clarity-before-cleverness-precision-before-haste-simplicity-without-weakness-strength-without-spectacle)
  - [📜 Supreme Constitutional Primacy](#-supreme-constitutional-primacy)
  - [⚖️ The Law Takes Absolute First Priority Over The Code:](#️-the-law-takes-absolute-first-priority-over-the-code)
  - [⚡ Interactive Quick Jump Navigation](#-interactive-quick-jump-navigation)
- [🌐 Universal Constitutional Principles (Ecosystem-Wide)](#-universal-constitutional-principles-ecosystem-wide)
  - [U1. Supreme Primacy of Constitutional Law](#u1-supreme-primacy-of-constitutional-law)
  - [U2. Constants, Enums \& Zero Loose Literals](#u2-constants-enums--zero-loose-literals)
  - [U3. Distributed Centralized Media Assets (`storage_key`)](#u3-distributed-centralized-media-assets-storage_key)
  - [U4. Three Concurrent Platform Sessions (`web`, `android`, `ios`)](#u4-three-concurrent-platform-sessions-web-android-ios)
  - [U5. Universal Lifecycle Hierarchy \& Recycle Bin](#u5-universal-lifecycle-hierarchy--recycle-bin)
  - [U6. Mandatory Confirm Dialog for Destructive Actions](#u6-mandatory-confirm-dialog-for-destructive-actions)
  - [U7. Server-Business Logic Authority vs. Zero Logic Duplication](#u7-server-business-logic-authority-vs-zero-logic-duplication)
  - [U8. Universal Pagy Offset Pagination \& Zero "All" Flags](#u8-universal-pagy-offset-pagination--zero-all-flags)
  - [U9. Strong Parameters \& Parameter Integrity](#u9-strong-parameters--parameter-integrity)
  - [U10. Strict UTC Transport \& Client Local Timezone Presentation](#u10-strict-utc-transport--client-local-timezone-presentation)
  - [U11. Omnipresent Documentation Synchronization](#u11-omnipresent-documentation-synchronization)
  - [U12. Zero Loose Code \& Clean Parameter Contracts](#u12-zero-loose-code--clean-parameter-contracts)
  - [U13. Human-Readable Code, Plain English \& Zero Alien Syntax](#u13-human-readable-code-plain-english--zero-alien-syntax)
  - [U14. Zero-JSON LLM Pipeline Law: LLM Never Eats JSON, LLM Never Spits JSON](#u14-zero-json-llm-pipeline-law-llm-never-eats-json-llm-never-spits-json)
  - [U15. Deterministic Metadata Transparency & Anti-Gambling Law](#u15-deterministic-metadata-transparency--anti-gambling-law)
  - [U16. Universal Design System Synchronization & Tri-Repo Parity Law](#u16-universal-design-system-synchronization--tri-repo-parity-law)
- [⚙️ Part I: RexOne Core Architectural Laws (Backend / Rails API)](#️-part-i-rexone-core-architectural-laws-backend--rails-api)
  - [C1. Strict 3-Tier MCS Architecture (Model, Controller, Service)](#c1-strict-3-tier-mcs-architecture-model-controller-service)
  - [C2. Standardized JSON:API Envelope](#c2-standardized-jsonapi-envelope)
  - [C3. Authentication Boundary (`Auth::*` vs `V1::*`) \& CRUD Action Naming](#c3-authentication-boundary-auth-vs-v1--crud-action-naming)
  - [C4. Three-Tier Administrative Hierarchy \& IAM Governance](#c4-three-tier-administrative-hierarchy--iam-governance)
  - [C5. Provider Isolation \& Generic Service Client Gateways](#c5-provider-isolation--generic-service-client-gateways)
  - [C6. Models, Database Constraints \& Soft Deletion (`discard` / `undiscard`)](#c6-models-database-constraints--soft-deletion-discard--undiscard)
  - [C7. Background Jobs (Solid Queue) \& Dedicated Queues](#c7-background-jobs-solid-queue--dedicated-queues)
  - [C8. Localization \& Message Catalogs (`MessageService::*`)](#c8-localization--message-catalogs-messageservice)
  - [C9. 100% Passing RSpec \& OpenAPI / Swagger Synchronization](#c9-100-passing-rspec--openapi--swagger-synchronization)
  - [C10. Rails Internal Dashboards vs. Client Admin Portal Boundary](#c10-rails-internal-dashboards-vs-client-admin-portal-boundary)
- [💻 Part II: RexOne Web Architectural Laws (Frontend / React 19)](#-part-ii-rexone-web-architectural-laws-frontend--react-19)
  - [W1. Design System \& Component Law (`src/design/`)](#w1-design-system--component-law-srcdesign)
  - [W2. Automated Theming \& Pure Tailwind v4 Continuous Spacing](#w2-automated-theming--pure-tailwind-v4-continuous-spacing)
  - [W3. Centralized Asset Registry \& Icons (`src/assets/index.ts`)](#w3-centralized-asset-registry--icons-srcassetsindexts)
  - [W4. State Management \& Lifecycle Law (Jotai Atoms \& Zero Direct Storage)](#w4-state-management--lifecycle-law-jotai-atoms--zero-direct-storage)
  - [W5. Universal `LoadingContext` Authority (`useLoading()`)](#w5-universal-loadingcontext-authority-useloading)
  - [W6. 4-Tier MVCS Layering \& Client-Business Logic Bifurcation](#w6-4-tier-mvcs-layering--client-business-logic-bifurcation)
  - [W7. Client Admin Portal Completeness \& Granular CUD UI / Route Gating](#w7-client-admin-portal-completeness--granular-cud-ui--route-gating)
  - [W8. Centralized API Response Parsing (`ApiService`)](#w8-centralized-api-response-parsing-apiservice)
  - [W9. End-to-End (E2E) Testing Law (Playwright Page Object Models)](#w9-end-to-end-e2e-testing-law-playwright-page-object-models)
  - [W10. Module Boundary Law (`src/modules/<feature>/`)](#w10-module-boundary-law-srcmodulesfeature)
  - [W11. In-Place CRUD State Mutation & Zero Full-List Reloads](#w11-in-place-crud-state-mutation--zero-full-list-reloads)
  - [W12. Refresh-Resilient Page & Popup State Continuity](#w12-refresh-resilient-page--popup-state-continuity)
- [📱 Part III: RexOne Mobile Architectural Laws (Mobile / Flutter)](#-part-iii-rexone-mobile-architectural-laws-mobile--flutter)
  - [M1. Design System \& Layout Doctrine (`lib/design/`)](#m1-design-system--layout-doctrine-libdesign)
  - [M2. Theme-Aware Styling \& Context Extensions (`context.colors.*`)](#m2-theme-aware-styling--context-extensions-contextcolors)
  - [M3. Architecture \& Strict GetX Ecosystem Adherence](#m3-architecture--strict-getx-ecosystem-adherence)
  - [M4. 4-Tier MVCS Separation of Concerns (`GetView`, `GetxController`, `GetxService`)](#m4-4-tier-mvcs-separation-of-concerns-getview-getxcontroller-getxservice)
  - [M5. Cross-Platform Storage Keys Parity (`StorageKeys.*`)](#m5-cross-platform-storage-keys-parity-storagekeys)
  - [M6. Mandatory `AppDialog.confirm` Usage \& Native Adaptability](#m6-mandatory-appdialogconfirm-usage--native-adaptability)
  - [M7. Real-Time ActionCable Resilience \& Offline Recovery](#m7-real-time-actioncable-resilience--offline-recovery)
  - [M8. Testing Law (Unit, Widget \& Integration Tests)](#m8-testing-law-unit-widget--integration-tests)
  - [M9. Module Boundary Law (`lib/modules/<feature>/`)](#m9-module-boundary-law-libmodulesfeature)
  - [M10. In-Place CRUD State Mutation & Zero Full-List Reloads](#m10-in-place-crud-state-mutation--zero-full-list-reloads)
  - [M11. Pull-to-Refresh & Reload State Continuity](#m11-pull-to-refresh--reload-state-continuity)
- [🛡️ Quick-Reference Compliance Matrix \& Enforcement Protocol](#️-quick-reference-compliance-matrix--enforcement-protocol)

---

# 🌐 Universal Constitutional Principles (Ecosystem-Wide)

The following foundational principles apply universally across all three repositories (`rexone-core`, `rexone-web`, and `rexone_mobile`).

### U1. Supreme Primacy of Constitutional Law

- `LAW.md` takes **ABSOLUTE FIRST PRIORITY** over existing code, implementation conveniences, or external assumptions.
- **NEVER modify, bend, or "fix" `LAW.md` to accommodate non-compliant code.** If existing code violates or deviates from `LAW.md`, **THE CODE IS WRONG - FIX THE CODE.**
- `LAW.md` may ONLY be adjusted when the project creator (Rex) explicitly decrees a constitutional law change.

### U2. Constants, Enums & Zero Loose Literals

- Every status string, provider, platform, role, channel, audience type, asset type/format, action name, route, storage key, and notification type MUST be a centralized frozen constant or enum.
- Never use raw strings (e.g. `"active"`, `"canceled"`, `"web"`, `"android"`, `"ios"`, `"user"`, `"google"`, `"storage_key"`) across controllers, models, views, services, jobs, serializers, or mailers.

### U3. Distributed Centralized Media Assets (`storage_key`)

- **Zero URL Columns on Domain Tables**: NEVER add `avatar_url`, `image_url`, `video_url`, or specific media URL columns into domain resource tables (`users`, `payment_products`, `chat_rooms`, etc.).
- **Universal Storage Identifier**: The universal storage identifier across all database columns, models, controllers, serializers, and storage services is `storage_key`.
- Provider-specific keys (such as `public_id` in Cloudinary or S3 bucket keys) are strictly isolated inside internal provider classes and MUST NEVER leak into controllers, models, migrations, or client APIs.
- ALL media is managed through the distributed centralized `assets` table via polymorphic linking (`assetable_type` and `assetable_id`).

### U4. Three Concurrent Platform Sessions (`web`, `android`, `ios`)

- The ecosystem defines THREE isolated platform sessions: `web`, `android`, and `ios`.
- A single user account can hold up to **3 active sessions concurrently** (one on Web, one on Android, and one on iOS).
- Logging in or replacing a session on Android will NOT revoke or invalidate an active session on iOS or Web, and vice versa. Each platform maintains its own isolated session key.

### U5. Universal Lifecycle Hierarchy & Recycle Bin

- **Lifecycle Hierarchy & Terminology**:
  1. **`discard` (Soft Delete)**: Stamps `discarded_at`. Invoked strictly from the Active resource view to move records to the Recycle Bin.
  2. **`undiscard` (Restore)**: Clears `discarded_at` back to `nil`. In code, all method names, controller actions, routes, and services MUST strictly use `undiscard` (`ADMIN_ACTIONS.UNDISCARD`, `undiscard_user`). "Restore" exists solely as the user-facing translated UI label.
  3. **`destroy` (Hard Delete)**: Permanently purges records from the database. Strictly confined to the Recycle Bin for destroyable resources (e.g. chat messages, chat rooms).
- **Non-Destroyable Resources**: Users, Products, Roles, and Permissions are strictly soft-deleted (`discard`) and restored (`undiscard`). They must NEVER be permanently destroyed.
- **Zero Ambiguous "Delete" Terminology**: "Delete" (e.g. `handleDelete`, `isDeleting`, raw "delete") is strictly forbidden. Use `discardTarget` / `handleDiscard` for active views, and `destroyTarget` / `handleDestroy` for Recycle Bin purges.
- **Mandatory Recycle Bin Interface**: Whenever `discard` is supported on a resource, that page/screen MUST provide an accessible Recycle Bin interface (e.g. Active vs. Recycle Bin tabs). Active views MUST NEVER expose `destroy`.

### U6. Mandatory Confirm Dialog for Destructive Actions

- ALL destructive, irreversible, or state-mutating actions (`discard`, `destroy`, `revoke`, `signout`, `reset`, `clear`) MUST be gated behind an explicit confirmation dialog before invoking Controller or Service methods.
- Raw browser popups (`window.confirm()`, `window.alert()`) are strictly forbidden. Frontend and mobile MUST use design system dialogs (`ConfirmDialog` on Web, `AppDialog.confirm` on Mobile).

### U7. Server-Business Logic Authority vs. Zero Logic Duplication

- **Server-Business Logic as Single Source of Truth**: ALL primary application business logic (or **server-business logic**) - including data validations, authorization rules, access grants, pricing calculations, lifecycle state machines, rate limiting, transaction integrity, solid queues, and third-party orchestration - lives **exclusively in `rexone-core`**.
- **Zero Server-Business Logic Duplication in Clients**: Client applications (`rexone-web`, `rexone_mobile`) MUST NEVER replicate, re-calculate, or duplicate server-business logic. Client applications handle strictly **client-business logic** (frontend state management, device orchestration, form input mapping, and UI presentation).

### U8. Universal Pagy Offset Pagination & Zero "All" Flags

- **Universal Pagy Protocol**: ALL collection and list endpoints MUST use `Pagy` offset pagination (`pagy, records = pagy(collection)` via `PagyHelper`) and return a standardized envelope (`data` array + `meta.pagination`).
- **Default Full Collection (Zero Query Params)**: When a client requests a collection without `page` or `limit` parameters, the backend automatically returns ALL records in a single page wrapped in standard `pagy` metadata (`current_page: 1`, `total_pages: 1`, `total_count: N`, `limit: total_count`).
- **Prohibition of "all" Flags & Branching**: Controllers MUST NEVER implement custom `if params[:limit] == "all"` branching or return unpaginated serializers without `pagy`. Clients NEVER pass `limit: "all"` or arbitrary string flags; omitting `page` and `limit` fetches the full collection cleanly and uniformly through `pagy`.
- **Zero Unpaginated Collections**: Never return unbounded database arrays or raw unpaginated collections.

### U9. Strong Parameters & Parameter Integrity

- **Universal Parameter Permit Protocol**: Backend controllers MUST strictly permit all incoming parameters via Rails Strong Parameters (`params.permit(...)`). Direct access to raw parameters (e.g. `params[:id]`, `params[:status]`) is strictly forbidden.
- **Prohibition of Fallback Parameter Chains**: Fallback chains guessing across parameter keys (e.g. `params[:type] || params[:category]`, `params[:room_id] || params[:id]`) are strictly forbidden. Parameter contracts must be unambiguous and deterministic.
- **Client Contract Synchronization**: Frontend and mobile clients MUST send exact, strongly typed parameter keys matching the backend's explicitly permitted parameter definitions.

### U10. Strict UTC Transport & Client Local Timezone Presentation

- **Backend operates strictly in UTC**: Database stores timestamps in UTC. The API receives timestamp filters (`start_date`, `end_date`) exclusively as UTC ISO 8601 strings. API outputs all timestamps in UTC. The backend NEVER accepts client timezones (`time_zone` params or headers) and NEVER performs per-client timezone shifting.
- **Clients are solely responsible for local presentation**: Web and mobile convert user local time ranges into UTC ISO 8601 strings before sending them to the API, and convert incoming UTC timestamps into the local browser or mobile device timezone for presentation.

### U11. Omnipresent Documentation Synchronization

- Documentation is NOT an afterthought; documentation files MUST be updated synchronously in the exact same turn as code changes:
  - **`docs/SCHEMA.md`**: MUST be updated synchronously EVERY TIME the database schema or `ApplicationRecord` models are created, migrated, altered, or updated (strictly core business tables; never background telemetry).
  - **`README.md`**: MUST be updated synchronously whenever features, routes, endpoints, background queues/jobs, CLI scripts, or configuration parameters are added, modified, or retired.
  - **`ECOSYSTEM.md`**: MUST be updated synchronously whenever changes affect cross-platform contracts, WebSocket event catalogs, shared data structures, or communication protocols between Core, Web, and Mobile.

### U12. Zero Loose Code & Clean Parameter Contracts

- **Strict, Deterministic Parameter Contracts**: Method signatures, service gateways, controller actions, and API payloads MUST define unambiguous, strongly typed, deterministic parameter contracts.
- **Prohibition of Loose Parameter & Alias Shims**: NEVER define loose optional parameters, fallback aliases, or duplicate synonym keys in method signatures, controllers, or payload dictionaries (e.g. `user_name: nil, name: nil`, `{"user_name" => x, "name" => x}`). A concept or variable MUST have one and only one canonical name across the entire ecosystem.
- **Direct Domain Entity Passing**: When an object or entity (`user`, `product`, `subscription`, `asset`) is already available in memory, pass the domain entity directly as a cohesive argument (e.g. `Center.welcome(user)` instead of `Center.welcome(user_id: user.id, name: user.name)`). Never force callers to manually unpack primitive attributes, and never re-query database records when the entity is already loaded.
- **Zero Dead Code, Zombie Branches & Obsolete Compatibility**: "No legacy, no backward compatibility, complete wipe out and replacement." Never retain commented-out code, unused parameters, dead fallback branches, or deprecated shims. Fix callers and tests cleanly at the root.

### U13. Human-Readable Code, Plain English & Zero Alien Syntax

- **Readability & Reviewability as Primary Virtues**: Code is written for human engineers to read, review, audit, and reason about without cognitive strain. Clarity and straightforwardness ALWAYS triumph over cleverness or density.
- **Compact, Plain English Naming**: Variable, parameter, method, class, and constant names MUST use compact, natural, straightforward English words that directly convey their business intent (e.g. `user_name`, `user_email`, `due_date`, `is_active`, `time_str`). Cryptic abbreviations, single-letter identifiers (outside standard loop indices), obscure acronyms, and redundant prefixes/suffixes are strictly forbidden.
- **Zero Alien Syntax & Esoteric Language Tricks**: Avoid overly convoluted one-liners, deeply nested ternaries, bizarre regex gymnastics, dense monkey-patching, or magical metaprogramming where simple, idiomatic control flow (`if`/`else`, early returns, guard clauses) makes the code immediately understandable.
- **Self-Documenting Code Structure**: If a piece of code cannot be easily read, understood, and reviewed by another engineer in seconds, refactor it into clean, idiomatic, simple English.

### U14. Zero-JSON LLM Pipeline Law: LLM Never Eats JSON, LLM Never Spits JSON

- **Supreme Principle**: Large Language Models (LLMs) operate with maximum token efficiency, lowest latency, and zero syntax hallucination when dealing with structured data in Token-Oriented Object Notation (TOON). Raw JSON is an anti-pattern for LLM prompt context and generation. The pipeline enforces a strict bidirectional barrier: **LLMs never eat JSON; LLMs never spit JSON**.
- **Inbound to LLM (Never Eat JSON)**: Under no circumstances may raw JSON syntax (fenced blocks, bare objects, arrays, embedded JSON strings) ever be passed to an LLM provider. Any prompt, chat message, conversation history, system prompt, or template variable containing structured data MUST be automatically serialized or converted into TOON format via `Ai::ToonService.json_to_toon` before dispatch.
- **Outbound from LLM (Never Spit JSON)**: Models MUST be instructed to output structured records, key-value mappings, and tabular datasets strictly in TOON format inside ` ```toon ` blocks. Models are forbidden from generating raw JSON.
- **Server Reception & Client Transparency**: Upon receiving model completions, the server transparently converts all TOON structures back into clean, standard formatted JSON via `Ai::ToonService.toon_to_json` before database persistence, Action Cable WebSocket broadcasting, and REST responses. External clients (Web, Mobile, REST APIs) deal exclusively in standard JSON. The LLM operates exclusively in TOON. Zero JSON leaks inward; zero TOON leaks outward.
- **Unified Pipeline, Zero Dead Code (Law U12)**: Prompt processing, user messages, and system instructions MUST use the exact same unified `Ai::ToonService.json_to_toon` and `Ai::ToonService.toon_to_json` pipeline. No redundant converters, duplicate aliases, dead stubs, or parallel conversion shims are permitted.

### U15. Deterministic Metadata Transparency & Anti-Gambling Law

- **Supreme Anti-Gambling Mandate**: Database metadata columns (`jsonb`) must NEVER be treated as a dumping ground, wild-west garbage bin, or speculative gambling slot machine. The era of loose dictionaries, arbitrary untyped payloads, and hidden guessed keys is permanently abolished. Metadata is a deterministic, strongly typed, and transparent extension of the domain schema.
- **ApplicationMetadata Governance**: Every model carrying a `jsonb` metadata attribute MUST be governed by a dedicated, strongly typed `ApplicationMetadata` sub-model (e.g. `Payment::Coupon::Metadata`, `Ai::Run::Metadata`, `Asset::GenericMetadata`, `Chat::Room::Metadata`, `Feedback::Metadata`) configured via `has_metadata`.
- **Strict Attribute Whitelisting & Rogue Key Rejection**:
  - All valid metadata keys MUST be explicitly declared as typed ActiveModel attributes (`attribute :status, :string`).
  - Metadata initializers and validations MUST reject undeclared, rogue, or alien keys with deterministic validation errors (`validate_<noun>_structure`).
  - Speculative guessing is strictly forbidden: NEVER define fallback synonym keys, legacy aliases, or redundant parameter permutations (violating Law U12).
- **Public API & OpenAPI / Swagger Transparency**:
  - REST and WebSocket interfaces MUST explicitly document every allowable metadata property and its data type in OpenAPI / Swagger specifications (`spec/openapi/v1.rb`).
  - Generic untyped declarations like `{ type: :object, description: "Arbitrary JSONB metadata" }` or unstructured dictionaries are strictly forbidden. Clients, SDKs, and developers must have total deterministic visibility into exact schema shapes.
- **Zero Column Duplication & Main-Column Supremacy**:
  - NEVER duplicate an existing main database column inside a `metadata` JSONB payload (e.g. `client_versions.is_force_update`, `feedbacks.page`, or indexed `user_notifications.operation_id` / `operation_type` / `operation_status`).
  - Expandable `metadata` columns stay on domain tables strictly for contextual, variable, or channel-agnostic attributes (e.g. `cta_text`, `release_notes`, `min_os_version`, `viewport`, `locale`) that propagate cleanly across every channel (In-App, Push, Email), while canonical structural, filterable, and operational lifecycle fields live exclusively as indexed top-level columns consistently across Core, Web, and Mobile.
- **Provider Gateway Boundary**:
  - Domain metadata classes encapsulate internal domain contracts and lifecycle tracking.
  - External provider payloads (e.g. Stripe, OpenAI, Google Play, Apple App Store) must be deterministically mapped, filtered, and stripped of internal metadata keys before dispatch. Provider concerns must never pollute domain metadata schemas.

### U16. Universal Design System Synchronization & Tri-Repo Parity Law

- **Tri-Repository Design System Single Source of Truth**: The Design System is a unified, ecosystem-wide contract spanning all three repositories:
  - **RexOne Core (`rexone-core`)**: `DesignConstants` (`app/constants/design_constants.rb`), `app/assets/stylesheets/tokens.css`, `app/assets/stylesheets/admin.css`, and transactional email layouts (`app/views/layouts/mailer.html.erb`, `app/views/user_mailer/`).
  - **RexOne Web (`rexone-web`)**: `src/design/elements/`, `src/design/constants/`, `src/design/styles/`, `src/design/components/`, and `src/design/pages/`.
  - **RexOne Mobile (`rexone_mobile`)**: `lib/design/elements/`, `lib/design/constants/`, `lib/design/components/`, and `lib/design/extensions/`.
- **100% Token & Aesthetic Parity Across All 3 Repositories**:
  - Brand palette (`primary`, `primaryLight`, `primaryDark`, `secondary`, `accent`), semantic status tokens (`success`, `warning`, `error`, `info`), Day & Night theme surfaces (`background`, `surface`, `card`, `border`, `divider`), typography font stacks, spacing scales, border radii, and elevation/glow shadows MUST remain in **100% deterministic synchronization** across Core, Web, and Mobile.
  - Any addition, modification, or rebranding of a design token, color hex, font family, or theme contract in one repository MUST be propagated synchronously across all three repositories in lockstep. Visual or token drift between Core dashboards/emails, Web client, and Mobile client is strictly forbidden.
- **Universal Contrast Hierarchy (`bg secondary ➔ text primary`, `text secondary ➔ bg primary`)**:
  - Every surface, button, badge, chip, card, and mailer/dashboard template across all three repositories MUST enforce high-contrast optical legibility under both Day (Light) and Night (Dark) themes: secondary backgrounds strictly resolve foreground text and icons to primary dark tones, and primary backgrounds strictly resolve foreground text and icons to secondary light or on-primary contrast.
- **Cross-Platform Component & Variant Parity**:
  - Reusable UI primitives (`Button` $\leftrightarrow$ `AppButton`, `Badge` $\leftrightarrow$ `AppBadge`, `Card` $\leftrightarrow$ `AppCard`, `Dialog`/`ConfirmDialog` $\leftrightarrow$ `AppDialog`, `TextInput` $\leftrightarrow$ `AppInputField`, `Dropdown` $\leftrightarrow$ `AppDropdown`, `Toggle` $\leftrightarrow$ `AppToggle`, `Toast` $\leftrightarrow$ `AppSnackbar`, `LoadingOverlay` $\leftrightarrow$ `AppLoading`) MUST maintain semantic variant parity and zero ad-hoc inline overrides outside the Design System.

---

# ⚙️ Part I: RexOne Core Architectural Laws (Backend / Rails API)

### C1. Strict 3-Tier MCS Architecture (Model, Controller, Service)

```
Model Layer (app/models/)
       │  (ActiveRecord entities, relationships, validations, scopes, DB constraints)
Controller Layer (app/controllers/)
       ↓  (Pure HTTP gateways: parses params, evaluates auth/IAM, invokes services)
Service Layer (app/services/)
       ↓  (Encapsulates all server-business logic, external SDKs, third-party gateways)
```

- **Models (`app/models/`)**: Encapsulate data integrity, ActiveRecord associations, scopes, and database constraints. Zero external HTTP or provider SDK calls in models.
- **Controllers (`app/controllers/`)**: Pure HTTP gateways. Enforce authentication/authorization, permit specific parameters via Strong Parameters, delegate execution to `app/services/`, and render standardized JSON envelopes. Zero server-business logic in controllers.
- **Services (`app/services/`)**: Encapsulate all server-business logic, third-party SDKs, and multi-model workflows. Stored under root `app/services/` (e.g. `access_service.rb`) and nested domain namespaces (`payment_service/`, `ai/providers/`, `storage_service/`, `push_noti_service/`, `socket_service/`, `email_service/`).

### C2. Standardized JSON:API Envelope

- All API responses MUST use `render_json_response`:
  ```json
  {
    "status": {
      "code": 200,
      "success": true,
      "message": "Localized message",
      "error": null
    },
    "data": { ... },
    "meta": {
      "pagination": { ... }
    }
  }
  ```

### C3. Authentication Boundary (`Auth::*` vs `V1::*`) & CRUD Action Naming

- **`Auth::*` Namespace**: Authentication only (Sign In, Sign Up, Passcode, SSO, Confirmations, Password Reset). No IAM authorization required.
- **`V1::*` Namespace**: All endpoints protected by `authenticate_user!` and strictly authorized via IAM permissions.
- **Strict CRUD-Prefixed Controller Action Naming**: Authorization evaluates Resource (controller name) and Action (`create`, `read`, `update`, `delete`). Custom actions MUST follow standardized prefixes:
  - **Create**: `create_*` (or standard `create`) $\rightarrow$ maps to `"create"` action
  - **Read**: `read_*`, `index`, `show` $\rightarrow$ maps to `"read"` action
  - **Update**: `update_*` (or standard `update`) $\rightarrow$ maps to `"update"` action
  - **Delete**: `destroy_*` (or standard `destroy`) $\rightarrow$ maps to `"delete"` action

### C4. Three-Tier Administrative Hierarchy & IAM Governance

1. **`super_admin` (Full System Authority)**: Complete, unrestricted access across all resources, endpoints, users, and IAM governance.
2. **`admin` (Standard Administrator)**: Full operational access across all domain resources (`feedbacks`, `payments`, `ai`, `assets`, `logs`, `notifications`). Restricted from managing `users` and `iam` (roles, permissions, role assignments).
3. **Partial Admin (`*_admin` Suffix Naming Law)**:
   - Designed for scoped administrative access (e.g. `feedback_admin`, `payment_admin`, `ai_admin`, `content_admin`). Role name MUST contain `admin`.
   - **Admin Endpoints (`/v1/admin/*`)**: Can ONLY be accessed if the user holds an admin role containing `admin` in its name that explicitly grants the corresponding CRUD permission. Non-admin role permissions NEVER grant access to `/v1/admin/*`.
   - **Single-Request IAM Introspection**: `GET /v1/users/current/iam` returns explicit `is_admin`, `is_super_admin`, `roles`, `admin_roles`, `non_admin_roles`, `permissions`, `admin_permissions`, and `non_admin_permissions`.

### C5. Provider Isolation & Generic Service Client Gateways

- Third-party SDK integrations MUST be encapsulated behind generic service client boundaries:
  - `StorageService::Client` $\rightarrow$ `StorageService::Cloudinary` / `StorageService::Local` / `StorageService::Garage`
  - `Payment::Providers::Client` $\rightarrow$ `Payment::Providers::Stripe` / `Payment::Providers::GooglePlay` / `Payment::Providers::AppStore`
  - `Ai::Providers::Client` $\rightarrow$ `Ai::Providers::DeepSeek` / `Ai::Providers::Gemini`
  - `EmailService::Client` $\rightarrow$ `EmailService::OneSignal`
  - `PushNotiService::Client` $\rightarrow$ `PushNotiService::OneSignal`
  - `SocketService::Client` $\rightarrow$ `SocketService::ActionCable`
- **Mandatory Client Gateway & Base Contract Law**: ALL domain calls from models, controllers, and jobs MUST route through provider client gateways. Direct invocation of concrete provider classes (e.g. `Ai::Providers::DeepSeek.*`) is strictly forbidden. Concrete providers MUST inherit from their domain base class (`Base`) and implement all contract methods.

### C6. Models, Database Constraints & Soft Deletion (`discard` / `undiscard`)

- **UUID Primary Keys**: All tables use `id: :uuid, default: -> { "gen_random_uuid()" }`.
- **Soft Deletion & Undiscard**: All method names, controller actions, routes, and services MUST strictly use `undiscard` (e.g. `put :undiscard`, `def undiscard`).
- **HTTP Methods**: `PATCH` is forbidden. Record updates use `PUT`. State transitions and lifecycle actions use `PUT` or `POST`.
- **Audit Trails & Timestamps**: Models with audit requirements include `Audited` concern (`created_by_id`, `updated_by_id`, `discarded_by_id`). All tables include `created_at` and `updated_at`.
- **Agile Standard Migrations Law**:
  - Migrations MUST strictly define column types, nullability, foreign keys, and standard query and unique indexes.
  - **Standard Unique Indexes**: Single-field natural unique keys and composite join table keys may declare `unique: true` across the physical table. Detailed table specifications belong in `docs/SCHEMA.md`.
  - **Zero Raw SQL Partial Indexes**: Raw SQL `WHERE` partial indexes (e.g. `where: "discarded_at IS NULL"` or `where: "status = 0"`) in migrations are strictly prohibited.
  - **Zero Rigid Sequence Unique Constraints**: Multi-column sequence unique indexes on ordering/positional columns (e.g. `night_id + sit`, `parent_id + position`) are strictly forbidden in migrations to prevent drag-and-drop / reordering collision deadlocks.
  - **Zero Dynamic Scoped State DB Constraints**: Compound business state uniqueness (e.g. only 1 active path per user) belongs strictly in `ApplicationRecord` model validations, not database constraints.
- **Model-Led Business Validation Authority**:
  - All application business rules, sequence validations, and single-active-entity invariants (e.g. `validate :single_active_path, if: :active?`) MUST be declared and enforced within Rails `ApplicationRecord` models.
  - **Recycle Bin Duplicate Awareness**: Model validations enforce uniqueness across all records (including discarded/recycled records) by default. This intentionally alerts administrators if an entity already exists in the Recycle Bin ("has already been taken"), prompting them to restore it (`undiscard`) or permanently purge it from the bin (`destroy`) before creating a duplicate.

### C7. Background Jobs (Solid Queue) & Dedicated Queues

- All heavy operations (email delivery, AI token generation, webhook reconciliations, storage deletions) MUST be queued via `ActiveJob` on `SolidQueue`.
- Dedicated queues:
  - `:default` - General maintenance & error logging
  - `:notifications` - Sockets, push notifications, emails
  - `:payments` - Stripe events and webhook processing
  - `:ai` - Asynchronous LLM generation and chat processing

### C8. Localization & Message Catalogs (`MessageService::*`)

- **ISO 639-1 Language Codes vs. ISO 3166-1 Country Codes**: Language/locale identifiers strictly follow **ISO 639-1** two-letter language codes (`en`, `es`, `my`, `vi`), while two-letter country/region codes follow **ISO 3166-1 alpha-2** (`US`, `MM`, `VN` - e.g. regional BCP 47 tags `en_US`, `my_MM`, `vi_VN`). Never confuse country codes (`vn`, `mm`) with language codes (`vi`, `my`).
- User-facing strings and error messages MUST be defined in `config/locales/` and accessed via `MessageService::*` catalogs.
- `ApplicationController#switch_locale` automatically inspects `X-Locale` or `Accept-Language` headers and wraps requests in `I18n.with_locale`.

### C9. 100% Passing RSpec & OpenAPI / Swagger Synchronization

- **100% Passing Tests**: Full RSpec suite (`bundle exec rspec`) must pass with 0 failures before any commit.
- **OpenAPI / Swagger Sync**: OpenAPI definitions in `spec/openapi/` and generated docs (`swagger/v1/swagger.yaml`) must be updated and kept in sync with every API change.

### C10. Rails Internal Dashboards vs. Client Admin Portal Boundary

- **Rails Internal Dashboards (`/admin`, `/red`, `/solid_queue`, `/pulse`)**: Reserved **strictly for Super Admins** (`super_admin`) for low-level system infrastructure, raw database inspection, job worker health, cache inspect, and server profiling.
- **Client Admin Portal (`/v1/admin/*` and Web `/admin/*`)**: The primary business, operational, and customer support portal for all authorized staff and sub-admins (`super_admin`, `admin`, and `*_admin` roles).

---

# 💻 Part II: RexOne Web Architectural Laws (Frontend / React 19)

### W1. Design System & Component Law (`src/design/`)

- **Zero Components Outside `src/design/`**: NEVER create custom UI components, buttons, inputs, modals, or base presentation widgets outside `src/design/`.
- Reusable UI elements live exclusively in:
  - `src/design/elements/` - Tokens (colors, fonts, radius, shadows, animations) configured into Tailwind & DaisyUI.
  - `src/design/components/` - Semantic UI components:
    - Form: `FormContainer`, `TextInput`, `TextArea`, `PasswordInput`, `Dropdown`, `Toggle`, `SearchInput`.
    - Buttons: `Button`, `GoogleButton`, `SignOutButton`.
    - Overlays: `Dialog`, `ConfirmDialog`, `LoadingOverlay`, `Toast`.
    - Common & Media: `NavBar`, `Badge`, `ProfileAvatar`, `Typography`, `TextLink`, `Asset`/`Image`, `Video`.
  - `src/design/pages/` - Shared layout shells (`LayoutPage`, `HomePage`, `NotFoundPage`).
- **Forbidden Raw HTML Elements**: NEVER use raw `<img>`, `<video>`, `<a>`, `<textarea>`, `<button>`, `<form>`, or `<select>`. Always use the Design System wrappers (`Asset`, `TextLink`, `Dropdown`, `Button`, `Dialog`).

### W2. Automated Theming & Pure Tailwind v4 Continuous Spacing

- **Tailwind v4 Spacing Scale**: Strictly adhere to the standard Tailwind continuous spacing scale (`p-2`, `p-3`, `p-4`, `p-6`, `gap-3`, `space-y-4`, `w-55`, `w-65`, `w-90`, `h-90`, `max-w-55`, `shrink-0`). Arbitrary pixel classes matching standard scale increments (e.g. `[220px]` $\rightarrow$ `55`, `[260px]` $\rightarrow$ `65`, `[360px]` $\rightarrow$ `90`, `flex-shrink-0` $\rightarrow$ `shrink-0`) MUST use the standard utility classes to prevent deprecation.
- **Semantic Tokens**: NEVER import directly from `src/design/elements/` for inline component styles. Always use semantic Tailwind and DaisyUI utility classes (`bg-base-100`, `bg-base-200`, `text-primary`, `text-base-content`, `shadow-sm`, `btn-primary`). Light and dark themes adapt automatically.

### W3. Centralized Asset Registry & Icons (`src/assets/index.ts`)

- **Centralized Asset Registry & Icons**: ALL static assets (images, icons, SVGs, videos, audio) MUST be registered and exported through `src/assets/index.ts` (`images`, `icons`, `videos`, `sounds`, `iconsLib`).
- **Zero Inline SVGs**: NEVER write raw inline `<svg>...</svg>`. Register in `iconsLib` in `src/assets/index.ts` or add an `.svg` under `src/assets/icons/` and render via `Asset`.
- **Zero Raw Media Imports**: All media imports MUST route through `src/assets/`.

### W4. State Management & Lifecycle Law (Jotai Atoms & Zero Direct Storage)

- **Zero Direct Storage Access**: NEVER call `localStorage`, `sessionStorage`, or `document.cookie` directly.
- ALL persistent/reactive state MUST use Jotai atoms in `src/atoms.ts` via `AtomService.getAtom()` with centralized `StorageKeys` from `src/constants/storageKeys.ts`.

### W5. Universal `LoadingContext` Authority (`useLoading()`)

- **Universal Loading Authority**: NEVER create redundant local loading states (`const [isLoading, setIsLoading] = useState(false)`).
- ALL async operations, page loads, and mutations MUST use `LoadingContext` via `useLoading()` (`const { isLoading, setLoading } = useLoading()`).

### W6. 4-Tier MVCS Layering & Client-Business Logic Bifurcation

```
Model Layer       (src/models/ & src/modules/*/types.ts)
  ↓ (Typed interfaces, request/response models, state schemas)
View Layer        (src/design/pages/ or src/modules/*/components/ & pages/)
  ↓ (Presentation, local form state, consumes atoms/hooks, calls Controllers)
Controller Layer  (src/modules/*/*.controller.ts)
  ↓ (Orchestrates backend-facing client logic, formats payloads, returns typed results)
Service Layer     (src/services/ & src/modules/*/*.service.ts)
  ↓ (Directs remote HTTP/WebSocket transport via ApiService, returns IApiResponse)
Transport Layer   (src/services/api.service.ts)
    (Global Axios instance, JWT/Platform/Locale headers, 401 interceptor)
```

- **Views**: Pure presentation. Zero direct API calls (`axios`, `fetch`, `*.service.ts`). Zero server-business logic calculations.
- **Controllers**: Lean orchestration. Zero UI callbacks (`setError`, `toast`, `navigate`). Always return strongly typed result objects (`Promise<{ success: boolean; data?: T; error?: string }>`).
- **Services**: Pure transport. Zero UI state, zero DOM access.
- **Custom Hooks**: Manage UI-only client logic (timers, scroll, shortcuts) or bridge complex stateful workflows to Controllers.

### W7. Client Admin Portal Completeness & Granular CUD UI / Route Gating

- **Non-Admin Role Isolation**: Users holding ONLY non-admin roles (`user`, `member`) have ZERO access to the Admin Portal (`/admin/*`).
- **Role Partitioning / Scoping**: Capabilities in the Admin Portal are scoped STRICTLY to the resources covered by the user's active **admin roles** (`super_admin`, `admin`, `*_admin`). Permissions from non-admin roles NEVER leak into administrative views.
- **Granular CUD UI & Route Gating**:
  - **Create**: Buttons gated by `can(ADMIN_ACTIONS.CREATE, resource)`. Routes (`/admin/<resource>/new`) guarded by `AdminRootRoute(action: ADMIN_ACTIONS.CREATE, resource: <resource>)`.
  - **Update**: Buttons gated by `can(ADMIN_ACTIONS.UPDATE, resource)`. Routes (`/admin/<resource>/:id/edit`) guarded by `AdminRootRoute(action: ADMIN_ACTIONS.UPDATE, resource: <resource>)`.
  - **Delete (Discard, Undiscard, Destroy)**: Buttons gated by `can(ADMIN_ACTIONS.DELETE, resource)`. Recycle Bin pages (`/admin/<resource>/discarded`) guarded by `AdminRootRoute(action: ADMIN_ACTIONS.DELETE, resource: <resource>)`.
  - **Read**: Sidebar navigation items and list views gated by `can(ADMIN_ACTIONS.READ, resource)`. Routes guarded by `AdminRootRoute(action: ADMIN_ACTIONS.READ, resource: <resource>)`.

### W8. Centralized API Response Parsing (`ApiService`)

- ALWAYS use centralized parsers: `parseRecord`, `parsePagyList`, and `getApiError` from `src/services/api.service.ts` on Web, and `ApiService` (`parseRecord`, `parsePagyList`) on Mobile. Zero manual HTTP client or axios parsing.

### W9. End-to-End (E2E) Testing Law (Playwright Page Object Models)

- Every core journey (Auth, Passcode, Lifecycle, RBAC) MUST have Playwright E2E tests in `e2e/specs/` using Page Object Models (`e2e/pages/`).

### W10. Module Boundary Law (`src/modules/<feature>/`)

- Feature domains live inside `src/modules/<feature_name>/`:
  - `components/` - Feature UI components and dialogs.
  - `pages/` - Route pages and dedicated bin pages.
  - Flat root files: `<feature>.controller.ts`, `<feature>.service.ts`, `constants.ts`, `types.ts`, `index.ts`.
- Code outside `src/modules/` is strictly shared infrastructure (`src/design/`, `src/services/`, `src/constants/`, `src/contexts/`, `src/models/`, `src/routes/`, `src/locales/`, `src/helpers/`, `src/hooks/`, `src/atoms.ts`).

### W11. In-Place CRUD State Mutation & Zero Full-List Reloads

- **No Full-List Refetch After Mutations**: After a successful Create, Update, Discard, Undiscard, or Destroy API call, NEVER reset the page to a loading state, flash full-page skeletons/overlays, or call the list endpoint again just to reflect the change.
- **Patch Local State In-Place**:
  - **Delete / Discard / Undiscard**: Remove the affected item from the local list state (`prev.filter((item) => item.id !== targetId)`) and decrement pagination/total counters in-place so scroll position and sibling rows stay untouched.
  - **Update**: Replace only the updated item in local state (`prev.map((item) => (item.id === updated.id ? updated : item))`) using the mutation response payload.
  - **Create**: Insert/prepend the newly returned item directly into local state and increment total counters in-place.
- Full list fetches are strictly reserved for initial page load, filter/sort/page changes, explicit user refresh, or silent background reconciliation (never flashing skeletons over already-rendered data).

### W12. Refresh-Resilient Page & Popup State Continuity

- **Zero State Loss on Refresh**: All non-sensitive page view state (active tab, search query, filter selections, sort column/direction, page number) AND interactive popup/dialog workflow state (open dialog identifier, current step, selected non-sensitive target identifier, non-sensitive draft fields) MUST survive browser refreshes without resetting to empty state or losing progress.
- **URL Query Parameters & Managed Atoms**: Persist navigational and popup workflow state in URL query parameters via `useSearchParams` (matching the `AuthDialog` `?dialog=...&step=...` pattern) and, for larger non-sensitive drafts when needed, through Jotai atoms via `AtomService.getAtom()` + `StorageKeys` (never raw `localStorage`/`sessionStorage`, per Law W4). Clear transient popup params cleanly when the dialog completes or closes.
- **Sensitive Data Boundary**: NEVER store passwords, OTPs, tokens, secrets, or payment card details in URL query parameters; strip sensitive query keys defensively on mount.

---

# 📱 Part III: RexOne Mobile Architectural Laws (Mobile / Flutter)

### M1. Design System & Layout Doctrine (`lib/design/`)

- **Zero Ad-Hoc Widgets Outside `lib/design/`**: NEVER create arbitrary `SizedBox(width: 20)`, hardcoded `EdgeInsets.all(16)`, or inline raw styling.
- Strictly use tokens and elements provided by `lib/design/`:
  - `Design.space.*` (`xs`, `s`, `m`, `l`, `xl`).
  - `Design.radius.*` (`s`, `m`, `l`, `full`).
  - `Design.typography.*` and semantic text styles.
- Reusable UI elements and components live in `lib/design/elements/` and `lib/design/components/`.

### M2. Theme-Aware Styling & Context Extensions (`context.colors.*`)

- **Zero Hardcoded Colors**: NEVER hardcode `Color(0xFF...)` or `Colors.white`/`Colors.black` directly in feature widgets.
- ALWAYS access theme tokens through context extensions (`context.colors.primary`, `context.colors.surface`, `context.colors.background`, `context.colors.textPrimary`, `context.typography.titleLarge`, `context.typography.bodyMedium`).

### M3. Architecture & Strict GetX Ecosystem Adherence

- GetX is the system foundation (`State Management`, `Dependency Injection`, `Route Management`, `GetStorage`, `GetConnect`).
- **Forbidden External Packages**: NEVER add external state managers (`provider`, `bloc`, `riverpod`), local storage packages (`shared_preferences`, `hive`, `sqflite`), or routing packages (`go_router`, `auto_route`).
- Only introduce third-party packages if GetX cannot natively provide the capability (e.g. `google_sign_in`, `onesignal_flutter`, `webview_flutter`).

### M4. 4-Tier MVCS Separation of Concerns (`GetView`, `GetxController`, `GetxService`)

```
Model Layer       (lib/models/ & lib/modules/*/data/)
  ↓ (Typed models, JSON serialization toJson/fromJson, request/response envelopes)
View Layer        (lib/pages/ or lib/modules/*/pages/ & views/)
  ↓ (Extends GetView<TController>, triggers actions, renders Obx reactive UI)
Controller Layer  (lib/modules/*/controllers/*.controller.dart)
  ↓ (Extends GetxController, orchestrates client logic, manages .obs state)
Service Layer     (lib/services/ & lib/modules/*/services/*.service.dart)
  ↓ (Extends GetxService, formats request payloads & backend API calls)
Transport Layer   (lib/services/api.service.dart)
    (Extends GetConnect, auto JWT/Platform/Locale headers, _withLoading overlay)
```

- **Views (`GetView<TController>`)**: Pure presentation. Mandatory `GetView` extension. Zero direct API calls.
- **Controllers (`GetxController`)**: Lean client-business logic. Manages `.obs` state, GetX lifecycles (`onInit`, `onReady`, `onClose`), and UI feedback (`AppSnackbar`, `Get.dialog`).
- **Services (`GetxService`)**: Permanent singleton network clients. Pure transport, zero UI state or dialogs.
- **Transport (`api.service.dart`)**: Auto `Authorization: Bearer <token>`, `X-Platform`, `X-Locale`, and loading overlays.

### M5. Cross-Platform Storage Keys Parity (`StorageKeys.*`)

- All local storage keys MUST match `rexone-web` `StorageKeys` exactly (`'token'`, `'user'`, `'locale'`, `'theme'`). Always use `StorageKeys.*`.

### M6. Mandatory `AppDialog.confirm` Usage & Native Adaptability

- Always use `AppDialog.confirm(context: context, title: ..., message: ..., confirmLabel: ...)` (`lib/design/components/app_dialog.dart`), which adapts automatically to native Cupertino (iOS) and Material (Android) styling.
- Active views MUST strictly expose `discard`. Hard deletion (`destroy`) is strictly confined to the Recycle Bin for destroyable resources.

### M7. Real-Time ActionCable Resilience & Offline Recovery

- ActionCable WebSocket subscriptions MUST handle background disconnects, app resume lifecycles, and auto-reconnection with backoff.
- Provide clear offline banners and seamless optimistic UI updates where appropriate.

### M8. Testing Law (Unit, Widget & Integration Tests)

- Unit tests (`test/modules/..._test.dart`), Widget tests, and integration flows (`integration_test/`) must achieve 100% passing status with zero analyzer warnings (`flutter analyze`).

### M9. Module Boundary Law (`lib/modules/<feature>/`)

- Feature domains live inside `lib/modules/<feature_name>/` (`data/`, `controllers/`, `services/`, `pages/`, `widgets/`).
- Shared foundation code lives in `lib/design/`, `lib/services/`, `lib/constants/`, `lib/models/`, `lib/helpers/`, `lib/locales/`, `lib/routes/`.

### M10. In-Place CRUD State Mutation & Zero Full-List Reloads

- **No Full-List Reload After Mutations**: After a successful Create, Update, Rename, Move, or Delete API call, NEVER set `isLoading = true`, flash skeleton loaders, reset scroll to the top, or re-call the list API (`reload()`, `refreshAll()`, `categories.refresh()`).
- **Patch Reactive State In-Place**:
  - **Delete**: Remove only the deleted item from active `RxList`s (`removeWhere((item) => item.id == id)`) and decrement local counts (`totalCount`, category `atomsCount`) in-place.
  - **Update / Rename / Move**: Replace only the affected item in active `RxList`s (or move it between cached lists when its parent category changes) using the API response payload.
  - **Create**: Insert the newly returned item directly into the reactive list and increment counts in-place.
- Background WebSocket reconciliations MUST refresh silently (`reload(silent: true)`) without blanking populated lists into loading skeletons.

### M11. Pull-to-Refresh & Reload State Continuity

- **Preserve Active Screen Context**: Pull-to-refresh (`RefreshIndicator` / `onRefresh`), app-resume reloads, and background sync refreshes MUST preserve the user's active screen state: selected tab, active search query, active filters, sort order, open sheet/dialog draft inputs, and selection context.
- **Refresh Data, Not User Controls**: Refresh handlers MUST re-query server data using the currently active controller filters/tabs and update reactive `.obs` collections in-place rather than resetting filter, tab, or draft `.obs` state back to defaults.

---

# 🛡️ Quick-Reference Compliance Matrix & Enforcement Protocol

| Architectural Law Domain  | RexOne Core (`rexone-core`)                         | RexOne Web (`rexone-web`)                                  | RexOne Mobile (`rexone_mobile`)                               |
| :------------------------ | :-------------------------------------------------- | :--------------------------------------------------------- | :------------------------------------------------------------ |
| **Architectural Pattern** | 3-Tier MCS (`models`, `controllers`, `services`)    | 4-Tier MVCS (`models`, `views`, `controllers`, `services`) | 4-Tier GetX MVCS (`GetView`, `GetxController`, `GetxService`) |
| **State Management**      | Database transactions, Redis, Solid Queue           | Jotai atoms (`AtomService.getAtom()`)                      | GetX reactive (`.obs`, `GetStorage`)                          |
| **Async Loading**         | ActiveJob (`SolidQueue`) background queues          | Universal `LoadingContext` (`useLoading()`)                | `ApiService` with loading overlay                             |
| **Design System (Law U16)** | `DesignConstants` & `tokens.css` (Admin & Mailers)  | `src/design/` (Zero components outside)                    | `lib/design/` (Tokens, `Design.*`, `App*` widgets)            |
| **Media & Storage**       | Centralized `assets` table, `storage_key`           | `src/assets/index.ts`, `iconsLib`, `Asset`                 | Distributed `assets` link, semantic widgets                   |
| **Pagination**            | `pagy, records = pagy(collection)` via `PagyHelper` | `parsePagyList<T>` via `api.service.ts`                    | `parsePagyList<T>` via `ApiService`                           |
| **Lifecycle Deletion**    | `discard` (soft) & `undiscard` (restore)            | `handleDiscard` (active), `handleDestroy` (bin)            | `AppDialog.confirm` discard / recycle bin                     |
| **Administrative Access** | `super_admin`, `admin`, `*_admin` scoping           | Granular CUD UI buttons & `AdminRootRoute`                 | Role-aware screens and action gates                           |
| **Localization**          | `config/locales/` (`MessageService::*`)             | `src/locales/` (`AppLocales.*`)                            | `lib/locales/` (`AppLocales.*.tr`)                            |
| **Timezone Transport**    | Strict UTC database and ISO 8601 payload            | Browser local timezone conversion                          | Device local timezone conversion                              |
| **Test Verification**     | RSpec (`bundle exec rspec` 100% pass)               | Vitest unit + Playwright E2E                               | Flutter test + Flutter analyze (0 issues)                     |
| **Documentation Sync**    | `docs/SCHEMA.md`, `README.md`, `ECOSYSTEM.md`       | `README.md`, `ECOSYSTEM.md` (pointer)                      | `README.md`, `ECOSYSTEM.md` (pointer)                         |
| **Parameter Contracts**   | Strict entity passing, zero loose kwargs or shims   | Strongly typed interfaces, zero loose props or any         | Typed GetX models, zero loose dynamic params                  |
| **Code Readability**      | Plain English, compact names, zero alien syntax     | Self-documenting, idiomatic React/TS, plain English        | Self-documenting, idiomatic Dart/GetX, plain English          |
| **CRUD State Updates**    | Return mutated entity in JSON:API response          | Patch local list state in-place (Law W11)                  | Patch reactive `RxList` state in-place (Law M10)              |
| **Refresh State Continuity** | Stateless filter/sort/lookup REST contracts | URL query params (`useSearchParams`) + Jotai atoms (Law W12) | Preserve active tabs, filters & drafts on pull-to-refresh (Law M11) |
