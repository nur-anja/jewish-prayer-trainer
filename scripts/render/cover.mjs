// Cover of the Kindle layout: the first page of every PDF, printed to the page's edges.
//
// Inside a double frame, an arched black window with a white drawing (MOTIFS), then the Hebrew title and the title
// below it. A Hebrew title of the form "Prayer: Part" puts the prayer on a smaller line above the part.
// Black and white only, so it stays sharp on an e-ink screen.
//
// The tall cover is the picture an EPUB shows in the Kindle library: Amazon's recommended shape, 1.6 times as high as
// wide, with the frame at its very edge, since a white margin would disappear into the library's white background.
//
// A text gets the drawing that MOTIFS has under its id, or a Star of David when there is none.

import { escape } from "./common.mjs";

export const COVER_CSS = `
@page cover { margin: 0; }
.cover { page: cover; position: relative; width: 90mm; height: 120mm; break-after: page; overflow: hidden; }
.cover svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.cover .titles {
  position: absolute; left: 11mm; right: 11mm; top: 58mm; bottom: 8mm;
  display: flex; flex-direction: column; justify-content: center; align-items: center;
  text-align: center; text-wrap: balance;
}
.cover .prayer { font-size: 24pt; line-height: 1.3; }
.cover .hebrew { font-size: 42pt; font-weight: bold; line-height: 1.28; }
.cover .hebrew.long { font-size: 32pt; }
.cover .rule { width: 14mm; border-top: 1pt solid #000; margin: 1.5mm 0 2mm; }
.cover h1 { font-size: 18pt; font-weight: normal; line-height: 1.25; margin: 0; }
.cover.tall { height: 144mm; }
.cover.tall .titles { left: 8mm; right: 8mm; top: 71mm; bottom: 7mm; }
.cover.tall .prayer { font-size: 28pt; }
.cover.tall .hebrew { font-size: 48pt; }
.cover.tall .hebrew.long { font-size: 36pt; }
.cover.tall .rule { margin: 2.5mm 0 3mm; }
.cover.tall h1 { font-size: 22pt; }
`;

// ---------------------------------------------------------------------------------------------
// DRAWINGS
//
// In units around (0, 0), the middle of the window, white on black. The window is 50 wide and 58 high:
// straight up to y = -6 and a half circle of radius 25 above it. The cover scales it down (see SHAPES).
// ---------------------------------------------------------------------------------------------

const line = (d, width = 0.9) =>
  `<path d="${d}" fill="none" stroke="#fff" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const solid = (d, fill = "#fff") => `<path d="${d}" fill="${fill}"/>`;
const dot = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/>`;
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
const at = (x, y, angle, content) => `<g transform="translate(${x} ${y}) rotate(${angle})">${content}</g>`;

// A flame standing on (x, y), 5.4 high at scale 1.
const flame = (x, y, scale = 1) =>
  `<g transform="translate(${x} ${y}) scale(${scale})">` +
  solid("M0 -5.4C.6 -3.6 1.7 -2.8 1.7 -1.5A1.7 1.7 0 0 1 -1.7 -1.5C-1.7 -2.8 -.6 -3.6 0 -5.4Z") +
  `</g>`;
// A candle standing on (x, y).
const candle = (x, y, height, width = 1.6) =>
  solid(`M${x - width / 2} ${y}v${-height}h${width}v${height}Z`) + flame(x, y - height - 0.6);
const star = (x, y, r) => {
  const triangle = (turn) =>
    [0, 1, 2]
      .map((i) => (turn + i * 120) * (Math.PI / 180))
      .map((a, i) => `${i ? "L" : "M"}${(x + r * Math.sin(a)).toFixed(2)} ${(y - r * Math.cos(a)).toFixed(2)}`)
      .join("") + "Z";
  return line(triangle(0), r / 9) + line(triangle(180), r / 9);
};

const starOfDavid = star(0, -2, 17);

