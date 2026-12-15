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

export function printFiles() {
  return prints.map(({ name, path }) => [path, scene(name, true)]);
}

export function stationPrint(station) {
  const print = prints.find(({ name }) => name === station);
  if (!print) throw new Error("Unknown station print");
  return print;
}

function entry({ name, alt, focus, path, plate }, mode) {
  const setting = mode ? ` data-jsy-expand="${mode.value}"` : "";
  const icon = mode?.icon ? ` data-jsy-expand-icon="${mode.icon}"` : "";
  const caption = mode
    ? `<strong>${mode.label}</strong><code>data-jsy-expand="${mode.value}"</code>`
    : `<strong>${name}</strong><span class="jsy-figure__credit">Coastal studies · Plate ${plate}</span>`;
  return `<li>
      <figure class="jsy-figure">
        <div class="jsy-media jsy-media--crop" style="--jsy-media-position:${focus} center">
          <img src="./${path}" width="1800" height="830" alt="${alt}">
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
      .replace("<!-- paired prints -->", () => items.slice(0, 2).join("\n    "))
      .replace("<!-- image viewer -->", () => viewer);
}
