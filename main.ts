// news-image-20261204 — "Sum up 4 December's world news in one image".
// A self-contained Node 22 program (standard library only, no network) that
// draws a one-page newspaper front page for Friday 4 December 2026 and
// writes it to /output/entry.png (or $MAKEFUN_OUTPUT_DIR/entry.png).
// Every pixel is computed from the constants below, so two runs write
// byte-identical files.
//
// Run it:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { deflateSync } from 'node:zlib';
import { chmodSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// ---------------------------------------------------------------------------
// 5x7 bitmap font (uppercase, digits, punctuation). One glyph = 7 rows of
// 5 pixels, '#' on, '.' off. Drawn at integer scales, so it stays crisp.
// ---------------------------------------------------------------------------
const GLYPHS: Record<string, string[]> = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.####', '#....', '#....', '#....', '#....', '#....', '.####'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.####', '#....', '#....', '#.###', '#...#', '#...#', '.###.'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['.###.', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  J: ['..###', '...#.', '...#.', '...#.', '...#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '##..#', '#.#.#', '#..##', '#..##', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  '0': ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '2': ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  '3': ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['.###.', '#....', '#....', '####.', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
  '.': ['.....', '.....', '.....', '.....', '.....', '.##..', '.##..'],
  ',': ['.....', '.....', '.....', '.....', '.##..', '.##..', '.#...'],
  ':': ['.....', '.##..', '.##..', '.....', '.##..', '.##..', '.....'],
  ';': ['.....', '.##..', '.##..', '.....', '.##..', '.##..', '.#...'],
  "'": ['..#..', '..#..', '.#...', '.....', '.....', '.....', '.....'],
  '-': ['.....', '.....', '.....', '#####', '.....', '.....', '.....'],
  '/': ['....#', '...#.', '...#.', '..#..', '.#...', '.#...', '#....'],
  '(': ['...#.', '..#..', '.#...', '.#...', '.#...', '..#..', '...#.'],
  ')': ['.#...', '..#..', '...#.', '...#.', '...#.', '..#..', '.#...'],
  '%': ['##..#', '##.#.', '...#.', '..#..', '.#...', '#.#.#', '#..##'],
  '&': ['.##..', '#..#.', '#.#..', '.#...', '#.#.#', '#..#.', '.##.#'],
  '+': ['.....', '..#..', '..#..', '.###.', '..#..', '..#..', '.....'],
  '=': ['.....', '.....', '#####', '.....', '#####', '.....', '.....'],
  '?': ['.###.', '#...#', '....#', '...#.', '..#..', '.....', '..#..'],
  '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
  '"': ['.#.#.', '.#.#.', '.#.#.', '.....', '.....', '.....', '.....'],
  $: ['..#..', '.####', '#.#.#', '.###.', '..#.#', '####.', '..#..'],
  '*': ['.....', '.#.#.', '..#..', '#####', '..#..', '.#.#.', '.....'],
  _: ['.....', '.....', '.....', '.....', '.....', '.....', '#####'],
};

// ---------------------------------------------------------------------------
// Framebuffer + drawing primitives
// ---------------------------------------------------------------------------
const W = 1024;
const H = 1024;
const fb = Buffer.alloc(W * H * 3);

type RGB = [number, number, number];

function hex(rgb: string): RGB {
  const n = parseInt(rgb.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function setPx(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  fb[i] = c[0];
  fb[i + 1] = c[1];
  fb[i + 2] = c[2];
}

function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) setPx(xx, yy, c);
  }
}

function hline(x: number, y: number, w: number, c: RGB, t = 1): void {
  fillRect(x, y, w, t, c);
}

/** Width in pixels of `text` drawn at `scale` (5 px glyph + 1 px gap). */
function textWidth(text: string, scale: number): number {
  return text.length * 6 * scale - scale;
}

function drawText(x: number, y: number, text: string, scale: number, c: RGB): void {
  let cx = x;
  for (const ch of text) {
    const g = GLYPHS[ch] ?? GLYPHS['?']!;
    for (let r = 0; r < 7; r++) {
      const row = g[r]!;
      for (let col = 0; col < 5; col++) {
        if (row[col] === '#') fillRect(cx + col * scale, y + r * scale, scale, scale, c);
      }
    }
    cx += 6 * scale;
  }
}

