// Run with: node generate-icons.js
// Requires: npm install canvas
// Or just use the SVG below and convert manually at https://convertio.co

const { createCanvas } = require("canvas");
const fs = require("fs");

const sizes = [16, 48, 128];

for (const size of sizes) {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext("2d");

  // Background circle
  ctx.fillStyle = "#2563eb";
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  ctx.fill();

  // Down arrow
  ctx.fillStyle = "#ffffff";
  const cx = size / 2;
  const arrowW = size * 0.35;
  const arrowH = size * 0.25;
  const stemW = size * 0.18;
  const top = size * 0.2;
  const mid = size * 0.55;
  const bot = size * 0.78;

  // Stem
  ctx.fillRect(cx - stemW / 2, top, stemW, mid - top);

  // Arrow head
  ctx.beginPath();
  ctx.moveTo(cx - arrowW / 2, mid);
  ctx.lineTo(cx + arrowW / 2, mid);
  ctx.lineTo(cx, bot);
  ctx.closePath();
  ctx.fill();

  const buffer = canvas.toBuffer("image/png");
  fs.writeFileSync(`icons/icon${size}.png`, buffer);
  console.log(`Generated icon${size}.png`);
}
