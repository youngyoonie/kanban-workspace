# AGENTS.md

## 1. Project & Scope

- Build a deployable, lightweight, multi-user Kanban workspace for small teams. One workspace is one board with fixed statuses `todo`, `in_progress`, and `done`. Users may belong to multiple workspaces. Do not add separate project, board, or column entities.
- Follow global Codex instructions and applicable project specifications and authorized task contracts. Do not assume access to specifications outside the repository. Obtain missing material contracts before implementing affected behavior.
- Implement only the authorized task and active P0 scope: public email/password signup and confirmation, login/logout/protected sessions, workspace creation/listing/switching, owner-only member addition, card CRUD/assignees, card movement with and without DnD, search/assignee filtering, safe recovery, Korean accessible UI, and actual deployment, prepared demo accounts, and collaboration verification. Search and filtering remain P0 until an authorized scope reduction.
- P1 requires P0 completion and authorized reassessment of scope and resources: confirmation resend, password reset UI, invitation links/email, workspace rename/delete, column management/DnD, and profile editing. Do not expose deferred routes, actions, or write permissions. Include minimal confirmation resend in P0 only if required for recovery. No separate project hierarchy, Realtime/Presence, generic event bus, or advanced conflict resolution. Apply required safety contracts from the first affected implementation.

## 2. Stack & Environment

- React 19, TypeScript, Vite SPA, React Router, TanStack Query v5, Supabase JS v2 (Auth/PostgreSQL/RLS/RPC), Tailwind CSS v4, shadcn/ui (Base UI `base-luma`), React Hook Form, Zod, and dnd-kit. Use Base UI composition; do not mix primitive families.
- Prefer `@dnd-kit/react` after a focused compatibility/interaction check. If unsuitable, use compatible legacy `@dnd-kit/core` and `@dnd-kit/sortable`. Never mix these API families. Record actual installed versions in the lockfile and relevant README notes, including the reason for any fallback.
- Use npm and one `package-lock.json`. Pin Node.js 26 with `.nvmrc` = `26`, `engines.node` = `26.x`, and matching `@types/node` major. Use Supabase CLI and Docker locally.
- Enable `strict` and `noUncheckedIndexedAccess` in app and Node TypeScript configurations; maintain independent `typecheck` (`tsc -b`). Separate ESLint and Prettier responsibilities; treat React Refresh violations as errors by default.
- Use `@tanstack/react-query-devtools` only in development via lazy loading; exclude it and other development-only UI/code from production bundles.
- Verification: Vitest, React Testing Library, Playwright, pgTAP, TypeScript, ESLint, Prettier, build, GitHub Actions, and applicable manual/environment checks. Deploy as a Vercel SPA; separate Local, Preview, and Production environments and verify actual configuration, SPA fallback, Auth redirects, and email delivery as applicable.

## 3. Architecture & Imports

- `src/app/{providers,router,layouts}`: app setup, routing, providers, global CSS, and app-specific layouts/navigation.
- `src/pages/{auth,workspaces,board}`: route screens and page-level composition.
- `src/features/{auth,workspace,membership,board}`: domain UI, API/query/mutation contracts, types, validation, mapping, and business logic; use `api/model/lib/ui` segments as needed. Board ordering calculations must be pure and independent of UI/network.
- `src/shared/{api,ui,lib,config}`: shared infrastructure, Supabase client/generated DB types, domain-agnostic UI/utilities, and configuration. Keep domain logic/mapping in the owning feature; keep migrations, generated types, and actual RPC calls consistent.
- Dependency direction: `app → pages → features → shared`. Higher layers may directly use lower ones; no upward imports or direct coupling of feature internals. Compose independent features in pages/app or extract genuinely shared responsibilities. No mandatory `entities`/`widgets` layers or public barrels.
- Use `@/` for `src/` consistently in TypeScript, Vite, and shadcn/ui; prefer configured absolute imports and direct internal imports.

## 4. React, State & UI

