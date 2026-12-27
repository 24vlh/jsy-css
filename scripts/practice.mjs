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

const quickChoices = [
  {
    slug: "crest-pick",
    mode: "highlight",
    prompt: "Which point is the crest?",
    curve: "M4 56C34 76 58 92 92 92C156 92 204 20 268 20C302 20 326 36 356 56",
    ax: 92,
    ay: 92,
    bx: 268,
    by: 20,
    options: ["A · Low point", "B · High point"],
    answers: ["B · High point"],
    explanation: "B is the crest.",
  },
  {
    slug: "rise-pick",
    mode: "flip",
    prompt: "Which tide is rising?",
    curve: "M4 92C92 92 104 20 180 20S268 92 356 92",
    ax: 96.5,
    ay: 56,
    bx: 263.5,
    by: 56,
    options: ["A · 1 m to 3 m", "B · 3 m to 1 m"],
    answers: ["A · 1 m to 3 m"],
    explanation: "A rises by 2 m.",
  },
];

function renderQuestion(template, fields) {
  const { slug, options, answers } = fields;
  const type = answers.length > 1 ? "checkbox" : "radio";
  const choices = options
    .map(
      (option, i) => `<label class="jsy-question__option jsy-choice jsy-choice--card">
          <input type="${type}" class="jsy-${type}" name="${slug}" value="${i + 1}"${answers.includes(option) ? " data-answer" : ""}>
          <span>${option}<small class="jsy-question__result" hidden></small></span>
        </label>`,
    )
    .join("\n        ");
  return template
    .replaceAll(/{{(\w+)}}/g, (_, key) => {
      if (!Object.hasOwn(fields, key)) throw new Error(`Unknown practice field: ${key}`);
      return fields[key];
    })
    .replace("<!-- answer options -->", () => choices);
}

export function practiceExamples(template, quickTemplate) {
  const items = questions.map((entry) => {
    const plot = plots.find((item) => item.name === entry.station);
    return renderQuestion(template, {
      ...entry,
      slug: stationSlug(entry.station),
      path: stationPrint(entry.station).path,
      instruction: entry.answers.length > 1 ? "Select all that apply." : "Choose one answer.",
    }).replace("<!-- practice chart -->", () => chart(plot));
  });
  const cards = quickChoices.map((entry) => renderQuestion(quickTemplate, entry));
  const lowest = renderQuestion(quickTemplate, {
    ...quickChoices[0],
    slug: "low-pick",
    prompt: "Which point is lower?",
    answers: ["A · Low point"],
    explanation: "A is the low point.",
  });
  const falling = renderQuestion(quickTemplate, {
    ...quickChoices[1],
    slug: "fall-pick",
    prompt: "Which tide is falling?",
    answers: ["B · 3 m to 1 m"],
    explanation: "B falls by 2 m.",
  });
  return (html) =>
    html
      .replace("<!-- lower point -->", () => lowest)
      .replace("<!-- falling tide -->", () => falling)
      .replace("<!-- quick choices -->", () => cards.join("\n"))
      .replace("<!-- crest check -->", () => cards[0])
      .replace("<!-- single question -->", () => items[0])
      .replace("<!-- multiple question -->", () => items[1])
      .replace("<!-- practice questions -->", () => items.join("\n"));
}
