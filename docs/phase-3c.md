# Owner beta · December 28, 2026

CMS a8e99ba and web aab5c3a deployed with the planner disabled. Backup b002 restored to isolated PostgreSQL 17 with 123 public tables. Temporary restore data removed. Heroku backup b003 completed before the schema change.

Imported the Phase 3C SQLite snapshot after a successful rollback trial. All planner tables matched on repeat verification. PostgreSQL is now authoritative. Local preview changes do not sync. Use the AWS RDS regional CA bundle for verified operator connections.

Enabled owner mode on the CMS and then the web tenant. Verified service authorization, owner lookup, rejection of unknown identities, both guild updates, protected dashboard and both outbound OAuth redirects. The existing development clients are shared with production by owner choice. Keep both local and hosted redirects registered. Coordinate credential rotation across both environments.

Remaining manual checks include provider consent and callback completion for both logins, logout and a session spanning a restart. Keep registration closed. See phase-3b.md for the disable procedure. The familytree hostname did not resolve before the web deployment and DNS was unchanged.
