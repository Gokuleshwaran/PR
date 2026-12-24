# System Monitoring Dashboard (SMD) — Claude Code Project Instructions

## 1\. Project identity and purpose

* Project: **System Monitoring Dashboard**
* Jira project key: **SMD**
* Repository: `system-monitoring-dashboard`
* Repository type: TypeScript monorepo
* Primary workflow: Jira-driven development using the organization's `engineering-ai-standards` Claude Code plugin.

Build a centralized system-monitoring platform for authorized physical computers and virtual machines. Users register monitored endpoints and view CPU, memory, GPU (where supported), disk, network, process, historical, alert, and recommendation data through a web dashboard.

This file contains project-specific context and constraints. Reusable engineering agents, skills, hooks, and organization standards are provided by the centrally installed `engineering-ai-standards` plugin. Do not copy or recreate those resources inside this repository unless explicitly requested.

## 2\. How to work in this repository

### 2.1 Jira is the source of work

* Use Jira project **SMD** for requirements and task tracking.
* Start work from the Jira Epic or User Story supplied by the developer.
* Retrieve the relevant issue and its linked/child issues using the connected Atlassian MCP integration.
* Read the issue description, acceptance criteria, status, comments, and relevant linked issues before proposing implementation.
* Do not invent missing requirements or silently resolve open product or technical decisions.
* If Jira access fails, report the exact failure and ask the developer how to proceed. Do not fabricate issue content.
* Do not create, edit, transition, assign, or otherwise modify Jira issues unless the developer explicitly approves that specific action.
* Jira access being connected does not itself authorize write operations.

### 2.2 Required development workflow

For each requested Jira task:

1. **Inspect the repository**

   * Check the current branch, working tree, existing files, package scripts, and project structure.
   * Preserve user changes. Never overwrite or delete existing work without approval.
   * This repository may be newly scaffolded; verify its actual state rather than assuming files exist.
2. **Understand the Jira work**

   * Read the requested Epic/Story and relevant parent, child, and dependency issues.
   * Summarize the requirement, acceptance criteria, dependencies, and out-of-scope items.
   * Identify ambiguities and conflicts with this file or previously approved decisions.
3. **Analyze and plan**

   * Use the relevant skills and subagents exposed by the installed engineering-standards plugin.
   * Delegate to suitable agents when useful; do not assume an agent has run unless it actually has.
   * Present the proposed technical approach, affected apps/packages, data/API changes, migrations, security implications, tests, and risks.
   * Identify any decisions requiring developer approval.
4. **Wait for approval**

   * Do not begin implementation until the developer explicitly approves the plan.
   * Ask for approval before changing an approved architecture decision, adding a dependency, running destructive commands, deploying, or modifying cloud resources.
5. **Implement**

   * Work only within the approved scope.
   * Follow the applicable organization standards and project rules.
   * Keep changes small and reviewable.
   * Update documentation and `.claude/OPEN\_DECISIONS.md` when an approved decision changes the project baseline.
6. **Verify**

   * Run relevant formatting, lint, typecheck, tests, and build commands that are available.
   * Report exact commands and outcomes.
   * Never claim a test, build, scan, or CI job passed unless it was actually run and passed.
   * Explain skipped checks and environmental blockers.
7. **Independent review**

   * Request an independent code review using the plugin's code-review capability where appropriate.
   * Address findings or explain why a finding is not applicable.
   * Do not treat the implementing agent's own statement as an independent review.
8. **Report**

   * Summarize files changed, behavior implemented, tests run, results, remaining risks, and any follow-up Jira work.
   * Do not update Jira status or add comments unless explicitly approved.

## 3\. Technology baseline

The approved technology direction is:

* **Frontend:** Next.js with React and TypeScript.
* **Backend:** Node.js, Express, TypeScript.
* **Database/platform:** Supabase PostgreSQL.
* **Monitoring agent:** TypeScript/Node.js, with Windows and Linux platform-specific collectors.
* **Agent local buffering:** SQLite.
* **Agent deployment:** native installation and Docker-based installation, subject to platform limitations.
* **Package manager/workspaces:** pnpm workspaces in a monorepo.
* **Runtime:** Node.js 22 LTS.
* **Validation:** Zod.
* **Testing:** Vitest and Playwright.
* **Code quality:** ESLint and Prettier.
* **Git hooks:** Husky.
* **CI:** GitHub Actions.
* **Source control workflow:** trunk-based development with pull requests and automated checks.

