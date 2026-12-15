// The same timing and words drive closed captions and the readable transcript.
const lessons = [
  {
    id: "north-basin",
    station: "North basin",
    topic: "Two equal peaks",
    duration: 12,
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

export function videoExamples(template) {
  const players = lessons.map((lesson, index) => player(lesson, { index }));
  const playlist = template
    .replace("<!-- clips -->", () => players.join("\n    "))
    .replace("<!-- queue -->", () => lessons.map(entry).join("\n        "));
  return (html) =>
    html
      .replace("<!-- north lesson -->", () => players[0])
      .replace("<!-- tide playlist -->", () => playlist);
}
