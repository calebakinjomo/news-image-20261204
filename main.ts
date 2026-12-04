// news-image-20261204 — "The World": a procedurally drawn newspaper front page
// summing up Friday 4 December 2026. Node 22 stdlib only, no network.
// Writes one 1024x1024 PNG to $MAKEFUN_OUTPUT_DIR/entry.png (default /output).
// Deterministic: same bytes on every run.

import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;

// ---------------------------------------------------------------- palette
const PAPER = [247, 242, 231] as const; // newsprint cream
const INK = [17, 17, 17] as const;
const RED = [163, 18, 18] as const;
const BLUE = [26, 58, 107] as const;
const GREY = [110, 105, 95] as const;
const SKIN = [232, 196, 160] as const;
const SUIT = [38, 48, 66] as const;
const SEA = [38, 90, 130] as const;
const GOLD = [176, 141, 58] as const;

type RGB = readonly [number, number, number];

// ---------------------------------------------------------------- canvas
const px = new Uint8Array(W * H * 3);
function fill(c: RGB): void {
  for (let i = 0; i < W * H; i++) {
    px[i * 3] = c[0];
    px[i * 3 + 1] = c[1];
    px[i * 3 + 2] = c[2];
  }
}
function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  const x0 = Math.max(0, x);
  const y0 = Math.max(0, y);
  const x1 = Math.min(W, x + w);
  const y1 = Math.min(H, y + h);
  for (let yy = y0; yy < y1; yy++) {
    let o = (yy * W + x0) * 3;
    for (let xx = x0; xx < x1; xx++) {
      px[o] = c[0];
      px[o + 1] = c[1];
      px[o + 2] = c[2];
      o += 3;
    }
  }
}
function disc(cx: number, cy: number, r: number, c: RGB): void {
  for (let yy = cy - r; yy <= cy + r; yy++) {
    for (let xx = cx - r; xx <= cx + r; xx++) {
      const dx = xx - cx;
      const dy = yy - cy;
      if (dx * dx + dy * dy <= r * r && xx >= 0 && xx < W && yy >= 0 && yy < H) {
        const o = (yy * W + xx) * 3;
        px[o] = c[0];
        px[o + 1] = c[1];
        px[o + 2] = c[2];
      }
    }
  }
}
function ring(cx: number, cy: number, r: number, t: number, c: RGB): void {
  for (let yy = cy - r - t; yy <= cy + r + t; yy++) {
    for (let xx = cx - r - t; xx <= cx + r + t; xx++) {
      const d = Math.sqrt((xx - cx) * (xx - cx) + (yy - cy) * (yy - cy));
      if (Math.abs(d - r) <= t / 2 && xx >= 0 && xx < W && yy >= 0 && yy < H) {
        const o = (yy * W + xx) * 3;
        px[o] = c[0];
        px[o + 1] = c[1];
        px[o + 2] = c[2];
      }
    }
  }
}
function line(x0: number, y0: number, x1: number, y1: number, t: number, c: RGB): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const steps = Math.max(Math.abs(dx), Math.abs(dy));
  for (let i = 0; i <= steps; i++) {
    const x = Math.round(x0 + (dx * i) / steps);
    const y = Math.round(y0 + (dy * i) / steps);
    rect(x - Math.floor(t / 2), y - Math.floor(t / 2), t, t, c);
  }
}

