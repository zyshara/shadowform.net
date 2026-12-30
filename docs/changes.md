# Change notes

## Character artwork

Winged Chapel and World Tree now share proportional cropping and ordered tints across character rows, profiles and the explorer. Feral silhouettes use the saved role. Unset specs use class colors. Other classes retain Horizon.

## Dashboard masthead and raid tickets

The signed-in dashboard now uses the Horizon masthead and rectangular raid tickets. Countdown labels use the displayed day and configured raid duration. Relative Time, Masthead and Action Menu are approved in the explorer. Icon-only controls center the SVG without an empty label.

## Raid and time previews

The owner-only Component Explorer now includes 22 components. Panel, Calendar Tile, Time, Raid Time and Raid Agenda are approved. Shared calendar tiles remain the default. Other new examples are in review. All data is illustrative. No dashboard migration or CMS change.

## Identity components

Approved WoW Icon & Frame, Character Identity, Spec & Role and Guild Identity in the owner explorer. Short spec labels and lavender PUG badges are the defaults. Raid Time remains in review. No planner page migrations.

## Explorer approval pass

Buttons, badges, iconography, tooltips and B2 panel headers are approved in the owner explorer. The SVG gallery replaces the font comparison. These examples remain isolated from live planner controls.

## Phase 1 component explorer

Eight interactive examples start in review. Owner access is required for the page and module, including during preview sessions where access is denied. No planner components have been migrated.

## Guild agenda and owner tools

Guild pages use dashboard signups, paired clocks and eight-row history pages. Admin Controls respects guild permissions. Style Guide and Components are owner-only and unavailable during View As.

## Specialization artwork

Replaced seven placeholder glyphs and added a separate Restoration Shaman image. Tests require a distinct local JPEG for every supported variant. New artwork comes from the Wowhead icon CDN.

## Character navigation

Guild leadership names link to guild roster profiles. Character records open on Upcoming Raids, followed by Raid History and Loot History.

## Unified roster and guest confirmation

The upcoming and historical planners share roster-editor.js. The web server checks raid management rights, resolves exact US Forever Battle.net profiles and replaces client verification fields before forwarding changes. Run scripts/test-roster-browser.cjs with playwright-core, Edge and PLANNER_CMS pointing to the CMS checkout. Seat moves and tank duty changes preserve confirmation. New placements and changed specs or base roles require confirmation.

## Account clocks and agenda

Add account time display, local calendar days, confirmation countdowns, character and spec rows, guild signup information and planner publication controls above the run name.

## Historical raid planning

Managers can backfill a run and edit attendance and seats together. Unsaved roster changes remain in the browser until review.

## Shared raid roster

Show personal placement above raid details, group and spec cards, role meters, status filters, manager confirmations, and a collapsed audit log. Use guild branding on the edit form.

## Guild raid picker and invitations

Managers can open scheduled rosters by instance and reset week, browse the guild alongside signups, and privately propose unsigned members. Only published seats request confirmation.

## Guild roster and profiles

Display guild rank and Raid Leader together, link names to roster profiles, reserve Main Spec and Off Spec for future data, and bound the leadership list.

## Raid scheduling controls

Group days, hours and minutes for duration, signup cutoff and confirmation cutoff. Use the run icon grid and raid instance selector. Keep officer notes restricted to existing raid managers.

## Horizon errors and planner styling

Serve illustrated 403, 404 and 500 pages for planner navigation. Permit same-origin stylesheets for the raid composition grid. Retain API and sign-in responses.

## Individual raid publication

Added private weekly drafts, character signups, per-run publication, configurable durations and confirmation deadlines, declines and cross-guild overlap checks. Deploy the CMS before the web tenant.

## Phase 3B

Added the isolated raid host, owner-only gate, authenticated CMS client, external session and OAuth state storage, secure host-only cookies and leased guild refresh. The local pilot keeps its loopback origin and in-memory login state. The SSR test uses the platform temporary directory on Windows. See [production integration](phase-3b.md) before enabling.

## Guild permissions and registration

The planner owner registers US PvP Alliance guilds from Guilds. Registered guilds are separate from verified memberships. The local pilot refreshes each Blizzard roster at startup and every 30 minutes, checking the guild ID on every sync. Guild Admin → Guild Leadership combines public Raid Leader labels and Planner Editor access. Rank 0 and rank 1 inherit editor access. Only the planner owner or guild master can grant additional editors. Raid Leader is cosmetic. Site admins have a separate badge and are omitted from the public leadership panel.

## Upcoming raid management

Managers open Manage groups on an upcoming raid. Drag or select two slots, choose primary or flex and optional tank duties, then save the full composition. Manual entries are separate from linked characters and do not confirm online. Removing a signup and cancelling a run each require explicit confirmation. Duplication opens the scheduling form with a blank start and no private notes, roster or placements. The pilot remains local.

## Guild admin panel

