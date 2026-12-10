import { createServer } from "node:http";
import { hostname } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import { server as wisp } from "@mercuryworkshop/wisp-js/server";
import { baremuxPath } from "@mercuryworkshop/bare-mux/node";
import { epoxyPath } from "@mercuryworkshop/epoxy-transport";
import { uvPath } from "@titaniumnetwork-dev/ultraviolet";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const app = express();
const publicPath = join(root, "public");

app.disable("x-powered-by");
app.use(express.static(publicPath));
app.use("/uv/", express.static(uvPath));
app.use("/epoxy/", express.static(epoxyPath));
app.use("/baremux/", express.static(baremuxPath));
app.get("/healthz", (_request, response) => {
  response.json({ status: "ok" });
});
app.use((_request, response) => {
  response.status(404).send("Not found");
});

const server = createServer((request, response) => {
  response.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  response.setHeader("Cross-Origin-Embedder-Policy", "require-corp");
  app(request, response);
});

server.on("upgrade", (request, socket, head) => {
  if (request.url === "/wisp/") {
    wisp.routeRequest(request, socket, head);
    return;
  }
  socket.destroy();
});

const port = Number.parseInt(process.env.PORT ?? "3000", 10);
const host = process.env.HOST ?? "0.0.0.0";

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be a valid TCP port.");
}

server.listen(port, host, () => {
  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("Could not determine the listening address.");
  }
  console.log(`Nimbus Browser listening at http://${hostname()}:${address.port}`);
});

function shutdown() {
  server.close((error) => {
    if (error) {
      console.error("Failed to close the HTTP server:", error);
      process.exitCode = 1;
    }
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
