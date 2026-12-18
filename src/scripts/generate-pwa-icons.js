import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const PUBLIC_DIR = path.resolve(process.cwd(), 'public');

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c ^= buf[i];
    for (let k = 0; k < 8; k += 1) {
      c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // no filter
    rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function blendPixel(dst, idx, r, g, b, a) {
  if (a <= 0) return;
  const sa = a / 255;
  const da = dst[idx + 3] / 255;
  const outA = sa + da * (1 - sa);
  if (outA <= 0) return;
  dst[idx] = Math.round((r * sa + dst[idx] * da * (1 - sa)) / outA);
  dst[idx + 1] = Math.round((g * sa + dst[idx + 1] * da * (1 - sa)) / outA);
  dst[idx + 2] = Math.round((b * sa + dst[idx + 2] * da * (1 - sa)) / outA);
  dst[idx + 3] = Math.round(outA * 255);
}

function roundedRectSignedDist(x, y, size, radius) {
  const half = size / 2;
  const qx = Math.abs(x - half) - (half - radius);
  const qy = Math.abs(y - half) - (half - radius);
  const out = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  const inside = Math.min(Math.max(qx, qy), 0);
  return out + inside - radius;
}

function renderIcon(size, { maskable = false, rounded = true } = {}) {
  const rgba = Buffer.alloc(size * size * 4);
  const scale = size / 512;
  const emblemScale = maskable ? 0.68 : 1.0; // Safe zone ~16% margin on each side for maskable
  const center = size / 2;

  const goldRingR = 168 * scale * emblemScale;
  const goldStroke = 10 * scale * emblemScale;
  const ballR = 144 * scale * emblemScale;
  const cornerRadius = rounded && !maskable ? 108 * scale : 0;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const px = x + 0.5;
      const py = y + 0.5;
      const idx = (y * size + x) * 4;

      // Background rounded rect or full-bleed square
      let bgAlpha = 255;
      if (cornerRadius > 0) {
        const dist = roundedRectSignedDist(px, py, size, cornerRadius);
        bgAlpha = Math.max(0, Math.min(255, Math.round((0.5 - dist) * 255)));
      }
      if (bgAlpha > 0) {
        const gx = (px / size - 0.35);
        const gy = (py / size - 0.3);
        const gradT = Math.min(1, Math.hypot(gx, gy) / 0.85);
        const bgR = Math.round(0 * (1 - gradT) + 0 * gradT);
        const bgG = Math.round(125 * (1 - gradT) + 82 * gradT);
        const bgB = Math.round(92 * (1 - gradT) + 60 * gradT);
        blendPixel(rgba, idx, bgR, bgG, bgB, bgAlpha);
      } else {
        continue;
      }

      const dx = px - center;
      const dy = py - center;
      const r = Math.hypot(dx, dy);

      // Gold outer accent ring
      const ringDist = Math.abs(r - goldRingR) - goldStroke / 2;
      if (ringDist < 1) {
        const alpha = Math.max(0, Math.min(1, 0.5 - ringDist)) * 0.88;
        blendPixel(rgba, idx, 245, 158, 11, Math.round(alpha * 255));
      }

      // Crimson red disc (#F42A41 gradient)
      const ballDist = r - ballR;
      if (ballDist < 1) {
        const alpha = Math.max(0, Math.min(1, 0.5 - ballDist));
        const bx = (px - (center - ballR * 0.3)) / (ballR * 1.6);
        const by = (py - (center - ballR * 0.35)) / (ballR * 1.6);
        const bt = Math.min(1, Math.max(0, Math.hypot(bx, by)));
        const br = Math.round(255 * (1 - bt) + 217 * bt);
        const bg = Math.round(66 * (1 - bt) + 27 * bt);
        const bb = Math.round(88 * (1 - bt) + 50 * bt);
        blendPixel(rgba, idx, br, bg, bb, Math.round(alpha * 255));

        // Dual diagonal stitched cricket seam inside the crimson ball
        if (r < ballR * 0.92) {
          // Rotate coordinates by 45 degrees so seam runs top-left to bottom-right
          const u = (dx + dy) / Math.SQRT2;
          const v = (dy - dx) / Math.SQRT2;
          const uLimit = ballR * 0.82;
          if (Math.abs(u) <= uLimit) {
            const curveOffset = Math.sin((u / uLimit) * Math.PI * 0.5) * (10 * scale * emblemScale);
            const seam1Dist = Math.abs(v - (-14 * scale * emblemScale + curveOffset)) - 4.5 * scale * emblemScale;
            const seam2Dist = Math.abs(v - (14 * scale * emblemScale + curveOffset)) - 4.5 * scale * emblemScale;
            const dashPeriod = 26 * scale * emblemScale;
            const dashPos = ((u + uLimit) % dashPeriod) / dashPeriod;
            const isDash = dashPos < 0.56;

            if (isDash && seam1Dist < 1) {
              const sAlpha = Math.max(0, Math.min(1, 0.5 - seam1Dist)) * 0.94;
              blendPixel(rgba, idx, 255, 255, 255, Math.round(sAlpha * 255));
            }
            if (isDash && seam2Dist < 1) {
              const sAlpha = Math.max(0, Math.min(1, 0.5 - seam2Dist)) * 0.9;
              blendPixel(rgba, idx, 253, 230, 138, Math.round(sAlpha * 255));
            }
          }
        }
      }
    }
  }

  return encodePng(size, size, rgba);
}

const targets = [
  { file: 'pwa-192x192.png', size: 192, maskable: false, rounded: true },
  { file: 'pwa-512x512.png', size: 512, maskable: false, rounded: true },
  { file: 'pwa-maskable-512x512.png', size: 512, maskable: true, rounded: false },
  { file: 'apple-touch-icon.png', size: 180, maskable: true, rounded: false },
];

for (const t of targets) {
  const png = renderIcon(t.size, { maskable: t.maskable, rounded: t.rounded });
  fs.writeFileSync(path.join(PUBLIC_DIR, t.file), png);
  console.log(`Generated ${t.file} (${t.size}x${t.size}, ${png.length} bytes)`);
}
