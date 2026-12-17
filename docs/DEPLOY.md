# Deploying Leuven

## Production on Cloudflare

The [deploy workflow](../.github/workflows/deploy.yml) runs on pushes to `main` and manual dispatch. The [Worker](../deploy/cloudflare/worker.js) sends players to one container. The server restores its SQLite database from private R2 storage before opening the port. It backs up every minute and on graceful shutdown. After 30 idle minutes the container can stop, pausing live feed collection.

The production environment uses the GitHub Actions secret `CLOUDFLARE_API_TOKEN` and variable `CLOUDFLARE_ACCOUNT_ID`. Provision the container support, private history bucket and proxied DNS records in [wrangler.jsonc](../wrangler.jsonc). For another site, update the routes, bucket, Worker hostname and public URLs in the workflow.

CI verifies the base archive and overlay, runs the test suite, stamps the build with the full Git SHA and checks the public page, health, tiles and walking grid. The browser check compares the served JavaScript with the release marker and walks at Grote Markt. To verify a deployed checkout locally, run the following with Chrome installed.

```sh
node cities/leuven/bake/verify-public-game.mjs https://leuven.site "$(git rev-parse HEAD)" shots/public-smoke
```

The workflow retains failed browser captures and diagnostics for seven days. The [local rollback check](STREET_VIEW.md#checks-that-start-their-own-server) exercises browser caches and saves without changing production.

## Self-hosting with Docker Compose

Install the [release tiles](../README.md#run-locally) on the host. Run `docker compose up -d --build` for loopback access on port 8787. For public HTTPS, point a DNS record at the host, open ports 80 and 443 and set `SITE`, `PUBLIC_URL` and `TRUST_PROXY=proxy` in the host’s `.env`. Start Caddy with `docker compose --profile caddy up -d --build`.

For a Cloudflare Tunnel, route the public hostname to `http://app:8787`, set `TRUST_PROXY=cloudflare` and `PUBLIC_URL`, and put the tunnel token in `.env.tunnel` as `TUNNEL_TOKEN`. Use `docker compose --profile tunnel up -d --build`. Keep both environment files private.

## Updating a VPS over SSH

Review [setup.sh](../deploy/setup.sh) before using it on a new Ubuntu host. The optional [push script](../deploy/push.sh) sends the committed checkout and release archive. It copies local `.env` and `.env.tunnel` files when present, **overwriting the corresponding remote files**. Confirm that these files contain the intended host settings. The script also removes previously tracked files missing from the current revision, rebuilds the container and checks health.

```sh
deploy/push.sh ubuntu@SERVER_IP caddy
```

Replace `caddy` with `tunnel` or `none` for the other profiles. The default destination is `/opt/living-leuven`.

## Operations

- Check `curl -fsS http://localhost:8787/api/health` on the host and inspect `docker compose logs -f app`.
- Check the live stream through the proxy with `curl -sN --max-time 5 https://your.domain/api/stream | head -c 100`. The first records should include `retry: 3000` and `event: s`. Disable proxy buffering if the stream arrives in bursts.
- Set `MAX_CLIENTS` to adjust the live viewer limit. Use `DISABLE_ADAPTERS` for a comma-separated list of patterns matching sources to skip.
- For a consistent backup, stop the app, archive the `fps-leuven_data` volume to a private directory outside the checkout, and restart the app. Keep backups out of Git.
