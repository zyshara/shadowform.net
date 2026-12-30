# Shadowform architecture

## Dashboard masthead and raid tickets

Dashboard tickets are rendered server-side by calendar.js, with dashboard.css scoped to the dashboard. The shared raid-time browser module updates the date, countdown and clocks for each account preference. Guild pages continue using the existing summary markup. The owner explorer uses sample data and the same Horizon artwork.

## Running system

The [planner integration](phase-3b.md) is a gated server-rendered Express tenant. Its production path uses authenticated HTTPS to Strapi. The separate local pilot uses IPC and SQLite. The integration has not been deployed.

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

### Local identity linking

The local pilot supports Discord and Battle.net. Linking requires the original session, a provider-specific callback and authentication within ten minutes. Provider names are displayed without external identifiers.

### Character imports

The local US Forever import saves every level 60 character automatically. There is no main designation. Express requests wow.profile separately, verifies the linked Battle.net subject and sends filtered rows to the private worker. Strapi rechecks ownership and level, then updates sf-character records transactionally by account, identity, version, region and Blizzard ID (normalized name fallback). Missing characters become inactive on successful refresh. Guild membership remains unchanged.

### KDEN roster

The local pilot checks Forever US guild 35728 (KDEN, PvP Alliance) on startup and every 30 minutes while running. Only complete matching responses replace the private level 60 snapshot on sf-guild. The KDEN roster page is restricted to owners, explicit members and verified players. Imported current level 60 character IDs grant member access dynamically for snapshots up to one hour old. Guild rank grants no raid permissions. Explicit roles and raid eligibility remain separate.

### Planner and raid signups

Each player chooses one imported character per raid, with primary and optional flex role/spec. My Dashboard lists visible future events and open signups per membership. Owners and admins schedule single events at /raids/new. Start times use the America/Chicago server clock. Store UTC and show America/Chicago server time alongside browser local time. Default to guild-only with a 60-minute cutoff. Public and PUG-friendly guests need imported US PvP Alliance characters. Invite-only uses full imported names. Managers can mark attendance for 30 days from start. No recurrence or Discord event integration.

### Dashboard memberships

My guilds combines explicit memberships and fresh US Forever roster matches by character ID, deduplicated by guild key. Owner access alone does not imply membership. Dashboard character cards show guild, name and specs. Class composition stays on the guild page. Guilds lists memberships and links to individual guild composition, roster and raid pages. KDEN keeps /guilds/kden and other guilds use their encoded keys. The dashboard links to overviews. Character pages omit sync timestamps. Raid titles are required, all starts use server time, signup offsets combine days and minutes (default 0 days and 60 minutes), and attendance is always on.

### Raid placements

Officers place Available or Late signups in their primary or flex role, or on the bench. Seat reservations count against tank, healer and combined DPS limits before player confirmation. Only the signer may confirm the current placement. Bench is officer-only and requires explicit promotion. One placement per account, guild, template and NA reset week (Tuesday 07:00 America/Los_Angeles, Blizzard article 24320506). Multiple availability signups remain visible. Release a placement before moving runs. A past bench does not consume a seat.

### Signup specs

Primary and flex signup choices use Tank, Healer and DPS. The CMS raid policy supplies and validates the three Forever talent trees for each class. Role selection remains independent of tree choice.

### Guild appearance

The guild admin page at /guilds/:slug/admin allows planner owner, explicit guild admins and verified rank-zero guild masters to edit guild images. Guild master matching requires a current imported level 60 character and fresh Blizzard roster. This grants no scheduling or account permissions. Only guild viewers may fetch the images. The private sf-guild-image model holds center-cropped WebP images in local storage. The original file is discarded. Input limit is 5 MiB and 25 megapixels.

## Guild beta

New Discord registrations continue through a single-use Battle.net verification step. Existing Battle.net users must sign in directly and link Discord in Account. Battle.net login imports level 60 characters. Set SF_PLANNER_MODE to guild on both apps to open registration. Restore owner mode on both to restrict access. Other values disable the planner.
View As simulates a roster character through the existing calendar, with synthetic confirmation tickets. Only the planner owner can request it. A session-bound browser cookie selects the preview across tabs. The web app blocks writes during preview and replaces mutation form targets.
Planner type and spacing tokens live in server/auth/pilot/planner.css. Use Georgia for display text and system sans for body text. Masthead management buttons use adminLink.

## Weekly raid planning

