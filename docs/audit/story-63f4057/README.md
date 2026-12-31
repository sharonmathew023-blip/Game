# Dead Zone — story finishability audit

**Result: NOT FINISHABLE.** No game code changed. Tested fresh production main `63f405738c080179c6ad6bc94079b779b60681ac` (commit title dz65, actual displayed version v dz63, offline cache dz-v40). The live Pages entry point and main module matched this checkout. This audit branch contains evidence only. No merge or new release.

Canonical requirements: [island survival story](../../story.md).

## How the tests were run

- Chromium touch viewport 844×390, plus existing portrait, short landscape and desktop layouts. Software WebGL; WebGL1, WebGL2 and forced shader fallback exercised by the existing suite.
- Started a new offline-capable guest game with a name and watched sampled opening scenes until completion. The main route used real game movement and collision, without teleporting. For time-intensive simulation the browser harness advanced the actual game frame function in 50 ms steps; camera rendering was sampled rather than running 7 minutes of continuous real-time video.
- After reaching the story blocker, isolated scenarios exercised weapons, enemy attacks, loot, grenades, scope modes and persistence. These scenarios used controlled positions and actors to isolate behavior; they are not evidence that every item can be naturally obtained on the story route.
- No physical Android or iPhone was connected. This is browser QA, not physical-device certification, and does not prove every map path is bug-free.
- [Recorded state and outcomes](evidence.json) · [Existing test outputs](checks.txt)

## Severity-ranked findings

P0 = prevents story completion. P1 = major gameplay/persistence defect. P2 = confusing or secondary behavior. “Source” means code-confirmed, not claimed as an observed on-screen failure.

