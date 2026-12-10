# Nimbus Browser

A Node.js browser-style interface backed by the Ultraviolet service-worker proxy.

## Run locally

Requires Node.js 20 or newer.

```sh
npm install
npm start
```

Open the port shown in the Codespaces **Ports** tab (default `3000`). The app
uses HTTPS automatically when opened through a Codespaces forwarded port;
service workers require HTTPS outside `localhost`.

The original Nimbus interface remains at `/`. The separate SAFEPROX test
interface is available at `/safeprox/`.

The complete standalone SAFEPROX project backup, including its own Node server,
public assets, dependency manifest, and lockfile, is in [SAFEPROX/](./SAFEPROX/).
Run it independently on port `3001` with `cd SAFEPROX && npm ci && npm start`.

Set `PORT` to change the port or `HOST` to change the bind address. The default
bind address is `0.0.0.0` for Codespaces port forwarding.

## GreenCart MVP

The separate GreenCart food-purchasing planner is in [greencart/](./greencart/).
Follow its [setup instructions](./greencart/README.md) to run the Next.js app,
configure Supabase authentication and Row Level Security, or explore the local
sample workspace. Nimbus remains the app served from the repository root.

## Notes

The proxy can request pages from the public internet through the connected
server. Keep the forwarded port private and only use this for sites you are
authorized to access. Ultraviolet’s upstream repository was archived in 2026;
the browser uses its published npm package and may need dependency upgrades
over time.