const { createCanvas } = require('canvas');
const fs = require('fs');
const path = require('path');

const SIZE = 1024;
const canvas = createCanvas(SIZE, SIZE);
const ctx = canvas.getContext('2d');

// Background
ctx.fillStyle = '#1c1c1e';
ctx.fillRect(0, 0, SIZE, SIZE);

const cx = SIZE / 2;
const cy = SIZE / 2;
const gold = '#c8a96e';

// Stars
const stars = [
  { x: 0.22, y: 0.18, r: 6 },
  { x: 0.75, y: 0.14, r: 4 },
  { x: 0.82, y: 0.32, r: 5 },
  { x: 0.15, y: 0.42, r: 3 },
  { x: 0.80, y: 0.62, r: 4 },
  { x: 0.18, y: 0.70, r: 5 },
  { x: 0.72, y: 0.80, r: 3 },
  { x: 0.28, y: 0.85, r: 4 },
  { x: 0.88, y: 0.78, r: 3 },
  { x: 0.60, y: 0.10, r: 3 },
  { x: 0.10, y: 0.28, r: 4 },
];

ctx.fillStyle = gold;
for (const s of stars) {
  ctx.beginPath();
  ctx.arc(s.x * SIZE, s.y * SIZE, s.r, 0, Math.PI * 2);
  ctx.fill();
}

// Crescent moon — drawn as full circle minus an offset circle (clip technique)
const moonR = 200;
const offsetX = 72;

ctx.save();
ctx.beginPath();
ctx.arc(cx, cy, moonR, 0, Math.PI * 2);
ctx.clip();

// Fill the full circle in gold
ctx.fillStyle = gold;
ctx.beginPath();
ctx.arc(cx, cy, moonR, 0, Math.PI * 2);
ctx.fill();

// Cut out offset circle to create crescent
ctx.fillStyle = '#1c1c1e';
ctx.beginPath();
ctx.arc(cx + offsetX, cy - offsetX * 0.3, moonR * 0.88, 0, Math.PI * 2);
ctx.fill();

ctx.restore();

// Save both files
const assetsDir = path.join(__dirname, '..', 'assets');
const buffer = canvas.toBuffer('image/png');
fs.writeFileSync(path.join(assetsDir, 'icon.png'), buffer);
fs.writeFileSync(path.join(assetsDir, 'adaptive-icon.png'), buffer);

console.log('✓ assets/icon.png aangemaakt (1024x1024)');
console.log('✓ assets/adaptive-icon.png aangemaakt (1024x1024)');
