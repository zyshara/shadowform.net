# Shared Shadowform accounts

Local design and executable prototype · 2026-12-27 · Shadowform · feature/shared-accounts

## Purpose

A player can register before joining a guild. One account can use Discord and Battle.net, with different permissions in different guilds. Future applications can reuse the account ID without inheriting planner privileges. No public login route is active yet.

## Architecture

The first client is the proposed raid tenant. Express owns OAuth callbacks and sessions. The sibling Strapi feature branch owns account, identity, guild and membership persistence through an internal service. Leave the legacy local registration proxy disabled. No CMS API token, content editor role, or Strapi JWT grants planner access.

The executable model in `server/auth/prototype/accounts.js` starts with **already verified** identity data. It models account and guild invariants using temporary SQLite tables. The fixture accepts internal IDs for testing. Never expose it directly over HTTP. There is no login bypass or seed account in the running site.

### Sign-in flow proposed for the first web client

1. A user starts login on the raid host. An allowlisted provider adapter starts an authorization code flow with an exact registered callback. Bind single-use state to the initiating browser, tenant, provider, action and, for linking, the current account. Use PKCE where supported. Expire attempts after ten minutes. Permit only local, allowlisted return paths.
2. The callback consumes state, checks the initiating session and exchanges the code server-side. Retrieve the provider's stable user ID as text. Discord needs only identify for login. Verify Battle.net's exact account response with a development application before implementing its adapter. Don't use a BattleTag, display name or email as an ID.
3. Resolve the unique (provider, subject) pair transactionally. An unknown identity in sign-in mode creates a new account. Offer existing users a link to sign in with their original provider first. In link mode, require recent authentication and attach only an unused identity to that same account. Conflicts stop the operation. Never automatically merge accounts.
4. Issue a new opaque host-only session cookie with Secure, HttpOnly, SameSite=Lax and Path=/ in production. Persist only its digest, account ID, application, expiry and revocation state. Keep provider tokens out of browser storage, logs and URLs. Strip callback query strings from request logging. Reject cross-origin mutations and require CSRF protection. Recheck account and membership state on every private request.
5. Access to another tenant requires its own session. Reuse the provider identity mapping. A central login broker can be added later if seamless sign-on is required.

### Proposed HTTP contract

| Request | Expected behavior |
| --- | --- |
| POST /api/account/login/:provider | Start sign-in. Allow Discord and Battle.net only. |
| GET /api/account/callback/:provider | Verify a pending sign-in or link attempt, rotate the session and redirect. |
| GET /api/account/me | Return the current account, linked provider names and memberships visible to this app. |
| POST /api/account/link/:provider | Begin explicit linking after reauthentication. |
| DELETE /api/account/link/:provider | Require recent authentication and another usable login. Revoke other sessions. |
| POST /api/account/logout | Revoke the session and clear its cookie. |
| POST /api/guild-requests | Accept an authenticated user's request for review. No immediate guild rights. |
| POST /api/guild-requests/:id/approve | Planner owner only. Atomically approve once, create the guild, grant its first admin and write an audit event. |
| PUT /api/guilds/:guildId/officers/:accountId | Planner owner only. Require an existing membership and a boolean enabled flag. |

Missing session returns 401. Hide inaccessible guilds with 404. Deny unauthorized operations inside visible guilds with 403. Use 409 for identity or membership conflicts without disclosing another user's details.

## Decisions

| State | Decision | Reason and trade-off |
| --- | --- | --- |
| Tested locally | One immutable ID, at most one identity per provider per account | Linking a second provider preserves all memberships. A second account at the same provider needs a future replacement flow. |
| Tested locally | Single planner owner from trusted configuration | Register normally, verify the intended account privately, then configure its UUID. Missing configuration grants no owner. Recovery requires an operator. |
| Tested locally | Only the owner promotes officers. Officers can admit ordinary members in their own guild | No global admin flag on a shared user. Preserve at least one active officer per guild. |
| Local pilot | Strapi-managed collections on the existing CMS database | Reuse the CMS connection pool and backups. Test transactions and concurrent links against isolated PostgreSQL before release. |
| Proposed | No historical account merge on launch | If Strapi users need access, add a separately verified association. Never import password hashes or assume matching emails establish ownership. |

## Verification and release

### Discord development pilot and Battle.net linking

Use sibling checkouts named `shadowform-accounts` and `shadowform-strapi-accounts` on their respective `feature/shared-accounts` branches. Install each lockfile with `npm ci`. This pilot runs independently of the deployed app.

1. Register a Discord development application. Save the exact redirect `http://127.0.0.1:3100/api/account/callback/discord`. Use a confidential client. The pilot requests only `identify`.
2. Set DISCORD_CLIENT_ID and DISCORD_CLIENT_SECRET in the web feature checkout's ignored .env file. No production .env or bot token is needed.
3. Run `npm run dev:accounts` in the web checkout and visit `http://127.0.0.1:3100`. Restart after configuration changes. Check that signing out invalidates the previous session and a second login returns the same internal ID at /api/account/me.
4. Run `npm test -- server/auth` for simulated OAuth and permission tests. Keep the actual Discord callback test separate.

Express spawns the sibling Strapi worker over process IPC, with no CMS HTTP listener. Account records persist in that checkout's ignored development SQLite file. Sessions are local to the web process for eight hours. The cookie uses loopback HTTP. Do not expose this server through a tunnel or deploy it. Production requires HTTPS, Secure cookies, shared session and state storage, and an authenticated transport between the separate Heroku apps.

Run `npm ci` and `npm test -- server/auth/prototype` under the repository Node version. Test identities are synthetic and all records disappear when each test finishes. No environment file is needed.

Before any production rollout, test callback replay, wrong-host redirects, account blocking, session expiry, concurrent linking and guild isolation. Provision separate development and production OAuth applications. Trial additive migrations on a disposable PostgreSQL database with a verified backup and restore procedure. Deploy behind a disabled feature switch, test both providers with the owner, then invite a second guild. Roll back by disabling the routes and revoking affected sessions while preserving account records.

## Handoff

The in-memory Express fixture remains a behavior reference. Real Discord login and planner owner access have been verified locally with Strapi. Set SF_PLANNER_OWNER_ID in the ignored web .env to the verified owner's internal account UUID. The development worker receives only this role setting, and tests ignore it. Restarting clears sessions. Never grant ownership automatically on first login.

Battle.net uses the authorization code flow and openid scope. Register http://127.0.0.1:3100/api/account/callback/battlenet and set BATTLENET_CLIENT_ID and BATTLENET_CLIENT_SECRET alongside Discord in the web .env. Restart the pilot. Sign in with the existing provider first and link the other provider within ten minutes. A standalone login with an unknown identity creates a separate account. Verify both logins return the same account and role. Both logins resolve to the same local owner after a one-time duplicate-account merge. To test the US Forever profile, sign in and choose Import characters. Live preview succeeded. The first persistent import requires a fresh authorization. Only level 60 characters are saved. No production migrations, email, DNS, costs or Heroku changes are part of this prototype.

References: [Discord OAuth2](https://docs.discord.com/developers/topics/oauth2), [OAuth security guidance](https://datatracker.ietf.org/doc/html/rfc9700), [OWASP authorization guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html).
