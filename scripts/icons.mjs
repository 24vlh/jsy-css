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
    Archive: "M3 3h18v5H3zM5 8v13h14V8M10 12h4",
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
  Navigation: {
    Menu: "M4 7h16M4 12h16M4 17h16",
    Contents: "M8 6h12M8 12h12M8 18h12M3 6h1M3 12h1M3 18h1",
    Search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',
    Bookmark: "M6 4h12v17l-6-4-6 4z",
    Adjustments: "M5 6h14M5 12h14M5 18h14M9 4v4M15 10v4M10 16v4",
    Share:
      "M8.5 10.5l7-4M8.5 13.5l7 4M9 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M20 5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M20 19a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0",
    Code: "m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16",
    "Arrow right": "M5 12h14m-6-6 6 6-6 6",
    "Chevron down": "m6 9 6 6 6-6",
  },
};

const paths = Object.assign({}, ...Object.values(groups));

function glyph(name, size) {
  const shape = paths[name];
  if (!Object.hasOwn(paths, name)) throw new Error(`Unknown icon: ${name}`);
  const paint = name === "Play" || name === "Pause" ? " jsy-icon--solid" : "";
  const scale = size ? ` jsy-icon--${size}` : "";
  const drawing = shape.startsWith("<") ? shape : `<path d="${shape}"/>`;
  return `<svg class="jsy-icon${scale}${paint}" viewBox="0 0 24 24" aria-hidden="true">${drawing}</svg>`;
}

function catalogue() {
  return Object.entries(groups)
    .map(([title, items]) => {
      const cells = Object.keys(items).map(
        (name) => `<span class="jsy-cluster" data-glyph>${glyph(name)} ${name}</span>`,
      );
      return `<section class="jsy-stack">
    <h3>${title}</h3>
    <div class="jsy-grid" style="--jsy-column-min:10em;gap:var(--jsy-gap-inline)">
      ${cells.join("\n      ")}
    </div>
  </section>`;
    })
    .join("\n  ");
}

export function iconExamples(html) {
  return html
    .replace("<!-- icon catalogue -->", catalogue)
    .replaceAll(/<!-- glyph ([\w ]+?)(?: (compact|large))? -->/g, (_, name, size) =>
      glyph(name, size),
    );
}
