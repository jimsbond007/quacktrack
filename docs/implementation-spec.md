# QuackTrack implementation notes

QuackTrack is a local-first student planner built with React, Vite, TypeScript, Dexie, and `vite-plugin-pwa`. The app shell, task records, profile, rewards, outfit ownership, reminders, and downloaded audio packs are stored on-device. There is no forced sign-in or cloud dependency.

## Project map

```text
src/
  components/
    HomePage.tsx                 # welcome/overview, urgent strip, suggested next steps
    PlannerPage.tsx              # status filters, trash/restore, capacity warning, calendar export
    CompanionPage.tsx            # duck room, progress, achievements, focus timer
    StreakPet.tsx                # six original pixel-block fruit/flame companions
    BlockyDuckStage.tsx          # full-body Canvas 2D rig and procedural outfit layers
    WardrobeShop.tsx             # live try-on, category grids, and game HUD rail
    PreferencesModal.tsx         # theme, text scale, contrast, motion, audio, permissions
    ProfileEditorModal.tsx
    TaskEditorModal.tsx
    NotificationPopover.tsx
    LoadingScreen.tsx
    WelcomePage.tsx
  features/duck/
    outfits.json                 # original 22-item catalog and unlock rules
    outfits.ts                   # merged/validated catalog and typed unlock helpers
    StorePage.tsx                # live try-on, category grids, ownership and unlocks
  data/
    wardrobe.ts                  # 20 headgear + 20 clothes + 20 accessories
    fruitPets.ts                 # 6 names, palettes, and streak-scaled flame colors
    streakPets.ts                # badge-facing fruit-pet catalog exports
  games/
    BlockPuzzle.tsx              # color match grid
    DuckRiding.tsx               # three-lane obstacle ride
    UnoMatch.tsx                 # color/number card match
    SkyHop.tsx                   # cue-timing jump
    FruitCatch.tsx               # target-fruit reflex round
    useMiniGameRound.ts          # idempotent round result helper
  audio/gameAudio.ts             # native synthesized cues and optional arcade BGM
  services/
    calendar.ts                  # Asia/Manila ICS, stable UID/sequence and VALARMs
    date.ts                      # Asia/Manila date helpers
    notifications.ts             # deadline-stage deduplication and SW notifications
    schedule.ts                  # local daily-budget capacity warnings
    migration.ts                 # non-destructive task-field normalization
    rewards.ts                   # idempotent task rewards and focus-block caps
    rewardRules.ts               # pure task/focus XP rules
  sound/
    SoundPackManager.ts          # manifest, Cache API and Web Audio
    SoundPackManagerPanel.tsx
  Duck.tsx                       # shared duck component facade over the Canvas rig
  db.ts                          # Dexie schema
  styles.css                     # theme tokens, responsive layout and tactile UI
public/
  icons/quacktrack.svg
  sound-packs/                   # versioned manifest and bundled WAV sample cues
```

The existing Dexie database name (`BIBE_DATABASE`) is intentionally retained to preserve data from the earlier local prototype. Its stores cover `tasks`, `profile`, `duckState`, `settings`, `outfits`, `equipped`, `achievements`, `titles`, `soundPacks`, `notifications`, `workChunks`, `auditLogs`, and `transactions`. Startup normalization preserves existing tasks, profile, companion progress, and reward records; it only fills missing calendar UID/sequence and subtask fields. The daily study budget is stored in settings and defaults to 120 minutes for existing and new profiles.

Planner compares active task estimates due on each upcoming date with the configured daily budget multiplied by the number of available calendar days. It warns at the first overloaded deadline and excludes completed, trashed, and already-overdue activities. It is an estimate, not a calendar-aware time-block optimizer.

New installs begin with no activities, zero XP/coins/streak, six free starter cosmetics (including one in each wear slot), and a Little Hatchling title. The original 22 outfits remain intact and are joined by 60 locally described pieces: 20 headgear, 20 clothes, and 20 accessories. The existing Dexie `equipped` table still keys one selected outfit per `head`, `body`, and `prop` slot, preserving legacy wardrobe records while allowing one item in every slot together. New free starter records are added idempotently at startup; no old item is removed or overwritten. Rewards are not granted for a task completed in its first 60 seconds; task XP is capped at 120 per Manila day and focus-block XP at 60. Focus blocks need at least five minutes, and trash/restore actions are recorded in the local audit log.

## Main navigation and preferences

The sidebar and mobile tab bar each render exactly four primary destinations: **Home**, **Planner**, **Companion**, and **Store**. Notifications are in the header bell. Profile editing and Preferences are in the account menu; the offline sound pack manager is nested in Preferences.