The officer planner at /raids/:key?plan groups runs by guild, template and Pacific reset week. Signups are per character. Store private drafts by character ID in sf-raid settings. A revision check prevents stale writes. Publishing one run validates against live seats, preserves unchanged assignment tickets and asks newly assigned players to confirm. Bench entries never reserve a seat. Role counts are suggestions. Withdrawals, declined spots and edited signups clear the affected draft entry.

A character may hold one seat per guild, raid template and week. Separate characters on one account may take different runs when their intervals do not overlap. Check all guilds during publication, confirmation and time edits under a shared transaction lock. Start is inclusive, end is exclusive. Manual guests lack account links and are matched by normalized name. Default duration is 180 minutes. New schedules default to a 24-hour confirmation offset. Legacy raids retain confirmation until start. Missed deadlines leave the seat for officer review. Declines release it immediately. No schema migration is needed.

### Planner error handling

Horizon error pages render with static inline SVG and CSS independently of account state. Browser document requests use the relevant HTTP status. Keep the planner style policy compatible with both inline styles and same-origin composition.css.

Schedule forms submit three offsets. Express validates and converts them to integer minutes. The CMS prefers confirmMinutes over legacy hours and accepts old requests. Existing raids retain their cutoff, while new and duplicated raids default to 1440 minutes. No schema migration is needed.

Roster profile links use the guild roster route with a character name query because ordinary members do not receive other characters’ IDs. Resolve names only within the viewer’s authorized guild snapshot. A rename changes the profile URL. Profile specs are placeholders, independent of raid signup specs.

### Guild planner and unsigned characters

The guild planner route groups active runs by guild, template and reset week. Its roster comes from the same guild as the selected raid. Proposed members travel separately from indexed signup fields and live only in the private settings draft. The CMS rechecks the current guild roster, submitted class spec, invitation list and authenticated manager. Publication resolves the current Battle.net character owner on the server, checks overlaps, then creates an Invited row with a normal confirmation ticket for a seat. A bench placement has no ticket. Unlinked characters block publication until linked or removed. No account identifiers are accepted from the planner.

## Raid details

Upcoming and past raids share the roster renderer. Only published placements enable confirmations. The server forwards manager confirmations with revision checks to the CMS. Audit history is manager-only and rendered in browser local time.

Historical ?plan requests load only the requested run and use history.js with the shared composition stylesheet. Backfill creates a guild-only historical record before opening the editor. Review sends the roster and original revision in a single request. Future drafts use the separate composition client.

Time display is stored on the Shadowform account. Auto uses the device calendar for agenda rows and both labeled clocks on guild and raid views. Scheduling inputs always use Chicago server time. The guild directory displays in-game rank separately from planner access. Character links reuse guild profiles or the authenticated account's own imported character.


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

The historical editor in history.js keeps draft seat changes local until Review & Save. Spec icons fall back to class art when unavailable, and role overlays use the recorded assignment. Preserve unknown legacy trees on unrelated edits. Only explicit changes to the specialization or an incompatible role should clear a tree.

## Shared roster editor

The upcoming and historical planners share roster-editor.js. The web server checks raid management rights, resolves exact US Forever Battle.net profiles and replaces client verification fields before forwarding changes. Run scripts/test-roster-browser.cjs with playwright-core, Edge and PLANNER_CMS pointing to the CMS checkout.

## Planner reference pages

The owner routes share the account directory access boundary. The style guide reads planner CSS and the spec registry. Component examples use local browser controls without saving preferences. Guild history filters the authorized calendar before rendering.

## Component explorer

The owner-only explorer uses the shared style sheet and icon registry with separate sample renderers. Keep the status map in explorer.js aligned with reviewed designs. Preview frames allow same-origin inspection but no scripts or form submissions. Changes to controls are ephemeral.

### Dashboard signup sections
Keep My Upcoming Raids limited to the viewer’s upcoming signups. When two characters sign up for one run, the displayed assignment takes priority. Show both before placement, then only the assigned character for Confirm Spot and Confirmed, regardless of signup order. Keep the other signup intact.

Render one Signups Available panel per membership with a linked guild icon, name, optional banner, and visibility before the instance on each ticket. Keep host identities on individual tickets in My Upcoming Raids and Other Raids Available. Exclude already signed-up runs from both availability lists.

### Component skin changes
Keep padding, border widths, gaps and sizing in the base layout. Skins may change colors and shadows. Reserve border space with transparent borders and position decorative separators outside normal flow. Test matching element bounds across skins at desktop and mobile widths. Use an explicit size or layout option for intentional geometry changes.

## Character artwork

The character list, profile editor and owner explorer share specLandscape and static WebP assets. See [character artwork](character-art.md) for class palettes, role-aware Feral forms and the review workflow.
