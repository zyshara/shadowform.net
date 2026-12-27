# Shadowform architecture

## Running system

The [shared account design](shared-accounts.md) is a local prototype. It adds no live routes or CMS schema changes.

One Express process serves several React Router SSR applications. Hostnames, source paths, output directories and development ports live in `config/apps.json`. The server starts in `server.js`. Middleware and route registration live in `server/app.js`.

| Change | Start here | Check |
| --- | --- | --- |
| Add a tenant | config/apps.json, src, server/apps, server/routes, package.json | Give it distinct hosts, output and HMR port. Register its routes before the catch-all and add its production build. |
| Add an API | server/routes/api.js and server/apps/<tenant> | Use the tenant host guard. Verify authorization independently of the hostname. |
| Change CMS data | server/lib and the sibling strapi-shadowform repository | Check the schema and consumers in both repositories. Deploy compatible readers before retiring data. |
| Change login | server/auth/README.md and server/middleware/index.js | The shared registration proxy is disabled. No active reset page. |

## Enchanting

The Shadowform tenant serves `server/apps/shadowform/enchanting/index.html` directly at `/enchanting` before SSR. The repository copy is authoritative. Use the character export for names and effects. The last five array entries appear in New, newest first. Insert ordinary additions before that group. Featured is an independent flag.

Run `node scripts/update-enchanting-prices.mjs` for Forever US PvP Alliance house 110. A routine refresh changes only copper prices and the scan time. Preserve the last valid snapshot on validation failure. Check the cart, BOP exclusions and filters after catalog changes.

## Release

Check branch, remote and working tree. Fetch and fast-forward only. Run affected Vitest suites, build affected tenants and run `git diff --check`. Review the staged paths. GitHub main triggers the Heroku deployment. After an authorized push, verify the changed page, a neighboring route and the expected response on other tenants. Revert the specific commit if a rollback is needed. The CMS has a separate release process.
