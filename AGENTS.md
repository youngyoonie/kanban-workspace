# AGENTS.md

## 1. Project Overview & Scope

- Kanban Workspace is a lightweight, multi-user Kanban application designed for small teams. Each workspace represents a single board with three fixed workflow statuses: `todo`, `in_progress`, and `done`. Users may belong to multiple workspaces.
- Do not introduce additional project, board, or column entities beyond the established domain model.
- The repository follows GitHub Flow with an integrable `main` branch.

## 2. Architecture & State Management

- Organize application code into four layers with clear responsibilities:
  - `src/app`: application composition, providers, routing, layouts, and global styles.
  - `src/pages`: route-level screens and feature composition.
  - `src/features`: domain-specific UI, API contracts, models, validation, and business logic.
  - `src/shared`: domain-agnostic infrastructure, API clients, UI components, utilities, and configuration.
- Maintain the dependency direction `app → pages → features → shared`. Higher layers may depend directly on lower layers. Do not introduce upward imports, circular dependencies, or direct coupling between feature internals.
- Compose independent features at the page or application level. Keep domain-specific logic, validation, and data mapping within the owning feature. Keep board-ordering calculations pure and independent of UI and network concerns.
- Use the configured `@/` path alias consistently.
- Maintain explicit state ownership:
  - Auth Provider: authentication state, session management, and initial authentication resolution.
  - URL: selected workspace.
  - TanStack Query: server state, caching, mutations, and revalidation.
  - React Hook Form and Zod: form state and validation.
  - React local state: transient UI state, including search, filters, dialogs, and drag interactions.
- Do not duplicate server state in separate client-side stores.

## 3. Technology & Implementation Conventions

- Use npm and maintain a single `package-lock.json`. Do not introduce alternative package managers or competing lockfiles.
- Apply the global JavaScript and TypeScript naming and export conventions, and the established ESLint, Prettier, and React Refresh rules.
- Use the established UI primitive and drag-and-drop API families consistently. Do not mix different families within the application.

## 4. Data Integrity & Security

- Enforce authentication, authorization, and workspace isolation at the database and API boundaries. Validate account confirmation, workspace membership, role permissions, and workspace-scoped data relationships using trusted server-side information.
- Enable Row Level Security (RLS) on all public domain tables. Revoke default privileges and grant only the required read and RPC execution permissions. Prohibit direct client writes, including those from authenticated users, and perform domain mutations exclusively through authorized RPCs.
- Enforce workspace membership and role-based permissions:
  - Only confirmed workspace owners may add existing confirmed users as members by exact user UUID.
  - Only confirmed workspace owners and members may manage cards within their authorized workspace.
  - Card assignees must belong to the same workspace or be unassigned.
  - Do not expose global user directories or email-based user discovery. Prevent unauthorized role escalation and cross-workspace access.
- Require an empty `search_path` for `SECURITY DEFINER` functions, in addition to the global privileged-function security requirements.
- Manage database changes through version-controlled SQL migrations. Keep the database schema, generated types, validation rules, and RPC contracts consistent.
- Create user profiles atomically with account registration and workspaces atomically with their owner memberships.
- Isolate protected queries, cached data, drafts, and asynchronous responses across accounts and workspaces.
- Follow the established authentication and session flow. Do not mix automatic URL session detection with manual token exchange or automatically enter the protected application after email confirmation.
- Preserve demo account isolation across environments.

## 5. Board Consistency & Failure Recovery

### Data Consistency & Concurrency

- Read board data and its revision from the same authoritative server snapshot. Scope protected query keys by user and, where applicable, workspace. Capture the relevant identifiers, pass cancellation signals, and disable protected queries until the required authentication and workspace context is resolved.
- Enforce workspace-level optimistic concurrency control (OCC) for all card mutations through documented, authorized RPCs:
  - Verify authorization, lock the workspace row, and recheck authorization after acquiring the lock.
  - Validate the `expected_revision`, inputs, and data relationships.
  - Apply changes atomically and increment the board revision only when an actual card change occurs.
  - Preserve contiguous, zero-based card positions within each workflow status. Enforce deferrable uniqueness for card positions and a composite foreign key for workspace-scoped assignees.
  - Prevent partial writes, silent overwrites, and automatic rebasing.
- Allow optimistic updates only for drag-and-drop and equivalent card movement controls. Apply card creation, editing, deletion, and member addition updates only after server confirmation.
- Use a synchronous, board-wide mutation guard across all card writes. Control refetching during drag interactions and mutations, preserve recovery snapshots, and reconcile with authoritative server state before allowing new affected card writes. For member addition, lock the workspace row and recheck authorization without incrementing the board revision.

### Failure Recovery & State Isolation

