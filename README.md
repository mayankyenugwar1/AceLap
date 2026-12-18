# AceLap | Own the Track

Double-click Launch-AceLap.bat on Windows. Keep its console open when it starts a server. It reuses the active build when available and prints the address, normally http://localhost:5175/. Use the same browser profile and port for saved progress. Other local ports have separate storage.

Drive with WASD or the arrow keys. Hold Space to slide and Shift to boost. Use C to change camera, R to recover, F3 for telemetry and Esc to pause.

## Maintenance

This folder is the permanent project. Follow AGENTS.md. The original web source is preserved in Git history. The Blender calibration model, export script and FBX are in blender/probe. Historical test captures live under inspection. Existing unpacked release and download folders are inactive. Leave those alone until cleanup is approved.

Node 26 was used for the TypeScript tests. Run npm test, npm run test:effects, node legacy-tests.mjs and npm run car:check. With the server running, npm run test:drive exercises the installed Edge browser on the local drag strip. Only run npm run build when changing the browser build. Use node serve.mjs to check or start it. There is no requirement to export HTML or create a ZIP.
