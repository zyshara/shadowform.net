# Raid planner requirements

Shared behavior for upcoming drafts and historical corrections.

## What each screen owns

| Source | Meaning | What an edit changes |
| --- | --- | --- |
| Character profile | Main Spec and optional Off Spec, each paired with a role | Defaults for future signups |
| Raid signup | Preferred spec and role, plus an optional alternate for that run | The player's offer for this run |
| Officer assignment | Selected spec, role, tank duty, placement and seat | This run's draft, then its published roster |
| Historical record | Spec, role, duty, seat and attendance actually recorded | A correction to one past run |

The signup form starts with profile defaults. The player may replace either choice or clear the alternate. Never fill a deliberately empty alternate from the profile after submission. A profile edit must not rewrite signups, assignments or history. Preserve the submitted choices when an officer changes the assignment. Compare by both spec and role, including Feral Combat as Cat DPS or Bear Tank.

## Shared roster

- Use the same header, time preferences, player search, party grid, counts, seat map, swap preview, drag and drop, undo and review layout. Keep run identity visible when switching groups.
- Use class-colored character names and a separate neutral gold PUG badge. PUG indicates guest status. Account linkage determines whether a player can respond online.
- Show spec and role icons. Fall back to class and role for unknown specs. Tooltips expose names, including on keyboard focus.
- The existing planner stores tank duty separately. Tank is a role. Main Tank and Off Tank are optional officer assignments. Never infer duty from signup order, spec, party or seat. Allow clearing duty. Clear it when changing away from tank or releasing the assignment. Enforce at most one of each duty per run when publishing. Legacy duty strings are not specs.

## Upcoming

- Signed Up lists signups for the active run. Guild Members provides access to unsigned guild characters. Unsigned additions should be identifiable as invitations, not volunteered signups.
- Use Preferred and Alternate in the signup form. Reserve MS and OS for character profiles only. Always show the active spec and role below the name. If an alternate was submitted, a compact switch on the right changes the draft choice. The card opens the seat editor.
- Use one Role selector including Main Tank and Off Tank. Keep Specialization beneath it. In upcoming raids, show Signed up as above Role in the left column. Drops place or swap directly without opening the editor. Default an unspecified seated tank to Off Tank only when that duty is vacant. Otherwise leave duty unset. Use one Add Player button beside Guild Members. Omit individual plus signs. Keep profile defaults out of the modal. An explicit officer override allows a class-valid spec and role outside the signup. Keep the original offer visible and flag overrides at review. A different duty should not change the chosen spec.
- Keep existing draft persistence, per-run publication, bench eligibility, overlap and character lockout checks. A player confirms a published placement. Bench and manual entries do not receive online confirmation requests.
- Request fresh confirmation on publication for a new spot, promotion, spec change or base role change, including an explicit override outside the submitted choices. Preserve confirmation for seat-only changes and Main Tank / Off Tank duty changes. Manual guests have no online confirmation.

## Guests and character lookup

Search the authorized pool or resolve an exact US Forever Alliance PvP level 60 profile through Battle.net. Never expose account handles. At publication link by verified character ID only when one eligible account matches and visibility permits. Guild-only outsiders and guests without a verified match stay manual. Invite-only runs require an explicit invitation.

## Historical

Show only the recorded spec, role and tank duty. Omit profile preferences, signup alternatives, bench confirmations and publishing. Preserve attendance states and unknown legacy values on unrelated edits. Allow guest backfill. Review and save corrections to one run without notifications. Record who changed what in the raid audit log.

## Verification

1. A warrior with Fury and Arms defaults offers Protection and Fury. Assign Off Tank explicitly, swap to Fury and verify duty clears. Profile and signup remain unchanged.
2. Clear an alternate at signup. Change the profile later. Verify the planner still shows only the submitted choice.
3. Test Feral Cat and Bear, unknown specs, single-choice signups, duplicate duties and a choice outside the signup.
4. Test linked guests, manual PUGs, duplicate characters, member visibility, bench promotion, cross-run conflicts and declined placements.
5. Verify the upcoming-to-history transition preserves actual assignment and attendance. Test edits, undo and review at 10, 20 and 40 players on desktop and mobile.

## Returning players to the pool

The upcoming editor places Signed Up, Guild Members and Add Player together. Omit plus signs on the pool cards. Dropping a seated or benched player onto the pool releases their draft placement and tank duty while preserving their signup. Unsigned guild members return to Guild Members. Undo restores the previous placement. Keep this separate from removing a signup.

Keep Bench as a distinct status for explicitly designated standby players. Show it at the bottom of the upcoming roster pane, below the party grid and separate from Signed Up. Unplaced signups have no standby obligation. Bench does not trigger confirmation until promotion and does not block another run.

## Regression checks

- Run `node --test scripts/raid-regression.test.js` in the Strapi repo. These unit tests use synthetic records and stub writes. Also run the existing isolated shared-account integration checks.
- Run `npm test -- server` in the web repo. Tests include player visibility, role and spec display, confirmation controls, and attendance transitions.
- Run node scripts/test-roster-browser.cjs with Edge, playwright-core and PLANNER_CMS set to the CMS checkout.
- Display spec icon, spec name, middle dot, role icon and role name in that order in each combined label.
