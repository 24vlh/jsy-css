import { chart, plots } from "./cards.mjs";
import { stationPrint } from "./figures.mjs";
import { stationSlug } from "./stations.mjs";

// Practice material belongs to this fictional field guide. A reader can inspect every answer.
const questions = [
  {
    station: "North basin",
    description:
      "The curve rises from low water to a crest near 06:00, dips around noon and reaches a second crest near 18:00.",
    prompt: "About how far apart are the two peaks?",
    options: ["3 hours", "6 hours", "12 hours", "24 hours"],
    answers: ["12 hours"],
    explanation:
      "About 12 hours. The first crest is near 06:00 and the second near 18:00. Measure the distance between them along the time axis.",
    link: "./article.html#intervals",
    reading: "Read about intervals",
  },
  {
    station: "South quay",
    description:
      "The curve climbs to a small morning crest, drops to a low point and rises to a taller evening crest before falling again.",
    prompt: "Which two statements describe South quay?",
    options: [
      "There are two crests",
      "The first crest is higher",
      "The crests are equal",
      "The second crest is higher",
    ],
    answers: ["There are two crests", "The second crest is higher"],
    explanation:
      "There are two crests. The second rises higher than the first. In the film you can hear a higher chime at the later peak.",
    link: "./gallery.html#film-south-quay",
    reading: "Watch South quay",
  },
  {
    station: "Outer pier",
    description:
      "From midnight the line climbs, flattens near its highest point around noon and then falls towards the end of the day.",
    prompt: "What happens near the top of this curve?",
    options: [
      "The water level changes slowly",
      "The water drops sharply",
      "The readings stop",
      "A second peak begins",
    ],
    answers: ["The water level changes slowly"],
    explanation:
      "The water level changes slowly. The curve is nearly level around noon. It stays connected across the crest, so the chart shows no gap.",
    link: "./technical.html#inspect",
    reading: "See a gap in a chart",
  },
];

function question(template, entry) {
  const { station, description, prompt, options, answers, explanation, reading, link } = entry;
  const slug = stationSlug(station);
  const plot = plots.find((item) => item.name === station);
  const { path } = stationPrint(station);
  const multiple = answers.length > 1;
  const type = multiple ? "checkbox" : "radio";
  const choices = options
    .map(
      (option, i) => `<label class="jsy-question__option jsy-choice jsy-choice--card">
          <input type="${type}" class="jsy-${type}" name="${slug}" value="${i + 1}"${answers.includes(option) ? " data-answer" : ""}>
          <span>${option}<small class="jsy-question__result" hidden></small></span>
        </label>`,
    )
    .join("\n        ");
  const fields = {
    station,
    slug,
    description,
    prompt,
    explanation,
    reading,
    link,
    path,
    instruction: multiple ? "Select all that apply." : "Choose one answer.",
  };
  return template
    .replaceAll(/{{(\w+)}}/g, (_, key) => {
      if (!Object.hasOwn(fields, key)) throw new Error(`Unknown practice field: ${key}`);
      return fields[key];
    })
    .replace("<!-- practice chart -->", () => chart(plot))
    .replace("<!-- answer options -->", () => choices);
}

export function practiceExamples(template) {
  const items = questions.map((entry) => question(template, entry));
  return (html) =>
    html
      .replace("<!-- single question -->", () => items[0])
      .replace("<!-- multiple question -->", () => items[1])
      .replace("<!-- practice questions -->", () => items.join("\n"));
}
