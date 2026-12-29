# Phase 3 — Survival report

Build **dz47** gives Open World Story a responsive death and objective
completion report. It uses the frozen, softly blurred game scene and a
locally bundled Malayalam font (Noto Sans Malayalam, SIL OFL 1.1).

## Recorded statistics

- Actual fatal damage source (walker, runner, brute, boss/crawler or barrel).
- Active play time, collision-resolved walking distance and distinct areas.
- Real kills by type, headshot **kills**, and successful attacks divided by
  all firearm trigger pulls and melee swings. A missed-only attempt has
  0% accuracy; no attacks show a dash. Trapped car infected are scenery
  encounters in the current build and are not killable, so no fictitious
  stats are attributed to them.
- The current five guide objectives: four weapon pickups and reaching the
  home compound. Inherited checkpoint items are not counted again.
- Survival report score = actual combat points + 50 per distinct area
  visited + 100 per newly acquired weapon + 300 for reaching home.
  No points for waiting. Ranks: Newcomer, Scout, Survivor, Veteran, Legend.
- Best score is stored in a separate guest-compatible local key; no ranked
  level progress, XP, login, Firebase or leaderboard changes.

## Results and actions

Death freezes the game and displays Retry Checkpoint, Main Menu and Share
Score. Retry restores the existing story checkpoint and starts a fresh
attempt. The 900 × 1200 image is drawn from the same captured stats, and can
be saved, shared via the device's native share sheet where supported, or
shared/copied as text. The text can be selected manually if the browser
blocks the clipboard. No network is needed for the report.

**Story scope:** the current playable objective is to reach the hero's home.
Later story chapters and all three endings are still a design in
[story.md](story.md), not playable missions. Arriving at the reachable lane
inside the home compound displays **HOME REACHED**, not a fabricated final
victory. The completion flag is saved with the existing checkpoint to avoid
repeating the popup on resume; Keep Exploring returns to the same world.
The shared result builder supports the three authored story endings
(Veedu, Achante Vazhi, Vaiki Poyi) for the eventual real ending event; Phase
3 intentionally does not invent or trigger that event.

## Mobile screenshots

These are real rendered gameplay reports from a controlled browser test,
not UI mockups. The test sets up a known encounter, exercises pickup and
kill registration, then lets a runner deliver the fatal hit. The home shot
uses a newly retried checkpoint and a test placement on the reachable lane,
so its attempt distance and duration are intentionally near zero.

| Landscape death (844 × 390) | Portrait death (390 × 844) |
|---|---|
| ![Landscape death](screenshots/phase3-death-844.jpg) | ![Portrait death](screenshots/phase3-death-390.jpg) |

![Home reached](screenshots/phase3-home.jpg)

![Actual exported PNG (JPEG proof)](screenshots/phase3-export.jpg)

## Regression checks

- Node tests for aggregation, fatal cause, distinct areas, accuracy,
  scoring, local best, old scores, rank, the reachable objective and
  existing map, story, graphics, weather and offline wiring.
- Real browser tests on 360×640, 390×844, 412×915, 844×390, 915×300 and
  1280×720. Buttons are at least 44 CSS pixels tall and do not overlap.
  Tests interact with the actual gameplay result, exercise the generated
  PNG and text, retry the checkpoint, and verify one-time home completion.
- Existing WebGL 2, WebGL 1, deliberately failed shader fallback and mobile
  HUD suites remain in CI. Rendering pauses while a report is open. The uninstrumented offline test also checked report, font, best score and saved home arrival.
- Screenshots are rendered in desktop Chromium software GPU emulation;
  testing on physical Android and iPhone Safari remains important.