Dark mode is the default, using the requested `#0F1117` canvas, `#1E2330` cards, violet `#7C5CFF`, and gold `#F5B700`. `html[data-theme="light"]` uses cream `#FBF7F0`, lavender `#EDE7FF`, and teal accents. Preferences include Compact, Cozy, and Large text, high contrast, reduced motion, and arcade background music. Reduced-motion mode stops the duck/fruit ambient loops and decorative movement while preserving interaction feedback. The wardrobe keeps its full-body preview at the top, separates Headgear, Clothes, and Accessories, and offers a persistent quick-switch rail; preview selection does not commit gear changes.

## Duck art and outfit catalog

The duck is rendered by a full-body 256 × 256 Canvas 2D rig. It draws its own block-shaped head, eyes, beak, wings, body, outfit and feet; no image files or WebGL are needed. When Canvas 2D is unavailable, the component renders a CSS block-duck fallback instead of crashing. Equipment IDs map to the existing `head`, `body`, and `prop` Dexie slots, so a headgear item, clothes item, and accessory can all stay equipped together. A preview replaces only its matching slot; buying, previewing, and equipping remain separate operations.

The original 22 outfit definitions and unlock requirements remain. `src/data/wardrobe.ts` adds exactly 20 headgear, 20 clothes, and 20 accessories, with no external sprites or generated image dependencies; the Canvas renderer layers their authored colors over the duck. The 6 fruit pets are original pixel-block Canvas characters; Strawberry, Mango, Calamansi, Dragonfruit, Pineapple, and Coconut data/flame colors live in `src/data/fruitPets.ts`. Flame height responds to streak and mood, and all ambient movement stops with reduced motion. Character geometry is original authored source art, not copied from the supplied references.

No new runtime package is required: Canvas 2D and Web Audio API cover the rig and synthesized effects with offline operation and without WebGL startup failures. For a hand-authored asset pipeline, model individual duck/wardrobe pieces in Blender or MagicaVoxel, use orthographic camera + nearest-neighbor render, export transparent 256 × 256 PNG/WebP layers, and preserve the `head`/`body`/`prop` slot IDs. Keep source `.blend`/`.vox` files beside licensed exports and include source/license metadata. Do not export the entire character as one outfit image; that would prevent independent gear equipping. If adding a future runtime dependency, keep it optional and test the Canvas fallback in a browser with WebGL disabled.

## Reminders, calendar export, and offline sounds

Deadline candidates are deduplicated by activity ID, deadline, and reminder stage. They are checked after local data hydrates, on tab focus/visibility, and after task edits. In-app reminders work without browser permission; browser notifications are optional and require the app to be opened for a due-stage check because browsers do not provide a general-purpose offline local notification scheduler to web apps. While the app is closed, QuackTrack itself cannot reliably deliver local deadline notifications; exported calendar alarms depend on the receiving calendar app.

The ICS export uses `Asia/Manila`, deterministic task UIDs, sequence increments on edits/deletes/restores, escaped/folded lines, and three `VALARM` reminders (3 days, 1 day, due-day). It exports non-deleted tasks.

Sound manifests are same-origin and versioned. The manager stages downloads in Cache Storage `sfx-pack-v1`, verifies each expected clip, persists metadata and the active pack in Dexie, and plays cached audio through Web Audio after a user gesture. The included WAV cues are locally synthesized demo sounds, not final authored OGG/MP3 recordings. `src/audio/gameAudio.ts` synthesizes tap, jump, angry, celebrate, card-snap, and catch cues plus an optional quiet BGM loop without fetching audio. Shell caching and optional sound-pack caching are verified separately.

## Offline arcade

The game launcher exposes exactly five games: Block Puzzle, Duck Riding, UNO-Style Card Match, Sky Hop / Stack, and Fruit Catch / Memory Pop. All interaction is DOM/Canvas/Web Audio, works offline, and respects reduced motion. The existing reward ledger stores rounds idempotently and caps rewards at three rewarded rounds, 120 daily XP, and 80 daily coins; records and attempt history are kept in Dexie. No external game engine or WebGL context is required.

## Build and static hosting

No package additions are needed: React, TypeScript, Dexie, Vite, Workbox/PWA plugin, Canvas 2D and Web Audio cover these features. `npm run build` performs `tsc -b` before generating `dist/`; the service worker precaches the compiled local app and static assets. For Vercel, import the repository with framework preset **Vite**, build command `npm run build`, and output directory `dist`. Serve the site over HTTPS; ensure `/sw.js` and `/workbox-*.js` are not rewritten to the SPA HTML response, and do not cache the service-worker script for a long immutable period. No Vercel server functions or secrets are needed. Re-test first-online-load → offline reload after each deployment because service-worker activation is the PWA's offline-readiness boundary.

## Android install

The development server at `localhost` is not reachable from an Android phone. Create a production build with `npm run build`, deploy the `dist/` folder to any static HTTPS host, then visit that HTTPS URL in Android Chrome and use **⋮ → Install app** (or **Add to Home screen**). The app requests persistent storage where supported; the browser can decline. After a successful online load and service-worker activation, the shell is precached and tasks/preferences remain in the device's IndexedDB.