- Distinguish server rejection, unknown mutation outcomes, transient refetch failures, uncertain read authorization, confirmed read-access loss, and session loss. Disable automatic retries for all write operations.
- Maintain minimal in-memory reconciliation context independently of dialog lifecycle, including session and resource identifiers, operation type, target identifiers, the original creation UUID or card revision as applicable, and pending or unknown outcomes. Prevent duplicate submissions and preserve affected write restrictions across dialog closure and same-session workspace switches.
- Reconcile unknown mutation outcomes through fresh, authorized server reads. Do not infer whether the original mutation committed from the current server state alone:
  - Require explicit user review and a new action before retrying or resubmitting the affected operation.
  - Reuse the original creation UUID only when explicitly retrying the same creation intent while its reconciliation context remains available.
  - Never overwrite an existing identifier, duplicate an existing membership, persist pending requests, or automatically resubmit mutations.
  - After a full refresh or tab closure, obtain fresh authoritative data, communicate uncertainty where necessary, and require a separate explicit action without assuming guaranteed deduplication.
- Do not treat a write `ACCESS_DENIED` response as proof of read-access loss. Suspend affected writes and optimistic display, block affected protected UI and actions, and revalidate the session, membership, role, authorized reads, and target resource.
- Never display or restore protected snapshots while authorization is suspected or unverified, including when authorization revalidation fails. Offer a safe recovery path. Previously authorized stale data may remain visible only during ordinary transient refetch failures without authorization-related warning signals. Keep affected writes blocked until recovery succeeds.
- Preserve form input during recoverable failures while access remains authorized. Present the latest authorized values and require explicit review before resubmission. If a target card is absent from a fresh board snapshot, report it as unavailable without inferring deletion or existence elsewhere, and never recreate it automatically.
- Maintain strict state isolation across access and context changes:
  - On confirmed workspace read-access loss or session loss, discard affected protected cache, reconciliation context, drafts, optimistic state, and drag state. Return to the safe workspace list or authentication flow as appropriate.
  - On logout or account change, block protected UI, cancel queries, replace or remove the user-scoped QueryClient, and discard temporary state and reconciliation context. Isolate late mutation responses and notifications from other accounts. Do not treat token refresh alone as an account change.
  - On workspace switch, discard previous drafts, filters, overlays, and drag state. Never display another workspace's placeholder data, protected content, or notifications.
  - Retain only isolated same-session reconciliation context and affected write restrictions across workspace switches. Resume reconciliation through fresh authorized reads when returning to the workspace, and never assume that dispatched mutations can be canceled.

### Card Ordering & Board Synchronization

- Calculate temporary card ordering from the complete authoritative board snapshot and its revision using pure ordering functions. Handle empty columns, keep drag handles and card/status drop target identifiers distinct, and calculate the target index after removing the moving card from its source list.
- Treat canceled interactions, Escape key cancellation, out-of-bounds drops, and no-op drops as non-mutating interactions. Call the `move_card` RPC exactly once for a valid drop, and cancel or reconcile the interaction if the board revision or active context changes.
- Disable all card status and ordering operations, including non-drag alternatives, while search or assignee filters are active. Explain how to restore movement by clearing filters. Never derive board ordering from filtered or incomplete data, and base card creation, editing, and deletion on the full authoritative snapshot.
- Reflect other users' changes through revalidation on workspace revisit, window focus, and manual refetch. Do not introduce Realtime, Presence, generic synchronization layers, or advanced conflict-resolution mechanisms.

## 6. UI & Interaction Contracts

- Use Korean consistently for all user-facing application text, including labels, validation messages, error feedback, and recovery guidance.
- Reuse established Tailwind CSS and shadcn/ui patterns, shared components, and styling utilities.
- Keep card detail views, member management, and creation flows within overlays. Follow established interaction and component composition patterns.
- Do not expose owner-only actions before the required authorization is confirmed.
- Provide accessible, non-drag alternatives for changing card status and ordering. Apply the same authorization, ordering, concurrency, and filtering constraints to both drag-and-drop and alternative controls.
- Render user-generated content as text, never as raw HTML.

## 7. Project-Specific Verification

- Verify affected Kanban Workspace contracts through success and failure scenarios:
  - Authentication, account confirmation, workspace membership, role permissions, workspace isolation, unauthorized direct requests, and effective RLS, GRANT, and RPC execution permissions under actual client roles.
  - Rejection of unauthorized direct client writes, invalid inputs, and invalid workspace-scoped data relationships; database constraints, transactional atomicity, and rollback behavior.
  - Card ordering invariants, revision handling, no-op behavior, and concurrent mutations.
  - Protected cache, account and workspace isolation, late asynchronous responses, and reconciliation across workspace switches.
  - Unknown mutation outcomes, authorization uncertainty, duplicate submission prevention, and failure recovery.
- Use independent user sessions or browser contexts where required. Verify authorized collaboration between users A and B and denied access for unauthorized user C when applicable.
- Obtain actual environment evidence for applicable deployment configuration, SPA routing and fallback behavior, authentication redirects, external email delivery, demo account isolation, and reviewer access.
- Do not treat a single database test transaction as proof of real concurrency or local email testing as proof of external email delivery.
