import { contexts } from "./icon-contexts.mjs";

import { surfaces } from "./icon-surfaces.mjs";

// Inline the same artwork in every example. Consumers only need the SVGs they use.
const groups = {
  "Documents and evidence": {
    File: "M5 2h9l5 5v15H5zM14 2v6h5",
    PDF: "M5 10V2h10l4 4v4M15 2v5h4M5 21h14M3 18v-6h2a1.5 1.5 0 0 1 0 3H3m6 3v-6h1a3 3 0 0 1 0 6H9m7 0v-6h5m-5 3h4",
    Signature: "M2 17c5-3 12-15 7-14-4 1-7 18-3 15l6-7-2 6 5-4c-1 6 4 1 7 0M3 21h18",
    Certificate:
      "M11 17H3V3h18v7M7 7h10M7 11h3M20 14a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M14 17l-1 5 3.5-2 3.5 2-1-5",
    Revision: "M8 3h8l4 4v12H8zM15 3v5h5M4 6v16h12M11 12h6m-6 3h3",
    Report: "M9 5H5v17h14V5h-4M9 3h6v4H9zM9 12h6m-6 4h4",
    Folder: "M2 6a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2zM2 10h20",
    Archive: "M2 4h20v5H2zM3.5 9v11h17V9M8.5 12h7v4h-7z",
  },
  "Devices and access": {
    Disk: "M3 15l3-10h12l3 10v4H3zM3 14h18M6 17h1m3 0h1",
    Device: "M6 2h12v20H6zM9 6h6M9 10h6M11 18h2",
    Connection: "M5 5h14v6H5zM8 8h1m3 3v6M3 17h18M3 15v4m18-4v4M10 17v4h4v-4",
    Key: "M13 10a5.5 5.5 0 1 0 1.5 3L22 5.5 18.5 2 16 4.5l1 1-2 2-1-1L11 9M6 16h.1",
    Lock: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3",
    Terminal: "M2 4h20v16H2zM6 9l3 3-3 3m6 0h5",
    Launcher: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
    Recovery: "M3 4v6h6M3 10a9 9 0 1 1 2 8M12 7v5l3 2",
  },
  "Computers and tools": {
    Processor:
      "M6 4H18Q20 4 20 6V18Q20 20 18 20H6Q4 20 4 18V6Q4 4 6 4ZM9 9H15V15H9ZM9 1V4M15 1V4M9 20V23M15 20V23M1 9H4M1 15H4M20 9H23M20 15H23",
    "Add application": "M4 3H10V10H3V4ZM14 3H21V10H14ZM3 14H10V21H3ZM14 17H22M18 13V21",
    Maintenance:
      "M14 4A6 6 0 0 1 21 3L17 7V10H20L23 7A6.5 6.5 0 0 1 15 15L8 22Q5 24 3 21Q2 19 4 17L11 10A6 6 0 0 1 14 4Z",
    Globe: "M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M2 12H22M12 2C6 8 6 16 12 22C18 16 18 8 12 2",
    Keyboard:
      "M3 5H21Q22 5 22 6V18Q22 19 21 19H3Q2 19 2 18V6Q2 5 3 5ZM6 9H6.1M10 9H10.1M14 9H14.1M18 9H18.1M6 12H6.1M10 12H10.1M14 12H14.1M18 12H18.1M8 15H16",
    Monitor: "M4 3H20Q22 3 22 5V15Q22 17 20 17H4Q2 17 2 15V5Q2 3 4 3 M12 17V21M8 21H16",
    "Remote desktop":
      "M4 3H20Q22 3 22 5V15Q22 17 20 17H4Q2 17 2 15V5Q2 3 4 3 M12 17V21M8 21H16M8 8L6 10 8 12M6 10H11M16 8L18 10 16 12M13 10H18",
    Laptop: "M3 16V4Q3 3 4 3H20Q21 3 21 4V16H3ZM1 19Q1 20 3 20H21Q23 20 23 19",
    Server:
      "M4 3H20Q22 3 22 5V8Q22 10 20 10H4Q2 10 2 8V5Q2 3 4 3 M4 14H20Q22 14 22 16V19Q22 21 20 21H4Q2 21 2 19V16Q2 14 4 14 M18 6V7M18 17V18",
    "Add computer":
      "M12 17H4Q2 17 2 15V5Q2 3 4 3H20Q22 3 22 5V11M10 17V21M6 21H13M18 14V22M14 18H22",
    Activity: "M1 13H6L10 3L15 21L18 13H23",
    Help: "M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2q-2 1-2 3M12 17v.15",
    Moon: "M21 14A9 9 0 0 1 10 3a9.3 9.3 0 1 0 11 11Z",
    Sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M12 2V4M12 20V22M2 12H4M20 12H22M5 5L6 6M18 18L19 19M5 19L6 18M18 6L19 5",
    Experiment: "M8 2H16M10 2V9L3 19Q2 22 5 22H19Q22 22 21 19L14 9V2M7 14H17",
    Open: "M5 19L19 5M7 5H19V17",
    Add: "M12 4V20M4 12H20",
    Favourite: "M12 2L15.1 8.6L22 9.4L17 14.4L18.3 21.4L12 18L5.7 21.4L7 14.4L2 9.4L8.9 8.6Z",
    Edit: "M4 16L17 3Q18 2 19 3L21 5Q22 6 21 7L8 20L3 21Z M15 5L19 9",
    Copy: "M9 9H21V21H9Z M15 5V3H3V15H5",
    Save: "M4 3H17L21 7V21H3V3ZM7 3V9H16V3M7 21V14H17V21",
    Power: "M12 2V12M6 5a9 9 0 1 0 12 0",
    "Arrow left": "M20 12H4M11 5L4 12L11 19",
    Delete: "M3 6H21M6 6L7 21H17L18 6M9 6V3H15V6M10 10V17M14 10V17",
    Shield: "M12 2L21 6V11Q21 18 12 22Q3 18 3 11V6Z M8 12L11 15L16 9",
  },
  "State and actions": {
    Pending: "M6 3h12M6 21h12M7 3v3c0 3 3 4 5 6-2 2-5 3-5 6v3m10 0v-3c0-3-3-4-5-6 2-2 5-3 5-6V3",
    Information: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v.2M10.5 11H12v6",
    Warning: "M12 3 2 20h20zM12 9v5m0 3v.1",
    Error: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9 9l6 6m0-6-6 6",
    Inspect: "M7 3H3v4m14-4h4v4M3 17v4h4m10 0h4v-4M15 11a4 4 0 1 1-8 0 4 4 0 1 1 8 0m-1 3 3 3",
    Retry: "M20 4v6h-6m6 0a8.5 8.5 0 1 0-1 7",
    Download: "M12 3v13m-4-4 4 4 4-4M4 16v5h16v-5",
    Upload: "M12 16V3m-4 5 4-5 4 5M4 15v6h16v-6",
    Check: "m5 12 4 4L19 6",
    Close: "m6 6 12 12M18 6 6 18",
  },
  Media: {
    Film: "M2 4h20v16H2zM6 4v16M18 4v16M2 9h4m-4 6h4m12-6h4m-4 6h4",
    Image: "M2 4h20v16H2zM2 17l6-6 6 6 3-3 5 5M17 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0",
    Audio: "M3 9h4l5-4v14l-5-4H3zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12",
    Pause: "M7 5h3v14H7zM14 5h3v14h-3z",
    Playlist: "M3 6h18M3 12h9M3 18h9M16 11l6 4-6 4z",
    Play: "m8 5 11 7-11 7Z",
    Expand: "M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7",
  },
  "Interface controls": {
    Pin: "M7 3h10l-2 2v5l4 4v1H5v-1l4-4V5ZM12 15v6",
    "Arrow up": "M12 20V4m-6 6 6-6 6 6",
    "Arrow down": "M12 4v16m-6-6 6 6 6-6",
    "Drag handle": "M8 5h1m6 0h1M8 12h1m6 0h1M8 19h1m6 0h1",
    "Zoom in": "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6M7 10h6M10 7v6",
    "Zoom out": "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6M7 10h6",
    Contrast: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 3v18M15 6v12m3-9v6",
    Reset: "M3 4v7h7M3.3 11a9 9 0 1 1 2.4 7.5",
    Button: "M5 6H19Q22 6 22 9V15Q22 18 19 18H5Q2 18 2 15V9Q2 6 5 6ZM8 12h8",
    "Text field": "M3 5h18v14H3zM8 9v6M6 9h4M6 15h4M13 12h4",
    Quantity: "M2 5h20v14H2zM5 12h4m6 0h4m-2-2v4",
    Dialog: "M3 4h18v16H3zM3 9h18m-8 7h4",
    Tabs: "M2 5h7v4h13v11H2ZM12 5h3m3 0h3",
    Reorder: "M3 6h9M3 12h7M3 18h9M18 4v16m-3-13 3-3 3 3m-6 10 3 3 3-3",
    Panel: "M3 4h18v16H3zM3 12h18M7 16h6",
    Trend: "M3 4v16h18M5 14l4-4 4 5 8-9",
    Checklist: "M3 6l2 2 4-5M12 6h9M3 13l2 2 4-5M12 13h9M4 20h3m5 0h9",
    Carousel: "M6 4h12v16H6zM2 7v10M22 7v10",
    Grid: "M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18",
    "Folder upload": "M2 19V5h7l3 3h10v11H2ZM12 21V11m-3 3 3-3 3 3",
  },
  Navigation: {
    Menu: "M4 7h16M4 12h16M4 17h16",
    Sidebar: "M5 4H19Q22 4 22 7V17Q22 20 19 20H5Q2 20 2 17V7Q2 4 5 4ZM9 4V20",
    Contents: "M8 6h12M8 12h12M8 18h12M3 6h1M3 12h1M3 18h1",
    Search: "M16 10a6 6 0 1 1-12 0 6 6 0 1 1 12 0M15 15l5 5",
    Bookmark: "M6 4h12v17l-6-4-6 4z",
    Adjustments: "M5 6h14M5 12h14M5 18h14M9 4v4M15 10v4M10 16v4",
    Share:
      "M8.5 10.5l7-4M8.5 13.5l7 4M9 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M20 5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M20 19a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0",
    Code: "m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16",
    "Arrow right": "M5 12h14m-6-6 6 6-6 6",
    "Chevron down": "m6 9 6 6 6-6",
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

const solid = (name) => name === "Play" || name === "Pause";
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

export const iconFiles = Object.fromEntries(
  Object.entries(iconSets).flatMap(([name, icons]) => [
    [`icons/${name}.svg`, sprite(icons)],
    [`icons/${name}.json`, `${JSON.stringify(icons, null, 2)}\n`],
  ]),
);

function glyph(name, size, context = "") {
  const shape = paths[name];
  if (!Object.hasOwn(paths, name)) throw new Error(`Unknown icon: ${name}`);
  const paint = solid(name) ? " jsy-icon--solid" : "";
  const scale = size ? ` jsy-icon--${size}` : "";
  const plane = context ? `<path class="jsy-icon__surface" d="${surfaces[key(name)]}"/>` : "";
  const style = context ? ` jsy-icon--${context}` : "";
  return `<svg class="jsy-icon${scale}${paint}${style}" viewBox="0 0 24 24" aria-hidden="true"><path d="${shape}"/>${plane}</svg>`;
}

function catalogue() {
  return Object.entries(groups)
    .map(([title, items]) => {
      const cells = Object.keys(items).map((name) => {
        const ids = Object.keys(members).filter((id) => members[id].includes(name));
        return `<span class="jsy-cluster" data-glyph="${key(name)}" data-sets="${ids.join(" ")}">${glyph(name, "", "saas")} ${name}</span>`;
      });
      return `<section class="jsy-stack">
    <h3>${title}</h3>
    <div class="jsy-grid" style="--jsy-column-min:11em;gap:var(--jsy-gap-inline)">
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
    .replaceAll(/<!-- glyph ([\w ]+?)(?: (compact|large))? -->/g, (_, name, size) =>
      glyph(name, size),
    );
}
