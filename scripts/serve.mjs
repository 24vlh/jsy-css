import { createServer } from "node:http";
import { extname } from "node:path";

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".webm": "video/webm",
  ".woff2": "font/woff2",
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
        "content-type": types[extname(name)] ?? "application/octet-stream",
        "content-length": body.length,
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
        "content-security-policy":
          "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; base-uri 'none'; frame-ancestors 'self'",
      })
      .end(body);
  });
}
