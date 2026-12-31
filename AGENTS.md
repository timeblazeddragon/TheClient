# AGENTS.md — TheClient shared product direction

This is the shared, current direction for the joint client project (working name: **TheClient**). It supersedes the abandoned standalone Eclipse launcher roadmap; keep successful existing code and designs, not unrelated legacy instructions. This document records direction, not a claim that every feature already ships. Update it together as decisions change.

## 1. Partnership and working rules

- GritzIzGreat and timeblazeddragon are collaborating as equal partners. GritzIzGreat leads the visual identity, UX, product design, research, world-building and feature specifications; timeblazeddragon leads the established native client/launcher architecture and integration. Both can contribute code and review each other's work. Major product, security, identity, release and architecture decisions are joint decisions.
- Build on TheClient, rather than maintaining a competing Eclipse application or starting another Minecraft engine. Preserve existing working features, saves, player settings, account data, progression and release compatibility. Reuse owned/licensed contributions only when useful.
- One focused milestone at a time. Read current source, README, release notes and any nested AGENTS.md before work. Confirm what is actually implemented; do not infer implementation from changelog copy. Inspect the latest commit before editing. Propose changes when requirements conflict, and do not silently introduce breaking changes.
- Use a feature/fix/docs branch with small reviewable commits, tests, before/after evidence for visual changes and a pull request. No unreviewed production releases, unrelated refactors, destructive Git operations or overwriting the other partner's work. Never commit credentials or private test data. Define the acceptance criteria before coding; report what was tested and where actual hardware or source access is missing.
- For interface work, use the applicable Emil/animations.dev, design engineering, accessibility and performance references available to the contributor; read relevant skill instructions and respect approval gates. Research before redesign, preserve approved creative decisions, profile before optimizing, avoid unnecessary motion and dependencies. Do not publish private skill collections.
- Maintain explicit support and release matrices. Separate launcher wrapper, launcher JAR, client mod, pack and Minecraft versions. Do not imply all Minecraft versions support all client features.

## 2. Product identity

An all-in-one Minecraft Java client designed first for competitive modern PvP, while still welcoming builders, survival players, casual players and modded players. The three pillars are genuinely measurable performance, useful practice/competitive tools, and an original, exceptional experience. Long-term aim: a sizeable active community, with sustainable development before any commercial expansion. Quality and trust beat rushing out features.

TheClient is the temporary working name. A new short, distinctive, pronounceable brand with a memorable mark is an agreed creative task; explore options and check availability, then choose together. No automatic rename of repositories, packages, identifiers, storage paths or signing configuration. Preserve the existing lantern identity until a replacement is approved.

**Visual direction:** polished, understated competitive/esports launcher; cinematic but authentically Minecraft-native in-game look; expressive block/pixel world art, clear typography, considered color and lighting, consistent spacing and UI hierarchy. Original, not a clone of another client. No generic AI-looking panels, filler badges or fake metrics. Use actual owned game screenshots and assets. Motion earns its place: immediate interaction feedback, coherent transitions, optional ambience; no motion delaying routine actions. Keyboard navigation, visible focus, clear status/loading/error states, contrast, text legibility, scaled layouts, and reduced-motion/low-graphics options are baseline requirements.

## 3. Product tracks and sequence

### Foundation: performance, trust, install and launch

