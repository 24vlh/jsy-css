import { scene } from "./scenes.mjs";
import { stations } from "./stations.mjs";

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
  const path = `images/${name.toLowerCase().replaceAll(" ", "-")}.svg`;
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

function entry({ name, alt, focus, path, plate }) {
  return `<li>
      <figure class="jsy-figure">
        <a class="jsy-media jsy-media--crop" href="./${path}" style="--jsy-media-position:${focus} center">
          <span class="jsy-sr-only">Enlarge ${name}. </span>
          <img src="./${path}" width="1800" height="830" alt="${alt}">
          <span class="jsy-media__expand" aria-hidden="true">
            <svg class="jsy-icon" viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6m0 6 7-7"/></svg>
          </span>
        </a>
        <figcaption class="jsy-figure__caption">
          <strong>${name}</strong>
          <span class="jsy-figure__credit">Coastal studies · Plate ${plate}</span>
        </figcaption>
      </figure>
    </li>`;
}

export function figureExamples(viewer) {
  const items = prints.map(entry);
  return (html) =>
    html
      .replace("<!-- station prints -->", () => items.join("\n    "))
      .replace("<!-- paired prints -->", () => items.slice(0, 2).join("\n    "))
      .replace("<!-- image viewer -->", () => viewer);
}
