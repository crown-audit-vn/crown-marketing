#!/usr/bin/env node
/**
 * Local dev server for sites/library with custom 404.html (HTTP 404 via serve-handler).
 */
import http from "node:http";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import handler from "serve-handler";

const root = join(fileURLToPath(import.meta.url), "..", "..", "..", "sites", "library");
const port = Number(process.env.PORT || process.argv[2] || 5008);

const server = http.createServer((req, res) =>
  handler(req, res, {
    public: root,
    trailingSlash: true,
    headers: [{ source: "**", headers: [{ key: "Cache-Control", value: "no-cache" }] }],
  })
);

server.listen(port, () => {
  console.log(`Thư viện Crown — http://127.0.0.1:${port}/`);
});