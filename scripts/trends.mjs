// Equally spaced samples from the examples. Null represents a missed interval.
export function describeSeries(values, scale) {
  if (values.length < 2 || !Number.isFinite(scale) || scale <= 0) {
    throw new RangeError("A plot needs a positive scale and at least two samples");
  }
  const segments = [];
  const points = [];
  let segment;
  let peak;
  let sum = 0;
  let count = 0;
  for (const [index, value] of values.entries()) {
    const x = Number(((100 * index) / (values.length - 1)).toFixed(3));
    if (value === null) {
      points.push({ x, y: null });
      segment = null;
      continue;
    }
    if (!Number.isFinite(value) || value < 0 || value > scale) {
      throw new RangeError("Sample outside the example scale");
    }
    if (!segment) {
      segment = [];
      segments.push(segment);
    }
    if (peak === undefined || value > values[peak]) peak = index;
    count++;
    sum += value;
    const y = Number((100 - (100 * value) / scale).toFixed(3));
    segment.push({ x, y });
    points.push({ x, y });
  }
  return { segments, points, count, peak, mean: count ? sum / count : null };
}

function graph(segments, small) {
  const paths = [];
  const dots = [];
  for (const segment of segments) {
    const first = segment[0];
    if (segment.length === 1) {
      dots.push(`<circle class="jsy-trend__point" cx="${first.x}%" cy="${first.y}%" r="1"/>`);
      continue;
    }
    const line = `M${segment.map(({ x, y }) => `${x} ${y}`).join(" L")}`;
    paths.push(`<path class="jsy-trend__area" d="${line} V100 H${first.x} Z"/>
            <path class="jsy-trend__line" d="${line}"/>`);
  }
  const grid = small ? "" : '<path class="jsy-trend__grid" d="M0 0H100 M0 50H100 M0 100H100"/>';
  const cursor = small
    ? ""
    : `<g data-cursor visibility="hidden">
          <line class="jsy-trend__cursor" y1="0%" y2="100%"/>
          <circle class="jsy-trend__point" r="3"/>
        </g>`;
  return `<svg aria-hidden="true" class="${small ? "jsy-sparkline" : "jsy-trend__chart"}">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" overflow="visible">
          ${grid}
          ${paths.join("\n          ")}
        </svg>
        ${dots.join("")}${cursor}
      </svg>`;
}

// Both reports end at 10:30 local time with readings taken every ten minutes.
function timeAt(index, length) {
  const minutes = 630 - (length - 1 - index) * 10;
  return [Math.floor(minutes / 60), minutes % 60].map((n) => String(n).padStart(2, "0")).join(":");
}

export function trend({ name, unit, values, scale }) {
  const { segments, points, count, peak, mean } = describeSeries(values, scale);
  if (!count) return `<p>${name} · No readings for this period.</p>`;
  const time = (i) => timeAt(i, values.length);
  const reading = (i) => (values[i] === null ? "Missing" : `${values[i].toFixed(1)} ${unit}`);
  const last = values.length - 1;
  const rows = points.map(
    ({ x, y }, i) =>
      `<tr data-x="${x}" data-y="${y ?? ""}">
            <th scope="row"><time>${time(i)}</time></th><td class="jsy-table__number">${reading(i)}</td>
          </tr>`,
  );
  return `<figure class="jsy-trend jsy-stack" data-inspect-trend>
    <figcaption class="jsy-stack">
      <div class="jsy-cluster" style="justify-content:space-between">
        <div>
          <strong>${name}</strong>
          <div style="font-size:var(--jsy-type-title);font-weight:600;line-height:1.15">${reading(last)}</div>
          <small>${time(last)} local time</small>
        </div>
        ${graph(segments, true)}
      </div>
      <div class="jsy-cluster">
        <span>Mean <strong>${mean.toFixed(1)} ${unit}</strong></span>
        <span>Peak <strong>${reading(peak)} at ${time(peak)}</strong></span>
        <span class="jsy-badge jsy-badge--subtle">${count} of ${values.length} readings</span>
      </div>
    </figcaption>
    <div class="jsy-trend__plot" aria-hidden="true">
      <div class="jsy-trend__scale"><span>${scale}</span><span>${scale / 2}</span><span>0</span></div>
      ${graph(segments, false)}
      <div class="jsy-trend__period"><span>${time(0)}</span><span>${time(last)}</span></div>
    </div>
    <form class="jsy-field" hidden>
      <div class="jsy-cluster" style="justify-content:space-between">
        <output></output>
        <button type="button" class="jsy-button" data-peak="${peak}">Show peak</button>
      </div>
      <input class="jsy-range" dir="ltr" type="range" min="0" max="${last}" step="1" value="${last}" aria-label="Inspect ${name}">
    </form>
    <details class="jsy-disclosure">
      <summary>All readings · every 10 minutes</summary>
      <div class="jsy-disclosure__body">
        <table class="jsy-table" aria-label="${name}">
          <thead><tr><th scope="col">Local time</th><th scope="col" class="jsy-table__number">Value (${unit})</th></tr></thead>
          <tbody>
          ${rows.join("\n          ")}
          </tbody>
        </table>
      </div>
    </details>
  </figure>`;
}
