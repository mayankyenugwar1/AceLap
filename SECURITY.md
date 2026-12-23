# Security

Report suspected issues privately to the repository owner through a restricted channel. Include a minimal reproduction, build identifier and browser version. Redact profile data and credentials. Never attach a real save or a token to a public issue.

Only dist is published. Treat everything in the browser bundle and every VITE_ environment variable as public. Keep credentials in the provider sign-in flow. Limit the Netlify installation to this repository. Review dependency and lockfile changes before merging.

Profiles are untrusted client data. Validate imports, require confirmation and retain a local backup. Never rely on imported records for identity or server-side awards. If a secret leaks, revoke it immediately and review access logs before cleaning history.
