# AceLap Legacy | Own the Track

Double-click Launch-AceLap.bat in the extracted game. Keep the console open. With Node installed it serves the production build on the first free local port from 5173 and opens the browser. Restart with node serve.mjs --open. Without Node, open AceLap-Legacy.html directly in a WebGL 2 browser. Saves are local to the browser and address. Use the same port and browser profile to keep your garage.

## First drive

Choose Play, Quick Race, Ace R1, Continue and Foundry Mile. W accelerates, S brakes and reverses, A and D steer, Space drifts, Shift boosts, C changes view, R recovers and Esc pauses. Press F3 for telemetry. Use Low or Medium under Settings if frame times spike.

The garage has eight original cars, body parts, paint, wheels, plates and six upgrade categories. Earn credits on track. The Apex List has 15 rivals. The seven circuits also support timed runs. Drag uses its own quarter-mile strip.

## Engineering and checks

The earlier handling investigation traced abrupt turns to low-speed handbrake grip loss and excessive impact yaw. The previous contact model missed parts of the rotated body. The retained 120 Hz simulation now uses speed-dependent steering, grip recovery, yaw damping and rotated wall contacts. Arcade with assist moved 2.32 m sideways after 0.5 s at 100 km/h in the steering suite. See src/tuning.ts for constants.

The eight Blender scenes in blender/source supply the GLBs in assets/models. They passed scale, axle, orientation and ground checks. Three.js batches rigid parts, keeps wheel pivots separate and adapts resolution. The production script embeds the cars and weighs 17.43 MB, about 4.14 MB gzipped. This triggered a Vite size warning. The TypeScript and production builds passed.

This revision added distance boards, a checkered finish, reverse recovery and a finite strip map. It corrected drag lighting and venue labels and separated sprint, strip and lap best comparisons. Earlier lap records remain readable.

Headless Edge, 940 x 560, short 36-frame driving samples on localhost port 5174 measured 52 FPS on Foundry Mile and 61 FPS on the strip. Both runs used throttle and both steering directions with zero reported errors. Drag finished second in 16.56 s and awarded 65 credits and 33 XP. The quick race test covered the opening section. Sustained 60 FPS is unverified. The separate ChatGPT browser timed out reaching the local server.

With Node 26 and dependencies installed, run npm run build followed by node portable.mjs. Run node tests.mjs, node handling.mjs and node legacy-tests.mjs for regression checks. All passed, including simulated finishes for the 15 rival stages. The browser harness legacy.cjs also needs puppeteer-core and Edge. Run node legacy.cjs edge http://localhost:5174/ drive drag using the address printed by your server.
The standalone HTML loaded all eight GLBs in Edge and passed the opening Desert Velocity time trial drive with zero reported errors.
