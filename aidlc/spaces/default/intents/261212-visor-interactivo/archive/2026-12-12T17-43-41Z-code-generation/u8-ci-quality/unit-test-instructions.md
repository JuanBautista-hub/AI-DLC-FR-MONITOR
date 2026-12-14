# Unit Test Instructions — u8-ci-quality

- Verify the CI changes without adding new runtime dependencies.
- Run `npm run lint` and `npm run format:check:all`.
- Run `npx ng test --watch=false --code-coverage`, then `npm run verify:coverage`; Angular line coverage must be at least 80%.
- Run `npm run test:server:coverage`; its existing gate enforces 80% lines.
- Run `npm run test:bdd`, `npm run build:app`, and `npm run build:css`.
- The GitHub Actions workflow must retain ChromeHeadless, `CHROME_BIN`, and read-only `contents` permission, and include lint, format, BDD, both coverage gates, and builds.