The guild admin page at /guilds/:slug/admin allows planner owner, explicit guild admins and verified rank-zero guild masters to edit guild images. Guild master matching requires a current imported level 60 character and fresh Blizzard roster. This grants no scheduling or account permissions. Only guild viewers may fetch the images. The private sf-guild-image model holds center-cropped WebP images in local storage. The original file is discarded. Input limit is 5 MiB and 25 megapixels.

## Signup specs

Primary and flex signup choices use Tank, Healer and DPS. The CMS raid policy supplies and validates the three Forever talent trees for each class. Role selection remains independent of tree choice.

## Weekly raid placements

Officers place Available or Late signups in their primary or flex role, or on the bench. Seat reservations count against tank, healer and combined DPS limits before player confirmation. Only the signer may confirm the current placement. Bench is officer-only and requires explicit promotion. One placement per account, guild, template and NA reset week (Tuesday 07:00 America/Los_Angeles, Blizzard article 24320506). Multiple availability signups remain visible. Release a placement before moving runs. A past bench does not consume a seat.

## Guild directory and scheduling

Guilds lists memberships and links to individual guild composition, roster and raid pages. KDEN keeps /guilds/kden and other guilds use their encoded keys. The dashboard links to overviews. Character pages omit sync timestamps. Raid titles are required, all starts use server time, signup offsets combine days and minutes (default 0 days and 60 minutes), and attendance is always on.

## Raid scheduling and attendance

My Dashboard lists visible future events and open signups per membership. Owners and admins schedule single events at /raids/new. The start defaults to Pacific/Honolulu input. Store UTC and show America/Chicago server time alongside browser local time. Default to guild-only, automatic confirmation, a 60-minute cutoff and attendance on. Public and PUG-friendly guests need imported US PvP Alliance characters. Guests require approval on PUG-friendly events. Invite-only uses full imported names. Available and Late use capacity in confirmation order. Bench is automatic. Composition counts are targets. Managers can mark attendance for 30 days from start. No recurrence or Discord event integration.

## Planner navigation

Dashboard retains character and guild summaries. Characters opens /characters for imports and refreshes. Guilds opens KDEN and keeps the roster accessible within the guild.

## Personal dashboard

My guilds combines explicit memberships and fresh US Forever roster matches by character ID, deduplicated by guild key. Owner access alone does not imply membership. The dashboard shows character levels inline. Class composition stays on the guild page. KDEN remains the only configured guild detail route.

## Per-raid signups

The member planner at /guilds/kden shows scheduling controls to owners and explicit admins. Events use Pacific wall time stored in UTC. Each verified member can sign up one of their matching characters per event, edit or withdraw before start. The private sf-raid record stores the required role and spec plus an optional complete flex pair per signup. Specs are free text. Guild rank and roster-wide role assignments have been removed. No PUG enrollment yet.

## Planner dashboard and roster roles

The server-rendered local planner uses /dashboard, /guilds/kden, /guilds/kden/roster and /settings. The owner and explicit guild admins can assign a raid role per Blizzard character ID through POST /guilds/kden/role. The worker checks the session actor and current roster. Guild raidRoles survive snapshot replacement and never grant account permissions. This pilot has no production routes or raid scheduling yet.

## KDEN roster

The local pilot checks Forever US guild 35728 (KDEN, PvP Alliance) on startup and every 30 minutes while running. Only complete matching responses replace the private level 60 snapshot on sf-guild. The KDEN roster page is restricted to owners, explicit members and verified players. Imported current level 60 character IDs grant member access dynamically for snapshots up to one hour old. Guild rank grants no privileges. Explicit roles and raid eligibility remain separate.

## Persistent level 60 characters

The local US Forever import saves every level 60 character automatically. There is no main designation. Express requests wow.profile separately, verifies the linked Battle.net subject and sends filtered rows to the private worker. Strapi rechecks ownership and level, then updates sf-character records transactionally by account, identity, version, region and Blizzard ID (normalized name fallback). Missing characters become inactive on successful refresh. Guild membership remains unchanged.

## Forever character preview

The signed-in character preview requests openid wow.profile separately from basic sign-in. The US Forever profile is read only after the linked Battle.net identity matches. Only display fields are held in the local session. No characters or guild memberships are written.

## Local Battle.net linking

The local pilot supports Discord and Battle.net. Linking requires the original session, a provider-specific callback and authentication within ten minutes. Provider names are displayed without external identifiers.

## 2026-12-27 — Local Discord login

