# Private planner rollout

Status on December 28, 2026 — integrated on the two feature branches. No production deployment or import. DNS and TLS verified. The existing production app returns 404 on the raid host.

## Boundaries

Only raid.shadowform.net reaches this server-rendered app. No new Vite build is required. The production entry point mounts it before existing API and SSR handlers. The planner returns 404 by default. Incomplete enabled settings fail closed. A public sign-in page can be shown in owner mode. The CMS checks the provider identity against the pre-existing owner before opening a session. A new login cannot register another account during the private beta.

The hosted web app sends explicit operations to the CMS over HTTPS using a dedicated bearer credential and rejects redirects. Use the canonical CMS origin. The browser never receives the service token. The eight-hour session and ten-minute OAuth attempt use separate Secure, HttpOnly, host-only cookies. The database stores digests of browser tokens, not raw cookies. Provider tokens are not persisted. A database lease prevents overlapping roster refreshes. The existing cron switch controls startup, with one pass at startup and subsequent passes every 30 minutes.

## Settings for the approved rollout

| Scope | Variable | Purpose |
| --- | --- | --- |
| Both apps | SF_PLANNER_MODE | Leave unset while staging. Only the literal owner enables the beta. |
| Both apps | SF_PLANNER_SERVICE_TOKEN | Same dedicated random secret with at least 32 bytes of entropy encoded as base64url. Keep separate from CMS API and JWT keys. |
| CMS | SF_PLANNER_OWNER_ID | Verified internal account UUID from the source snapshot. Never assign ownership from first login. |
| Web | SF_PLANNER_CMS_URL | Bare HTTPS CMS origin without /api, credentials or query parameters. |
| Web | DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET | Production Discord application. |
| Web | BATTLENET_CLIENT_ID, BATTLENET_CLIENT_SECRET | Production Battle.net application with Forever profile access. |

Register the exact callback URLs below. Keep local development clients separate.

- https://raid.shadowform.net/api/account/callback/discord
- https://raid.shadowform.net/api/account/callback/battlenet

## Cutover checklist

1. Review both feature worktrees, including untracked source files. Exclude secrets and database files. Verify a fresh production backup and rehearse its restore on a separate target before schema changes.
2. Deploy the CMS with the gate off. Confirm existing content and health checks. Deploy the web tenant disabled and verify the other tenants and enchanting catalog.
3. Pause local edits and take a new SQLite backup. Run the CMS checkout's scripts/migrate-planner.js with the backup path and an explicit SF_IMPORT_DATABASE_URL. Use a trusted TLS chain for a remote target. The default performs a transaction and rolls it back. It never reads DATABASE_URL. Only an approved cutover may use --apply with SF_IMPORT_CONFIRM matching the target hostname. Target planner tables must be empty or identical. An exact repeat makes no changes. Never use this to overwrite changed production records.
4. Compare both guilds, identities, ownership, artwork, roles, placements and attendance. Verify the current snapshot separately from the earlier rehearsal. Enable CMS owner mode first and web owner mode last. Verify both providers, cross-restart sessions, logout, roster refresh, a denied non-owner login and unrelated hosts. No additional paid services are assumed.
5. To stop access, disable the web and CMS flags. Revoke active planner sessions and attempts before re-enabling after an incident. Reverting application code does not restore data. Avoid rolling back to a CMS version that would remove populated tables.

The rehearsal used local PostgreSQL 17, isolated SQLite and mocked OAuth exchanges. It did not exercise live provider callbacks, a production backup restore, hosted load or a Heroku deployment.