- State ownership: Auth Provider = session/auth resolution; URL = selected workspace; TanStack Query = server data; RHF/Zod = form input/validation; React local state = search/filter, dialogs, temporary drag state. No duplicated server-data store or Redux/Zustand.
- For new application code, prefer named exports, PascalCase component files, kebab-case non-component files, `useX` hooks, and `createX` factories, except established tooling/generated/test conventions. Avoid `any`, broad assertions, and business logic in purely presentational components.
- Keep card detail, member management, and creation in overlays. Do not render protected UI before auth resolution or owner actions before authorization is known.
- Reuse Tailwind/shadcn/ui patterns and shared utilities. Preserve accessible labels, visible focus, dialog/menu focus, error announcements, contrast, keyboard access, narrow-screen navigation, and non-drag status/order controls. Render user content as text, never raw HTML.
- Preserve form input on recoverable failures while access is valid. Match Zod and SQL input contracts: reject raw CR/LF in names/titles before trimming, count Unicode code points, preserve description whitespace, and validate untrusted URL parameters at appropriate boundaries.

## 5. Data, Auth & Security

- Use migrations. Public domain tables: `profiles`, `workspaces`, `workspace_members`, and `cards`, with Supabase `auth.users`.
- Enable RLS on all public domain tables; revoke default privileges and allow only required SELECT and RPC EXECUTE. Deny direct writes for every client role, including authenticated users. Enforce confirmed-user/workspace membership and role contracts on the server; test actual roles and execution privileges. Use SECURITY DEFINER only where necessary, with empty search_path, schema-qualified references, explicit authorization, and restricted execution.
- Atomically create profiles via signup trigger and workspaces with their owner membership. Only confirmed owners may add an existing confirmed user as `member` by exact UUID; check caller authorization before target existence, lock the workspace row, and recheck authorization without incrementing board revision. No email search, global profiles, invitation tokens, or role escalation. Owners/members manage cards; assignees must belong to the same workspace or be null.
- Do not mix automatic URL session detection with manual token exchange or automatically enter the protected app after confirmation. Do not expose raw Auth/SQL errors.
- Never expose service-role/secret keys in frontend bundles, source, logs, fixtures, or commits; preserve environment separation, migration safety, demo isolation, and private credential delivery. Production data changes, account/service configuration, and deployment require explicit authorization.

## 6. Board Consistency & Drag-and-Drop

### Ordering & concurrency

- Read revision and cards from the same authoritative snapshot. Use user-scoped Query keys: `['user', userId, 'workspaces']`, `['user', userId, 'workspace', workspaceId, 'members']`, `['user', userId, 'workspace', workspaceId, 'board']`, and a separate current-user profile key. Capture IDs, pass cancellation signals, and disable protected queries until context is resolved.
- All card writes use documented RPCs and workspace-level OCC: authorization, workspace row lock, recheck, `expected_revision`, input/relationship validation, atomic change, and revision increment only on actual changes. Preserve contiguous zero-based positions per status, deferrable uniqueness, and composite assignee FK. No partial writes, silent overwrite, or automatic rebase.
- Optimistically update only DnD and equivalent move controls; creation/edit/delete/member addition update after server confirmation. Use a synchronous board-wide guard across all card writes. Control refetches during drag/mutation, preserve snapshots, recover safely, and refetch authoritative data; block new affected card writes until reconciliation succeeds.

### Unknown outcomes & access boundaries

