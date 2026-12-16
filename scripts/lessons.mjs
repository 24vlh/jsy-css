// The same timing and words drive closed captions and the readable transcript.
const lessons = [
  {
    id: "north-basin",
    station: "North basin",
    topic: "Two equal peaks",
    duration: 12,
    chapters: [
      [0, "Rising water"],
      [3, "Morning crest"],
      [9, "Evening crest"],
    ],
    description:
      "Follow the marker from midnight to midnight. Listen for a chime at each high point.",
    cues: [
      [0, "The line climbs from low water."],
      [3, "[Chime] The first crest comes just after six."],
      [6, "The water falls, then rises again."],
      [9, "[Chime] The second crest reaches the same height."],
    ],
  },
  {
    id: "south-quay",
    station: "South quay",
    topic: "Uneven peaks",
    duration: 16,
    chapters: [
      [0, "Shallow dip"],
      [4, "Morning crest"],
      [8, "Low water"],
      [13, "Evening crest"],
    ],
    description: "Compare the height of the morning crest with the one near the end of the day.",
    cues: [
      [0, "A shallow dip gives way to a rise."],
      [4, "[Chime] The morning crest is low."],
      [8, "The line drops below its starting height."],
      [11, "A steeper rise follows."],
      [13, "[Higher chime] The evening crest is taller."],
    ],
  },
  {
    id: "outer-pier",
    station: "Outer pier",
    topic: "One broad crest",
    duration: 14,
    chapters: [],
    description: "Look at how the slope changes as the water approaches its highest level.",
    cues: [
      [0, "The water rises through the morning."],
      [4, "The slope begins to flatten."],
      [7, "[Chime] One broad crest spans midday."],
      [10, "The line falls faster towards midnight."],
    ],
  },
];

const clock = (seconds) => `0:${String(seconds).padStart(2, "0")}`;
const stamp = (seconds) => `00:00:${seconds.toFixed(3).padStart(6, "0")}`;

function player(
  { id, station, topic, description, duration, cues },
  { index = 0, nativeOnly = false } = {},
) {
  // At an exact seek boundary some players show both cues if the endpoints coincide.
  const track = cues
    .map(([start, text], i) => {
      const end = cues[i + 1] ? cues[i + 1][0] - 0.001 : duration;
      return `${stamp(start)} --> ${stamp(end)} line:48%\n${text}`;
    })
    .join("\n\n");
  const captions = encodeURIComponent(`WEBVTT\n\n${track}\n`);
  const transcript = cues
    .map(
      ([start, text]) =>
        `<li class="jsy-video__cue"><time class="jsy-video__time" datetime="PT${start}S" dir="ltr" data-at="${start}">${clock(start)}</time> <span>${text}</span></li>`,
    )
    .join("\n        ");
  return `<section class="jsy-video" aria-labelledby="${id}-title">
    <div class="jsy-media">
      <video id="film-${id}" controls playsinline preload="${index === 0 ? "metadata" : "none"}" width="960" height="540" aria-labelledby="${id}-title"
        poster="./films/${id}.png" src="./films/${id}.webm">
        <track kind="captions" label="English" srclang="en" default src="data:text/vtt;charset=utf-8,${captions}">
        <a href="./films/${id}.webm" download>Download the video</a>
      </video>
    </div>
    <div class="jsy-video__heading">
      <h3 class="jsy-video__title" id="${id}-title">${station} · ${topic}</h3>
      ${nativeOnly ? "" : '<span class="jsy-video__state" role="status"></span>'}
      <time class="jsy-video__duration" datetime="PT${duration}S" dir="ltr">${clock(duration)}</time>
    </div>
    ${
      nativeOnly
        ? ""
        : `<div class="jsy-notice jsy-notice--error" role="alert" hidden data-failure>
      <div class="jsy-notice__content">
        <strong class="jsy-notice__title">Video unavailable</strong>
        <p class="jsy-notice__message">Try loading the clip again or read the transcript below.</p>
        <button type="button" class="jsy-button" data-retry>Retry video</button>
      </div>
    </div>
    <p class="jsy-video__description" data-caption-error hidden>Captions unavailable. Read the transcript below.</p>`
    }
    <p class="jsy-video__description">${description}</p>
    <details class="jsy-disclosure">
      <summary>Transcript</summary>
      <ol class="jsy-video__transcript">
        ${transcript}
      </ol>
    </details>
  </section>`;
}

