# Day 12 - API Testing and Security Audit

These deliverables test the existing PulseWorks app; no new application was created.

## API tests

Test file: [day12_api.test.js](../../backend/tests/day12_api.test.js)

Run from `backend`:

```powershell
npm test
```

Result: 3 suites passed, 25 tests passed. Coverage includes valid and invalid registration/login, dashboard task statistics and task listing, analytics status/priority/member breakdowns, and unauthenticated access.

## Security audit

Initial `npm audit`: 27 vulnerabilities (21 moderate, 5 high, 1 critical).

The critical finding was `tar` in the `bcrypt@5` -> `@mapbox/node-pre-gyp` dependency chain. Vulnerable archive extraction could permit arbitrary file writes/path traversal. `npm audit fix` was attempted without `--force` but did not remove this chain. Upgrading to `bcrypt@^6.0.0` removed it while retaining the application's `hash` and `compare` API usage.

Final `npm audit`: 24 vulnerabilities (20 moderate, 4 high, 0 critical). High findings remain in the Socket.IO/WebSocket dependency chain and Zod. Their suggested upgrades involve breaking changes, so `npm audit fix --force` was not run.

See [jest-execution.log](./jest-execution.log) for the actual test-run output and [jest-execution.png](./jest-execution.png) for the execution screenshot.
