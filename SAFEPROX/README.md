# SAFEPROX

Standalone copy of the Node.js browser and proxy project. It includes its own
server source, UI assets, dependency manifest, and lockfile.

## Run

Requires Node.js 20 or newer.

```sh
npm ci
npm start
```

By default SAFEPROX listens on port `3001`, leaving the original app on port
`3000`. Set `PORT` or `HOST` to override those defaults. In Codespaces, forward
port `3001` to open this copy. The UI is at `/safeprox/`; `/` retains the copied
Nimbus interface.

Do not commit `node_modules` or `.env` files. Keep any Codespaces forwarded port
private and only use the proxy for sites you are authorized to access.