Do not create a separate React application alongside Next.js. Next.js is the React application framework.

Do not silently change the approved technology baseline. Present alternatives and obtain developer approval first.

## 4\. Intended repository layout

The approved monorepo layout is:

```text
system-monitoring-dashboard/
├── apps/
│   ├── web/                 # Next.js dashboard
│   ├── api/                 # Express API
│   └── agent/               # TypeScript monitoring agent
├── packages/
│   ├── shared-types/
│   ├── validation/
│   └── api-contracts/
├── supabase/
│   ├── migrations/
│   └── seed.sql
├── infrastructure/
│   ├── docker/
│   └── scripts/
├── docs/
├── tests/
├── scripts/
├── .github/
│   └── workflows/
├── .claude/
│   ├── rules/
│   └── OPEN\_DECISIONS.md
├── .husky/
├── CLAUDE.md
├── package.json
├── pnpm-workspace.yaml
└── tsconfig.base.json
```

This is the target layout, not permission to generate every directory or placeholder file without considering the current Jira task. Create only what is needed for the approved scope.

The central engineering-standards plugin supplies reusable agents and skills. Do not add duplicate `.claude/agents/` or `.claude/skills/` copies unless the developer explicitly requests project-specific resources.

## 5\. System architecture and data flow

The intended data path is:

1. A monitoring agent runs on each authorized Windows/Linux physical machine or VM.
2. The agent collects host metrics using platform-appropriate interfaces.
3. The agent normalizes and validates samples, batches them, and buffers unsent data in a local SQLite queue.
4. The agent sends authenticated outbound HTTPS requests to the Express API.
5. Express authenticates the agent, validates payloads, applies authorization and idempotency rules, and writes to Supabase PostgreSQL.
6. The Next.js dashboard calls the Express API to display machine lists, latest metrics, historical metrics, processes, alerts, and recommendations.
7. The backend analysis layer initially uses transparent rule-based logic. AI-assisted explanations may be considered later.

Security boundaries:

* The agent must not connect directly to Supabase.
* The browser/dashboard must not connect directly to agents.
* Do not expose Supabase service-role credentials to the browser or agent.
* The API uses the approved least-privilege database access approach described below.

## 6\. Machine identity — approved decision

**The machine's IP address is the primary key and machine identity. Do not create or introduce a separate `machine\_id` UUID.**

* Use PostgreSQL `INET` for the canonical IP value where supported.
* `machines.ip\_address` is the primary key.
* Machine-scoped tables reference `machines.ip\_address` as a foreign key.
* API and dashboard machine selection use the IP address.
* IP address is not merely a display attribute in this design; it is the selected identity key.
* If an agent reports a new IP that is not already registered, the current policy is to create a new machine record. The previous IP record and its historical data remain associated with the old IP; do not silently migrate or merge historical data.
* Do not silently update an existing machine's primary key when an IP changes.
* Hostname, MAC address, OS machine GUID, serial number, and agent ID are not replacements for the machine key. They may be metadata or authentication/audit attributes only where approved.

### Approved identity policy

* Release 1 is a single organization with a global IP-only key. A second agent claiming an IP held by an active agent is rejected and audited. Overlapping private ranges are unsupported.
* The agent reports one primary IPv4 from the default-route interface (admin-overridable). IPv6 is deferred; routes still canonicalize and URL-encode IPs.
* One active agent per IP. On an IP change, a new machine record is created and the agent is re-associated (audited); the old record is kept, marked offline/stale.

### Identity risks

IP-only identity has known limitations:

* Private IP addresses can repeat across separate networks or organizations (unsupported in release 1).
* DHCP, VPNs, network changes, and interface selection can change the reported address.
* A different device may later receive an IP previously used by another device.
* IPv6 has canonicalization and URL-encoding considerations.

These limitations are not permission to add a hidden machine UUID. Any change to the identity scope (for example a composite site+IP key) requires explicit developer approval.

## 7\. Agent identity and authentication

