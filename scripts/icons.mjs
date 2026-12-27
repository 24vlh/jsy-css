import { contexts } from "./icon-contexts.mjs";

import { surfaces } from "./icon-surfaces.mjs";

// Inline the same artwork in every example. Consumers only need the SVGs they use.
const groups = {
  "Documents and evidence": {
    File: "M5 2h9l5 5v15H5zM14 2v6h5",
    PDF: "M5 9V2h10l4 4v3M15 2v5h4M5 22h14M3 18v-6h2a1.5 1.5 0 0 1 0 3H3m6 3v-6h1a3 3 0 0 1 0 6H9m7 0v-6h5m-5 3h4",
    Signature: "M2 16q9-5 9-11c0-6-10 6-7 11 2 3 7-5 9-5 1 0-1 5 0 5 2 0 3-4 5-4l1 3h3M3 21h18",
    Certificate:
      "M10 17H3V3h18v6M7 7h10M7 11h2M20 14a4 4 0 1 1-8 0 4 4 0 1 1 8 0M13 17l-1 5 4-2 4 2-1-5",
    Revision: "M7 2h8l5 5v11H7zM14 2v6h6M3 6v16h13M10 13h6",
    Report: "M8 5H5v16h14V5h-3M8 3h8v4H8zM9 17v-3m3 3v-6m3 6v-4",
    Folder: "M2 6a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2zM2 10h20",
    Archive: "M2 4h20v5H2zM3.5 9v11h17V9M8.5 12h7v4h-7z",
  },
  "Devices and access": {
    Disk: "M3 14 6 4h12l3 10v6H3zM3 14h18M6 17h1m3 0h1",
    Device:
      "M4 5h16q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V7q0-2 2-2zM5.5 8.5h7v6h-7zM16 9.5h2.5M16 13.5h.01M6 18v2m12-2v2",
    Connection: "M5 3h14v7H5zM8 6.5h1M12 10v5M3 15h18M3 13v4m18-4v4M10 15v6h4v-6",
    Key: "M12 9a6 6 0 1 0 3 3l7-7V2h-5l-2 2v3h-3zM7 16h.25",
    Lock: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3",
    Terminal: "M2 4h20v16H2zM6 8.5 9.5 12 6 15.5M13 15.5h5",
    Fingerprint: "M3 15v-3a9 9 0 0 1 18 0v3M6 20q1-3 1-8a5 5 0 0 1 10 0q0 5 1 8M12 12q0 6-1.5 9",
    "SD card": "M6 2h9l5 5v15H4V12l2-2zM9 5v4m3-4v4m3-3v3M8 14h8v5H8z",
    "USB drive": "M8 2h8v7H8zM11 5v1m2-1v1M6 9h12v10l-3 3H9l-3-3zM10 18h4",
    Router: "M2 13h20v7H2zM5 13V5m14 8V5M5 17h1m3 0h1m4 0h5",
    Wired: "M3 5h18v13h-5v3H8v-3H3zM7 9v3m3-3v3m4-3v3m3-3v3",
    Launcher: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
    Recovery: "M3 4v6h6M3 10a9 9 0 1 1 2 8M12 7v5l3 2",
  },
  "Computers and tools": {
    Processor:
      "M7 5h10q2 0 2 2v10q0 2-2 2H7q-2 0-2-2V7q0-2 2-2ZM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3",
    "Add application": "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 17.5h7M17.5 14v7",
    Maintenance:
      "M14 4a6 6 0 0 1 6-1l-4 4 1 3 3 1 2-2a6 6 0 0 1-7 6l-7 6a3 3 0 0 1-5-4l7-7a6 6 0 0 1 4-6z",
    Globe: "M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M2 12H22M12 2C6 8 6 16 12 22C18 16 18 8 12 2",
    Keyboard:
      "M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2zM6 8h.1M10 8h.1M14 8h.1M18 8h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M8 16h8",
    Monitor: "M4 3H20Q22 3 22 5V15Q22 17 20 17H4Q2 17 2 15V5Q2 3 4 3 M12 17V21M8 21H16",
    "Remote desktop":
      "M4 3H20Q22 3 22 5V15Q22 17 20 17H4Q2 17 2 15V5Q2 3 4 3 M12 17V21M8 21H16M8.5 7 5.5 10l3 3m7-6 3 3-3 3M6 10h12",
    Laptop: "M4 16V4h16v12zM2 19q0 1 2 1h16q2 0 2-1",
    Tablet: "M5 2h14q2 0 2 2v16q0 2-2 2H5q-2 0-2-2V4q0-2 2-2zM10 19h4",
    Phone: "M8.5 2h7q2 0 2 2v16q0 2-2 2h-7q-2 0-2-2V4q0-2 2-2zM11 5h2",
    Server:
      "M4 3H20Q22 3 22 5V8Q22 10 20 10H4Q2 10 2 8V5Q2 3 4 3ZM4 14H20Q22 14 22 16V19Q22 21 20 21H4Q2 21 2 19V16Q2 14 4 14ZM17 6.5h1M17 17.5h1",
    "Add computer":
      "M12 17H4Q2 17 2 15V5Q2 3 4 3H20Q22 3 22 5V11M10 17V21M6 21H13M18 14V22M14 18H22",
    Activity: "M2 13h4l4-10 5 18 3-8h4",
    Help: "M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2q-2 1-2 3M12 17v.15",
    Moon: "M21 14A9 9 0 0 1 10 3a9.3 9.3 0 1 0 11 11Z",
    Sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M12 2V4M12 20V22M2 12H4M20 12H22M5 5L6 6M18 18L19 19M5 19L6 18M18 6L19 5",
    Experiment: "M8 2h8M10 2v7L3 19q-1 3 2 3h14q3 0 2-3L14 9V2M7 14h10",
    Open: "M14 3h7v7M21 3 10 14M10 5H4v15h15v-6",
    Add: "M12 4v16M4 12h16",
    Favourite: "M12 2L15.1 8.6L22 9.4L17 14.4L18.3 21.4L12 18L5.7 21.4L7 14.4L2 9.4L8.9 8.6Z",
    Edit: "M4 16L17 3Q18 2 19 3L21 5Q22 6 21 7L8 20L3 21Z M15 5L19 9",
    Copy: "M9 9h12v12H9zM15 5V3H3v12h2",
    Save: "M3 3h14l4 4v14H3zM7 3v6h9V3M7 21v-7h10v7",
    Power: "M12 2V12M6 5a9 9 0 1 0 12 0",
    "Arrow left": "M21 12H3m7-7-7 7 7 7",
    Delete: "M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3m-5 4v7m4-7v7",
    Shield: "M12 2L21 6V11Q21 18 12 22Q3 18 3 11V6Z M8 12L11 15L16 9",
  },
  "State and actions": {
    Logs: "M3 3h18v18H3zM7 8h1m3 0h6M7 12h1m3 0h6M7 16h1m3 0h6",
    Rollback: "M3 10h12q6 0 6 6t-6 6H9M9 4l-6 6 6 6",
    Pending: "M5 3h14M5 21h14M7 3v3q0 3 5 6-5 3-5 6v3m10-18v3q0 3-5 6 5 3 5 6v3",
    "Never done":
      "M10.28 3.17A9 9 0 0 1 13.72 3.17M17.03 4.54A9 9 0 0 1 19.46 6.97M20.83 10.28A9 9 0 0 1 20.83 13.72M19.46 17.03A9 9 0 0 1 17.03 19.46M13.72 20.83A9 9 0 0 1 10.28 20.83M6.97 19.46A9 9 0 0 1 4.54 17.03M3.17 13.72A9 9 0 0 1 3.17 10.28M4.54 6.97A9 9 0 0 1 6.97 4.54",
    Information: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 7v.25M10 11h2v6m-2 0h4",
    Warning: "M12 3 2 21h20ZM12 10v4m0 3.5v.1",
    Error: "M8 2h8l6 6v8l-6 6H8l-6-6V8ZM8 8l8 8m0-8-8 8",
    Inspect: "M7 3H3v4m14-4h4v4M3 17v4h4m10 0h4v-4M15 11a4 4 0 1 1-8 0 4 4 0 1 1 8 0m-1 3 3 3",
    Retry: "M21 3v6h-6M21 9a9.25 9.25 0 1 0 0 6",
    Refresh: "M21 4v6h-6M21 10a9.25 9.25 0 0 0-16-4M3 20v-6h6M3 14a9.25 9.25 0 0 0 16 4",
    Question: "M3 3h18v15H9l-6 4ZM9.5 8.5a2.5 2.5 0 1 1 3.8 2.1q-1.3 .7-1.3 1.6M12 14.6v.1",
    Hint: "M12 2.5a6.5 6.5 0 0 0-4 11.6q1 .9 1 2.9h6q0-2 1-2.9a6.5 6.5 0 0 0-4-11.6ZM10 21h4",
    Download: "M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5",
    Upload: "M12 15V3m-5 5 5-5 5 5M3 16v5h18v-5",
    Check: "M4 12l5 5L20 6",
    Close: "M5 5l14 14M19 5 5 19",
  },
  Media: {
    Film: "M2 4h20v16H2zM6 4v16M18 4v16M2 9h4m-4 6h4m12-6h4m-4 6h4",
    Image: "M2 4h20v16H2zM2 17l6-6 6 6 3-3 5 5M17 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0",
    Audio: "M2 9h4l6-5v16l-6-5H2ZM16 9a4 4 0 0 1 0 6M19 5a9.5 9.5 0 0 1 0 14",
    Pause: "M5 4h5v16H5zM14 4h5v16h-5z",
    Playlist: "M3 5h18M3 11h8M3 17h8M15 10l7 5-7 5z",
    Play: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 6v12l10-6Z",
    Expand: "M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7",
  },
  "Interface controls": {
    Eye: "M2 12q10-15 20 0Q12 27 2 12M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
    "Eye off": "M2 12q10-15 20 0Q12 27 2 12M3 3l18 18",
    Pin: "M7 3h10l-2 3v4l4 4v1H5v-1l4-4V6zM12 15v7",
    "Arrow up": "M12 21V3m-7 7 7-7 7 7",
    "Arrow down": "M12 3v18m-7-7 7 7 7-7",
    "Drag handle": "M8 5h1.5m5 0H16M8 12h1.5m5 0H16M8 19h1.5m5 0H16",
    "Zoom in": "M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l5.5 5.5M6.5 10h7M10 6.5v7",
    "Zoom out": "M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l5.5 5.5M6.5 10h7",
    Contrast: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 4a8 8 0 1 0 0 16Z",
    Reset: "M3 4v6h6M3 10a9.2 9.2 0 1 1 2.4 8.5M13 13a1 1 0 1 1-2 0 1 1 0 1 1 2 0",
    Button: "M5 6H19Q22 6 22 9V15Q22 18 19 18H5Q2 18 2 15V9Q2 6 5 6ZM8 12h8",
    "Text field": "M2 5h20v14H2zM8 9v6M6 9h4M6 15h4M14 12h4",
    Quantity: "M2 5h20v14H2zM5 12h4m6 0h4m-2-2v4",
    Dialog: "M3 4h18v16H3zM3 9h18M13 16h4",
    Tabs: "M2 5h8v4h12v11H2ZM14 5h2m4 0h1",
    Reorder: "M3 6h9M3 12h7M3 18h9M18 4v16m-3-13 3-3 3 3m-6 10 3 3 3-3",
    Panel: "M3 3h18v18H3zM3 10h18M8 6.5h3M7 15h6",
    Trend: "M3 4v16h18M5 14l4-4 4 5 8-9",
    Checklist: "M3 6l2 2 4-5M12 6h9M3 13l2 2 4-5M12 13h9M4 20h3m5 0h9",
    Carousel: "M6 4h12v16H6zM2 7v10M22 7v10",
    Grid: "M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18",
    "Folder upload": "M9 20H2V4h8l3 3h9v13h-6M12.5 22V11m-4 4 4-4 4 4",
  },
  "Time and messages": {
    Notifications: "M4 17h16l-2-3V9a6 6 0 1 0-12 0v5zM10 20q2 3 4 0",
    Calendar: "M3 5h18v16H3zM7 3v4m10-4v4M3 10h18M7 14h1m4 0h1m4 0h.1M7 17h1",
    Mail: "M2 5h20v14H2zM2 6l10 8L22 6",
  },
  Navigation: {
    Menu: "M3 6h18M3 12h18M3 18h18",
    Sidebar: "M5 4H19Q22 4 22 7V17Q22 20 19 20H5Q2 20 2 17V7Q2 4 5 4ZM9 4V20",
    More: "M7.03 12a2.33 2.33 0 1 1-4.66 0 2.33 2.33 0 1 1 4.66 0M14.33 12a2.33 2.33 0 1 1-4.66 0 2.33 2.33 0 1 1 4.66 0M21.63 12a2.33 2.33 0 1 1-4.66 0 2.33 2.33 0 1 1 4.66 0",
    Contents: "M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1",
    Search: "M16 9.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0M14 14l7 7",
    Bookmark: "M6 4h12v17l-6-4-6 4z",
    Adjustments:
      "M3 5h4m4 0h10M3 12h10m4 0h4M3 19h4m4 0h10M11 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M11 19a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
    Share:
      "M8.5 10.5l7-4M8.5 13.5l7 4M9 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M20 5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M20 19a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0",
    Code: "M7 7l-5 5 5 5M17 7l5 5-5 5M14 3l-4 18",
    "Arrow right": "M3 12h18m-7-7 7 7-7 7",
    "Chevron down": "M5 9l7 7 7-7",
  },
};