const MOTIFS = {
  // Oil jug
  al_hanissim:
    solid("M-4 -13H4V-10.5H2.8V-6C9 -4 12 1 12 7C12 13 8.5 17 5 19V21H-5V19C-8.5 17 -12 13 -12 7C-12 1 -9 -4 -2.8 -6V-10.5H-4Z") +
    line("M3.5 -8.5C11 -12 16.5 -4 11.5 1.5", 1.4) +
    `<path d="M0 0C1.6 4 4.4 6 4.4 9.4A4.4 4.4 0 0 1 -4.4 9.4C-4.4 6 -1.6 4 0 0Z" fill="#000"/>` +
    dot(0, -21, 0.7) + dot(-9, -17, 0.5) + dot(9, -19, 0.5),
  // Sunrise
  birkot_hashachar:
    solid("M-10 6A10 10 0 0 1 10 6Z") +
    range(9, (i) => at(0, 6, -80 + i * 20, line(i % 2 ? "M0 -13V-17" : "M0 -13V-21", 1.1))) +
    line("M-20 6H20") + line("M-15 10.5H15") + line("M-10 15H10") + line("M-5 19.5H5"),
  // Chanukah menorah
  chanukah_candles:
    [4.5, 9, 13.5, 18].map((r) => line(`M${-r} -5A${r} ${r} 0 0 0 ${r} -5`, 1.2) + candle(-r, -5, 4) + candle(r, -5, 4)).join("") +
    line("M0 19V-10", 1.4) + candle(0, -10, 4) + solid("M-8 21.5C-8 19 -3 19 0 17C3 19 8 19 8 21.5Z"),
  // String of pearls: "her worth is far beyond pearls"
  eshet_chayil:
    range(17, (i) => {
      const a = ((i - 8) * 14.5 * Math.PI) / 180;
      return dot((17.5 * Math.sin(a)).toFixed(2), (-6 + 19 * Math.cos(a)).toFixed(2), (2.15 - Math.abs(i - 8) * 0.11).toFixed(2));
    }) + line("M0 15.5V17", 0.7) + solid("M0 16.5C1 18.5 2.6 19.6 2.6 21.4A2.6 2.6 0 0 1 -2.6 21.4C-2.6 19.6 -1 18.5 0 16.5Z"),
  // Angel's wings
  hamalach_hagoel:
    [1, -1]
      .map((side) =>
        `<g transform="scale(${side} 1)">` +
        range(7, (i) => {
          const length = 22 - i * 1.9;
          return at(2.5, 6 + i * 0.9, 28 + i * 17,
            `<path d="M0 0C-3.4 ${-length * 0.4} -2.6 ${-length * 0.85} 0 ${-length}C2.6 ${-length * 0.85} 3.4 ${-length * 0.4} 0 0Z" fill="#fff" stroke="#000" stroke-width=".6"/>`);
        }) + `</g>`)
      .join("") + star(0, -19, 3.2) + dot(-9, -20, 0.5) + dot(9, -20, 0.5),
  // Lit clay oil lamp: "these lights are holy"
  hanerot_halalu:
    `<g transform="translate(1.3 1) scale(.9)">` +
    solid("M-14.5 3.5C-14.5 2.4 -8 2.4 -7.4 3.5C-5.5 5.6 -3 5 0 4.4C3 3.6 9 3.6 12 5.4C14.5 12 9 16.5 5 17.5V19.5H7.5V21.5H-5.5V19.5H-3V17.5C-9 16 -13.5 10 -14.5 3.5Z") +
    line("M12.5 7C16 2.5 21 6 18.5 10C17 12.4 14 13 11.5 13", 1.8) +
    line("M-.5 7.6C3 6.6 7 6.6 9.5 7.8").replace("#fff", "#000") +
    flame(-11, 2, 2.1) +
    range(7, (i) => at(-11, -4, -84 + i * 28, line(i % 2 ? "M0 -9.5V-12.5" : "M0 -9.5V-11.5", 1.1))) +
    `</g>`,
  // Braided havdala candle
  havdala_hinei_el:
    [0, 1, 2]
      .map((strand) => {
        const points = range(61, (i) => {
          const x = 3.2 * Math.sin((i / 60) * Math.PI * 5 + (strand * 2 * Math.PI) / 3);
          return `${i ? "L" : "M"}${x.toFixed(2)} ${(-8 + i * 0.5).toFixed(2)}`;
        });
        return `<path d="${points}" fill="none" stroke="#000" stroke-width="3.4"/>` + line(points, 2.3);
      })
      .join("") + flame(0, -10, 2.6),
  // Two Shabbat candles
  lecha_dodi:
    [-9, 9]
      .map((x) =>
        candle(x, 0, 11, 3.4) +
        at(x, 0, 0, solid("M-4 0H4L2.4 3H-2.4Z") + solid("M-1 3H1V7C3.4 8 3.4 11 1 12V15H-1V12C-3.4 11 -3.4 8 -1 7Z") + solid("M-6 20C-6 17 -2 17 -1 14.5H1C2 17 6 17 6 20Z")))
      .join(""),
  // Fortress on a rock: "stronghold, rock of my salvation"
  maoz_tsur:
    solid("M-10 -15H-6V-11.5H-2V-15H2V-11.5H6V-15H10V-7H8V9H-8V-7H-10Z") +
    solid("M-2.6 9V2.6A2.6 2.6 0 0 1 2.6 2.6V9Z", "#000") + solid("M-.7 -5H.7V-1.5H-.7Z", "#000") +
    line("M-19 21L-14 13L-9 10.5H9L13 14L19 21Z", 1.1) + line("M-9 10.5L-6 16L-9 21M4 10.5L6.5 15L3 21M-6 16L0 14"),
  // Kiddush cup
  menucha_vsimcha:
    solid("M-10 -15H10C10.5 -4 7.5 3 1.3 4.5V8C3.2 9 3.2 11 1.3 12V15.5C2.5 18 8 18 8 21H-8C-8 18 -2.5 18 -1.3 15.5V12C-3.2 11 -3.2 9 -1.3 8V4.5C-7.5 3 -10.5 -4 -10 -15Z") +
    `<path d="M-9.6 -11.5H9.6" stroke="#000" stroke-width=".7"/>` +
    `<path d="M0 -8.8L3.6 -2.6H-3.6ZM0 -.5L3.6 -6.7H-3.6Z" fill="none" stroke="#000" stroke-width=".7"/>`,
  // Mezuzah: "write them on the doorposts of your house"
  shema:
    at(0, -2, 14,
      `<rect x="-6" y="-20" width="12" height="40" rx="6" fill="#fff"/>` +
      `<rect x="-4.6" y="-18.6" width="9.2" height="37.2" rx="4.6" fill="none" stroke="#000" stroke-width=".5"/>` +
      `<circle cy="-15.6" r=".9"/><circle cy="15.6" r=".9"/>` +
      `<text y="3.2" text-anchor="middle" font-size="10" font-weight="bold">ש</text>`),
  // Dove with an olive branch
  sim_shalom:
    solid("M-4 -1C-10 -6 -12 -14 -9.5 -22C-7 -18.5 -2 -15 1 -8L2 1Z") +
    solid("M-16.8 -1.2L-13.4 -3.4C-12.4 -6.6 -8 -7.2 -5.8 -4.4C-3.6 -1.6 0 .4 5 1C10 1.6 15 .6 20.5 -2.5L18.6 1.8L21.5 3.6L17.8 5.6L18.6 9C13 7.4 9 12.4 1.5 12.4C-6.5 12.4 -12 7 -13.2 .2Z") +
    `<path d="M-4.5 3C-6.5 -7 -2 -17 9 -24C8.4 -21 9.4 -19.4 12.6 -18.8C10.8 -16.4 11.4 -14.4 14.4 -13.6C11.8 -11.6 12 -9.6 14.4 -8.4C10.6 -6.4 9.5 4.5 1.5 6.2C-1.5 6.8 -4 5.6 -4.5 3Z" fill="#fff" stroke="#000" stroke-width=".9"/>` +
    `<circle cx="-10" cy="-3.2" r=".75"/>` +
    line("M-17.5 -2.5C-15.6 3 -15.8 9 -13 15.5", 0.8) +
    [[-16.3, 2.5, 215], [-15.9, 6, 130], [-15.5, 8, 215], [-14.6, 11.5, 130], [-14.1, 13, 215], [-13, 15.4, 160]]
      .map(([x, y, angle]) => at(x, y, angle, solid("M0 0C-1.7 -1.8 -1.4 -4.2 0 -5.8C1.4 -4.2 1.7 -1.8 0 0Z")))
      .join(""),
  // Heart with a flame
  yedid_nefesh:
    line("M0 19C-10 11 -18 4 -18 -5A9.4 9.4 0 0 1 0 -9A9.4 9.4 0 0 1 18 -5C18 4 10 11 0 19Z", 1.6) +
    solid("M1.5 -7C2 -2.5 6.5 0 6.5 5A6.5 6.5 0 0 1 -6.5 5C-6.5 2 -4.8 .4 -4 -2.2C-2.8 -1.4 -2.2 -.6 -2 .6C.2 -1.6 1.4 -4 1.5 -7Z") +
    solid("M.6 2C1 4 3 5 3 7.4A3 3 0 0 1 -3 7.4C-3 5.4 0 4.6 .6 2Z", "#000"),
};

