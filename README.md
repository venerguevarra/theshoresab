# The Shores AB

Use Node 24 and pnpm 10.33.0. Run `pnpm install --frozen-lockfile` and `pnpm dev` for development.

Use `website-redesign` for the full site. See the [website handoff](docs/website-handoff.md) for decisions, source files, and work still pending.

Build with `pnpm build`. Run `pnpm preview --host 127.0.0.1` and then `node scripts/check.mjs` in another terminal with Chrome installed. Review the captures in screenshots/.

Before publishing, sync the remote main branch and select GitHub Actions as the Pages source. Keep the custom domain set to theshoresab.ca. The workflow deploys dist/ on pushes to main.
