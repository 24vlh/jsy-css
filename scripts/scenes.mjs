// Decorative coastal prints for the fictional stations. The plots carry the readings.
const scenes = {
  "North basin": {
    colours: ["#abd9d9", "#fff2cf", "#6fa8b0", "#387d85", "#21707c", "#133c48"],
    sun: 226,
    landmark: `<path d="M0 94 32 91 55 96 70 105 93 111 99 118 130 127H0Z"/>
      <path d="M55 100 61 48H75L82 105Z" fill="#fff5da"/>
      <path d="M59 66H77L79 80H57Z" fill="#c14d37"/>
      <path d="M58 48H78M60 45V33H76V45M68 26V21" fill="none" stroke="currentColor" stroke-width="3"/>
      <path d="M55 34 68 24 81 34ZM57 43H79V49H57ZM66 52H70V60H66ZM66 85H71V100H66Z"/>
      <path d="M30 92V76L41 69 51 76V96Z" fill="#f3ddae"/><path d="M25 77 41 65 55 77Z" fill="#b04934"/>
      <path d="M0 86 55 97 82 96 97 107 135 118 82 125 23 119 0 111Z"/>`,
  },
  "Harbour entrance": {
    colours: ["#ffd29b", "#fff6d8", "#df9872", "#b66450", "#934e4e", "#412e43"],
    sun: 95,
    landmark: `<path d="M0 115H90L83 123H0ZM238 113H360V126H225Z"/>
      <path d="M193 25V119" stroke="currentColor" stroke-width="2"/>
      <path d="M188 35 135 108H188Z" fill="#fff1d2"/><path d="M197 52 224 108H197Z" fill="#ffc16c"/>
      <path d="M130 112H230L217 123H144ZM253 110V86L268 78 284 86V111ZM289 111V87L309 77 329 87V111Z"/>
      <path d="M280 111V42L227 51M249 48 280 32 317 39M280 42 310 41M280 48 264 110M280 48 297 110" fill="none" stroke="currentColor" stroke-width="3"/>`,
  },
  "South quay": {
    colours: ["#b8d5ec", "#fff2bb", "#819db7", "#637ca0", "#326487", "#183851"],
    sun: 278,
    landmark: `<path d="M0 114V88H15V65H60V91H86V72H120V111H170L183 122H0Z"/>
      <path d="M36 91 59 73 81 91V111H36ZM87 88 102 78 119 88V111H87Z" fill="#f3e7cb"/>
      <path d="M31 91 59 68 87 91ZM83 88 102 73 125 88Z" fill="#c3533f"/>
      <path d="M48 98H54V107H48ZM62 98H69V111H62ZM99 94H106V111H99ZM137 101H154V112H137ZM244 124H319L309 133H255ZM261 122V115H292V122Z"/>
      <path d="M277 116V91M267 101H290M143 100V58H163" fill="none" stroke="currentColor" stroke-width="3"/>`,
  },
  "Outer pier": {
    colours: ["#f3c9b5", "#fff4d8", "#c68f92", "#8c697e", "#625775", "#2c2d4d"],
    sun: 142,
    landmark: `<path d="M169 102H360V109H169ZM182 109H188V126H182ZM220 109H226V130H220ZM258 109H264V135H258ZM296 109H302V140H296ZM334 109H340V145H334ZM214 83H253V102H214ZM207 84 232 69 260 84Z"/>
      <path d="M171 102V64H183M316 102V53H304M187 109 219 129M226 130 259 109M263 109 297 139M303 138 335 109" fill="none" stroke="currentColor" stroke-width="3"/>
      <path d="M222 89H230V96H222ZM237 89H245V96H237Z" fill="#ffca78"/>`,
  },
  "Western inlet": {
    colours: ["#cddfb9", "#fff6d7", "#93b996", "#538777", "#347464", "#113f3e"],
    sun: 199,
    landmark: `<path d="M0 44 31 66 66 67 95 94 124 102 146 112 83 120 0 115ZM360 55 331 78 296 86 267 103 230 111 307 117 360 128Z"/>
      ${[20, 39, 66, 79, 309, 332, 349].map((x, i) => `<path transform="translate(${x} ${[22, 33, 45, 57, 51, 32, 14][i]})" d="M0 0 10 22 5 20 14 36 7 34 17 51H-17L-8 34 -14 36 -6 20 -10 22Z"/>`).join("")}
      <path d="M148 126H199L191 131H157ZM165 122Q169 109 173 122ZM167 114a3 3 0 1 1 6 0 3 3 0 1 1-6 0"/>`,
  },
  "East channel": {
    colours: ["#f6d991", "#fff9d8", "#84b7b3", "#488994", "#2b758b", "#183951"],
    sun: 243,
    landmark: `<path d="M0 78Q183 94 360 78V82Q183 99 0 82ZM86 117V32H92V117ZM266 117V32H272V117ZM79 112H99V120H79ZM259 112H279V120H259Z"/>
      <g fill="none" stroke="currentColor"><path d="M0 72Q55 71 89 36Q179 126 269 36Q303 73 360 70" stroke-width="2"/>
      <path d="M26 70V80M54 61V82M115 58V85M142 73V87M179 81V87M216 73V87M243 58V85M301 61V81M330 69V79"/></g>
      <path d="M120 118H185L173 127H132ZM138 112H162V119H138Z"/>`,
  },
};

export function scene(name, standalone = false) {
  const {
    colours: [sky, sunlight, far, near, sea, ink],
    sun,
    landmark,
  } = scenes[name];
  const birds = sun > 180 ? 135 : 52;
  const attributes = standalone
    ? 'xmlns="http://www.w3.org/2000/svg" width="1800" height="830"'
    : 'aria-hidden="true" focusable="false"';
  return `<svg viewBox="0 0 360 166" ${attributes} style="color:${ink}">
    <path fill="${sky}" d="M0 0H360V166H0Z"/>
    <circle cx="${sun}" cy="60" r="31" fill="${sunlight}"/>
    <path fill="${sunlight}" opacity=".72" d="M-5 36H104L90 32H72Q63 20 49 29H22ZM260 56H360V51H340Q324 40 310 50H285Z"/>
    <path fill="${far}" d="M0 66 24 68 43 57 59 64 76 60 126 82 171 70 184 76 218 63 253 75 274 64 327 84 360 50V109H0Z"/>
    <path fill="${near}" d="M0 80 37 77 72 91 107 88 151 97 189 93 224 80 255 83 291 70 312 77 360 68V108H0Z"/>
    <path fill="${sea}" d="M0 103H360V166H0Z"/>
    <path fill="${sunlight}" opacity=".64" transform="translate(${sun} 103)" d="M-28 1H29L12 4H-18ZM-12 8H23L-6 10H-20ZM-16 15H12L4 18H-11ZM-9 24H16L-6 26ZM-6 31H6L-1 33Z"/>
    <path stroke="${sky}" stroke-width="1.5" opacity=".65" d="M0 131H66M16 137H91M65 143H121M7 155H40M280 115H347M88 115H144M231 133H276M207 145H253M250 151H315M322 137H355M138 137H170"/>
    <g fill="currentColor">${landmark}</g>
    <path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" transform="translate(${birds} 34)" d="M0 0q5-1 8 4 2-5 7-5M20-9q4-1 6 3 2-4 6-4M25 8q3-1 5 3 2-4 6-4"/>
  </svg>`;
}