const core = Object.values(groups).flatMap(Object.keys);
for (const { title, drawings } of Object.values(contexts)) groups[title] = drawings;
const paths = Object.assign({}, ...Object.values(groups));
const members = {
  core,
  ...Object.fromEntries(
    Object.entries(contexts).map(([id, { include, drawings }]) => [
      id,
      [...Object.keys(drawings), ...include.split(",")],
    ]),
  ),
};

function key(name) {
  return name
    .split(" ")
    .map((word, i) =>
      i === 0 ? word.toLowerCase() : word[0].toUpperCase() + word.slice(1).toLowerCase(),
    )
    .join("");
}

const filled = new Set(["Start", "Stop", "Play", "Pause", "Contrast", "More"]);
const solid = (name) => filled.has(name);
// These point along the line, so they turn round in a right-to-left page.
const directional = new Set(["Arrow left", "Arrow right"]);
export const iconSets = Object.fromEntries(
  Object.entries(members).map(([id, names]) => {
    const icons = {};
    for (const name of names) {
      const d = paths[name];
      const surface = surfaces[key(name)];
      const valid = /^[Mm][MmLlHhVvCcSsQqTtAaZz0-9., +-]+$/;
      if (!valid.test(d) || !valid.test(surface) || Object.hasOwn(icons, key(name)))
        throw new Error(`Invalid icon ${id}/${name}`);
      icons[key(name)] = { d, solid: solid(name), surface };
    }
    return [id, icons];
  }),
);