// In mm: the cover's height, the distance of the frame's two lines from the edge, the top of the window and its scale.
const SHAPES = {
  page: { height: 120, frame: [4, 5.6], top: 12, scale: 0.76 },
  tall: { height: 144, frame: [0.5, 2.3], top: 13, scale: 0.92 },
};

export function coverHtml({ id, title, hebrewTitle }, shape = "page") {
  const { height, frame, top, scale } = SHAPES[shape];
  const border = (inset, width) =>
    `<rect x="${inset}" y="${inset}" width="${90 - 2 * inset}" height="${height - 2 * inset}" stroke-width="${width}"/>`;
  const [part, prayer] = hebrewTitle.split(": ").reverse();
  const motif = Object.hasOwn(MOTIFS, id) ? MOTIFS[id] : starOfDavid;
  const arch = (gap) => `M${20 - gap} ${69 + gap}V37A${25 + gap} ${25 + gap} 0 0 1 ${70 + gap} 37V${69 + gap}Z`;
  return (
    `<div class="cover ${shape}"><svg viewBox="0 0 90 ${height}" aria-hidden="true">` +
    `<g fill="none" stroke="#000">${border(frame[0], 1)}${border(frame[1], 0.3)}</g>` +
    `<g transform="translate(45 ${top}) scale(${scale}) translate(-45 -12)">` +
    `<path d="${arch(1.5)}" fill="none" stroke="#000" stroke-width=".5"/><path d="${arch(0)}"/>` +
    `<g transform="translate(45 43)">${motif}</g></g></svg>` +
    `<div class="titles">` +
    (prayer ? `<div class="prayer" dir="rtl">${escape(prayer)}</div>` : "") +
    `<div class="hebrew${part.split(" ").length > 2 ? " long" : ""}" dir="rtl">${escape(part)}</div>` +
    `<div class="rule"></div><h1>${escape(title)}</h1></div></div>`
  );
}