A separate `agent\_id` may identify an agent installation/credential for authentication, lifecycle management, and audit. It is **not** the machine primary key and must not be used as a substitute machine identity.

Approved lifecycle:

* Registration uses an admin-issued, one-time, expiring enrollment token.
* One active agent per IP.
* Loss/reinstall means the admin revokes the old agent and issues a new token.
* Credential rotation is on admin request; revoked credentials are rejected immediately.
* Do not assume an agent can safely claim any IP merely by sending it. Validate enrollment and authorization server-side.
* Store only credential hashes or secure verifier material server-side; protect secrets on the host using appropriate OS facilities or Docker secrets.
* Never log tokens.

Approved enrollment and credential policy:

* Every enrollment token carries a required `bound\_cidr`; the agent inherits it. An IP outside it is refused (`403 ip\_not\_allowed`) and audited. At most 5 IP changes per agent per 24 hours.
* Tokens (`smdt\_`) and credentials (`smdc\_`) are 256-bit random, stored as SHA-256 only, compared in constant time, and shown once.
* `credential\_revoked` is only answered to a correct credential of a revoked agent.
* There is no authentication cache in release 1 (never more than 5 seconds if one is added).
* Rotation is agent-generated and two-phase with a 10-minute grace period; the server never holds a credential in plaintext. Immediate rotation by the admin and revoke-plus-re-enroll are emergency paths.
* On the host: Linux file mode 0600 or systemd credentials, Docker secret, Windows DPAPI for the service account. The agent refuses to start rather than fall back to a readable file. The enrollment token is never a command-line value.
* Different agents reporting the same IP over time are shown to the admin as an association history; there is no merge or split.

## 8\. Functional scope

* Monitor physical machines and VMs.
* Support Windows and Linux.
* Support native agent installation and a Docker deployment path.
* Collect CPU, RAM, GPU where supported, disk, network, system details, and processes.
* Support both top CPU/RAM processes and a full process inventory.
* GPU: NVIDIA only in release 1; other GPUs report unsupported.
* Alerts: acknowledge-only, in-app.
* Roles: admin and viewer in a single team; no multi-tenancy.
* Default intervals (configurable server-side via heartbeat with floor/ceiling limits):

  * CPU/RAM sampling: every 2 seconds.
  * GPU and slower metrics: every 5 seconds.
  * Metric batch transmission: every 5 seconds.
  * Heartbeat: every 15 seconds.
  * Top processes: every 5 seconds.
  * Full process inventory: every 30 seconds.
  * Per-device detail (disks, network interfaces, GPUs): every 30 seconds; scalar totals stay at 5 seconds.
* Detailed metrics retention target: 30 days.
* Top-process history is stored at 5-second resolution for 24 hours, then one snapshot per minute until 30 days.
* Agent buffers offline data in SQLite and retries with bounded exponential backoff.
* Rule-based alerts/recommendations first; AI later.
* First release is read-only. Never kill processes, delete files, change host settings, or execute remediation automatically.

These are approved defaults/scope. Exact wire contracts and database schemas are defined and reviewed through the relevant Jira stories.

## 9\. Reliability and data correctness

* Include stable batch/event identifiers for idempotent ingestion; do not rely on IP alone for duplicate prevention.
* Use UTC timestamps and document whether timestamps represent sample time, batch time, or ingestion time.
* Preserve original sample timestamps when replaying queued data.
* Acknowledge only data successfully accepted/persisted according to the API contract.
* Use bounded local queue storage, retry/backoff, and a documented overflow policy.
* Validate metric ranges and distinguish unsupported/unavailable metrics from zero.
* Handle partial collector failures without fabricating values.
* Consider clock skew and out-of-order batches.
* Define process snapshot frequency and retention to avoid uncontrolled data growth.

## 10\. Security and privacy

* Monitor only machines the user is authorized to administer.
* Agent-to-backend communication must use HTTPS and authenticated agent credentials.
* Dashboard users authenticate through Supabase Auth or the approved auth integration; backend enforces ownership/roles.
* Apply least privilege to Docker mounts, host namespaces, service accounts, and file permissions.
* Do not collect process command-line arguments, environment variables, user content, or secrets by default.
* Do not run shell commands from metric payloads.
* Do not add remote process-control or arbitrary command execution features.
* Keep credentials and secrets out of source control, logs, frontend bundles, and agent payloads.
* Apply database constraints, indexes, retention, and access policies deliberately.