- Keep the existing native installation and upgrade pipeline. The end goal is one download and a direct launch without a second launcher or manual dependencies. Offer authenticated play for Minecraft owners and legitimate offline play supported by prior verified entitlement and installed files; an expired online session cannot authorize online servers. Keep TheClient social identity distinct from Minecraft identity; do not bypass ownership, present demo as full play, use another application's credentials, or redistribute Minecraft binaries.
- Use standard Microsoft OAuth with a project-authorized AppID, PKCE, browser sign-in and secure OS-backed token storage where available. Verify the authorization scope with the maintainers/provider before changing the registered app, and test ownership, refresh, logout, cancellation, expiration, offline and ordinary failures. An allowlist approval for one app is not blanket endorsement or coverage for a different product. Preserve existing sign-in for legitimate users during migration; no private tokens in logs or repo.
- Support Windows and macOS first (including Apple Silicon and Intel where tested); Linux is a priority after validated packaging and runtime support. Browser/Chromebook-friendly access is a later research track, not a promise to port proprietary game code without permission.
- Profile actual client performance: reproducible same-hardware/same-version/same-settings workloads; capture average FPS, 1% lows, p95/p99 frame times, memory, CPU/GPU, startup and responsiveness. Use repeat runs, representative low/mid/high-end systems and server, arena, lobby and singleplayer scenarios. Publish method and limitations; avoid unsupported multiplier or universal FPS promises.
- Build a one-click, hardware-aware optimize experience with preview, safe graphics/memory presets, compatibility checks, backups and revert. Benchmark bundled optimizations and native changes individually. Preserve input/game physics and graphics choices; avoid speculative JVM flags or disabling security for performance.
- Harden release signing, provenance and rollback; robust repair/preservation, platform tests and privacy documentation; safe error recovery without requiring users to manually edit launcher configuration.

### PvP Academy (signature feature)

- First playable training scope: modern sword, crystal and mace. Then axe/shield, spear-mace and additional relevant modern modes as tested. The user can access Academy directly from menus or enter from a purpose-built lobby arena with adjacent armory. No requirement to complete story or quests to train.
- Expand existing training/drills before adding new engines. A structured progression: fundamentals and guided lessons, targeted interactive drills, realistic adaptive bots with strengths/weaknesses, sandbox practice and assessment. Useful skill breakdowns (timing, movement, aim, spacing, defense, inventory/utility, decisions) allow a beginner to improve, while experienced PvPers can practice difficult situations.
- Design modes with real Minecraft mechanics and server-rule-compliant practice. Instrument training outcomes and use interpretable observations, not invented scores. Humanlike bots should make plausible errors; difficulty should be measurable and selectable. Draw inspiration from SkillFull/HeroBot concepts, but only reuse source/assets with explicit rights and license compatibility.
- Future: opt-in replay capture with timeline, free camera, time-stamped coaching and examples of what went right/wrong; practice analysis and improvement plan, not competitive live automation. Numbered ranks/tier subdivisions, seasonal progression and leaderboard/skill assessment; design our own meaningful system later. No pay-to-win advantages, cheats, or enemy information not legitimately available.
- Competitive client utilities (HUD, keybinds, loadouts, relevant equipment information) must respect server rules, accessibility and performance; separate lawful training aids from live competitive contexts.

### Mods, profiles and quality of life

- Preserve existing Modrinth browsing, installed mods and compatibility features. Expand curated built-in performance/utility mods, dependency-aware install, version/loader compatibility, conflicts, transparent crash diagnosis and repair.
- Personal profiles, modpacks, import/export and sharing; distinguish pack-managed dependencies and player mods. Never silently delete or overwrite saves or mods. Joining a friend's modded world can offer a consent-based exact compatibility plan, with download details, license/provenance checks and cancel/revert.
- Support modern versions selected by demand and actual testing, not an unlimited compatibility claim. Show clear status for unsupported, upcoming, installed and playable versions. Legacy/extra loaders only when justified.

### Social and multiplayer

- Improve existing friends, direct invites, parties and world hosting/joining before expanding scope. Joining should be simple and explain network failures with recovery. Test different home-network, relay, NAT and firewall conditions using consenting test accounts/devices. Do not claim end-to-end privacy or safety beyond verification.
- Private duels, co-op challenges, friends' worlds, progress/achievement sharing, screenshots and highlights. Chat/presence and optional voice later after consent, blocking/reporting, abuse prevention and privacy controls. No forced public sharing or exposure of private world addresses.
- Maintain a clear boundary between TheClient's social identity and verified Minecraft sessions; neither is a substitute for the other.

### Lobby, art and retention

