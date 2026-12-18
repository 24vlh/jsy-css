import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, readFileSync } from "node:fs";
import { promisify } from "node:util";
import films from "./films.json" with { type: "json" };
import fonts from "./fonts.json" with { type: "json" };
import { iconFiles } from "./icons.mjs";
import prints from "./prints.json" with { type: "json" };

// Inspect files Git can deliver, including new files before a developer stages them.
export async function projectFiles() {
  const { stdout } = await promisify(execFile)(
    "git",
    ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
    {
      encoding: "utf8",
      maxBuffer: 8 * 1024 * 1024,
    },
  );
  return stdout.split("\0").filter(Boolean);
}

const privatePath =
  /(^|\/)(?:\.tmp|\.codex-work|\.git|private|channel-identity|assets\/identity|\.npmrc|\.env(?!\.example$)(?:\.[^/]*)?)(\/|$)|\.(?:pem|pfx|p12|key|tgz|zip)$/i;
const machinePath =
  /(?:\b[a-z]:[\\/]|\\\\[\w.-]+\\|\/(?:home|Users|mnt|public_html)\/|file:\/\/\/)/i;
const email = /\b[\w.+-]+@[\w-]+(?:\.[a-z][\w-]*)+\b/i;
const credential =
  /-----BEGIN (?:[\w ]+ )?PRIVATE KEY-----|\b(?:gh[pousr]_[\w]{30,}|github_pat_[\w]{35,}|npm_[\w]{32,}|AKIA[A-Z0-9]{16})\b|(?:_authToken|api[_-]?key|password)\s*[:=]\s*["']?[\w./+-]{12,}/i;

export function assertPublicFile(name, bytes) {
  // Avoid echoing rejected content or potentially identifying filenames in CI.
  if (privatePath.test(name.replaceAll("\\", "/"))) throw new Error("Restricted file path");
  // The same reviewed files live under docs/ in Git and at the guide root on export.
  const media = name.startsWith("docs/") ? name.slice(5) : name;
  if (Object.hasOwn(films, media)) {
    if (createHash("sha256").update(bytes).digest("hex") !== films[media])
      throw new Error("Unreviewed video or poster");
    return;
  }
  if (Object.hasOwn(fonts, name)) {
    if (createHash("sha256").update(bytes).digest("hex") !== fonts[name]) {
      throw new Error("Unreviewed font or licence content");
    }
    return;
  }
  // Only reviewed, generated illustrations may enter the HTML guide.
  if (Object.hasOwn(iconFiles, name)) {
    if (!Buffer.from(bytes).equals(Buffer.from(iconFiles[name])))
      throw new Error("Unreviewed icon set");
  } else if (Object.hasOwn(prints, name)) {
    if (createHash("sha256").update(bytes).digest("hex") !== prints[name])
      throw new Error("Unreviewed illustration");
  } else if (
    bytes.includes(0) ||
    /\.(?:svg|webp|png|jpe?g|gif|avif|webm|woff2?|ttf|otf)$/i.test(name)
  ) {
    throw new Error("Unreviewed asset or binary");
  }
  const text = `${name}\n${new TextDecoder("utf-8", { fatal: true }).decode(bytes)}`;
  if (machinePath.test(text)) throw new Error("Machine-specific path");
  if (email.test(text)) throw new Error("Email address");
  if (credential.test(text)) throw new Error("Possible credential");
}

if (import.meta.main) {
  for (const name of await projectFiles()) {
    const stat = lstatSync(name, { throwIfNoEntry: false });
    if (!stat) continue;
    if (!stat.isFile()) throw new Error("Only regular files are supported");
    assertPublicFile(name, readFileSync(name));
  }
  console.log("Public file checks passed.");
}