- Distinguish server rejection, unknown write outcome, transient refetch failure, uncertain read authorization, confirmed read-access loss, and session loss. Disable automatic retries for all writes.
- Keep minimal in-memory reconciliation context (session/resource, operation, target IDs, original creation UUID or card revision as applicable, pending/unknown outcome) independent of Dialog lifecycle. Prevent duplicate submissions and preserve affected write restrictions across Dialog closure and same-session workspace switches; resume via fresh authorized reads on return. Never expose another workspace's protected data, drafts, or notifications.
- For unknown outcomes, recheck authorized server state without inferring the original commit from current state alone. Require explicit review/new action as appropriate. Reuse the original UUID only for an explicit retry of the same creation intent while context is retained; never overwrite an existing ID or re-add an existing member. After full refresh/tab closure loses context, refetch, explain uncertainty as needed, and require a separate explicit action; no guaranteed deduplication, persistent request storage, or automatic resubmission.
- A write `ACCESS_DENIED` does not establish read-access loss. Stop affected writes/optimistic display, block affected protected UI/actions, and recheck session, membership/role, authorized reads, and target. While authorization is suspected/unverified (including recheck failure), do not show or restore old protected snapshots; offer safe recovery. Only ordinary transient refetch failure without authorization-suspicion signals may show still-authorized stale data; block affected writes until recovery.
- On confirmed workspace read-access loss or session loss, discard affected protected cache, request contexts, and editing/optimistic/drag state; return to the safe workspace list or authentication flow respectively.
- Preserve stale-form input where access is valid; show latest authorized values and require explicit review before resubmission. If a fresh authorized board lacks the target card, report it unavailable without inferring deletion/existence elsewhere; never automatically recreate it.
- On logout/account change, block protected UI, cancel queries, replace/remove the user-scoped QueryClient, and discard temporary state/request contexts. Isolate late mutation responses and notifications from other accounts. Token refresh alone is not account change.
- On workspace switch, discard prior drafts/drag/filter/overlays; no cross-workspace placeholder data. Retain only isolated same-session reconciliation context/write restrictions. Do not assume sent mutations can be canceled.
- Reflect other users' changes on revisit, window focus, or manual refetch; no Realtime or generic synchronization layer.

### Drag-and-drop

- Separate drag handle and card/status drop IDs. Calculate temporary ordering from the full snapshot/revision using pure functions; account for empty columns.
- Cancel/Escape/out-of-bounds/no-op drops must not write. Valid drop calls `move_card` once; cancel or reconcile if revision/context changes. Use the target index after removing the moving card from its source list.
- With search or assignee filters active, disable all status/order movement, including alternative controls, and explain filter clearing. Never compute full-board ordering from a filtered subset; base create/edit/delete on the authoritative full snapshot. Card DnD is P0; column DnD is not.

## 7. Git & Repository Safety

- The user performs all commits, pushes, GitHub Issue/PR creation or modification, and branch creation, switching, renaming, deletion, and merging. Codex must not perform these operations. Do not reset or force-push. Other external operations require explicit authorization.
- Confirm the actual repository, working directory, branch, HEAD, working tree, relevant prior changes, and installed scripts before editing. Follow GitHub Flow: stable, integrable `main`, purpose-specific branches for meaningful changes, and focused reviewable diffs. Do not bypass required checks or approval boundaries.

## 8. Project-Specific Verification & Reporting

- Run relevant installed checks close to implementation; reuse existing evidence only when commit, environment, and affected scope remain valid. Verify affected high-risk contracts: unauthorized direct requests; RLS/GRANT/RPC privileges and relationships; input validation; ordering/revision/no-op/rollback; independent-session concurrency; cache/account/workspace isolation; unknown outcomes and recovery. A single pgTAP transaction or mocked UI test does not prove real concurrency or server authorization. Never weaken policies, skip mandatory tests, or dilute assertions to pass.
- Use independent A/B/C sessions or browser contexts when required: A/B collaboration, C denied access. Distinguish Local/CI/Preview/Production. Local Mailpit does not prove real external email delivery; deployed routes, demo isolation, and reviewer access need actual environment evidence.
- Task completion, Issue closure, PR merge, CI success, or deployment link alone does not prove all applicable criteria. Report unmet criteria separately from unverified criteria.
- In addition to global reporting requirements, include verification environment/commit when available, actual artifact references, and required user actions/authorization. Distinguish actual implementation, verification, CI, and deployment evidence.