| ID | Severity | Finding and reproduction | Root cause / evidence |
| --- | --- | --- | --- |
| 01 | P0 | **No boat escape or victory.** Reach home, continue through sunrise, walk to the jetty, wait 120s while the engine runs. Even after searching the panchayat and boat shed for available key/fuel/rope/boat parts, nothing changes. | `street/story-clock.js:23–51` only has arrival, home-night, explore. `street/main.js:2233,2401–2409,2501–2503` switches to free exploration and merely toggles the engine. No call to the victory report, escort or ending evaluation exists. [Jetty](screenshots/08-jetty.jpg) · [120s later](screenshots/09-no-escape.jpg) · [Parts carried, still no escape](screenshots/parts-no-escape.jpg) |
| 02 | P0 | **Home and night objectives never occur.** Walk into home radius: a home scorecard replaces the promised family reunion. Continue and wait a full 7-minute night. Sunrise automatically unlocks free roam with no barricades, family health, generator target, three required waves or defence completion. | `story-clock.js:50–51`, `main.js:2501–2503`. These canonical story requirements are absent, not failed player actions. The single automatic clock transition bypasses all required goals. [Home report](screenshots/06-home-report.jpg) · [Sunrise](screenshots/07-sunrise.jpg) |
| 03 | P0 | **No escape-plan progression.** Available loot collects but never advances the chapter. The required six-part checklist, persistent multi-day quest, family escort and final crow/brute attack don't exist. No way to resolve an ending based on family HP. | Source and isolated parts probe. `docs/story.md` describes them; runtime still uses temporary exploration. Battery is a torch supply rather than the required distinct boat battery; generic boat-parts item isn't a full checklist. Daytime engine noise does not trigger threats due to `outdoorThreatsAllowed()`; finale needs its own bounded exception without breaking safe daytime outside it. [Found parts](screenshots/searched-boat-shed.jpg) · [No completion](screenshots/parts-no-escape.jpg) |
| 04 | P1 | **Save/Continue heals and replenishes consumables.** After damage, save at 57 HP with 2 grenades, reload and resume: 100 HP, 3 grenades. Attempt kills also reset. Position, clock, current equipment, ammo, torch and searched building state survived. | `main.js:464–473` snapshot omits HP, throw counts, attempt state and other mutable world state; `reset()` at 1073+ reinitializes them. Source also shows vehicle loot, petrol, barrels and indoor defeated state aren't fully persisted. [Reload](screenshots/reload.jpg) |
| 05 | P1 | **Switch weapons to refill them.** Shockwave 1/24 → equip iron rod → equip shockwave → 4/24, without picking up or reloading. | `main.js:1940–1952` reassigns starting mag and reserve when equipping, rather than retaining the individual weapon's ammunition. [Inventory](screenshots/inventory-all.jpg) |
| 06 | P1 | **Search opens/closes doors instead of searching.** At boat shed (and village house), on-screen SEARCH prompt toggles the door. At the boat shed, moving around the door to x31.52,z11.84 permits search. A required item is easy to miss. | `main.js:962–974`: door handler wins before displayed loot handler. [Search prompt, door response](screenshots/loot-boat-shed.jpg) · [Successful search](screenshots/searched-boat-shed.jpg) · [Village variant](screenshots/loot-village-house.jpg) |
| 07 | P1 | **Desktop Q means both change gun and throw grenade** (source-confirmed). A weapon change may consume an explosive. | `main.js:713,1010` register separate KeyQ handlers. Grenades themselves work. [Blast](screenshots/grenade.jpg) |
| 08 | P1 | **Mobile distraction tools behave inconsistently.** The mobile contextual Stone Throw redirected a zombie, but did not decrement the six-stone inventory. Desktop G did. B uses a separate bottle counter; bottle/stone dedicated buttons are hidden on common landscape layouts. No consistent inventory/touch flow. | `main.js:962–1010`, `index.html:549–553`. Contextual toss and dedicated throws use separate paths. The reported “stone still comes after me” was not reproduced in the controlled nighttime tests; contact can legitimately re-acquire the player. Also source-confirmed: new projectile effects/stealth display aren't consistently updated in the main loop. [Mobile stone ring](screenshots/stone-touch.jpg) · [Keyboard throw](screenshots/stone-key.jpg) |
| 09 | P2 | **Weapon guidance forces a confusing order.** Rifle at z−91 cannot be picked up before pistol at z−15 using world pickup, even though the player passed the rifle. Last shockwave is back beyond the arrival point. Loot can bypass the order. | `pickupHand`, `updateWeaponGuide`, and frame pickup all refer to `nextWeapon(collected)`. Source-confirmed. [Guide at town](screenshots/04-town-vettukathi.jpg) |
| 10 | P2 | **Thermal scope is not target heat vision; scope can obscure HUD.** Normal/night/thermal cycle and aim zoom worked, but thermal applies a whole-canvas CSS tint which makes the infected harder to distinguish in the tested scene. Scope darkens HUD/control areas. | `index.html:651–656`, `main.js:2214–2218`. [Normal target](screenshots/scope-target-normal.jpg) · [Night target](screenshots/scope-target-night.jpg) · [Thermal target](screenshots/scope-target-thermal.jpg) |
| 11 | P2 | **Explosive cover and death attribution** (source-confirmed). Grenades and barrel explosions use radial damage without cover checks. A lethal grenade lacks a dedicated cause of death. | `main.js:1823–1858` and fatal cause handling. Blast damage was observed, cover/fatal-grenade scenario not directly reproduced. [Barrel](screenshots/barrel.jpg) |
| 12 | P2 | **Story progress and scoring don't describe the whole story.** Home report marks a partial set of goals, not the five chapters. Missing chapter 2 and 5 checkpoints; retry cannot select them. No visible distinction between knife loot and usable melee weapon in inventory. | Source-confirmed. `docs/story.md`, `saveStory()`, current report goals and loot mappings. [Home report](screenshots/06-home-report.jpg) · [Inventory](screenshots/loot-bag.jpg) |
| 13 | P2 | **Displayed build version is stale.** Both live and latest main display dz63 despite dz65 commit title. | `index.html` display and service worker cache identifiers do not reflect latest commit title. [Menu](screenshots/00-menu.jpg). Next verified bugfix must advance the visible and cache versions together. |

