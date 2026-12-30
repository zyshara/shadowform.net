# Character artwork handoff

## Starting point

Work in the shadowform-accounts checkout, branch feature/shared-accounts. Read AGENTS.md and check git status and origin/main first. The sibling shadowform.net checkout may have unrelated enchanting edits. Keep those and the local preview scripts out of releases.

Priest and Druid are approved. Remaining WoW Forever classes are Warrior, Paladin, Hunter, Rogue, Shaman, Mage and Warlock. Ask which to tackle next. Explore one class locally at a time and obtain design and release approval before publishing. Leave the Horizon fallback for unfinished classes.

## Design contract

- One neutral panoramic landscape per class. The same terrain must flow across both specs. No spec uses the class color as a light wash. One spec tints the whole scene. Two blend in main then off order. Never show an off spec alone.
- Priest uses Winged Chapel and the Chapel palette. No extra symbols, feathers or figures. Druid uses World Tree and Among the Roots. Feral Cat and Bear share the same tint with different grounded silhouettes. No animal for unresolved legacy Feral. Allow both forms in either order.
- Keep the left third dark under character names, the focal point near 71% across, and recognizable features close to the vertical center for shallow rows. Use proportional cover cropping. Protect the profile name on small screens. Prefer simple light and landscape over floating emblems.
- Reference the approved WebPs in server/auth/pilot/landscapes and class and spec art in class-icons and role-icons. For a first local study generate a grayscale 1536 by 1024 sheet of three equal horizontal strips without gutters. Ask for atmospheric layered paper-cut silhouettes, mist, a luminous clearing, deep foreground shadows, no text or logos. Compare variants before extracting the chosen strip to WebP around 1536 by 334. Keep the source sheet local. Use transparent overlays only where they communicate a meaningful distinction.

## Implementation and review

1. Under server/auth/pilot, check forever-specs.js for exact labels. Add the image, class color and label-to-tint map to scenes in character-art.js. Use only trusted asset names and colors. specLandscape is shared by planner.js for the list, profile.js for profiles and editor previews, and explorer.js for Character Backgrounds. Do not modify stored specs or roles.
2. Add the class to the explorer selector and sample names. Check sceneExamples and sceneControls for None, single specs, both orders and reversed pairs. Compare row, profile and artwork-only views. The production explorer is owner-only. Do not make it public.
3. The Mac preview at port 3100 may be a standalone server serving only the workspace Component-review.html at /type-preview?view=components&component=druid-studio. Verify the served page first. That file is a generated snapshot with embedded assets, separate from production. Local scripts/priest-study.js contains both prototype studios. For a fresh study prefer a separate local HTML preview with embedded assets or a local test harness using the current production renderer. Do not deploy prototypes or assume the standalone server serves /landscapes.
4. Exercise synthetic characters with long names and missing roles at 1120, 375 and 320 pixels. Inspect real browser screenshots, verify image loads, no horizontal scroll, no text collisions and no stretching. Test the profile editor and class fallback. Extend dashboard.test.js and run npm test -- server/auth/pilot and the Shadowform tenant build. Check git diff --check.
5. Follow docs/architecture.md for release. GitHub main auto-deploys the web app. No Strapi change is needed for artwork. Verify live assets and neighboring routes after deployment.
