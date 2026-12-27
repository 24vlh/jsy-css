// Fictional models. The same values drive the cover, specifications, comparison and kit.
const recorders = [
  { name: "Pocket 1", channels: 1, grams: 86, hours: 14, storage: 8, use: "Spoken notes" },
  { name: "Field 2", channels: 2, grams: 164, hours: 10, storage: 32, use: "Stereo soundscapes" },
  {
    name: "Deck 4",
    channels: 4,
    grams: 312,
    hours: 8,
    storage: 64,
    use: "Separate microphone feeds",
  },
];
const featured = recorders[1];
const extras = [
  { name: "Windscreen", grams: 28, use: "Softens gusts around the microphones" },
  { name: "Headphones", grams: 180, use: "Listen for noise while recording" },
  { name: "Table stand", grams: 96, use: "Keeps hands off the recorder" },
];
const fields = [
  ["Channels", (model) => String(model.channels)],
  ["Weight", (model) => `${model.grams} g`],
  ["Battery life", (model) => `${model.hours} h`],
  ["Storage", (model) => `${model.storage} GB`],
  ["File format", () => "WAV"],
  ["Connection", () => "USB-C"],
];
function facts(entries) {
  return entries
    .map(([label, value]) => `<div><dt>${label}</dt><dd>${value(featured)}</dd></div>`)
    .join("\n");
}
function row([label, value]) {
  const values = recorders.map(value);
  const shared = new Set(values).size === 1;
  const cells = recorders
    .map(({ name }, i) => `<div><dt>${name}</dt><dd>${values[i]}</dd></div>`)
    .join("\n");
  return `<div class="jsy-comparison__row"${shared ? " data-shared" : ""}>
    <strong class="jsy-comparison__field">${label}</strong>
    <dl class="jsy-comparison__values" aria-label="${label}">${cells}</dl>
  </div>`;
}
function choice(item, type, group, checked) {
  return `<label class="jsy-choice jsy-choice--card">
    <input class="jsy-${type}" type="${type}" name="${group}" value="${item.name}" data-grams="${item.grams}"${checked ? " checked" : ""}>
    <span><strong>${item.name}</strong> · ${item.grams} g<small>${item.use}</small></span>
  </label>`;
}
export function equipmentExamples({ cover, illustration, specifications, comparison, kit }) {
  const summary = cover
    .replace("<!-- recorder illustration -->", () => illustration)
    .replace("<!-- key figures -->", () => facts(fields.slice(0, 3)));
  const details = specifications.replace("<!-- recorder facts -->", () => facts(fields));
  const options = comparison.replace("<!-- model rows -->", () => fields.map(row).join("\n"));
  const parts = kit
    .replace("<!-- recorders -->", () =>
      recorders.map((item) => choice(item, "radio", "recorder", item === featured)).join("\n"),
    )
    .replace("<!-- accessories -->", () =>
      extras.map((item) => choice(item, "checkbox", "accessory", item === extras[0])).join("\n"),
    );
  return (html, fullPage) => {
    const tag = fullPage ? "h1" : "h2";
    return html
      .replace("<!-- product summary -->", () =>
        summary.replace(
          "<!-- model heading -->",
          `<${tag} class="jsy-cover__title">${featured.name} recorder</${tag}>`,
        ),
      )
      .replace("<!-- product specifications -->", () => details)
      .replace("<!-- model comparison -->", () => options)
      .replace("<!-- packing list -->", () => parts);
  };
}
