# The Shores AB

Use Node 24 and pnpm 10.33.0. Run `pnpm install --frozen-lockfile` and `pnpm dev` for development.

Use `website-redesign` for the full site. See the [website handoff](docs/website-handoff.md) for decisions, source files, and work still pending.

Build with `pnpm build`. Run `pnpm preview --host 127.0.0.1` and then `node scripts/check.mjs` in another terminal with Chrome installed. Review the captures in screenshots/.

Run `node scripts/check-promotions-and-broker.mjs` against the same preview for promotion and broker-form checks. Set `SITE_URL` for a different server. Broker introduction delivery uses its own public build variable, `VITE_BROKER_INQUIRY_ENDPOINT`, which must be an approved HTTPS form endpoint. It is not configured yet; the form reports unavailability until it is set. When deploying a configured broker form, pass that variable into the preview build in the publishing workflow on `main`.

Run `node scripts/check-map-geometry.mjs` against the preview to check for painted intersections between roads, registered lots, water and future-phase areas.

Before publishing, sync the remote main branch and select GitHub Actions as the Pages source. Keep the custom domain set to theshoresab.ca. The workflow deploys dist/ on pushes to main.