function sprite(icons) {
  const symbols = Object.entries(icons).map(([id, { d, solid, surface }]) => {
    const paint = solid ? ' fill="currentColor" stroke="none"' : "";
    return `<symbol id="${id}" viewBox="0 0 24 24"><path${paint} d="${d}"/><path fill="currentColor" stroke="none" opacity="var(--jsy-icon-tone, 0)" d="${surface}"/></symbol>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg">\n${symbols.join("\n")}\n</svg>\n`;
}

// One named export for each icon, so an application ships only those that it imports.
function modules(icons) {
  const entries = Object.entries(icons);
  const names = entries.map(([id]) => `${id}Icon`);
  return [
    `${entries.map(([id, icon]) => `export const ${id}Icon = ${JSON.stringify(icon)};`).join("\n")}\n`,
    `export interface JsyIcon {\n  readonly d: string;\n  readonly solid: boolean;\n  readonly surface: string;\n}\n${names.map((name) => `export declare const ${name}: JsyIcon;`).join("\n")}\n`,
  ];
}

export const iconFiles = Object.fromEntries(
  Object.entries(iconSets).flatMap(([name, icons]) => [
    [`icons/${name}.svg`, sprite(icons)],
    [`icons/${name}.json`, `${JSON.stringify(icons, null, 2)}\n`],
    [`icons/${name}.js`, modules(icons)[0]],
    [`icons/${name}.d.ts`, modules(icons)[1]],
  ]),
);

export function glyph(name, size, context = "", part = "") {
  const shape = paths[name];
  if (!Object.hasOwn(paths, name)) throw new Error(`Unknown icon: ${name}`);
  const paint = `${solid(name) ? " jsy-icon--solid" : ""}${directional.has(name) ? " jsy-icon--directional" : ""}`;
  const scale = size ? ` jsy-icon--${size}` : "";
  const plane = `<path class="jsy-icon__surface" d="${surfaces[key(name)]}"/>`;
  const style = `${context ? ` jsy-icon--${context}` : ""}${part ? ` ${part}` : ""}`;
  return `<svg class="jsy-icon${scale}${paint}${style}" viewBox="0 0 24 24" aria-hidden="true"><path d="${shape}"/>${plane}</svg>`;
}

function catalogue() {
  return Object.entries(groups)
    .map(([title, items]) => {
      const cells = Object.keys(items).map((name) => {
        const ids = Object.keys(members).filter((id) => members[id].includes(name));
        return `<span class="jsy-cluster" data-glyph="${key(name)}" data-sets="${ids.join(" ")}">${glyph(name)} ${name}</span>`;
      });
      return `<section class="jsy-stack">
    <h3>${title}</h3>
    <div class="jsy-grid jsy-grid--tight" style="--jsy-column-min:11em">
      ${cells.join("\n      ")}
    </div>
  </section>`;
    })
    .join("\n  ");
}

export function iconExamples(html) {
  return html
    .replace("<!-- icon catalogue -->", catalogue)
    .replace(
      /<!-- example icon ([\w ]+?) (saas|desktop|workstation|website|social) -->/g,
      (_, name, context) => glyph(name, "large", context),
    )
    .replaceAll(
      /<!-- glyph ([\w ]+?)(?: (compact|large))?(?: \.([\w-]+))? -->/g,
      (_, name, size, part) => glyph(name, size, "", part),
    );
}
