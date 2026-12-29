# Phase 2 — Kerala sky, time and weather

Build dz46 adds atmospheric changes without touching the map layout, story
script, dog model, pickups, zombie roster, guest profile or scorecard.

## How it works

- **Story time:** starts at 04:30 after the fixed opening film. One full day is
  24 minutes of active play. Pausing or hiding the tab stops the story clock;
  the current checkpoint stores its clock. Older saves start at dawn.
- **Real time:** reads the device's local clock. Always day holds the sun at
  noon; Always night holds it at 23:00. Weather continues independently of
  these time modes, following a repeatable ~10-minute active-play schedule.
- **Weather:** clear, cloudy, rain, heavy rain and fog blend smoothly. Wet
  surfaces gradually dry after showers; heavy rain sometimes has lightning
  and thunder. Rain masks footsteps and groans, fog restricts visual
  detection, and an alerted infected remembers its target briefly. The visual
  effects switch does not change the underlying hearing or visibility rules.
- **Low quality:** static procedural cloud/star mask, one sky sampler, one
  batched rain object (zero draws when dry or disabled), analytical distance
  fog and no volumetric fog, bloom or real-time shadow passes. The weather
  switch also disables splash ripples and weather flashes; the accessibility
  lightning preference still applies. No new external textures or sound files.
- **Offline:** settings and clock remain local, and the service worker includes
  the new climate module. No login or network clock required.

## Same-location mobile viewport captures

These are game-rendered screenshots (844 × 390, Low, WebGL 2). The browser
test fixes the player at the village road at the same camera angle and uses
the real climate renderer at the five specified conditions. It does not
alter the production game to select these times.

| Morning • 06:30 | Noon • 12:00 |
|---|---|
| ![Morning](screenshots/phase2-morning.jpg) | ![Noon](screenshots/phase2-noon.jpg) |

| Evening • 18:00 | Night • 23:00 |
|---|---|
| ![Evening](screenshots/phase2-evening.jpg) | ![Night](screenshots/phase2-night.jpg) |

![Heavy rain at noon](screenshots/phase2-rain.jpg)

## Verification

The Node suite covers the time modes, weather transitions and wetness, AI
detection, and persistent settings. The existing renderer browser suite also
compares day/night framebuffer brightness and verifies rain draw counts with
the effects on/off. It checks actual model pixels on WebGL 2 (16 fragment
sampler limit), forced WebGL 1 and deliberately failed full shaders.
The HUD suite checks phone-sized and desktop viewports and fullscreen
fallbacks. These are Chromium/ANGLE software-rendered tests, not physical
Android or iPhone Safari performance measurements.
