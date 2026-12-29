# QuackTrack verification checklist

## First-run and navigation

- [ ] Clear the app's site data (test profile only), reload, and confirm the loading handoff reaches the welcome page.
- [ ] Choose **Start free offline**; verify no task placeholders appear and the profile starts at 0 XP, 0 coins, and 0 streak.
- [ ] Confirm desktop sidebar and mobile bottom bar contain exactly Home, Planner, Companion, Store.
- [ ] Add an activity; refresh and confirm it persists.
- [ ] Start with existing task/profile/reward records and confirm startup normalization preserves them while filling missing calendar defaults.

## Planner, rewards, and reminders

- [ ] Check Pending, On Time, Late Passed, No Submission, and Deleted Trash filters; restore a deleted activity and inspect `auditLogs`.
- [ ] Confirm a newly created task completed inside the first minute gives no reward; an eligible task grants a single reward after refresh.
- [ ] Confirm daily task XP never exceeds 120 and work-block XP never exceeds 60; a work block shorter than five minutes is rejected.
- [ ] Set a daily study budget; verify an over-capacity warning appears at the earliest overloaded due date and ignores completed, trashed, and overdue activities.
- [ ] Verify streaks advance at most once per `Asia/Manila` date and only from eligible task completions or qualifying focus blocks.
- [ ] Create deadlines more than 3 days away, 3 days away, 1 day away, and today. Check in-app reminders on load/focus/edit and confirm stage deduplication.
- [ ] In Preferences, grant browser notifications where supported. Verify denial/unsupported states are reported without blocking in-app reminders.
- [ ] Export **Add to Calendar (.ics)**. Inspect `VTIMEZONE`, Manila `DTSTART`, deterministic `UID`, edited `SEQUENCE`, escaped/folded lines, and 3-day/1-day/due-day `VALARM`s.

## Store and companion

- [ ] Confirm the original 22 records are retained and `src/data/wardrobe.ts` supplies exactly 20 Headgear, 20 Clothes, and 20 Accessories.
- [ ] Preview outfits before equipping; verify only the matching head/body/prop slot changes.
- [ ] Switch Everything, Headgear, Clothes, and Accessories; confirm the selected piece updates the visible try-on character without a separate preview page.
- [ ] At 1440px, scroll the catalog and confirm the character preview remains nearby; at 360px, confirm the preview appears before the categories and no horizontal page overflow occurs.
- [ ] Unlock a coin item once and refresh: coin balance, inventory, and equipment must persist without duplicate charges.
- [ ] Check coin, 14-day, 30-day, achievement, and 6,000-XP prestige locks.
- [ ] On Companion, choose each of the six fruit pets; confirm the choice appears in the header/Home streak badge and survives reload.
- [ ] Enable reduced motion and confirm fruit flames/body bobbing stop; verify the pet selector remains keyboard-operable and announces the selected pet.
- [ ] Verify achievements and title unlocks persist and the initial profile has no earned progress.
- [ ] Test idle, tap/finish, celebration, reduced motion, and brownout mode on desktop and a narrow mobile viewport.
- [ ] Confirm the six original pixel-block fruit companions are Canvas-rendered and flame size responds to streak; the original art has no reference-image or external asset dependency.
- [ ] Start each of the five arcade games; verify each records a round offline and rewards stop after the three-round / 120 XP / 80 coin daily caps.
- [ ] Test game SFX, optional synthesized BGM, mute, brownout, keyboard lane changes, and reduced-motion behavior.

## Theme, accessibility, PWA, and audio

- [ ] Confirm dark tokens: canvas `#0F1117`, sidebar `#161922`, card `#1E2330`, elevated `#272D3D`, border `#323A4E`, accent `#7C5CFF`, gold `#F5B700`.
- [ ] Switch to light mode and confirm cream canvas `#FBF7F0`, lavender elevated surface `#EDE7FF`, teal accents, and readable text contrast.
- [ ] Verify Compact, Cozy, and Large text settings, high-contrast mode, and keyboard focus rings.
- [ ] Test keyboard focus, 320/390/768/1024/1440 CSS-pixel widths, color contrast, and OS/in-app reduced motion.
- [ ] Build and serve `dist/` over localhost or HTTPS. Wait for the service worker to activate, then reload once online.
- [ ] In Preferences, download Duck Essentials; run **Verify offline** and **Test sound** after a user gesture. Repeat with Retro RPG Arcade and Cozy Desk & Rain.
- [ ] Inspect Application → Cache Storage → `sfx-pack-v1` and IndexedDB → `soundPacks`. Delete a pack, verify only that pack is removed, and test missing-clip recovery.
- [ ] Switch DevTools Network to Offline and reload after shell caching. Confirm app navigation/task data and installed audio work without network.
- [ ] Deploy `dist/` to HTTPS; on Android Chrome open its URL and choose **⋮ → Install app** / **Add to Home screen**.

## Build

```powershell
npm test
npm run build
```