// ---------------------------------------------------------------- 5x7 font
// Each glyph: 7 rows, 5 bits (bit 4 = leftmost column).
const FONT: Record<string, number[]> = {
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  D: [0x1e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1e],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  G: [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  I: [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  J: [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0c],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  Q: [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  S: [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x1b, 0x11],
  X: [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  Z: [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  "0": [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  "1": [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  "2": [0x0e, 0x11, 0x01, 0x06, 0x08, 0x10, 0x1f],
  "3": [0x1f, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0e],
  "4": [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  "5": [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  "6": [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  "7": [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  "8": [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  "9": [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  " ": [0, 0, 0, 0, 0, 0, 0],
  ".": [0, 0, 0, 0, 0, 0x0c, 0x0c],
  ",": [0, 0, 0, 0, 0x0c, 0x04, 0x08],
  "'": [0x04, 0x04, 0x08, 0, 0, 0, 0],
  ":": [0, 0x0c, 0x0c, 0, 0x0c, 0x0c, 0],
  ";": [0, 0x0c, 0x0c, 0, 0x0c, 0x04, 0x08],
  "!": [0x04, 0x04, 0x04, 0x04, 0x04, 0, 0x04],
  "?": [0x0e, 0x11, 0x01, 0x02, 0x04, 0, 0x04],
  "-": [0, 0, 0, 0x1f, 0, 0, 0],
  "(": [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ")": [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  "%": [0x19, 0x19, 0x02, 0x04, 0x08, 0x13, 0x13],
  $: [0x04, 0x0f, 0x14, 0x0e, 0x05, 0x1e, 0x04],
  "/": [0x01, 0x02, 0x02, 0x04, 0x08, 0x08, 0x10],
  "&": [0x0c, 0x12, 0x14, 0x08, 0x15, 0x12, 0x0d],
  '"': [0x0a, 0x0a, 0x0a, 0, 0, 0, 0],
  "+": [0, 0x04, 0x04, 0x1f, 0x04, 0x04, 0],
  "=": [0, 0, 0x1f, 0, 0x1f, 0, 0],
  "\u2022": [0, 0x04, 0x0e, 0x0e, 0x0e, 0x04, 0],
  "\u2014": [0, 0, 0, 0x1f, 0, 0, 0],
  "\u2019": [0x04, 0x04, 0x08, 0, 0, 0, 0],
};

function charWidth(text: string, s: number): number {
  return text.length * 6 * s - s; // no trailing gap
}
function drawChar(ch: string, x: number, y: number, s: number, c: RGB): void {
  const g = FONT[ch] ?? FONT["?"];
  for (let r = 0; r < 7; r++) {
    for (let col = 0; col < 5; col++) {
      if (g[r] & (1 << (4 - col))) rect(x + col * s, y + r * s, s, s, c);
    }
  }
}
function drawText(text: string, x: number, y: number, s: number, c: RGB): void {
  const up = text.toUpperCase();
  for (let i = 0; i < up.length; i++) drawChar(up[i], x + i * 6 * s, y, s, c);
}
function drawTextCentred(text: string, cx: number, y: number, s: number, c: RGB): void {
  drawText(text, cx - Math.floor(charWidth(text, s) / 2), y, s, c);
}
// Word-wrap into lines of at most maxW px, draw them, return total height.
function drawWrapped(
  text: string,
  x: number,
  y: number,
  s: number,
  maxW: number,
  c: RGB,
  lineGap = 6,
): number {
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const trial = cur ? cur + " " + w : w;
    if (charWidth(trial, s) <= maxW || !cur) cur = trial;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  const lh = 7 * s + lineGap;
  lines.forEach((ln, i) => drawText(ln, x, y + i * lh, s, c));
  return lines.length * lh;
}

// ---------------------------------------------------------------- PNG encoder
function crc32(buf: Buffer): number {
  let table: number[] | undefined = (crc32 as unknown as { t?: number[] }).t;
  if (!table) {
    table = [];
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c >>> 0;
    }
    (crc32 as unknown as { t: number[] }).t = table;
  }
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) crc = table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function encodePNG(): Buffer {
  const raw = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) {
    raw[y * (W * 3 + 1)] = 0; // filter none
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (W * 3 + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([
    sig,
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------- icons
function drawGlobe(cx: number, cy: number, r: number): void {
  disc(cx, cy, r, SEA);
  ring(cx, cy, r, 3, INK);
  // Meridians: ellipses (semi-minor |a|*r/3, semi-major r) so the
  // globe reads as a sphere, not a striped ball. Every point of each
  // ellipse lies inside the disc, so no clipping is needed.
  for (let a = -2; a <= 2; a++) {
    const rx = (Math.abs(a) * r) / 3;
    if (rx < 2) {
      rect(cx - 2, cy - r, 4, r * 2, PAPER);
      continue;
    }
    for (let t = 0; t < 360; t += 2) {
      const rad = (t * Math.PI) / 180;
      const x = Math.round(cx + rx * Math.cos(rad));
      const y = Math.round(cy + r * Math.sin(rad));
      rect(x - 1, y - 1, 3, 3, PAPER);
    }
  }
  rect(cx - r, cy - 2, r * 2, 4, PAPER);
  disc(cx - Math.floor(r * 0.4), cy - Math.floor(r * 0.35), Math.floor(r * 0.28), [90, 160, 90]);
  disc(cx + Math.floor(r * 0.45), cy + Math.floor(r * 0.4), Math.floor(r * 0.22), [90, 160, 90]);
}
function drawPortrait(x: number, y: number, w: number, h: number): void {
  // Framed dignified portrait: grey-blue backdrop, suit, head, white hair, glasses.
  rect(x, y, w, h, [214, 206, 188]);
  const cx = x + Math.floor(w / 2);
  const cy = y + Math.floor(h * 0.40);
  // shoulders / suit
  rect(cx - 95, y + h - 78, 190, 78, SUIT);
  rect(cx - 95, y + h - 78, 190, 6, INK);
  // shirt + tie
  rect(cx - 16, y + h - 78, 32, 78, PAPER);
  rect(cx - 7, y + h - 78, 14, 66, RED);
  // neck + head
  rect(cx - 18, cy + 38, 36, 26, SKIN);
  disc(cx, cy, 52, SKIN);
  // white hair
  disc(cx, cy - 26, 52, [238, 238, 238]);
  disc(cx, cy - 8, 46, SKIN);
  // glasses
  ring(cx - 24, cy - 2, 15, 3, INK);
  ring(cx + 24, cy - 2, 15, 3, INK);
  rect(cx - 9, cy - 4, 18, 4, INK);
  // smile
  rect(cx - 12, cy + 26, 24, 4, [150, 90, 70]);
  // caption bar
  rect(x, y + h - 30, w, 30, INK);
  drawTextCentred("BUFFETT, 1930-2026", cx, y + h - 22, 2, PAPER);
}
function drawWaves(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [206, 226, 238]);
  // capsized boat hull
  line(x + 20, y + 34, x + w - 20, y + 20, 6, [120, 60, 30]);
  rect(x + 30, y + 22, w - 60, 12, [120, 60, 30]);
  // waves
  for (let i = 0; i < 3; i++) {
    const yy = y + h - 18 - i * 16;
    for (let xx = x + 8; xx < x + w - 8; xx += 4) {
      const wave = Math.round(Math.sin((xx - x) / 14 + i * 2) * 4);
      rect(xx, yy + wave, 3, 3, SEA);
    }
  }
  // life ring
  ring(x + Math.floor(w * 0.72), y + 30, 12, 5, RED);
}
function drawFlags(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [226, 232, 240]);
  // two crossed flag poles with simple flags
  line(x + 40, y + h - 16, x + 40, y + 18, 5, INK);
  line(x + w - 40, y + h - 16, x + w - 40, y + 18, 5, INK);
  rect(x + 40, y + 18, 92, 46, RED);
  disc(x + 86, y + 41, 12, GOLD);
  rect(x + w - 132, y + 18, 92, 46, BLUE);
  disc(x + w - 86, y + 41, 12, PAPER);
  rect(x + Math.floor(w / 2) - 2, y + h - 34, 4, 18, GOLD);
}
function drawDocument(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [226, 232, 240]);
  const px0 = x + Math.floor(w / 2) - 34;
  const py0 = y + 16;
  rect(px0, py0, 68, 84, PAPER);
  rect(px0, py0, 68, 3, INK);
  rect(px0, py0 + 81, 68, 3, INK);
  rect(px0, py0, 3, 84, INK);
  rect(px0 + 65, py0, 3, 84, INK);
  // seal + text lines
  disc(px0 + 50, py0 + 14, 8, RED);
  for (let i = 0; i < 5; i++) rect(px0 + 10, py0 + 32 + i * 10, 48 - (i % 2) * 10, 4, INK);
  rect(px0 + 10, py0 + 70, 30, 5, RED);
}
function drawQuake(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [232, 224, 205]);
  // skyline (kept inside the icon box)
  const base = y + h - 20;
  const heights = [40, 64, 36, 72];
  let bx = x + 10;
  for (const hh of heights) {
    rect(bx, base - hh, 26, hh, [70, 78, 92]);
    bx += 34;
  }
  // crack through the ground
  line(x + 30, base, x + 90, base - 26, 5, INK);
  line(x + 90, base - 26, x + 150, base - 6, 5, INK);
  line(x + 150, base - 6, x + w - 30, base - 22, 5, INK);
  // shaking marks
  for (const [qx, qy] of [[x + 60, y + 22], [x + w - 80, y + 30]] as const) {
    line(qx - 8, qy, qx + 8, qy, 3, RED);
    line(qx, qy - 8, qx, qy + 8, 3, RED);
  }
}
function drawParliament(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [228, 222, 205]);
  const cx = x + Math.floor(w / 2);
  const base = y + h - 18;
  // dome
  disc(cx, base - 46, 34, [120, 90, 60]);
  rect(cx - 34, base - 46, 68, 46, [150, 118, 80]);
  // columns
  for (let i = -2; i <= 2; i++) rect(cx + i * 26 - 6, base - 40, 12, 40, PAPER);
  rect(cx - 72, base - 8, 144, 8, INK);
  // flag
  line(cx, base - 84, cx, base - 112, 4, INK);
  rect(cx, base - 112, 34, 20, [255, 140, 60]);
  rect(cx, base - 99, 34, 7, PAPER);
  rect(cx, base - 92, 34, 7, [30, 130, 60]);
}

// ---------------------------------------------------------------- page
function panel(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, PAPER);
  rect(x, y, w, 3, INK);
  rect(x, y, 3, h, INK);
  rect(x + w - 3, y, 3, h, INK);
  rect(x, y + h - 3, w, 3, INK);
}
function kicker(x: number, y: number, text: string): void {
  drawText(text, x, y, 2, RED);
}

function draw(): void {
  fill(PAPER);
  // page edge rules
  rect(0, 0, W, 10, INK);
  rect(0, H - 10, W, 10, INK);
  rect(14, 14, 4, H - 28, INK);
  rect(W - 18, 14, 4, H - 28, INK);

  // ---- masthead
  drawGlobe(118, 74, 40);
  drawText("THE WORLD", 178, 34, 9, INK);
  rect(178, 118, charWidth("THE WORLD", 9), 4, INK);
  drawTextCentred("FRIDAY 4 DECEMBER 2026", W / 2, 140, 4, RED);
  rect(28, 178, W - 56, 4, INK);
  rect(28, 186, W - 56, 2, INK);

  // ---- lead story: Buffett
  const lx = 28;
  const ly = 198;
  const lw = W - 56;
  const lh = 268;
  panel(lx, ly, lw, lh);
  drawPortrait(lx + 16, ly + 16, 250, 236);
  const tx = lx + 290;
  kicker(tx, ly + 22, "OBITUARY  •  THE DAY'S BIGGEST STORY");
  drawWrapped("WARREN BUFFETT", tx, ly + 52, 7, 640, INK, 8);
  drawWrapped("DEAD AT 96", tx, ly + 108, 7, 640, INK, 8);
  rect(tx, ly + 168, 620, 3, RED);
  drawWrapped(
    "ORACLE OF OMAHA DIES PEACEFULLY. BERKSHIRE TITAN, 1930-2026, LEAVES A $150BN FORTUNE TO CHARITY.",
    tx,
    ly + 182,
    3,
    640,
    INK,
    8,
  );

  // ---- row of three
  const ry = 486;
  const rh = 252;
  const pw = 306;
  const gap = 17;
  const cols = [28, 28 + pw + gap, 28 + 2 * (pw + gap)];

  // A: Mauritania boat
  panel(cols[0], ry, pw, rh);
  drawWaves(cols[0] + 12, ry + 12, pw - 24, 96);
  kicker(cols[0] + 12, ry + 122, "DISASTER AT SEA");
  drawWrapped("BOAT CAPSIZE KILLS 224", cols[0] + 12, ry + 146, 3, pw - 24, INK, 6);
  drawWrapped("OFF MAURITANIA, SPAIN ROUTE", cols[0] + 12, ry + 210, 2, pw - 24, GREY, 4);

  // B: Kim meets Xi
  panel(cols[1], ry, pw, rh);
  drawFlags(cols[1] + 12, ry + 12, pw - 24, 96);
  kicker(cols[1] + 12, ry + 122, "BEIJING SUMMIT");
  drawWrapped("KIM MEETS XI IN BEIJING", cols[1] + 12, ry + 146, 3, pw - 24, INK, 6);
  drawWrapped("FIRST STATE VISIT IN 15 YEARS", cols[1] + 12, ry + 210, 2, pw - 24, GREY, 4);

  // C: Epstein bill
  panel(cols[2], ry, pw, rh);
  drawDocument(cols[2] + 12, ry + 12, pw - 24, 96);
  kicker(cols[2] + 12, ry + 122, "WASHINGTON");
  drawWrapped("EPSTEIN BILL TO TRUMP", cols[2] + 12, ry + 146, 3, pw - 24, INK, 6);
  drawWrapped("SENATE PASSES IT UNANIMOUSLY", cols[2] + 12, ry + 210, 2, pw - 24, GREY, 4);

  // ---- row of two
  const ry2 = 758;
  const rh2 = 150;
  const pw2 = 466;
  panel(28, ry2, pw2, rh2);
  drawQuake(40, ry2 + 12, 150, rh2 - 24);
  kicker(206, ry2 + 18, "CALIFORNIA");
  drawWrapped("QUAKE SHAKES LA", 206, ry2 + 42, 3, 268, INK, 6);
  drawWrapped("4.0 OFF MANHATTAN BEACH", 206, ry2 + 104, 2, 268, GREY, 4);

  panel(28 + pw2 + 24, ry2, pw2, rh2);
  drawParliament(28 + pw2 + 36, ry2 + 12, 150, rh2 - 24);
  kicker(28 + pw2 + 202, ry2 + 18, "NEW DELHI");
  drawWrapped("INDIA PASSES WOMEN'S QUOTA", 28 + pw2 + 202, ry2 + 42, 3, 272, INK, 6);
  drawWrapped("33% OF SEATS RESERVED IN PARLIAMENT", 28 + pw2 + 202, ry2 + 104, 2, 272, GREY, 4);

  // ---- footer ticker
  rect(28, 928, W - 56, 3, INK);
  drawWrapped(
    "ALSO: STRONGEST EL NINO ON RECORD  •  UAE QUITS SUDAN PEACE GROUP  •  TURKEY QUAKE 5.5  •  NEPAL DECLARES 3,915 FLOOD DEAD  •  F1 FINALE IN ABU DHABI",
    28,
    944,
    2,
    W - 56,
    INK,
    4,
  );
  drawTextCentred("FRIDAY 4 DECEMBER 2026  •  THE WORLD IN ONE PAGE", W / 2, 986, 2, GREY);
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
draw();
const png = encodePNG();
writeFileSync(join(outDir, "entry.png"), png);
console.log(`wrote ${join(outDir, "entry.png")} (${png.length} bytes, ${W}x${H})`);
