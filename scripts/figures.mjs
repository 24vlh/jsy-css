import { scene } from "./scenes.mjs";
import { stationSlug, stations } from "./stations.mjs";

const views = {
  "North basin": ["A red and white lighthouse on a rocky point.", "18%"],
  "Harbour entrance": ["A sailboat passes a crane on the east wharf.", "62%"],
  "South quay": ["A fishing boat sits off a row of red roofs.", "25%"],
  "Outer pier": ["A lamp lights the hut at the end of a wooden pier.", "70%"],
  "Western inlet": ["A lone paddler crosses a gap between wooded banks.", "50%"],
  "East channel": ["A tug approaches the centre span of a suspension bridge.", "50%"],
};
const prints = stations.map(({ name }, index) => {
  const [alt, focus] = views[name];
  const path = `images/${stationSlug(name)}.svg`;
  return { name, alt, focus, path, plate: index + 1 };
});

const readings = [
  {
    name: "Quay gauge",
    path: "images/quay-gauge.svg",
    width: 600,
    height: 800,
    alt: "The evening mark at three metres is one division above the morning mark at two.",
    note: "Read height from the same zero.",
    drawing: `<rect x="266" y="58" width="68" height="684" rx="8" fill="#163a51"/>
      <path d="M266 160h44m-44 90h23m-23 90h44m-44 90h23m-23 90h44m-44 90h23m-23 90h44" stroke="#fff" stroke-width="9"/>
      <path d="M68 340h198" stroke="#008379" stroke-width="12"/>
      <path d="M334 160h198" stroke="#bc491e" stroke-width="12"/>
      <text x="68" y="306">2 m</text><text x="434" y="126">3 m</text>
      <text x="148" y="714">0 m</text>`,
  },
  {
    name: "Day curve",
    path: "images/day-curve.svg",
    width: 1200,
    height: 600,
    alt: "The curve rises to two metres at six, dips around noon and reaches three metres at eighteen.",
    note: "Follow each turn from left to right.",
    drawing: `<path d="M60 100H1140M60 230H1140M60 360H1140M60 490H1140" stroke="#b6cfd1" stroke-width="4"/>
      <path d="M60 412C155 494 220 230 330 230S480 460 600 460S750 100 870 100S1040 345 1140 370" fill="none" stroke="#163a51" stroke-width="12"/>
      <circle cx="330" cy="230" r="20" fill="#008379"/><circle cx="870" cy="100" r="20" fill="#bc491e"/>
      <text x="287" y="183">2 m</text><text x="826" y="62">3 m</text>
      <text x="267" y="550">06:00</text><text x="807" y="550">18:00</text>`,
  },
];

// One screen of the fictional desktop program, before and after its buttons moved.
const page = `<rect width="800" height="500" fill="#f4f7f8"/>
  <path fill="#163a51" d="M0 0H800V44H0Z"/><path fill="#e6eef0" d="M0 44H180V500H0Z"/>
  <path fill="#c6dfe3" d="M10 148H170V182H10Z"/>
  <text x="20" y="29" fill="#fff">South quay</text>
  <text x="24" y="91">Readings</text><text x="24" y="131">Reports</text><text x="24" y="171">Settings</text>
  <text x="210" y="96" font-size="26">Station settings</text>
  <text x="210" y="142">Name</text><text x="210" y="228">Interval</text>
  <path fill="#fff" stroke="#7c949c" stroke-width="2" d="M210 152H570V192H210ZM210 238H370V278H210Z"/>
  <text x="224" y="178" font-weight="400">South quay</text><text x="224" y="264" font-weight="400">10 minutes</text>`;
const screens = [
  [
    "images/settings-before.svg",
    `${page}<path fill="#0b6e70" d="M650 66H760V106H650Z"/><text x="683" y="92" fill="#fff">Save</text>`,
  ],
  [
    "images/settings-now.svg",
    `${page}<text x="210" y="306" font-weight="400" font-size="16">Earlier readings keep their interval.</text>
  <path fill="#0b6e70" d="M210 430H350V474H210Z"/><text x="259" y="458" fill="#fff">Save</text>
  <path fill="#fff" stroke="#7c949c" stroke-width="2" d="M366 430H486V474H366Z"/><text x="391" y="458">Discard</text>`,
  ],
];

export function printFiles() {
  return [
    ...prints.map(({ name, path }) => [path, scene(name, true)]),
    ...readings.map(({ path, width, height, drawing }) => [
      path,
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="#163a51" font-family="sans-serif" font-size="46" font-weight="600"><rect width="100%" height="100%" fill="#edf6f5"/>${drawing}</svg>`,
    ]),
    ...screens.map(([path, drawing]) => [
      path,
      `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500" fill="#163a51" font-family="sans-serif" font-size="18" font-weight="600">${drawing}</svg>`,
    ]),
  ];
}

export function stationPrint(station) {
  const print = prints.find(({ name }) => name === station);
  if (!print) throw new Error("Unknown station print");
  return print;
}

function entry({ name, alt, focus, path, plate, width = 1800, height = 830, note }, mode) {
  const setting = mode ? ` data-jsy-expand="${mode.value}"` : "";
  const icon = mode?.icon ? ` data-jsy-expand-icon="${mode.icon}"` : "";
  const caption = note
    ? `<strong>${name}</strong>${note}`
    : mode
      ? `<strong>${mode.label}</strong><code>data-jsy-expand="${mode.value}"</code>`
      : `<strong>${name}</strong><span class="jsy-figure__credit">Coastal studies · Plate ${plate}</span>`;
  const frame = note ? "--jsy-media-ratio:4/3" : `--jsy-media-position:${focus} center`;
  return `<li>
      <figure class="jsy-figure">
        <div class="jsy-media${note ? "" : " jsy-media--crop"}" style="${frame}">
          <img src="./${path}" width="${width}" height="${height}" alt="${alt}">
          <a class="jsy-media__expand"${setting}${icon} href="./${path}" aria-label="Enlarge ${name}">
            <svg class="jsy-icon" aria-hidden="true" viewBox="0 0 24 24">
              <path data-arrows d="M14 4h6v6M20 4l-7 7M10 20H4v-6m0 6 7-7"/>
              <g data-magnifier><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6M7 10h6M10 7v6"/></g>
            </svg>
          </a>
        </div>
        <figcaption class="jsy-figure__caption">${caption}</figcaption>
      </figure>
    </li>`;
}

export function figureExamples(viewer) {
  const items = prints.map((print) => entry(print));
  const modes = [
    { value: "false", label: "Cursor only · Default" },
    { value: "true", label: "On hover or keyboard focus" },
    { value: "always", label: "Always visible · Magnifier", icon: "magnifier" },
  ];
  return (html) =>
    html
      .replace("<!-- enlargement modes -->", () =>
        modes.map((mode, index) => entry(prints[index], mode)).join("\n    "),
      )
      .replace("<!-- station prints -->", () => items.join("\n    "))
      .replace("<!-- gauge and curve -->", () =>
        readings
          .map((figure, index) => entry(figure, { value: index ? "true" : "always" }))
          .join("\n    "),
      )
      .replace("<!-- paired prints -->", () => items.slice(0, 2).join("\n    "))
      .replace("<!-- image viewer -->", () => viewer);
}
