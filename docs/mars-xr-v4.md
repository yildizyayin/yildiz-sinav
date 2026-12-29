# ANUNEX Mars XR V4/V5 pilot

- Mars orbit native 2K licensed map; landing into a cinematic first-person illustrative panorama.
- 3D interactive textured cutaway, three layer labels, material/state/description cards, existing Nibiru guide.
- Astronaut glove pose sprites, boots and sleeves; sample regolith pinch / crumble / drop in local simulation. On-device tracking, adaptive smoothing, pinch hysteresis, two-hand control, no camera image uploads.
- V5 optional 3D terrain mode: procedural heightfield, instanced textured rock geometry and contact shadows, camera movement/turning in world space, left/right/forward/back, upper-screen open-hand steering, two raised open hands for one forward step (release to repeat), geometry raycast sample marks, small falling fragments using an illustrative gravity value. Cinematic panorama remains accessible. Wider view with camera toggle and sample indicator; mobile pixel-ratio reduction. No new service or API.
- All landscapes and materials are illustrative, not exact geographic terrain, and not true headset VR. Avatar hands are pose sprites rather than a fully articulated live skeletal model; camera does not track feet or true physical depth. 3D terrain is procedural, not NASA elevation data. Other planets preserve V3 mode. Nibiru live voice and physical device gesture accuracy still need acceptance.

## Verification
- Local 2D fallback and real Chromium/WebGL smoke with fake camera previously passed. New V5 browser test passed: clickable layers, sample pick/crumble/drop, synthetic pinches, real 3D camera move/turn, geometry raycast, two raised hands to step, wide screen and 390px layout (panorama and 3D); no JavaScript page errors.
- Run `npm run prepare:uzay-xr`, `npx playwright install chromium`, then `node scripts/test-mars-xr-v4.cjs`; optional XR_CHROMIUM_PATH, XR_WEB_ROOT, XR_SCREENSHOT_DIR.
- Student records, API, D1 and production release pipeline unchanged. Staged rollout through normal GitHub checks.
