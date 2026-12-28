# QuackTrack verification checklist

## First-run and navigation

- [ ] Clear the app's site data (test profile only), reload, and confirm the loading handoff reaches the welcome page.
- [ ] Choose **Start free offline**; verify no task placeholders appear and the profile starts at 0 XP, 0 coins, and 0 streak.
- [ ] Confirm desktop sidebar and mobile bottom bar contain exactly Home, Planner, Companion, Store.
- [ ] Add an activity; refresh and confirm it persists. Do not remove unrelated IndexedDB task records when validating the one-time demo cleanup.
- [ ] Check that the exact legacy BIBE fixtures (`1` / `Read Chapter 5`, `2` / `Statistics problem set`, `3` / `Submit literature reflection`) are removed without deleting other activities.

## Planner, rewards, and reminders

- [ ] Check Pending, On Time, Late Passed, No Submission, and Deleted Trash filters; restore a deleted activity and inspect `auditLogs`.
- [ ] Confirm a newly created task completed inside the first minute gives no reward; an eligible task grants a single reward after refresh.
- [ ] Confirm daily task XP never exceeds 120 and work-block XP never exceeds 60; a work block shorter than five minutes is rejected.
- [ ] Verify streaks advance at most once per `Asia/Manila` date and only from eligible task completions or qualifying focus blocks.
- [ ] Create deadlines more than 3 days away, 3 days away, 1 day away, and today. Check in-app reminders on load/focus/edit and confirm stage deduplication.
- [ ] In Preferences, grant browser notifications where supported. Verify denial/unsupported states are reported without blocking in-app reminders.
- [ ] Export **Add to Calendar (.ics)**. Inspect `VTIMEZONE`, Manila `DTSTART`, deterministic `UID`, edited `SEQUENCE`, escaped/folded lines, and 3-day/1-day/due-day `VALARM`s.

## Store and companion

- [ ] Confirm the catalog contains 22 records: 3 free starters and 19 unlockables.
- [ ] Preview outfits before equipping; verify only the matching head/body/prop slot changes.
- [ ] Unlock a coin item once and refresh: coin balance, inventory, and equipment must persist without duplicate charges.
- [ ] Check coin, 14-day, 30-day, achievement, and 6,000-XP prestige locks.
- [ ] Verify achievements and title unlocks persist and the initial profile has no earned progress.
- [ ] Test idle, tap/finish, celebration, reduced motion, and brownout mode on desktop and a narrow mobile viewport.
- [ ] Treat the current SVG rig as a temporary original fallback; the 22 final transparent outfit sprite assets still need commissioned/authored artwork.

## Theme, accessibility, PWA, and audio

- [ ] Confirm Cozy Dark tokens: canvas `#0F1117`, sidebar `#161922`, card `#1E2330`, elevated `#272D3D`, border `#323A4E`, accent `#7C5CFF`, gold `#F5B700`.
- [ ] Switch to Warm Light and confirm canvas `#FBF7F0`, sidebar `#F2EBE0`, accent `#6C4DFF`, and gold `#E09F00`.
- [ ] Test keyboard focus, 320/390/768/1024/1440 CSS-pixel widths, color contrast, and OS/in-app reduced motion.
- [ ] Build and serve `dist/` over localhost or HTTPS. Wait for the service worker to activate, then reload once online.
- [ ] In Preferences, download Duck Essentials; run **Verify offline** and **Test sound** after a user gesture. Repeat with Retro RPG Arcade and Cozy Desk & Rain.
- [ ] Inspect Application → Cache Storage → `sfx-pack-v1` and IndexedDB → `soundPacks`. Delete a pack, verify only that pack is removed, and test missing-clip recovery.
- [ ] Switch DevTools Network to Offline and reload after shell caching. Confirm app navigation/task data and installed audio work without network.
- [ ] Deploy `dist/` to HTTPS; on Android Chrome open its URL and choose **⋮ → Install app** / **Add to Home screen**.

## Build

```powershell
npm run build
```