## Story route and screenshots

| Chapter | Actual result |
| --- | --- |
| 1 Evening arrival | Opening reached 75 seconds and handed control back. [Chemical leak](screenshots/film-8.jpg), [outbreak](screenshots/film-20.jpg), [Amma](screenshots/film-32.jpg), [bus](screenshots/film-47.jpg), [phone](screenshots/film-62.jpg), [title](screenshots/film-72.jpg), [arrival](screenshots/02-arrival.jpg). |
| 2 Reach home | Travelled naturally from bus stand (0,−154), picked iron rod (2.4,−149) and vettukathi (−4.2,−94), reached home compound (−9.03,−43.32). About 124m of movement, no permanent jam on this route, HP100. [Iron rod](screenshots/03-iron-rod.jpg) · [Town](screenshots/04-town-vettukathi.jpg) · [Home](screenshots/06-home-report.jpg). No family reunion. |
| 3 Night survival | Continued past home report; phase began at tick 13,800. Advanced 8,450 ticks / 422.5 seconds at home, HP100. Sunrise at tick 22,250; stage became explore. No mandatory defence or family tasks. [Sunrise](screenshots/07-sunrise.jpg). |
| 4 Escape plan | No chapter mission: objective reads “Veedu reached · Explore freely”. Separately searched all five building types for items and collected the available boat key, fuel, rope and generic parts. |
| 5 Boat escape | Walked to jetty around (1.2,−12.8). Engine active, 120s wait. No escape, no final attack, no victory. Repeated after obtaining boat items and walking from boat shed to jetty during day; same result. [At jetty](screenshots/08-jetty.jpg) · [After wait](screenshots/09-no-escape.jpg) · [Repeat with parts](screenshots/parts-no-escape.jpg). |

## Combat checks

All eight weapon pickup and attack paths were exercised at controlled distances. These are observed attack results, not recommended shot counts or damage balancing.

| Weapon | Test result | Screenshot |
| --- | --- | --- |
| Iron rod | Two swings killed test walker | [Iron rod](screenshots/weapon-iron-rod.jpg) |
| Vettukathi | Two swings killed test walker | [Vettukathi](screenshots/weapon-vettukathi.jpg) |
| Pistol | Fired; follow-up burst killed test walker (10 shots total, including post-hit shots) | [Pistol](screenshots/pistol-confirm.jpg) |
| Rifle | Five shots killed test walker | [Rifle](screenshots/weapon-rifle.jpg) |
| Shotgun | One shot killed test walker | [Shotgun](screenshots/weapon-shotgun.jpg) |
| Sniper | One shot killed test walker | [Sniper](screenshots/weapon-sniper.jpg) |
| Flamegun | Eight shots killed test walker | [Flamegun](screenshots/weapon-flamegun.jpg) |
| Shockwave | One shot killed test walker | [Shockwave](screenshots/weapon-shockwave.jpg) |

- Night: stationary with torch on at 4m, walker did not attack for 5s (current blind-infected behavior). At 1.1m contact, HP fell from 100 to 64 in 5s. Separate existing suite confirmed a single walker can kill the player and activate death report. [Quiet torch](screenshots/quiet-torch.jpg) · [Damage](screenshots/night-damage.jpg).
- Night stone distraction: touch and keyboard paths both produced a noise destination; suspicious zombie moved toward throw. Actual stone-effect ring and marker were visible. [Touch](screenshots/stone-touch.jpg) · [Keyboard](screenshots/stone-key.jpg). Bottle keyboard path consumed a bottle; no reliable dedicated mobile bottle path. [Bottle](screenshots/bottle-key.jpg).
- Grenade: count 3→2, test zombie HP3→0. Barrel: destroyed by rifle and player HP100→93. [Grenade](screenshots/grenade.jpg) · [Barrel](screenshots/barrel.jpg).
- Scopes: [normal](screenshots/scope-target-normal.jpg), [night](screenshots/scope-target-night.jpg), [thermal](screenshots/scope-target-thermal.jpg). See finding 10.
- All six current infected classes exercised in existing spawn/render tests. Kuttan remained within 1.85m during validated bus-stand-to-town route. Sunrise/day tests ran two simulated minutes each with zero outside zombies and attacks.