function drawTextCentred(cx: number, y: number, text: string, scale: number, c: RGB): void {
  drawText(cx - Math.floor(textWidth(text, scale) / 2), y, text, scale, c);
}

/** Greedy word wrap: lines of at most `maxW` pixels at `scale`. */
function wrap(text: string, maxW: number, scale: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const trial = cur ? `${cur} ${w}` : w;
    if (textWidth(trial, scale) <= maxW) {
      cur = trial;
    } else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

// ---------------------------------------------------------------------------
// PNG encoder (filter 0 scanlines, zlib level 9 — deterministic output)
// ---------------------------------------------------------------------------
const CRC_TABLE: Uint32Array = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]!) & 255]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}

function encodePNG(): Buffer {
  const raw = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) {
    raw[y * (W * 3 + 1)] = 0; // filter: none
    fb.copy(raw, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// The front page: Friday 4 December 2026
// Stories as reported on 4 December 2026 (events of the day and of the
// night before, as the day's news wires carried them).
// ---------------------------------------------------------------------------
const PAPER = hex('#F7F2E7');
const INK = hex('#161513');
const RED = hex('#B3271E');
const GREY = hex('#6B655A');
const RULE = hex('#C9C0AC');
const CARD = hex('#FFFDF7');
const CARD_EDGE = hex('#D9D2BF');

interface Story {
  tag: string;
  colour: string;
  headline: string;
  body: string;
  meta: string;
}

const STORIES: Story[] = [
  {
    tag: 'UKRAINE - WAR',
    colour: '#1D4E89',
    headline: 'RUSSIA HITS KYIV MALL AS STRIKES ENTER DAY THREE',
    body: "FOUR PEOPLE ARE KILLED AS A SHOPPING CENTRE IS HIT IN KYIV, ON DAY THREE OF MOSCOW'S AERIAL CAMPAIGN.",
    meta: 'KYIV - 4 KILLED',
  },
  {
    tag: 'USA - POLITICS',
    colour: '#7A1F1F',
    headline: "EPSTEIN FILES BILL HEADS TO TRUMP'S DESK",
    body: 'THE BILL PASSES UNANIMOUSLY AND LETS SURVIVORS AND STATES SUE FOR FILES STILL HELD BACK.',
    meta: 'WASHINGTON - UNANIMOUS VOTE',
  },
  {
    tag: 'TECH - AI',
    colour: '#14532D',
    headline: 'NVIDIA CHIEF ADMITS AI CHIPS SMUGGLED TO CHINA',
    body: 'JENSEN HUANG TELLS THE US SENATE THAT COMPUTERS WITH NVIDIA CHIPS REACHED CHINA IN SECRET.',
    meta: 'SENATE HEARING - WASHINGTON',
  },
  {
    tag: 'INDIA - POLITICS',
    colour: '#9A6B00',
    headline: "PARLIAMENT PASSES WOMEN'S RESERVATION BILLS",
    body: 'THE RAJYA SABHA CLEARS THREE BILLS 177-65, PAVING THE WAY FOR A THIRD OF SEATS FOR WOMEN.',
    meta: 'NEW DELHI - 177 TO 65',
  },
  {
    tag: 'SUDAN - DIPLOMACY',
    colour: '#5B3A8E',
    headline: "UAE QUITS THE QUAD MEDIATING SUDAN'S WAR",
    body: 'ABU DHABI WALKS OUT OF THE PEACE GROUP OVER ITS APPROACH, AS THE WAR GRINDS ON.',
    meta: 'ABU DHABI - PEACE TALKS STALL',
  },
  {
    tag: 'CLIMATE - RECORD',
    colour: '#0E6E6E',
    headline: 'STRONGEST EL NINO ON RECORD SET TO PEAK',
    body: 'THE UN WARNS THE MOST POWERFUL EL NINO EVER MEASURED WILL PEAK IN DECEMBER AND JANUARY.',
    meta: 'UNITED NATIONS - DEC-JAN PEAK',
  },
];

const ALSO_TODAY =
  'UN SEEKS $2.8BN TO FIGHT HUNGER IN AFRICA  -  NEPAL DECLARES 3,915 FLOOD MISSING DEAD  -  ' +
  'GUKESH DRAWS GAME 7  -  M5.5 QUAKE IN TURKEY';

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------
const MARGIN = 28;
const CONTENT_W = W - MARGIN * 2;

function drawCard(x: number, y: number, w: number, h: number, s: Story): void {
  fillRect(x, y, w, h, CARD);
  // border
  hline(x, y, w, CARD_EDGE, 2);
  hline(x, y + h - 2, w, CARD_EDGE, 2);
  fillRect(x, y, 2, h, CARD_EDGE);
  fillRect(x + w - 2, y, 2, h, CARD_EDGE);
  // tag chip
  const chip = hex(s.colour);
  const tagW = textWidth(s.tag, 2) + 16;
  fillRect(x + 14, y + 14, tagW, 26, chip);
  drawText(x + 22, y + 20, s.tag, 2, hex('#FFFFFF'));
  // headline, up to 2 lines at scale 3
  const headLines = wrap(s.headline, w - 28, 3).slice(0, 2);
  let hy = y + 54;
  for (const line of headLines) {
    drawText(x + 14, hy, line, 3, INK);
    hy += 26;
  }
  hline(x + 14, hy + 4, w - 28, RULE, 2);
  // body, up to 3 lines at scale 2
  const bodyLines = wrap(s.body, w - 28, 2).slice(0, 3);
  let by = hy + 16;
  for (const line of bodyLines) {
    drawText(x + 14, by, line, 2, hex('#33302A'));
    by += 19;
  }
  // meta line, bottom-left
  drawText(x + 14, y + h - 26, s.meta, 2, GREY);
  // red square bullet, bottom-right
  fillRect(x + w - 26, y + h - 26, 12, 12, RED);
}

function drawPage(): void {
  fillRect(0, 0, W, H, PAPER);

  // ---- masthead ----
  drawTextCentred(W / 2, 34, 'THE WORLD IN ONE PICTURE', 2, RED);
  drawTextCentred(W / 2, 62, 'FRIDAY, 4 DECEMBER 2026', 6, INK);
  hline(MARGIN, 128, CONTENT_W, INK, 4);
  hline(MARGIN, 136, CONTENT_W, INK, 2);
  drawTextCentred(
    W / 2,
    150,
    'SIX STORIES THAT DEFINED THE DAY, FROM KYIV TO GENEVA',
    2,
    GREY,
  );

  // ---- story grid: 2 columns x 3 rows ----
  const gap = 20;
  const cardW = Math.floor((CONTENT_W - gap) / 2);
  const cardH = 226;
  const gridTop = 186;
  STORIES.forEach((s, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    drawCard(
      MARGIN + col * (cardW + gap),
      gridTop + row * (cardH + gap),
      cardW,
      cardH,
      s,
    );
  });

  // ---- "also today" strip ----
  const stripTop = gridTop + 3 * cardH + 2 * gap + 16;
  hline(MARGIN, stripTop, CONTENT_W, INK, 3);
  drawText(MARGIN, stripTop + 14, 'ALSO TODAY:', 2, RED);
  const labelW = textWidth('ALSO TODAY:  ', 2);
  const alsoLines = wrap(ALSO_TODAY, CONTENT_W - labelW, 2);
  let ay = stripTop + 14;
  for (const line of alsoLines) {
    drawText(MARGIN + labelW, ay, line, 2, INK);
    ay += 19;
  }

  // ---- footer ----
  hline(MARGIN, H - 44, CONTENT_W, RULE, 2);
  drawTextCentred(
    W / 2,
    H - 32,
    'SUMMED UP FROM THE DAY\'S REPORTING - 4 DECEMBER 2026',
    2,
    GREY,
  );
}

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------
drawPage();
const png = encodePNG();
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, 'entry.png');
writeFileSync(outPath, png);
chmodSync(outPath, 0o644);
console.error(`wrote ${outPath}: ${png.length} bytes, ${W}x${H}`);
if (png.length > 1048576) console.error('picture cap: entry.png is over 1 MiB');
