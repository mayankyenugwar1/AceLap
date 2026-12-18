# Ace R1 Meridian • Blender workflow

Open AceLap-4.0.html in a WebGL 2 browser for the integrated build. Choose Ace R1 in the garage.

## Updating an existing model

Use the project root as your terminal directory. Run npm install once in a fresh checkout. Open blender/source/AceR1.blend, edit the model, save the same file, and run:

    npm run car:publish

This runs Blender in the background, reopens your saved source with automatic file scripts disabled, exports the GLB, checks it in Three.js, and produces dist and AceLap-4.0.html. Refresh the game. No MCP server, Python package installation or persistent listener is required. Blender is only needed for asset work.

For development use npm run car:export followed by npm run car:check and npm run dev. Refresh the page after export. Set BLENDER_EXE to your blender.exe path if automatic discovery selects a different installation.

**npm run car:generate overwrites the editable source and GLB from the Python design.** Make a backup of hand edits first. Use car:export for everyday Blender edits.

## Rig contract

- One Blender unit is a metre. Forward is Blender -Y, up is +Z. Export maps those to Three.js +Z and +Y. The ground is at zero.
- Keep Body, Wheel_FL, Wheel_FR, Wheel_RL and Wheel_RR as top-level empties with identity rotation and scale. Wheel centres are at lateral +/-0.92 m, height 0.38 m and longitudinal +1.36 or -1.37 m in game coordinates. Wheels roll about X and steer about Y. Keep brake calipers under Body.
- Use one material per mesh and matching attribute layouts within each material batch. Paint, SmokeGlass, StopLamp and Headlamp are referenced by name. The dark window finish uses reflective coated shading. This asset is self-contained and needs no bitmap textures. The assets/textures folder is reserved for future maps.
- The loader validates dimensions, orientation and pivots, then batches parts by material inside each rigid group. Each car gets its own paint and lamp materials. Procedural meshes remain available as fallback. The five designs use one rig.
- The Vite build embeds GLB bytes so the standalone game runs offline. Expect a bundle size warning. 

See ../Verification.md for the latest dimensions and test results.
