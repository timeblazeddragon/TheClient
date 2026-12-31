# Initial contribution audit — 2026-12-30

## Scope and baseline

Reviewed the default-branch trees and tracked readable source/configuration/documentation of TheClient at `f5fccca6c3f5dabfa3cfbcbacc3e735bb91029f6` and TheClient-Launcher at `aecee82112defac539eb8eee8db398e641fbc98b`. Binary game artifacts and images were inventoried, not reverse engineered or validated at runtime. The internal cross-platform test repository was subsequently reviewed via authorized collaborator access. Its readable workflow and existing results were reviewed, but its compiled test probe was not reverse engineered or executed by the auditor; editable native client source remains unreviewed. Detailed internal testing findings remain in the private testing contribution guide. Release notes are evidence of advertised functionality, not proof of the implementation. No game runtime, account sign-in, external network or graphical performance test was performed in this audit.

- Public release repo currently ships client v0.18 and versioned packs; the modern pack includes 26.3. The launcher has its own JAR and installer versions (build.gradle 1.0.5; installer 1.1.2 at this snapshot).
- Launcher uses Java Swing/Java2D; Gradle builds with Java 21 and compiles to Java 17; the game downloads the appropriate runtime independently. Windows bootstrap and macOS app wrapper are separate.
- The latest launcher [Windows CI run](https://github.com/timeblazeddragon/TheClient-Launcher/actions/runs/52624772893) passed `gradlew.bat test jar`, Windows build/test and Mac ZIP packaging. This is CI evidence, not a fresh physical macOS or Linux smoke test.

## What to preserve

- Launcher install, repair, hash checking, download and archive handling, version selection, update rollback behavior, crash diagnostics, existing settings/versioned folders and social functions.
- Existing JUnit suite (`LauncherTest.java`, `DesignTest.java`), command-line diagnostics and screenshot capture. Extend these rather than replacing them.
- Existing public release catalog, website and theme artwork. Changelog advertises multiple themed worlds, collectibles/parkour, story, cosmetics, friends and emerging PvP drills; confirm native source before deciding what to build.
- Original client identity, current saves/accounts and compatibility with existing releases until the partners approve a migration.

## Prioritized opportunities

| Priority | Evidence / current limitation | Contribution and acceptance |
|---|---|---|
| P0 | Launcher README describes sign-in in-game, rather than authenticated launch; native source unavailable. | Obtain native source and coordinate authorized Microsoft AppID migration. Verify legitimate account, owner entitlement, canceled/expired session, refresh, offline and logout cases. Never borrow another app's authorization. |
| P0 | `Home.java`, `Swap.java`, `Pack.java`, README and build workflow: integrity checks and update recovery exist; signing not completed. | Review release trust model, signed/verified artifacts and manifests, rollback/failure behavior; build provenance and tamper/failure tests. SignPath status and release approvals must be confirmed. |
| P0 | CI currently uses Windows; Mac archive built there. README and bootstrap require additional real-device verification. | Test Java/pack installation, clean launch, update, repair, uninstall and save preservation on Windows and macOS; add macOS and Linux CI where possible, explicitly label runtime-tested architectures. No production release as a side effect of CI tests. |
| P0 | Social `core/` and `Relays.java` implement peer/relay messaging and local account state; README's privacy section does not describe all social transport. | Review permission/secret handling, protocol, consent, moderation and network reliability with maintainers; correct privacy docs and exercise disconnect, retry, duplicate delivery, cancellation and network-change tests using test accounts. No security/privacy guarantees until verified. |
| P1 | `Specs.java`, `Game.java`, launcher settings: hardware-aware heuristics already exist; `docs/index.html` reports limited-machine results. | Baseline real workloads on representative devices, 1% lows and frame-time distributions, repeatable settings, memory and launch timings. Add reversible optimization presets with a hardware-aware plan. Market measured results only. |
| P1 | `View.java`, `Pages.java`, `Scene.java`: custom-painted interaction and timer-driven rendering, largely pointer-oriented. | Prototype a design system without changing launch behavior. Test keyboard traversal, focus/escape, screen-reader affordances, scaling, long names, loading/error states, reduced motion, idle CPU and resize performance. Preserve fast launch. |
| P1 | `ModFile.java` reads Fabric metadata/Minecraft compatibility; `Other.java`, `Game.java` handle import, pack and player data. | Improve dependency graph/conflicts and per-profile isolation/migration. Use fixtures for incompatible mods, disabled mods, duplicate IDs, interrupted imports and existing saves. |
| P1 | `site/index.html`, `site/page.js`, `site/data.js` show real screenshots and version/changelog data. `site/world.js`, `site/paint.js`, `site/round.js` and `site/world/` already hold a WebGL-oriented preview pipeline/exported scenes not mounted on the current homepage. | Explore optional on-demand native-world-inspired web preview using existing exports, graceful static fallback, touch/keyboard navigation and context-loss handling; test load and graphics budgets. Confirm exporter source and rights first. |
| P1 | Existing public release notes claim early sword/crystal/mace practice and substantial lobby content, but no editable native source here. | Audit those real implementations, then extend a first structured sword lesson, crystal drill and mace drill with deterministic acceptance tests and real gameplay trials. Protect world progress and use original/authorized art. |
| P2 | Website and distribution docs contain overlapping content; branding and new-name choice not final. | Share a tested release catalog, refine support/onboarding, platform status and accessible visual identity. Brand exploration and migration plan before renaming storage, installers or URLs. |

## Recommended first contributions

1. Editable native source access + reproducible native and test-probe builds and smoke-test inventory. Document the exact tested versions and existing features before modifying them.
2. Paired launcher foundation PR for cross-platform CI, safe isolated fixtures and reproducible diagnostics. Review authentication and release integrity with both maintainers in a separate, scope-controlled PR.
3. Establish performance measurement; deliver one reversible optimization improvement with before/after results.
4. Prototype a visual direction from the existing game/launcher assets, get joint approval, then implement one polished high-use screen and verify it on Windows/macOS.
5. Expand the existing PvP lessons (sword, crystal, mace) with coaching and measurable practice, then improve lobby/armory art and social features using actual native code.

## Verification and responsible claims

Run `./gradlew test jar` on Java 21 in the launcher repo, Windows scripts on Windows, and validate the Mac package on a real Mac. Use isolated temporary folders and tests, never a live user's data. Use screenshots and observed timings for visual/performance PRs. Keep an explicit supported-version matrix and note untested devices. For security-sensitive changes seek review before release, and discuss specific findings privately. For the website, check the actual served page, responsive states, keyboard and reduced motion, broken links and WebGL fallback before deployment. For Minecraft and third-party distribution, review official [Minecraft usage guidelines](https://www.minecraft.net/en-us/usage-guidelines), licenses and permissions.

This audit is a snapshot of observed public source and documented features. Recheck every proposed improvement against the latest commits; items are opportunities, not an assertion of confirmed defects or commitments to ship on a specific date.
