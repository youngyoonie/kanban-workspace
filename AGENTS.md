# AGENTS.md

## 1. Project Overview

- Build a deployable, lightweight, multi-user Kanban workspace for small teams. Each workspace is one board with three fixed statuses: `todo`, `in_progress`, and `done`. Users may belong to multiple workspaces. Do not introduce a separate project or column entity.
- This file is the repository-specific implementation guide. Follow applicable global Codex instructions for general engineering and safety rules. Available project specifications and authorized task instructions define detailed product, technical, and verification contracts. This file does not replace them. Do not assume access to unavailable specifications or invent missing contracts. Report material conflicts or missing requirements before implementing affected behavior.

## 2. Scope & Priority

- Work within the authorized task objective, applicable acceptance criteria, implementation scope, exclusions, and verification requirements.
- P0 includes public email/password signup and email confirmation, login/logout and protected sessions, workspace creation/listing/switching, owner-only member addition by exact user UUID, card CRUD/assignee, card DnD and equivalent non-drag controls, safe failure recovery, Korean UI, accessibility, and actual deployment, prepared demo accounts, and collaboration verification. Search and assignee filtering remain P0 unless an authorized scope reduction is made.
- P1 is conditional on P0 completion and an authorized reassessment of scope and resources: email confirmation resend, password reset UI, invitation links/email invitations, workspace rename/delete, column management/column DnD, and profile editing. Include minimal resend in P0 if required to recover the confirmation flow. Do not expose deferred routes, actions, or write permissions prematurely.
- Do not introduce a separate project hierarchy, Realtime/Presence, generalized event buses, advanced conflict resolution, or other excluded features. Preserve required safety contracts from the first affected implementation; do not defer them to integration or release testing.

## 3. Stack & Environment

- React + TypeScript (`strict`) + Vite SPA, React Router, TanStack Query, Supabase JS (Auth/PostgreSQL/RLS/RPC), Tailwind CSS, shadcn/ui, React Hook Form, Zod, and dnd-kit.
- Prefer the new `@dnd-kit/react` API after a focused compatibility and interaction check. If unsuitable, use the documented compatible legacy `@dnd-kit/core`/`sortable` combination. Do not mix the two API families. Record actual versions and the reason for a fallback.
- Use npm with a single lockfile and a supported, compatible Node.js LTS version. Use Supabase CLI/Docker for the local database and Auth stack. Install approved dependencies only when needed by the task. Do not assume tools, scripts, or configuration already exist.
- Verification: Vitest, React Testing Library, Playwright, pgTAP, TypeScript, ESLint, build, GitHub Actions, and applicable environment/manual checks. Deployment: Vercel SPA. Keep local, Preview, and Production environments separated; verify actual environment configuration, SPA fallback, Auth redirects, and email delivery as required.
- Use npm with a single `package-lock.json` and pin a supported Node.js LTS version compatible with the project dependencies. Use Supabase CLI and Docker for the local database and Auth stack. Install approved dependencies only when needed by the task. Do not assume tools, scripts, or configuration already exist.

## 4. Architecture & Imports

Use the lightweight structure, without `entities`, `widgets`, or additional mandatory FSD layers. Create only the modules and segments needed by the task.

- `src/app/{providers,router,layouts}`: app setup, providers, routing, and application-specific layouts/navigation.
- `src/pages/{auth,workspaces,board}`: route-level screens and page-specific composition.
- `src/features/{auth,workspace,membership,board}`: domain-specific UI, queries, mutations, types, validation, server mapping, and business logic. Use `api`, `model`, `lib`, and `ui` segments only as needed. Keep board ordering calculations independent of UI and network operations.
- `src/shared/{api,ui,lib,config}`: shared clients and infrastructure, generated Supabase DB types, reusable domain-agnostic UI/utilities, and shared configuration. Do not move domain logic into `shared` merely because it accesses an API.
- Dependency direction: `app → pages → features → shared`. Higher layers may directly use lower layers. No upward imports or circular dependencies. Compose independent features in `pages` or `app`, or extract genuinely shared responsibilities; do not directly couple feature internals.
- Keep API calls and their query/mutation contracts in the responsible feature. Use the shared Supabase client and generated DB types. Keep database-to-domain mapping in the owning feature; keep migrations, generated types, and actual RPC calls consistent.
- Keep app-specific layout/navigation in `app`; reuse domain-agnostic shadcn/ui components in `shared/ui`. Prefer configured absolute imports and direct internal imports; use public entry points where they clarify feature boundaries. Do not impose unnecessary public barrels or speculative abstractions.

