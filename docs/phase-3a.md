# Raid planner infrastructure audit

28 December 2026 · Snapshot before production integration

## Hosting and release paths

| App | Runtime | Successful release | Release path |
| --- | --- | --- | --- |
| shadowform | US, heroku-24, one Basic web dyno, npm start | v151, c828d046 | GitHub main auto-deploy per repository runbook |
| strapi-shadowform | US, heroku-24, one Basic web dyno, npm run start | v81, 55fa3d03 | Push master to origin and then the Heroku remote |

Both release commits match the local production branch tips. Both feature/shared-accounts worktrees have additional commits and uncommitted work. Review and checkpoint both before deployment. GitHub integration settings were not independently verified. No planner release or production schema change was made during this audit.

The web app has no attached add-ons. The CMS owns the Essential-0 PostgreSQL 17.11 database. It reported 27.9 MB of 1 GB, 123 of 4,000 tables and 2 of 20 connections. Strapi configures a pool of 2–10. The sample leaves room for an owner beta using the existing apps and pool. Measure peak memory, response latency and connection use during rehearsal. Do not assume this snapshot proves capacity under load.

## Recovery and migration

Continuous Protection is enabled. The plan reports no rollback or fork support. A new manual PGBackup completed on December 28 at 08:46 UTC. No recurring logical backup schedule or previous restore was listed. Rehearse a restore to isolated PostgreSQL before release and take a fresh backup immediately before migration. Never restore over the live CMS as a first response.

The local pilot snapshot passed SQLite integrity and foreign key checks. It contains one account with two identities, two guilds, four raids, eleven signup entries and two guild images. Preserve stable account and guild keys, provider links, verified characters, guild leadership flags, raid keys, times, group order, confirmations and attendance. Reconcile counts and relations after an idempotent trial import. Exclude local login sessions, OAuth attempts and development secrets. Reconcile intervening local edits before cutover.

## Routing and next implementation

Heroku accepted raid.shadowform.net on shadowform. On December 28 the Squarespace CNAME matched the Heroku DNS target, automatic certificate management reported an issued certificate and HTTPS returned 404 as expected before deployment. The existing home and enchanting routes returned HTTP 200 during the audit.

1. Add the raid hostname to the tenant registry and mount an isolated Express router before general routes. Keep it disabled by default. Restrict the first enabled release to the verified owner. Keep server-rendered HTML and local assets. Test cross-host isolation, login callbacks and existing tenant routes.
2. Replace the local child process and SQLite-only worker with a narrow authenticated service in Strapi. Keep private account models inaccessible through generic CMS routes. Recheck guild and actor permissions on every mutation. Use the existing CMS pool for expiring session and OAuth state records with atomic single-use callbacks. Configure HTTPS-only, host-scoped cookies.
3. Configure separate production provider credentials and both callbacks under https://raid.shadowform.net/api/account/callback/ with discord and battlenet suffixes. Configure the verified owner key, service authentication and feature flag. These planner settings were absent from the production key inventory.
4. Schedule roster refresh with one writer, prevent overlapping jobs and alert on stale rosters. Test guild isolation, simultaneous placements, sign-out, restart survival and provider linking on PostgreSQL.
5. Deploy compatible CMS changes first with the planner gated. Verify the import and run owner checks before opening access. Disable the planner and invalidate its sessions if checks fail. Preserve CMS data and investigate before any data recovery.

References include [Heroku custom domains](https://devcenter.heroku.com/articles/custom-domains), [certificate management](https://devcenter.heroku.com/articles/automated-certificate-management) and [PGBackups](https://devcenter.heroku.com/articles/heroku-postgres-backups).