Added a loopback-only sign-in pilot with state, PKCE, server sessions, logout and a private local Strapi worker. Simulated provider tests pass. Live consent still needs development credentials. See [setup](shared-accounts.md#discord-development-pilot-and-battlenet-linking).

## 2026-12-27 — Storage decision

Use the existing Strapi database for the pilot. The CMS feature branch now tests an internal identity and membership service. Express remains responsible for provider verification and sessions. Neither service is exposed to real users yet.

Use Git history for exact diffs. Record why behavior changed here. Keep proposals separate from shipped behavior.

## 2026-12-27 — Local shared account prototype

The [account design](shared-accounts.md) separates provider identity from guild permissions. The in-memory prototype tests account linking, single-owner privileges and cross-guild isolation. It is not mounted in Express.

## 2026-12-27 — Retire the old reset page

The wedding site was already absent from the tenant registry. Its remaining password reset page sent users to a retired subdomain and called an unmounted API. Remove the page and route. Leave shared auth disabled pending a new identity design. The companion CMS change retires the wedding collections.

## December 28, 2026 · Phase 4

New Discord registrations continue through a single-use Battle.net verification step. Existing Battle.net users must sign in directly and link Discord in Account. Battle.net login imports level 60 characters.

Guild pages now count raiders and keep scheduling in the header. Leadership rows stack on narrow panels. Only guild permissions display Site Admin.
Raid headers use the guild action layout. Signed-in players see links to their upcoming unconfirmed primary and flex placements above the banner.
Guild members can read attendance for non-cancelled guild, public and PUG raids in the last 30 days. Member history omits private fields and all management controls.
Planner owner can preview a guild character and role from the footer. Preview is read-only, scoped to one guild and uses no other account session.
Adopt Refined Shadowform typography, split raid dates and times, distinguish gold management actions from purple member actions, and place View As below the footer.
Dashboard upcoming raids identify the host with a guild icon or initial and omit composition totals. Guild signup panels show realm and faction above the guild and visibility alone per raid.
Dashboard guild raid lists retain the upcoming raid divider and omit the signup heading and composition totals.
Dashboard Agenda shows server date tiles, paired times, compact guild icons, raid type, size and actionable signup states. Historical group boards open read-only for everyone. Raid managers can switch to editing from the board heading.
Guilds uses banner cards for memberships and a separate list of other hosts with eligible open raids. Guild Registry remains owner-only.


### Character profiles
Your Characters uses only the current account import. Guild profiles use the authorized roster. View As stays read-only. Profile preferences seed new raid signups only. Attendance counts Present and Late in the last 30 days. Portraits use optional cached Forever media. Loot remains a placeholder.
\n\n### Forever role resolution, phase 1\nStrapi src/forever-specs.js owns class trees, role variants, icons and composition groups. From the web repo run `node scripts/sync-forever-specs.mjs ../shadowform-strapi-accounts` to regenerate the browser module. Append `--check` to verify parity. Ship Strapi first because signup choices now carry characterClass. Feral Combat requires Tank (Bear) or DPS (Cat). Preserve explicit historical assignments. Unknown and ambiguous choices have no inferred role. Profile role persistence and migrations remain pending.\n
### Character role storage, phase 2
Strapi adds private nullable mainRole and offRole to sf_character_profiles. After schema sync, bootstrap fills only null roles for Forever US tree names with one role across all registered classes. Ambiguous Feral Combat stays unresolved. No raid data changes. Legacy spec-only requests preserve matching saved roles, preferring the same slot. Role-aware requests require a valid role for each hybrid choice. Main and Off Spec can share a tree with different roles. Clearing a slot clears its role. Profile editing UI follows separately.

### Character role presentation, phase 3
Character profiles, personal cards and guild rosters use registry labels and role-specific icons. Unresolved Feral trees prompt for a choice. The editor saves canonical tree and role pairs and keeps Off Spec optional. Personal raid history uses the recorded role and spec independently of profile changes.

### Raid spec variants
Post the original spec and canonical role separately. Hybrid selections must match the registry. Draft assignments still reference primary or flex. Historical edits preserve unknown legacy values and existing duty labels. Test the dual Feral lifecycle in scripts/test-shared-accounts.js in the CMS. Verify registry parity before web release.

### Raid cancellation and deletion
Managers can cancel upcoming raids with a required public-to-viewers reason of at most 500 characters. Cancelled runs retain the original roster in storage but release conflicts and display a read-only notice. Guild masters and the site owner can restore future cancellations with placements and drafts cleared. Only those roles can soft-delete raids. Deleted runs are excluded from all planner reads and cannot be restored in the UI. Manual player entry and signup removal are immediate actions inside Raid Planner.

### Account directory and provider cards
Only the real planner owner can open /owner/accounts. View As is denied. Search runs locally in the browser. Directory rows contain join date, display tags, current linked level 60 characters, registered guild matches and spec choices. Provider subjects remain private. The optional sf_identity displayTag is updated after verified OAuth login, link, import or refresh only for a matching identity. Deploy CMS before web. No token retention or new scopes.

### Raid names and roster navigation
Pass the run icon through calendar, alternate run and history projections. Use raidTitle for display only. Roster links resolve against the visible host guild roster or the signed-in character. Unmatched players remain plain text.

## Historical seat editor

Historical roster editing now uses a party map with seat swaps, class and spec tooltips, and color-coded attendance. Generic Tank remains readable on older records. Officers can select Main Tank or Off Tank. Select a player to move them on the seat map, or drag directly between seats or into Unseated.
