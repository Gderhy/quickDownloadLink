// Generates icons/icon16.png, icon48.png, icon128.png using only built-in Node modules
const zlib = require("zlib");
const fs = require("fs");
const path = require("path");

function createPNG(size) {
  // Draw a blue circle with a white down-arrow into a raw RGBA pixel buffer
  const pixels = Buffer.alloc(size * size * 4, 0);

  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - cx + 0.5;
      const dy = y - cy + 0.5;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const idx = (y * size + x) * 4;

      if (dist > r) {
        // Transparent outside circle
        pixels[idx + 3] = 0;
        continue;
      }

      // Default: blue background
      pixels[idx]     = 0x25;  // R
      pixels[idx + 1] = 0x63;  // G
      pixels[idx + 2] = 0xeb;  // B
      pixels[idx + 3] = 0xff;  // A

      // White arrow shape
      const nx = x / size;
      const ny = y / size;

      // Stem: vertical rectangle center
      const stemLeft  = 0.40;
      const stemRight = 0.60;
      const stemTop   = 0.18;
      const stemBot   = 0.58;

      // Arrow head: triangle pointing down
      const headTop  = 0.54;
      const headBot  = 0.80;
      const headLeft = 0.22;
      const headRight= 0.78;

      let inStem = nx >= stemLeft && nx <= stemRight && ny >= stemTop && ny <= stemBot;

      // Triangle: for row ny in [headTop, headBot], x range narrows toward center at headBot
      let inHead = false;
      if (ny >= headTop && ny <= headBot) {
        const t = (ny - headTop) / (headBot - headTop); // 0 at top, 1 at tip
        const halfW = (1 - t) * (headRight - headLeft) / 2;
        const midX = 0.5;
        inHead = nx >= midX - halfW && nx <= midX + halfW;
      }

      if (inStem || inHead) {
        pixels[idx]     = 0xff;
        pixels[idx + 1] = 0xff;
        pixels[idx + 2] = 0xff;
        pixels[idx + 3] = 0xff;
      }
    }
  }

  // Build PNG file
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR chunk
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;  // bit depth
  ihdr[9] = 6;  // colour type: RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace
  const ihdrChunk = makeChunk("IHDR", ihdr);

  // IDAT chunk — filter byte 0x00 (None) per scanline
  const raw = Buffer.alloc(size * (1 + size * 4));
  for (let y = 0; y < size; y++) {
    raw[y * (1 + size * 4)] = 0; // filter type None
    pixels.copy(raw, y * (1 + size * 4) + 1, y * size * 4, (y + 1) * size * 4);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });
  const idatChunk = makeChunk("IDAT", compressed);

  // IEND chunk
  const iendChunk = makeChunk("IEND", Buffer.alloc(0));

  return Buffer.concat([sig, ihdrChunk, idatChunk, iendChunk]);
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const typeBytes = Buffer.from(type, "ascii");
  const crcBuf = Buffer.concat([typeBytes, data]);
  const crc = Buffer.alloc(4);
  crc.writeInt32BE(crc32(crcBuf));
  return Buffer.concat([len, typeBytes, data, crc]);
}

// CRC32 implementation
const crcTable = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = -1;
  for (const byte of buf) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  return c ^ -1;
}

const dir = path.join(__dirname, "icons");
if (!fs.existsSync(dir)) fs.mkdirSync(dir);

for (const size of [16, 48, 128]) {
  const png = createPNG(size);
  fs.writeFileSync(path.join(dir, `icon${size}.png`), png);
  console.log(`Created icon${size}.png (${png.length} bytes)`);
}
