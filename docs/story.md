# DEAD ZONE — Island Survival

**Current canonical story. Supersedes all earlier versions.** One connected story survival game on an island overrun by zombies. You come home and must get your family out alive.

## Kuttan (required)

A scared dog finds the player in Chapter 1 and becomes their permanent companion. Kuttan sniffs out loot and points toward it with a bark and sniff trail. Kuttan cannot die and must never be removed.

## Chapter 1 — Evening Arrival (sunset)

Arrive by the last boat or bus. Establish the outbreak through the empty jetty, abandoned vehicles, distant screams, and the first walker. Kuttan finds the player.

## Chapter 2 — Reach Home

Fight or sneak through the village as the light fades. Use the torch when darkness falls. Find the family hiding inside the house and play an emotional reunion dialogue. Home is not completely safe: zombies are outside.

## Chapter 3 — Night Survival (full night)

The jetty is too dark and dangerous; the family is hurt and tired. Escape must wait. Barricade doors and windows with planks. Search nearby houses for food and medicine with Kuttan. Defend the house in three waves. A screamer calls a horde; crow zombies attack the roof. Manage generator fuel and torch battery and keep the family alive. Optional sleep/skip unlocks only after all defence missions.

## Chapter 4 — Escape Plan (sunrise, then day)

The family reveals that a boat is at the jetty. Search buildings for the key, fuel, battery, spark plug, rope, and engine part. Kuttan leads the player toward the parts. If night falls before completion, return home, survive, and continue the next day. Keep collected parts.

## Chapter 5 — Boat Escape (daytime)

Escort the family to the jetty, carry fuel, and defend them while the engine starts. Fight the final crow flock and brute. Escape and show a scorecard. Use a different ending if any family member has less than 40% HP.

## Clock rules

20 ticks per second of active play (one tick per 50 ms). Paused menus, reports, cutscenes, and hidden pages do not advance the clock.

| Phase | Duration | Ticks | Cycle range |
| --- | --- | --- | --- |
| Day | 10 min | 12,000 | 0–11,999 |
| Sunset | 1.5 min | 1,800 | 12,000–13,799 |
| Night | 7 min | 8,400 | 13,800–22,199 |
| Sunrise | 1.5 min | 1,800 | 22,200–23,999 |
| Full cycle | 20 min | 24,000 | Wrap to 0 |

- Start the story at sunset.
- Hold the clock in early night until the player reaches home. Start a full seven-minute night upon arrival at home.
- Chapter 4 starts at sunrise. After the story, free roam loops the full cycle.
- Save a checkpoint at every chapter start. Preserve existing save data and maintain guest/offline play.

## Build order and scope

Complete and test one step; wait for the player's approval before the next.

1. **Day-night clock and torch (dz50):** integer tick schedule, early-night hold, full night at home, sunrise transition, saved clock and torch, compact countdown HUD. Existing home-arrival report and interim exploration remain playable. Clock-stage checkpoints at arrival, home-night and sunrise are foundations for chapters 1, 3 and 4; chapters 2 and 5 will be checkpointed when their missions exist. Existing lighting overrides are available in interim free exploration, not during arrival or the first night. Existing supply/vehicle battery pickups remain usable. Torch drains 0.30 percentage points/sec while on and slowly recovers 0.15/sec while off; balance can be tuned with the later generator/loot systems.
2. Island map and Kuttan (expand existing companion, do not remove him).
3. Chapters 1 and 2 (replace the existing temporary bus opening and home objective with this story).
4. Chapter 3 (family health, barricades, food/medicine, generator, three defence waves, screamer and crow threats, sleep gate).
5. Chapters 4 and 5 (persistent parts, multi-day survival, escort, final attack, boat escape and endings).

The existing map, companion, combat and opening sequence remain available during Step 1 only as temporary playable content; this document, not the old opening, defines the final story.