## 5. React, State & UI

- State ownership: Auth Provider owns session/auth resolution; the URL owns the selected workspace; TanStack Query owns server data; React Hook Form/Zod own form input and validation; React local state owns search/filter, dialogs, and temporary drag state. Do not duplicate server data in another store or introduce Redux/Zustand.
- Preserve existing naming conventions. For new application code, prefer named exports, PascalCase component files, kebab-case non-component files, `useX` hooks, and `createX` factories, with exceptions for tooling, generated files, and established test naming.
- Use explicit, focused components and typed boundaries. Prefer composition and pure calculations to unnecessary abstractions. Avoid `any`, broad assertions, and business logic in purely presentational components.
- Keep card detail, member management, and creation in overlays rather than introducing separate routes. Do not show protected UI before auth resolution or owner actions before authorization is known.
- Reuse Tailwind/shadcn/ui patterns and existing utilities such as `cn()` when available. Preserve accessible labels, keyboard navigation, visible focus, dialog/menu focus behavior, error announcements, contrast, and narrow-screen navigation. Support status/order changes without dragging. Render user content as text, never raw HTML.
- Keep form input on recoverable failures while access remains valid. Match Zod and SQL input contracts (including raw CR/LF rejection before trimming names/titles, Unicode code-point lengths, and description whitespace preservation). Validate untrusted inputs and URL parameters at the appropriate boundaries.

## 6. Data, Auth & Security

- Use migration-based schema changes. The P0 public domain tables are `profiles`, `workspaces`, `workspace_members`, and `cards`, with Supabase `auth.users`.
- Deny direct writes to all public tables, including for authenticated users; permit only authorized RPC writes. Restrict reads to authorized users and workspace membership as specified, and test actual roles and function execution privileges. Do not weaken permissions or use privileged frontend credentials.
- Create profiles atomically through the signup trigger. Create workspaces and their owner membership atomically. Only a confirmed workspace owner may add an existing confirmed user as `member` by exact UUID; check caller authorization before target existence. Do not expose email search, global profiles, invitation tokens, or role escalation. Owner/member may manage cards; assignees must belong to the same workspace or be null.
- Do not mix automatic URL session detection with manual token exchange or automatically enter the protected app after confirmation. Distinguish local Mailpit checks from real external email delivery and actual provider behavior. Do not expose raw Auth/SQL errors or sensitive information.
- Keep secrets and privileged keys out of frontend bundles, source, logs, fixtures, and commits. Preserve environment separation, migration safety, demo-account isolation, and private credential delivery. Production data changes, account/service configuration, and deployment operations require appropriate explicit authorization.

## 7. Board Ordering, Concurrency & Cache Consistency