## Loot and saves

- [Panchayat](screenshots/searched-panchayat.jpg): key, pistol, rifle, ammo.
- [Medical store](screenshots/searched-medical-store.jpg): medicine, bandage.
- [School](screenshots/searched-school.jpg): battery, bag, clue.
- [Village house](screenshots/searched-village-house.jpg): food, matches, knife.
- [Boat shed](screenshots/searched-boat-shed.jpg): fuel, rope, generic boat parts, iron rod.
- Rescanning searched buildings returned empty when the loot handler was reached. Medicine use healed HP64→100 and consumed the item.
- [Bag](screenshots/loot-bag.jpg); [reload](screenshots/reload.jpg); [offline guest](screenshots/offline-guest.jpg). HP and grenades reset on Continue. Other confirmed saved data and limitations in finding 04.

## Tests and crashes

| Check | Result |
| --- | --- |
| Existing Node suite | 101 passed, 0 failed, 0 skipped |
| HUD layouts | 24 successful checks, including 320×480 and 740×250 |
| Browser render/mobile suite | Passed WebGL2, WebGL1 and injected shader fallback; touch combat, death, crowd escape, day safety, stairs, indoor containment, Kuttan |
| Offline guest | 84 cached resources, successful offline startup and gameplay |
| Arrival to victory | **Failed**: runtime has no victory progression |
| Game crashes | None observed during these scenarios; not exhaustive |

These are locally executed browser/unit checks, not a claim that a new GitHub CI workflow ran 4/4. No FPS counter added.

## Fix order after approval

Do not add unrelated features, expand world art or change HUD systems. Story tasks below are missing pieces of the already agreed story, not new scope. Each numbered patch must be a separate small versioned change with its own regression test, before moving to the next. Use a fresh production baseline at that time; preserve existing saves, Kuttan, guest/offline play, mobile layouts, scorecard and daylight safety. Keep FPS measurement internal only. Do not falsely mark story complete on the home report.

1. Restore chapter progression and checkpointing from arrival through home (assert Chapter 2 transition, Chapter 3 entry and report does not masquerade as victory).
2. Make the existing required night goals completion gates (assert no sunrise/skip success before all required defence goals; correct 7-minute clock behavior).
3. Wire the six escape parts and persistent objective progression (assert collected parts survive another day/reload, no early escape).
4. Wire Chapter 5 escort, engine/final defence, actual victory and agreed ending condition (assert full arrival-to-victory regression plus alternate family-HP outcome; verify ordinary daytime remains outside-safe).
5. Repair health, throw inventory and attempt/world persistence (assert save/Continue never heals, refills or resurrects completed loot).
6. Preserve ammunition on weapon switching (assert repeated switches do not increase total ammo, including save/Continue).
7. Fix interaction prompt/action priority (assert displayed Search collects loot at overlapping doorway).
8. Fix desktop Q conflict and unify mobile distraction action (assert a single action per key/tap, inventory decrements once, stone focus doesn't snap to player before contact/expiry).
9. Fix weapon pickup guidance/order, scope readability, explosive cover/attribution and stale progress labels individually, each with a matching test.

The version label is already stale; next bugfix release must bump displayed and offline/import cache versions. Run the complete suite after every fix and validate live deployment only after green. This audit makes **no gameplay fixes**, and does not begin a release.
