import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outPath = path.resolve(__dirname, '..', 'assets', 'icon.ico');
fs.mkdirSync(path.dirname(outPath), { recursive: true });

const SIZE = 256;
const raw = Buffer.alloc((SIZE * 4 + 1) * SIZE);

function setPixel(x, y, r, g, b, a) {
  const rowStart = y * (SIZE * 4 + 1) + 1;
  const idx = rowStart + x * 4;
  raw[idx] = r;
  raw[idx + 1] = g;
  raw[idx + 2] = b;
  raw[idx + 3] = a;
}

// Draw crisp rounded-square indigo gradient background + white ascending 3-step bars + emerald accent dot
const RADIUS = 54;
const PAD = 12;

function insideRoundedRect(x, y, x0, y0, x1, y1, r) {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false;
  const cx = x < x0 + r ? x0 + r : x > x1 - r ? x1 - r : x;
  const cy = y < y0 + r ? y0 + r : y > y1 - r ? y1 - r : y;
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= r * r;
}

for (let y = 0; y < SIZE; y += 1) {
  raw[y * (SIZE * 4 + 1)] = 0; // filter byte
  for (let x = 0; x < SIZE; x += 1) {
    if (!insideRoundedRect(x, y, PAD, PAD, SIZE - PAD, SIZE - PAD, RADIUS)) {
      setPixel(x, y, 0, 0, 0, 0);
      continue;
    }

    // Subtle diagonal indigo gradient (#4f46e5 -> #3730a3)
    const t = (x + y) / (SIZE * 2);
    let r = Math.round(79 + (55 - 79) * t);
    let g = Math.round(70 + (48 - 70) * t);
    let b = Math.round(229 + (163 - 229) * t);

    // Three ascending "AlgoStep" bars in crisp white
    const bar1 = insideRoundedRect(x, y, 54, 150, 92, 200, 12);
    const bar2 = insideRoundedRect(x, y, 108, 114, 146, 200, 12);
    const bar3 = insideRoundedRect(x, y, 162, 74, 200, 200, 12);

    // Small emerald "mastered" dot above bar 3
    const dx = x - 181;
    const dy = y - 50;
    const dot = dx * dx + dy * dy <= 14 * 14;

    if (bar1 || bar2 || bar3) {
      r = 255;
      g = 255;
      b = 255;
    } else if (dot) {
      r = 52;
      g = 211;
      b = 153;
    }

    setPixel(x, y, r, g, b, 255);
  }
}

// CRC32 helper for PNG chunks
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(SIZE, 0);
ihdr.writeUInt32BE(SIZE, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 6; // RGBA
ihdr[10] = 0;
ihdr[11] = 0;
ihdr[12] = 0;

const idat = zlib.deflateSync(raw, { level: 9 });
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  pngChunk('IHDR', ihdr),
  pngChunk('IDAT', idat),
  pngChunk('IEND', Buffer.alloc(0)),
]);

// Wrap PNG inside standard Windows .ico container
const icoHeader = Buffer.alloc(6);
icoHeader.writeUInt16LE(0, 0); // reserved
icoHeader.writeUInt16LE(1, 2); // type = ICO
icoHeader.writeUInt16LE(1, 4); // image count = 1

const dirEntry = Buffer.alloc(16);
dirEntry[0] = 0; // 0 means 256px
dirEntry[1] = 0; // 0 means 256px
dirEntry[2] = 0; // color palette
dirEntry[3] = 0; // reserved
dirEntry.writeUInt16LE(1, 4); // planes
dirEntry.writeUInt16LE(32, 6); // bpp
dirEntry.writeUInt32LE(png.length, 8); // size of image data
dirEntry.writeUInt32LE(22, 12); // offset = 6 + 16

fs.writeFileSync(outPath, Buffer.concat([icoHeader, dirEntry, png]));
console.log(`Generated icon at ${outPath} (${png.length + 22} bytes)`);
