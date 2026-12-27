# Change notes

## 2026-12-27 — Local Discord login

Added a loopback-only sign-in pilot with state, PKCE, server sessions, logout and a private local Strapi worker. Simulated provider tests pass. Live consent still needs development credentials. See [setup](shared-accounts.md#discord-development-pilot).

## 2026-12-27 — Storage decision

Use the existing Strapi database for the pilot. The CMS feature branch now tests an internal identity and membership service. Express remains responsible for provider verification and sessions. Neither service is exposed to real users yet.

Use Git history for exact diffs. Record why behavior changed here. Keep proposals separate from shipped behavior.

## 2026-12-27 — Local shared account prototype

The [account design](shared-accounts.md) separates provider identity from guild permissions. The in-memory prototype tests account linking, single-owner privileges and cross-guild isolation. It is not mounted in Express.

## 2026-12-27 — Retire the old reset page

The wedding site was already absent from the tenant registry. Its remaining password reset page sent users to a retired subdomain and called an unmounted API. Remove the page and route. Leave shared auth disabled pending a new identity design. The companion CMS change retires the wedding collections.
