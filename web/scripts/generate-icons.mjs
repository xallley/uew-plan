// Generates PWA PNG icons from a simple flat "calendar" motif (pure JS, no native deps).
import { PNG } from 'pngjs';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, '../public/icons');
mkdirSync(OUT, { recursive: true });

const TEAL = [14, 116, 144], CYAN = [6, 182, 212], ICE = [207, 250, 254], WHITE = [255, 255, 255];

function setPx(png, x, y, c, a = 255) {
  x = Math.round(x); y = Math.round(y);
  if (x < 0 || y < 0 || x >= png.width || y >= png.height) return;
  const i = (png.width * y + x) << 2;
  png.data[i] = c[0]; png.data[i + 1] = c[1]; png.data[i + 2] = c[2]; png.data[i + 3] = a;
}
function rect(png, X, Y, W, H, c) {
  for (let y = Y; y < Y + H; y++) for (let x = X; x < X + W; x++) setPx(png, x, y, c);
}
function roundRect(png, X, Y, W, H, R, c) {
  if (R <= 0) return rect(png, X, Y, W, H, c);
  const rx = Math.min(R, W / 2), ry = Math.min(R, H / 2);
  for (let y = Math.floor(Y); y < Y + H; y++) {
    for (let x = Math.floor(X); x < X + W; x++) {
      const cx = x < X + rx ? X + rx : x >= X + W - rx ? X + W - rx : x;
      const cy = y < Y + ry ? Y + ry : y >= Y + H - ry ? Y + H - ry : y;
      const dx = x - cx, dy = y - cy;
      if ((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) <= 1) setPx(png, x, y, c);
    }
  }
}

function draw(size, maskable) {
  const png = new PNG({ width: size, height: size });
  const s = size / 64;
  const bgR = maskable ? 0 : 14 * s;
  roundRect(png, 0, 0, size, size, bgR, TEAL);
  // calendar rings
  roundRect(png, 21 * s, 11 * s, 4 * s, 9 * s, 2 * s, ICE);
  roundRect(png, 39 * s, 11 * s, 4 * s, 9 * s, 2 * s, ICE);
  // body + header
  roundRect(png, 14 * s, 16 * s, 36 * s, 34 * s, 5 * s, WHITE);
  roundRect(png, 14 * s, 16 * s, 36 * s, 9 * s, 4 * s, CYAN);
  rect(png, 14 * s, 22 * s, 36 * s, 3 * s, CYAN);
  // day dots
  for (const [x, y] of [[19, 30], [29, 30], [39, 30], [19, 39], [29, 39]]) {
    roundRect(png, x * s, y * s, 6 * s, 5 * s, 1 * s, TEAL);
  }
  return PNG.sync.write(png);
}

const targets = [
  ['icon-192.png', 192, false],
  ['icon-512.png', 512, false],
  ['icon-maskable-512.png', 512, true],
  ['apple-touch-icon.png', 180, true],
];
for (const [name, size, mask] of targets) {
  writeFileSync(resolve(OUT, name), draw(size, mask));
  console.log('wrote', name);
}
