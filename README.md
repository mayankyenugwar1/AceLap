# AceLap 2.0 - Own the Track

Open AceLap-2.0.html in Edge or Chrome with WebGL 2 enabled. No installation is needed for the standalone version. The original game saves under ace.v1 and the upgrade uses that same key. Browsers can isolate local storage by filename. To keep earlier progress, run on the same origin or back up the old HTML and use its original path.

## Drive
Choose Play, mode, vehicle and circuit. Championship uses all three circuits in order. W accelerates, S brakes then reverses, A/D steer. Arrow keys also work. Brake before bends. Hold Space to slide and countersteer to regain grip. Shift boosts, C cycles five views, R recovers, Esc pauses and M toggles audio. Drag in the garage to rotate. Basic touch and gamepad controls are included.

Quick Race and Championship events last three laps. Time Trial lasts one lap. Pass all eight gates in order. Leave Free Drive through Pause. Championship standings use the running order at your finish. Earn credits to unlock cars. The settings reset requires confirmation.

## Development
Use Node 24 or 26 with npm. In the extracted project directory run:

    npm install
    npm run dev

Open the local address Vite prints. Run npm run check, npm test and npm run build for TypeScript checks, simulation tests and production output. Serve dist over HTTP. Run node portable.mjs to create AceLap.html from dist with embedded JavaScript, CSS and the Three.js license.

## Changes
- src/race.ts simulates world velocity, heading, tire slip and collisions at 120 Hz. The track measures progress, boundaries and elevation. Rivals use the same integrator, with steering lookahead and corner speed planning.
- src/camera.ts handles chase, close, hood, cockpit and cinematic views. src/models.ts batches rigid car parts and animates wheels and body lean.
- src/surfaces.ts and src/world.ts build the asphalt, sky, scenery and signs. Headlights are disabled in daylight to avoid white glare.
- src/main.ts handles the rotating map, RPM gauge, menus, saved progress, adaptive resolution and effects. src/sound.ts generates engine harmonics, wind, tire and nearby engine sounds.
- tests.mjs covers all modes, AI finishes, handbrake slides, barrier and vehicle impacts, braking, U-turns, reverse, off-road traction and recovery.

## Scope
This is an arcade simulation with planar forces, visual suspension movement, road elevation and two-circle vehicle contacts. It does not simulate independent wheel suspension or destructible scenery. Cars share a procedural body design. The environments and cabin are stylized. Full-screen bloom, ambient occlusion and motion blur are omitted. See THIRD-PARTY.txt for the Three.js license.