- The launcher should show rich, authentic isometric snapshots of the real client world, with clear version selection and direct Play. Keep existing seasonal/biome scenes; enhance themes materially using appropriate version content (not merely color swaps). Where a version has no corresponding native scene or support, label the preview/availability honestly. Never ship graphical features as a prerequisite for launching Minecraft.
- The in-game lobby is a useful, explorable main menu, not a separate external Minecraft world import. Use actual Minecraft rendering and movement; isometric overview with optional first-person view, drag camera/free pointer when in overview, clear navigation, no unnecessary movement or slow animation required to open menus. Improve existing build detail, lighting, shaders when compatible, flexible low-end settings, native HUD, readable portals and wayfinding across themes. Build original landmarks, parkour, hidden collectibles and challenges. Keep user-created skins visible and don't require players to explore just to access singleplayer, multiplayer, settings, wardrobe, mods or Academy.
- Keep existing world progress, discoveries, story and collectibles; evolve them incrementally. Separate optional adventure/story from the practical lobby. Longer-term cooperative content and richer story progression are deferred behind core performance and PvP work.
- Earnable cosmetic rewards and seasonal milestones, event challenges, capes/wings/hats, emotes/pets as performance allows; respect Minecraft usage/monetization rules. Rewards must never give competitive benefit. Avoid pressure loops or pay-to-win. Marketplace, tournaments and other business features are explicitly future decisions, not current requirements.

### Website, brand and public launch

- Keep the current website and distribution infrastructure. Demonstrate the actual product with screenshots and accurate clips; build toward a lightweight interactive web lobby preview using existing exported assets, with static fallback, reduced motion and no mandatory large download. Web preview is not the native game.
- Improve discovery, release notes, onboarding, install guides and support. Clear system requirements and matrix of tested platforms/releases; transparent unofficial-product and licenses/privacy information.
- A polished public launch after internal/closed testing and meaningful feedback is the goal; consider waitlist and anticipation after coordinated branding and quality gates. Do not invent launch dates, user numbers, endorsements or benchmarks.

## 4. Repository boundaries

- [TheClient](https://github.com/timeblazeddragon/TheClient) (this repo): public distribution, release/version/pack assets, website in `site/` and documentation in `docs/`. The snapshot audited on 2026-12-30 has compiled native mod artifacts, not its editable Java source. Do not treat compiled JARs as a source tree or patch them in place.
- [TheClient-Launcher](https://github.com/timeblazeddragon/TheClient-Launcher): Java desktop launcher, bootstrap, updater, installer, rendering, social support and automated tests. Read its local AGENTS.md.
- Internal cross-platform testing has been reviewed at the workflow level. Its compiled check is not the native mod source, and its passing jobs do not establish full client compatibility. Keep internal test details private. Confirm the exact native source repository, permissions, build/mappings/version and test workflow with maintainers before modifying native gameplay.
- Keep release feed schema and compatible artifact naming across repositories. Make cross-repo compatibility changes in paired PRs with tested migration/rollback. Only publish releases by the agreed process; don't embed Minecraft or unlicensed assets in distribution.

## 5. Current milestone and completion gate

1. Obtain editable native client source and test-probe source/build instructions, document architecture, and establish a reproducible baseline.
2. Preserve and validate install/launch/update/account flows and add cross-platform regression coverage. Prioritize the authorized app authentication transition and integrity/privacy review (coordinated with both partners).
3. Establish the performance baseline and one-click optimization plan. Start the visual identity study in parallel only as design/prototype, without disrupting game delivery.
4. Deliver polished launcher/HUD/lobby improvements and extend existing Sword/Crystal/Mace lessons and bots in staged PRs. Evaluate player feedback before expanding scope.

A milestone is complete only when behavior is reproducible, tests or real-device evidence match acceptance criteria, performance/security regressions have been considered, user-facing docs are accurate, and both partners can review the result. See [contribution audit](docs/CONTRIBUTION-AUDIT.md) for the initial source-backed opportunities; recheck them against the current commit.

## 6. References

- [Minecraft Usage Guidelines](https://www.minecraft.net/en-us/usage-guidelines) and [EULA](https://www.minecraft.net/en-us/eula) — review before distribution, branding, third-party content or monetization changes.
- [Microsoft authorization code flow and PKCE](https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow).
- [GitHub artifact attestations / provenance](https://docs.github.com/en/actions/concepts/security/artifact-attestations).
