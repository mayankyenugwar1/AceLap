# Working on AceLap

Use one checkout. Keep production on main and start changes from develop. Run npm ci in a clean environment, then npm run check, npm test, node finish-check.mjs, node weather-test.mjs, npm run build and npm run test:release. Test on port 5175 in an isolated profile. Keep saves and editor binaries out of Git.

Before merging, review staged files, asset provenance, exact filename case and the changelog. Use descriptive commits. Merge reviewed changes to main. Tag the verified commit and fast-forward develop after release. Confirm Netlify built that commit and retain the previous working deployment.

## Chrome release checklist

- Open the exact production URL in a fresh profile. Verify loading, skip intro, menu, garage, paint, wheels and selection. Check all 12 models and both sound banks.
- Start each circuit, drag strip and test drive. Test AI, braking, drift, boost, recovery, weather, cockpit, controls and settings.
- Complete winning and losing races. Check classification, reward counts, replay and restart.
- Export a disposable save, reject invalid input, import, undo and refresh. Verify both local and hosted profiles independently.
- Inspect console, network status, cache behavior and measured frame times. Record the commit, browser, resolution, captures and unresolved issues.

Do not publish personal data or redistribute third-party assets without documented permission.
