# ANUNEX Mars XR V4 pilot

## What changed
- Mars orbit uses native 2K licensed surface map; progressive scale and landing transition into a first-person generated terrain panorama.
- Clickable 3D cutaway with three mineral-textured layers, leader labels and composition/state cards; Nibiru guide text updates with selected layer.
- First-person astronaut gloves, boots and sleeves; camera/pointer input picks up illustrative regolith, repeated pinches crumble the quantity and render falling fragments, drop resets. Touch controls and left/right/step visual movement are supported.
- Hand tracking uses 30 Hz target sampling, adaptive smoothing, pinch hysteresis, reacquisition / dual-hand safeguards; rotations interpolate. Camera stays on the device. Other planets retain existing V3 surface/interior visuals.
- The landscape is 2D panoramic parallax, not a freely traversable 3D terrain; hands are pose sprites, not skeletal 3D fingers. No foot tracking, no actual VR headset required, no true soil dynamics; these are teaching simulations. Real hand accuracy and mobile GPU performance still need physical-device acceptance. No student records, APIs, DB or deployment workflows changed.

## Tests
- Existing 2D smoke and real Chromium/WebGL smoke passed locally (fake webcam model initialization, synthetic hand landmarks, responsive viewport).
- New smoke: `npm run prepare:uzay-xr`, `npx playwright install chromium`, `node scripts/test-mars-xr-v4.cjs`. Optional `XR_CHROMIUM_PATH`, `XR_WEB_ROOT`, `XR_SCREENSHOT_DIR`. Verifies layer selection, pick/crumble/drop, synthetic pinch, 390 px width and no JS errors.
- Real physical iOS/Android hand / camera test and live Nibiru voice still required.