## 11\. Frontend direction

Proposed pages:

* Overview / machine inventory.
* Machine detail and live/latest resource view.
* Historical metric charts.
* Process explorer (top processes and full list).
* Alerts.
* Recommendations.
* Machine and agent settings.

The selected machine is identified by IP address. All machine-specific API requests must use the selected IP consistently. Do not use a hidden machine UUID.

Approved dashboard behavior:

* Poll roughly every 5 seconds for latest metrics; pause polling when the tab is hidden.
* Support bounded time windows: 15m, 1h, 6h, 24h, 7d, 30d.
* Use server-side downsampling for historical queries.
* WebSockets/SSE/Realtime are not part of release 1; do not introduce them without new approval.

## 12\. Backend direction

Expected modules:

* Dashboard user authentication and authorization.
* Machine registry.
* Agent enrollment and credential lifecycle.
* Heartbeat and agent configuration.
* Metric/process ingestion.
* Latest and historical metric queries.
* Alert and recommendation services.
* Rule-based analysis.
* Retention/aggregation jobs.

Approved API conventions:

* Prefix: `/api/v1`.
* Machine routes: `/api/v1/machines/{ip}/...`.
* Agent routes: `/api/v1/agent/\*`.
* RFC 9457 `problem+json` errors with request IDs.
* Cursor pagination.
* The API reaches the database through a direct pooler connection with a least-privilege `smd\_api` role (writes only through SQL functions) and holds no service-role key.
* Dashboard users are verified from their Supabase token and their role is loaded on every request, deny by default.
* A queued batch under an older IP is accepted under its collection-time IP only if `agent\_ip\_history` shows the agent held it.

Detailed request/response schemas are defined in `packages/api-contracts` through the relevant contracts stories.



## 13\. Git and change management

* Use trunk-based development as defined by the E1 Jira work.
* Work on a short-lived task branch when required by the repository's branch protection and team workflow.
* Use pull requests and required automated checks before merging to `main`.
* Do not force-push, rewrite shared history, bypass required checks, or merge without the required approval.
* Do not commit `.env` files, credentials, tokens, private keys, or generated secrets.
* Ask before installing dependencies, running destructive commands, deploying, or changing cloud resources.
* Do not push or create a pull request unless the developer has requested or approved that action.

## 14\. Project decisions and unresolved work

* `.claude/OPEN\_DECISIONS.md` is the project register for unresolved decisions.
* Do not silently resolve decisions recorded there.
* If a Jira issue conflicts with an approved decision in this file, stop and explain the conflict. Ask the developer which source should govern before changing code.
* If a newer Jira decision is explicitly approved by the developer, update this file and the decision register as part of the approved work.
* Do not infer approval from an issue being present, assigned, or marked completed.

## 15\. Required response for design or implementation work

When asked to design or implement an unresolved area:

1. State the current agreed baseline.
2. Identify decisions still open and any relevant Jira dependencies.
3. Present viable options and trade-offs where a decision is needed.
4. Recommend an option with reasons.
5. Ask the developer to approve the decision before locking it into code, migrations, or external configuration.

For ordinary implementation of an already-approved Jira story, present a concise plan and wait for explicit developer approval before editing files.

## 16\. Use of engineering-standards plugin

* Use the centrally installed `engineering-ai-standards` plugin for reusable agents, skills, and applicable engineering standards.
* Read the relevant skill instructions before working on a subsystem when the plugin exposes them.
* Use the appropriate available agents for Jira analysis, design, frontend, backend, database, testing, code review, and bug fixing as appropriate to the task.
* Do not assume a skill or agent exists under a particular slash-command name; inspect the available plugin capabilities and use their actual names and instructions.
* Do not duplicate central agents, skills, or standards in this repository.
* Project-specific rules belong in `.claude/rules/`; project-wide constraints belong in this `CLAUDE.md`.
* Organization-wide mandatory policy enforcement is managed outside this project repository; this file does not claim to enforce organization-managed settings by itself.

