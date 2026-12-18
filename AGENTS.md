# AceLap project rules

Use this directory, C:\Users\mayan\Downloads\Projects\AceLap3, as the only active AceLap root. Work in place. Keep one Launch-AceLap.bat here. Never create sibling projects, version directories, duplicate working copies or routine ZIP releases. Preserve unchanged work, customizations and saves. Use Blender and Three.js. Do not run Unreal Engine.

Keep game logic and styles in src, editable cars in blender/source, Blender scripts in blender/scripts, GLBs in assets/models and other resources in the matching assets subdirectories. The isolated Blender calibration sample in blender/probe is not part of the fleet. Keep installed packages under node_modules and update package.json when dependencies change. Use local Git commits for recovery and never commit dependencies or generated copies. Preserve old folders and archives unless the owner explicitly approves their removal.

Use existing dist when it matches source. Rebuild only when necessary. Run node serve.mjs from here, reuse localhost port 5175 whenever possible, and verify the actual URL written to play.url against dist. Test gameplay, leave the server running, and end each update with the verified clickable localhost link. Browser saves are origin-specific. Avoid changing the port.