- Read board revision and cards from the same authoritative database snapshot. Use user-scoped Query keys: `['user', userId, 'workspaces']`, `['user', userId, 'workspace', workspaceId, 'members']`, and `['user', userId, 'workspace', workspaceId, 'board']`. Use a separate key for the current user's profile. Use captured IDs and cancellation signals. Disable protected queries until the relevant context is resolved.
- All card writes must use the documented RPCs and workspace-level optimistic concurrency control (OCC): authorization, workspace row lock, recheck, `expected_revision`, input/relationship validation, atomic changes, and revision increment only for actual changes. Maintain contiguous zero-based positions per status and the documented deferrable uniqueness and composite assignee FK. No partial writes, silent overwrite, or automatic rebase of stale forms.
- Use optimistic updates for DnD and equivalent move controls only. Creation, editing, deletion, and member addition update after server confirmation. Use a synchronous board-scoped guard across all card writes, not only component-level pending states. Control refetches during drag/mutation; preserve snapshots, recover safely on failure, and refetch authoritative data. Keep new card writes blocked until reconciliation succeeds.
- Distinguish explicit server rejection, unknown write outcome, transient refetch failure, actual access denial, and session loss. Disable automatic mutation retries. For unknown outcomes, retain original identifiers/revision, reconcile actual accessible server state, and require an explicit new action where appropriate. Reuse the original UUID for the same workspace/card creation intent; never overwrite an existing ID. Do not infer the previous commit outcome solely from current state.
- Preserve stale-form input when access is valid; show latest values and require explicit review before resubmission. Do not automatically recreate deleted cards. On confirmed access denial or session loss, remove affected protected data and editing/optimistic state rather than restoring old snapshots. A transient refresh failure may show only still-authorized last data marked stale, with affected writes blocked until recovery.
- On logout/account change, block protected UI, cancel queries, replace/remove the user-scoped QueryClient, and discard temporary state. Do not let late responses update another account's cache or notifications. Token refresh alone is not an account change. On workspace switch, discard previous drafts/drag/filter/overlays and do not display another workspace's cached data as placeholder content. Do not assume sent server mutations can be canceled.
- Reflect other users' changes on revisit, window focus, or manual refetch; do not add Realtime or a generic synchronization layer.

## 8. Kanban & Drag-and-Drop

- Use a separate drag handle and distinct card/status drop IDs. Keep temporary ordering calculations pure and use the full board snapshot and revision.
- Cancel, Escape, out-of-bounds drops, and no-op moves must not write. A valid drop calls `move_card` once. Cancel or reconcile if the revision or context changes during drag. Use the target index after removing the moving card from its source list.
- When search or assignee filtering is active, disable all status/order movement, including DnD and alternative controls, and explain how to clear the filters. Never use a filtered subset to compute full-board ordering. Keep create/edit/delete based on the full authoritative snapshot. Card DnD is P0; column DnD is not.

## 9. Git & Repository Safety

- Do not commit, push, create or modify GitHub Issues or PRs, or merge branches. These operations are performed by the user. Other external or production operations require explicit user authorization.
- Confirm the actual repository, working directory, branch, HEAD, working tree, and relevant prior changes before editing. Preserve user changes. Do not reset, force-push, or overwrite unrelated work. Verify repository instructions and actual scripts rather than assuming setup is complete.
- Follow GitHub Flow: keep `main` stable and integrable. Use purpose-specific branches for meaningful changes. Keep changes focused and reviewable. Do not create unnecessary branches or modify unrelated files.
- Do not bypass required checks or approval boundaries.

## 10. Project Verification & Reporting

- Run relevant installed scripts and tests close to the implementation; reuse existing evidence only when commit, environment, and affected scope remain valid. Do not require exhaustive testing for unrelated changes or replace mandatory automated checks with manual checks.
- For affected high-risk contracts, verify unauthorized direct requests, RLS/GRANT/RPC execution and relationship integrity, input validation, ordering/revision/no-op/rollback, independent-session concurrency, cache/account/workspace isolation, unknown write outcomes, and recovery. A single pgTAP transaction or mocked UI test does not prove real concurrent or server-authorized behavior.
- Use actual independent A/B/C browser contexts or sessions where required: A/B collaboration and C's denied access. Distinguish local/CI/Preview/Production results; real external email delivery, deployed routes, demo isolation and reviewer access require actual environment evidence. Never weaken policies, skip required tests, or dilute assertions to obtain a passing result.
- Do not treat task completion, Issue closure, PR merge, CI success, or a deployment link alone as proof that all applicable acceptance criteria and verification requirements have been satisfied. Report unmet criteria separately from unverified criteria.
- Report actual changed files and behavior, important decisions, executed commands/results, verification environment and commit when available, failed/unexecuted checks and reasons, deviations, remaining risks, actual artifact references, and required user actions or authorization. Do not claim implementation, CI, deployment, or verification beyond the available evidence.
