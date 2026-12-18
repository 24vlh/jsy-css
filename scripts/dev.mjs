import { watch } from "node:fs";
import { createServer } from "node:http";
import { extname } from "node:path";
import { buildPackage } from "./build.mjs";
import { guideFiles } from "./guide.mjs";

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".webm": "video/webm",
  ".ttf": "font/ttf",
  ".txt": "text/plain; charset=utf-8",
};

// Serve only the explicit output set. Requests never become filesystem paths.
export function previewServer(getFiles) {
  return createServer((request, response) => {
    if (!["GET", "HEAD"].includes(request.method)) {
      response.writeHead(405, { Allow: "GET, HEAD" }).end();
      return;
    }
    const path = request.url.split("?")[0];
    const name = path === "/" ? "index.html" : path.slice(1);
    const bytes = getFiles().get(name);
    if (!bytes) {
      // Direct navigation to a full-size SVG has no HTML head to opt out of a tab icon.
      response.writeHead(name === "favicon.ico" ? 204 : 404).end();
      return;
    }
    if (name.startsWith("downloads/")) response.setHeader("Content-Disposition", "attachment");
    // Let native players seek without fetching the entire recording again.
    let body = bytes;
    if (extname(name) === ".webm") {
      response.setHeader("Accept-Ranges", "bytes");
      const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range ?? "");
      if (request.method === "GET" && range && (range[1] || range[2])) {
        const start = range[1] ? Number(range[1]) : Math.max(0, bytes.length - Number(range[2]));
        const end =
          range[1] && range[2] ? Math.min(Number(range[2]) + 1, bytes.length) : bytes.length;
        if (start >= end) {
          response.writeHead(416, { "Content-Range": `bytes */${bytes.length}` }).end();
          return;
        }
        body = bytes.subarray(start, end);
        response.setHeader("Content-Range", `bytes ${start}-${end - 1}/${bytes.length}`);
      }
    }
    response
      .writeHead(body === bytes ? 200 : 206, {
        "content-type": types[extname(name)],
        "content-length": body.length,
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
        "content-security-policy":
          "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self' data:; base-uri 'none'; frame-ancestors 'none'",
      })
      .end(body);
  });
}

if (import.meta.main) {
  const port = Number(process.env.PORT ?? 4201);
  async function build() {
    await buildPackage();
    return guideFiles("dist/jsy-css");
  }
  let files = await build();
  const server = previewServer(() => files);
  server.listen(port, "127.0.0.1", () =>
    console.log(`JSY CSS guide at http://127.0.0.1:${server.address().port}/`),
  );
  let timer;
  let queue = Promise.resolve();
  for (const folder of ["src", "assets", "docs"]) {
    watch(folder, { recursive: true }, () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        queue = queue
          .then(async () => {
            files = await build();
            console.log("Rebuilt. Refresh the browser.");
          })
          .catch((error) => console.error("Keeping the last successful preview.", error));
      }, 100);
    });
  }
}
