# QuackTrack implementation notes

QuackTrack is a local-first student planner built with React, Vite, TypeScript, Dexie, and `vite-plugin-pwa`. The app shell, task records, profile, rewards, outfit ownership, reminders, and downloaded audio packs are stored on-device. There is no forced sign-in or cloud dependency.

## Project map

```text
src/
  components/
    HomePage.tsx                 # welcome/overview, urgent strip, suggested next steps
    PlannerPage.tsx              # status filters, trash/restore, focus entry, calendar export
    CompanionPage.tsx            # duck room, progress, achievements, focus timer
    PreferencesModal.tsx         # theme, reduced motion, browser permissions, sound packs
    ProfileEditorModal.tsx
    TaskEditorModal.tsx
    NotificationPopover.tsx
    LoadingScreen.tsx
    WelcomePage.tsx
  features/duck/
    outfits.json                 # canonical 22-item catalog and unlock rules
    outfits.ts                   # Zod validation and typed unlock helpers
    StorePage.tsx                # live try-on, ownership, coin/streak/achievement locks
  services/
    calendar.ts                  # Asia/Manila ICS, stable UID/sequence and VALARMs
    date.ts                      # Asia/Manila date helpers
    notifications.ts             # deadline-stage deduplication and SW notifications
    rewards.ts                   # idempotent task rewards and focus-block caps
  sound/
    SoundPackManager.ts          # manifest, Cache API and Web Audio
    SoundPackManagerPanel.tsx
  Duck.tsx                       # named-layer 256 x 256 vector-rig fallback
  db.ts                          # Dexie schema
  styles.css                     # theme tokens, responsive layout and tactile UI
public/
  icons/quacktrack.svg
  sound-packs/                   # versioned manifest and bundled WAV sample cues
```

The existing Dexie database name (`BIBE_DATABASE`) is intentionally retained to preserve data from the earlier local prototype. Its stores cover `tasks`, `profile`, `duckState`, `settings`, `outfits`, `equipped`, `achievements`, `titles`, `soundPacks`, `notifications`, `workChunks`, `auditLogs`, and `transactions`. The one-time startup migration removes only the three known BIBE demo tasks by their stable IDs and exact titles, clears their associated demo rewards, and leaves unrelated activity records untouched.

New installs begin with no activities, zero XP/coins/streak, the three starter cosmetics, and a Little Hatchling title. Rewards are not granted for a task completed in its first 60 seconds; task XP is capped at 120 per Manila day and focus-block XP at 60. Focus blocks need at least five minutes, and trash/restore actions are recorded in the local audit log.

## Main navigation and preferences

The sidebar and mobile tab bar each render exactly four primary destinations: **Home**, **Planner**, **Companion**, and **Store**. Notifications are in the header bell. Profile editing and Preferences are in the account menu; the offline sound pack manager is nested in Preferences.

Dark mode is the default. `html[data-theme="light"]` switches to the warm editorial palette. Reduced-motion mode and the system preference stop ambient duck loops and decorative movement while preserving action feedback.

## Duck art and outfit catalog

The duck uses a fixed `viewBox="0 0 256 256"` and the named groups `layer-shadow`, `layer-body`, `layer-back-prop`, `layer-outfit`, `layer-head`, `layer-eyes-mouth`, `layer-front-prop`, and `layer-fx`. Outfit IDs map to `head`, `body`, or `prop` slots. Store preview replaces the matching slot only; purchasing and equipping are separate operations.

The 22 outfit definitions include descriptions, rarity, coin/streak/achievement/prestige requirements, and future `/assets/outfits/*.webp` image paths. **Those final illustrated PNG/WebP sprites are not included yet**; the current duck rig is the graceful, original vector fallback and uses the catalog colors/shapes. Replace the image paths with authored transparent art when that asset set is ready.

## Reminders, calendar export, and offline sounds

Deadline candidates are deduplicated by activity ID, deadline, and reminder stage. They are checked after local data hydrates, on tab focus/visibility, and after task edits. In-app reminders work without browser permission; browser notifications are optional and require the app to be opened for a due-stage check because browsers do not provide a general-purpose offline local notification scheduler to web apps.

The ICS export uses `Asia/Manila`, deterministic task UIDs, sequence increments on edits/deletes/restores, escaped/folded lines, and three `VALARM` reminders (3 days, 1 day, due-day). It exports non-deleted tasks.

Sound manifests are same-origin and versioned. The manager stages downloads in Cache Storage `sfx-pack-v1`, verifies each expected clip, persists metadata and the active pack in Dexie, and plays cached audio through Web Audio after a user gesture. The included WAV cues are locally synthesized demo sounds, not final authored OGG/MP3 recordings. Shell caching and optional sound-pack caching are verified separately.

## Android install

The development server at `localhost` is not reachable from an Android phone. Create a production build with `npm run build`, deploy the `dist/` folder to any static HTTPS host, then visit that HTTPS URL in Android Chrome and use **⋮ → Install app** (or **Add to Home screen**). The installed PWA works offline after its first successful load; tasks and preferences remain on the device/browser profile.