export function filmInvitation(template) {
  const film = lessons.find(({ id }) => id === "outer-pier");
  const choices = lessons
    .map(
      ({ id, station, topic, duration }) =>
        `<li><a class="jsy-link jsy-link--action" href="./gallery.html#film-${id}">${station} · ${topic} (${clock(duration)})</a></li>`,
    )
    .join("\n");
  return template
    .replaceAll("{{film}}", film.id)
    .replace("{{station}}", film.station)
    .replace("{{duration}}", clock(film.duration))
    .replace("{{seconds}}", String(film.duration))
    .replace("<!-- film choices -->", () => choices);
}

export function stationLesson(name, options) {
  const lesson = lessons.find(({ station }) => station === name);
  return lesson ? player(lesson, options) : "";
}

function entry({ id, station, topic, duration }) {
  return `<li>
      <a class="jsy-playlist__entry" href="#film-${id}">
        <span class="jsy-playlist__thumb">
          <img width="960" height="540" src="./films/${id}.png" alt="">
          <time class="jsy-playlist__duration" datetime="PT${duration}S" dir="ltr">${clock(duration)}</time>
        </span>
        <span class="jsy-playlist__label">${station}<small>${topic}</small></span>
      </a>
    </li>`;
}

function poster({ id, station, duration }, ratio = "16/9") {
  return `<a class="jsy-poster" href="./${id}.html#film-${id}" data-watch="${id}" aria-label="Play ${station} · ${clock(duration)}" style="--jsy-media-ratio:${ratio}">
    <img src="./images/${id}.svg" width="360" height="180" alt="">
    <span class="jsy-poster__play"><svg class="jsy-icon jsy-icon--solid" aria-hidden="true" viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg></span>
    <time class="jsy-poster__duration" datetime="PT${duration}S" dir="ltr">${clock(duration)}</time>
  </a>`;
}

function filmCard(film) {
  const { id, station, topic, duration, chapters } = film;
  const cues = chapters.map(
    ([at, label]) =>
      `<li><a class="jsy-link jsy-link--action" id="watch-${id}-${at}" data-watch="${id}" data-at="${at}" href="./${id}.html#film-${id}"><time datetime="PT${at}S">${clock(at)}</time> · ${label}</a></li>`,
  );
  return `<li data-film="${id}" data-duration="${duration}">
    <article class="jsy-stack" style="gap:var(--jsy-gap-inline)">
      ${poster(film)}
      <div class="jsy-cluster" data-art-error hidden>
        <small>Poster unavailable</small>
        <button class="jsy-button jsy-button--quiet" type="button" data-art-retry>Retry poster</button>
      </div>
      <h3><a class="jsy-link" data-page href="./${id}.html">${station}</a></h3>
      <p>${topic}</p>
      <small data-excerpt hidden></small>
      ${
        cues.length
          ? `<details class="jsy-disclosure"><summary>${cues.length} chapters</summary>
        <ol class="jsy-playlist__list">${cues.join("\n")}</ol>
      </details>`
          : "<small>Short film · No chapters</small>"
      }
      <template data-player>${player(film, { index: 1 })}</template>
    </article>
  </li>`;
}

export function videoExamples(template) {
  const players = lessons.map((lesson, index) => player(lesson, { index }));
  const playlist = template
    .replace("<!-- clips -->", () => players.join("\n    "))
    .replace("<!-- queue -->", () => lessons.map(entry).join("\n        "));
  return (html) =>
    html
      .replace("<!-- film cards -->", () => lessons.map(filmCard).join("\n"))
      .replace("<!-- feature poster -->", () => poster(lessons[0], "2/1"))
      .replace("<!-- passage poster -->", () => poster(lessons[1], "4/3"))
      .replace("<!-- north lesson -->", () => players[0])
      .replace("<!-- tide playlist -->", () => playlist);
}
