import type { ZtexFormatId, ZtexHeader, ZtexMipmapSlice } from './types';

export const ZTEX_MAGIC = 'ZTEX';
export const ZTEX_HEADER_SIZE = 36;
export const ZTEX_PALETTE_SIZE = 256 * 4;

export const ZTEX_FORMAT_NAMES: Record<ZtexFormatId, string> = {
  0: 'B8G8R8A8',
  1: 'R8G8B8A8',
  2: 'A8B8G8R8',
  3: 'A8R8G8B8',
  4: 'B8G8R8',
  5: 'R8G8B8',
  6: 'A4R4G4B4',
  7: 'A1R5G5B5',
  8: 'R5G6B5',
  9: 'P8',
  10: 'DXT1',
  11: 'DXT2',
  12: 'DXT3',
  13: 'DXT4',
  14: 'DXT5',
};

export const ZTEX_ENCODABLE_FORMATS: Array<{ id: ZtexFormatId; label: string; note: string }> = [
  { id: 10, label: 'DXT1 (BC1)', note: '4 bpp · Opaque / 1-bit alpha' },
  { id: 12, label: 'DXT3 (BC2)', note: '8 bpp · Explicit sharp alpha' },
  { id: 14, label: 'DXT5 (BC3)', note: '8 bpp · Smooth interpolated alpha' },
  { id: 0, label: 'B8G8R8A8', note: '32 bpp · Lossless RGBA (UI / zSurface32)' },
  { id: 3, label: 'A8R8G8B8', note: '32 bpp · Lossless ARGB' },
  { id: 4, label: 'B8G8R8', note: '24 bpp · Lossless RGB' },
];

export function isZtexBuffer(bytes: Uint8Array): boolean {
  return (
    bytes.byteLength >= ZTEX_HEADER_SIZE &&
    bytes[0] === 0x5a && // Z
    bytes[1] === 0x54 && // T
    bytes[2] === 0x45 && // E
    bytes[3] === 0x58 // X
  );
}

export function getMipmapByteLength(format: ZtexFormatId, width: number, height: number): number {
  const w = Math.max(1, width);
  const h = Math.max(1, height);
  switch (format) {
    case 0:
    case 1:
    case 2:
    case 3:
      return w * h * 4;
    case 4:
    case 5:
      return w * h * 3;
    case 6:
    case 7:
    case 8:
      return w * h * 2;
    case 9:
      return w * h;
    case 10: {
      const bx = Math.max(1, Math.ceil(w / 4));
      const by = Math.max(1, Math.ceil(h / 4));
      return bx * by * 8;
    }
    case 11:
    case 12:
    case 13:
    case 14: {
      const bx = Math.max(1, Math.ceil(w / 4));
      const by = Math.max(1, Math.ceil(h / 4));
      return bx * by * 16;
    }
  }
}

export function parseZtexHeader(bytes: Uint8Array): ZtexHeader {
  if (!isZtexBuffer(bytes)) {
    throw new Error('Not a valid ZenGin ZTEX texture file.');
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const version = view.getUint32(4, true);
  const rawFormat = view.getUint32(8, true);
  if (rawFormat > 14) {
    throw new Error(`Unsupported ZTEX pixel format ID: ${rawFormat}`);
  }
  const format = rawFormat as ZtexFormatId;
  const width = view.getUint32(12, true);
  const height = view.getUint32(16, true);
  const mipmapCount = Math.max(1, view.getUint32(20, true));
  const refWidth = view.getUint32(24, true);
  const refHeight = view.getUint32(28, true);

  // Average color is stored as packed BGRA uint32 (byte order B, G, R, A)
  const avgB = bytes[32];
  const avgG = bytes[33];
  const avgR = bytes[34];
  const avgA = bytes[35];

  let offset = ZTEX_HEADER_SIZE;
  let palette: Uint8Array | undefined;
  if (format === 9) {
    if (offset + ZTEX_PALETTE_SIZE > bytes.byteLength) {
      throw new Error('ZTEX P8 palette data is truncated.');
    }
    palette = bytes.slice(offset, offset + ZTEX_PALETTE_SIZE);
    offset += ZTEX_PALETTE_SIZE;
  }

  // ZTEX stores mipmaps sequentially from smallest (mipmapCount - 1) to largest (0)
  const mipmapsBottomUp: ZtexMipmapSlice[] = [];
  for (let level = mipmapCount - 1; level >= 0; level--) {
    const mw = Math.max(1, width >> level);
    const mh = Math.max(1, height >> level);
    const size = getMipmapByteLength(format, mw, mh);
    mipmapsBottomUp.push({
      level,
      width: mw,
      height: mh,
      offset,
      byteLength: size,
    });
    offset += size;
  }

  // Reverse so index 0 is level 0 (full resolution)
  const mipmaps = mipmapsBottomUp.reverse();

  return {
    version,
    format,
    formatName: ZTEX_FORMAT_NAMES[format],
    width,
    height,
    mipmapCount,
    refWidth,
    refHeight,
    averageColor: { r: avgR, g: avgG, b: avgB, a: avgA },
    palette,
    mipmaps,
  };
}

function rgb565ToRgb888(c: number): [number, number, number] {
  const r = (c >> 11) & 0x1f;
  const g = (c >> 5) & 0x3f;
  const b = c & 0x1f;
  return [(r << 3) | (r >> 2), (g << 2) | (g >> 4), (b << 3) | (b >> 2)];
}

function decodeDxtColorBlock(
  src: Uint8Array,
  srcOffset: number,
  outRgba: Uint8ClampedArray,
  width: number,
  height: number,
  bx: number,
  by: number,
  isDxt1: boolean,
): void {
  const c0 = src[srcOffset] | (src[srcOffset + 1] << 8);
  const c1 = src[srcOffset + 2] | (src[srcOffset + 3] << 8);
  const [r0, g0, b0] = rgb565ToRgb888(c0);
  const [r1, g1, b1] = rgb565ToRgb888(c1);

  const colors: Array<[number, number, number, number]> = [
    [r0, g0, b0, 255],
    [r1, g1, b1, 255],
    [0, 0, 0, 255],
    [0, 0, 0, 255],
  ];

  if (!isDxt1 || c0 > c1) {
    colors[2] = [Math.round((2 * r0 + r1) / 3), Math.round((2 * g0 + g1) / 3), Math.round((2 * b0 + b1) / 3), 255];
    colors[3] = [Math.round((r0 + 2 * r1) / 3), Math.round((g0 + 2 * g1) / 3), Math.round((b0 + 2 * b1) / 3), 255];
  } else {
    colors[2] = [Math.round((r0 + r1) / 2), Math.round((g0 + g1) / 2), Math.round((b0 + b1) / 2), 255];
    colors[3] = [0, 0, 0, 0];
  }

  const indices =
    (src[srcOffset + 4] |
      (src[srcOffset + 5] << 8) |
      (src[srcOffset + 6] << 16) |
      (src[srcOffset + 7] << 24)) >>>
    0;

  for (let py = 0; py < 4; py++) {
    const y = by * 4 + py;
    if (y >= height) continue;
    for (let px = 0; px < 4; px++) {
      const x = bx * 4 + px;
      if (x >= width) continue;
      const bitIndex = (py * 4 + px) * 2;
      const code = (indices >>> bitIndex) & 0x03;
      const [r, g, b, a] = colors[code];
      const dst = (y * width + x) * 4;
      outRgba[dst] = r;
      outRgba[dst + 1] = g;
      outRgba[dst + 2] = b;
      if (isDxt1) {
        outRgba[dst + 3] = a;
      }
    }
  }
}

export function decodeZtexMipmap(
  bytes: Uint8Array,
  header: ZtexHeader,
  level = 0,
): { width: number; height: number; rgba: Uint8ClampedArray } {
  const slice = header.mipmaps[Math.min(Math.max(0, level), header.mipmaps.length - 1)];
  const { width, height, offset, byteLength } = slice;
  const rgba = new Uint8ClampedArray(width * height * 4);
  const availEnd = Math.min(bytes.byteLength, offset + byteLength);
  const src = bytes.subarray(offset, availEnd);

  switch (header.format) {
    case 0: {
      // B8G8R8A8
      const count = Math.min(width * height, Math.floor(src.length / 4));
      for (let i = 0; i < count; i++) {
        const p = i * 4;
        rgba[p] = src[p + 2];
        rgba[p + 1] = src[p + 1];
        rgba[p + 2] = src[p];
        rgba[p + 3] = src[p + 3];
      }
      break;
    }
    case 1: {
      // R8G8B8A8
      const count = Math.min(width * height, Math.floor(src.length / 4));
      rgba.set(src.subarray(0, count * 4));
      break;
    }
    case 2: {
      // A8B8G8R8
      const count = Math.min(width * height, Math.floor(src.length / 4));
      for (let i = 0; i < count; i++) {
        const p = i * 4;
        rgba[p] = src[p + 3];
        rgba[p + 1] = src[p + 2];
        rgba[p + 2] = src[p + 1];
        rgba[p + 3] = src[p];
      }
      break;
    }
    case 3: {
      // A8R8G8B8
      const count = Math.min(width * height, Math.floor(src.length / 4));
      for (let i = 0; i < count; i++) {
        const p = i * 4;
        rgba[p] = src[p + 1];
        rgba[p + 1] = src[p + 2];
        rgba[p + 2] = src[p + 3];
        rgba[p + 3] = src[p];
      }
      break;
    }
    case 4: {
      // B8G8R8
      const count = Math.min(width * height, Math.floor(src.length / 3));
      for (let i = 0; i < count; i++) {
        const s = i * 3;
        const d = i * 4;
        rgba[d] = src[s + 2];
        rgba[d + 1] = src[s + 1];
        rgba[d + 2] = src[s];
        rgba[d + 3] = 255;
      }
      break;
    }
    case 5: {
      // R8G8B8
      const count = Math.min(width * height, Math.floor(src.length / 3));
      for (let i = 0; i < count; i++) {
        const s = i * 3;
        const d = i * 4;
        rgba[d] = src[s];
        rgba[d + 1] = src[s + 1];
        rgba[d + 2] = src[s + 2];
        rgba[d + 3] = 255;
      }
      break;
    }
    case 6: {
      // A4R4G4B4
      const count = Math.min(width * height, Math.floor(src.length / 2));
      for (let i = 0; i < count; i++) {
        const val = src[i * 2] | (src[i * 2 + 1] << 8);
        const a = (val >> 12) & 0x0f;
        const r = (val >> 8) & 0x0f;
        const g = (val >> 4) & 0x0f;
        const b = val & 0x0f;
        const d = i * 4;
        rgba[d] = (r << 4) | r;
        rgba[d + 1] = (g << 4) | g;
        rgba[d + 2] = (b << 4) | b;
        rgba[d + 3] = (a << 4) | a;
      }
      break;
    }
    case 7: {
      // A1R5G5B5
      const count = Math.min(width * height, Math.floor(src.length / 2));
      for (let i = 0; i < count; i++) {
        const val = src[i * 2] | (src[i * 2 + 1] << 8);
        const a = (val >> 15) & 0x01 ? 255 : 0;
        const r = (val >> 10) & 0x1f;
        const g = (val >> 5) & 0x1f;
        const b = val & 0x1f;
        const d = i * 4;
        rgba[d] = (r << 3) | (r >> 2);
        rgba[d + 1] = (g << 3) | (g >> 2);
        rgba[d + 2] = (b << 3) | (b >> 2);
        rgba[d + 3] = a;
      }
      break;
    }
    case 8: {
      // R5G6B5
      const count = Math.min(width * height, Math.floor(src.length / 2));
      for (let i = 0; i < count; i++) {
        const val = src[i * 2] | (src[i * 2 + 1] << 8);
        const [r, g, b] = rgb565ToRgb888(val);
        const d = i * 4;
        rgba[d] = r;
        rgba[d + 1] = g;
        rgba[d + 2] = b;
        rgba[d + 3] = 255;
      }
      break;
    }
    case 9: {
      // P8 indexed with 256 * 4 BGRA palette
      const pal = header.palette;
      if (pal) {
        const count = Math.min(width * height, src.length);
        for (let i = 0; i < count; i++) {
          const idx = src[i] * 4;
          const d = i * 4;
          rgba[d] = pal[idx + 2];
          rgba[d + 1] = pal[idx + 1];
          rgba[d + 2] = pal[idx];
          rgba[d + 3] = 255;
        }
      }
      break;
    }
    case 10: {
      // DXT1
      const blocksX = Math.max(1, Math.ceil(width / 4));
      const blocksY = Math.max(1, Math.ceil(height / 4));
      let ptr = 0;
      for (let by = 0; by < blocksY; by++) {
        for (let bx = 0; bx < blocksX; bx++) {
          if (ptr + 8 > src.length) break;
          decodeDxtColorBlock(src, ptr, rgba, width, height, bx, by, true);
          ptr += 8;
        }
      }
      break;
    }
    case 11:
    case 12: {
      // DXT2 / DXT3 (explicit 4-bit alpha)
      const isPremul = header.format === 11;
      const blocksX = Math.max(1, Math.ceil(width / 4));
      const blocksY = Math.max(1, Math.ceil(height / 4));
      let ptr = 0;
      for (let by = 0; by < blocksY; by++) {
        for (let bx = 0; bx < blocksX; bx++) {
          if (ptr + 16 > src.length) break;
          decodeDxtColorBlock(src, ptr + 8, rgba, width, height, bx, by, false);
          for (let py = 0; py < 4; py++) {
            const y = by * 4 + py;
            const row = src[ptr + py * 2] | (src[ptr + py * 2 + 1] << 8);
            if (y >= height) continue;
            for (let px = 0; px < 4; px++) {
              const x = bx * 4 + px;
              if (x >= width) continue;
              const a4 = (row >> (px * 4)) & 0x0f;
              const alpha = (a4 << 4) | a4;
              const d = (y * width + x) * 4;
              if (isPremul && alpha > 0) {
                const factor = 255 / alpha;
                rgba[d] = Math.min(255, Math.round(rgba[d] * factor));
                rgba[d + 1] = Math.min(255, Math.round(rgba[d + 1] * factor));
                rgba[d + 2] = Math.min(255, Math.round(rgba[d + 2] * factor));
              }
              rgba[d + 3] = alpha;
            }
          }
          ptr += 16;
        }
      }
      break;
    }
    case 13:
    case 14: {
      // DXT4 / DXT5 (interpolated 8-bit alpha)
      const isPremul = header.format === 13;
      const blocksX = Math.max(1, Math.ceil(width / 4));
      const blocksY = Math.max(1, Math.ceil(height / 4));
      let ptr = 0;
      const alphas = new Uint8Array(8);
      for (let by = 0; by < blocksY; by++) {
        for (let bx = 0; bx < blocksX; bx++) {
          if (ptr + 16 > src.length) break;
          const a0 = src[ptr];
          const a1 = src[ptr + 1];
          alphas[0] = a0;
          alphas[1] = a1;
          if (a0 > a1) {
            alphas[2] = Math.round((6 * a0 + 1 * a1) / 7);
            alphas[3] = Math.round((5 * a0 + 2 * a1) / 7);
            alphas[4] = Math.round((4 * a0 + 3 * a1) / 7);
            alphas[5] = Math.round((3 * a0 + 4 * a1) / 7);
            alphas[6] = Math.round((2 * a0 + 5 * a1) / 7);
            alphas[7] = Math.round((1 * a0 + 6 * a1) / 7);
          } else {
            alphas[2] = Math.round((4 * a0 + 1 * a1) / 5);
            alphas[3] = Math.round((3 * a0 + 2 * a1) / 5);
            alphas[4] = Math.round((2 * a0 + 3 * a1) / 5);
            alphas[5] = Math.round((1 * a0 + 4 * a1) / 5);
            alphas[6] = 0;
            alphas[7] = 255;
          }
          // 48-bit alpha indices packed little-endian into src[ptr+2 .. ptr+7]
          let lo = src[ptr + 2] | (src[ptr + 3] << 8) | (src[ptr + 4] << 16);
          let hi = src[ptr + 5] | (src[ptr + 6] << 8) | (src[ptr + 7] << 16);

          decodeDxtColorBlock(src, ptr + 8, rgba, width, height, bx, by, false);

          for (let i = 0; i < 16; i++) {
            const code = i < 8 ? (lo >>> (i * 3)) & 0x07 : (hi >>> ((i - 8) * 3)) & 0x07;
            const py = i >> 2;
            const px = i & 3;
            const y = by * 4 + py;
            const x = bx * 4 + px;
            if (x < width && y < height) {
              const alpha = alphas[code];
              const d = (y * width + x) * 4;
              if (isPremul && alpha > 0) {
                const factor = 255 / alpha;
                rgba[d] = Math.min(255, Math.round(rgba[d] * factor));
                rgba[d + 1] = Math.min(255, Math.round(rgba[d + 1] * factor));
                rgba[d + 2] = Math.min(255, Math.round(rgba[d + 2] * factor));
              }
              rgba[d + 3] = alpha;
            }
          }
          ptr += 16;
        }
      }
      break;
    }
  }

  return { width, height, rgba };
}

/* ============================================================================
 * ENCODER: RGBA -> ZTEX (-C.TEX) with automatic mipmaps and DXT1/3/5 support
 * ============================================================================ */

function rgb888ToRgb565(r: number, g: number, b: number): number {
  const r5 = (r >> 3) & 0x1f;
  const g6 = (g >> 2) & 0x3f;
  const b5 = (b >> 3) & 0x1f;
  return (r5 << 11) | (g6 << 5) | b5;
}

function encodeDxtColorBlock(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  bx: number,
  by: number,
  dst: Uint8Array,
  dstOffset: number,
  supportPunchThroughAlpha: boolean,
): void {
  const pixels: Array<[number, number, number, number]> = new Array(16);
  let minR = 255, minG = 255, minB = 255;
  let maxR = 0, maxG = 0, maxB = 0;
  let hasTransparent = false;

  for (let py = 0; py < 4; py++) {
    const y = Math.min(height - 1, by * 4 + py);
    for (let px = 0; px < 4; px++) {
      const x = Math.min(width - 1, bx * 4 + px);
      const s = (y * width + x) * 4;
      const r = rgba[s];
      const g = rgba[s + 1];
      const b = rgba[s + 2];
      const a = rgba[s + 3];
      pixels[py * 4 + px] = [r, g, b, a];
      if (supportPunchThroughAlpha && a < 128) {
        hasTransparent = true;
      } else {
        if (r < minR) minR = r;
        if (g < minG) minG = g;
        if (b < minB) minB = b;
        if (r > maxR) maxR = r;
        if (g > maxG) maxG = g;
        if (b > maxB) maxB = b;
      }
    }
  }

  if (maxR < minR) {
    minR = maxR = minG = maxG = minB = maxB = 0;
  }

  let c0 = rgb888ToRgb565(maxR, maxG, maxB);
  let c1 = rgb888ToRgb565(minR, minG, minB);

  if (hasTransparent) {
    if (c0 > c1) {
      const tmp = c0;
      c0 = c1;
      c1 = tmp;
    }
  } else if (c0 < c1) {
    const tmp = c0;
    c0 = c1;
    c1 = tmp;
  } else if (c0 === c1 && !supportPunchThroughAlpha) {
    // keep equal
  }

  const [r0, g0, b0] = rgb565ToRgb888(c0);
  const [r1, g1, b1] = rgb565ToRgb888(c1);

  const palette: Array<[number, number, number]> = hasTransparent
    ? [
        [r0, g0, b0],
        [r1, g1, b1],
        [(r0 + r1) >> 1, (g0 + g1) >> 1, (b0 + b1) >> 1],
      ]
    : [
        [r0, g0, b0],
        [r1, g1, b1],
        [Math.round((2 * r0 + r1) / 3), Math.round((2 * g0 + g1) / 3), Math.round((2 * b0 + b1) / 3)],
        [Math.round((r0 + 2 * r1) / 3), Math.round((g0 + 2 * g1) / 3), Math.round((b0 + 2 * b1) / 3)],
      ];

  let indices = 0;
  for (let i = 0; i < 16; i++) {
    const [r, g, b, a] = pixels[i];
    let bestCode = 0;
    if (hasTransparent && a < 128) {
      bestCode = 3;
    } else {
      let bestDist = Infinity;
      for (let k = 0; k < palette.length; k++) {
        const dr = r - palette[k][0];
        const dg = g - palette[k][1];
        const db = b - palette[k][2];
        const dist = dr * dr + dg * dg + db * db;
        if (dist < bestDist) {
          bestDist = dist;
          bestCode = k;
        }
      }
    }
    indices |= (bestCode & 0x03) << (i * 2);
  }

  dst[dstOffset] = c0 & 0xff;
  dst[dstOffset + 1] = (c0 >> 8) & 0xff;
  dst[dstOffset + 2] = c1 & 0xff;
  dst[dstOffset + 3] = (c1 >> 8) & 0xff;
  dst[dstOffset + 4] = indices & 0xff;
  dst[dstOffset + 5] = (indices >>> 8) & 0xff;
  dst[dstOffset + 6] = (indices >>> 16) & 0xff;
  dst[dstOffset + 7] = (indices >>> 24) & 0xff;
}

function encodeMipmapLevel(
  format: ZtexFormatId,
  width: number,
  height: number,
  rgba: Uint8ClampedArray,
): Uint8Array {
  const byteLength = getMipmapByteLength(format, width, height);
  const out = new Uint8Array(byteLength);

  switch (format) {
    case 0: {
      // B8G8R8A8
      const count = width * height;
      for (let i = 0; i < count; i++) {
        const p = i * 4;
        out[p] = rgba[p + 2];
        out[p + 1] = rgba[p + 1];
        out[p + 2] = rgba[p];
        out[p + 3] = rgba[p + 3];
      }
      return out;
    }
    case 3: {
      // A8R8G8B8
      const count = width * height;
      for (let i = 0; i < count; i++) {
        const p = i * 4;
        out[p] = rgba[p + 3];
        out[p + 1] = rgba[p];
        out[p + 2] = rgba[p + 1];
        out[p + 3] = rgba[p + 2];
      }
      return out;
    }
    case 4: {
      // B8G8R8
      const count = width * height;
      for (let i = 0; i < count; i++) {
        const s = i * 4;
        const d = i * 3;
        out[d] = rgba[s + 2];
        out[d + 1] = rgba[s + 1];
        out[d + 2] = rgba[s];
      }
      return out;
    }
    case 10: {
      // DXT1
      const bxCount = Math.max(1, Math.ceil(width / 4));
      const byCount = Math.max(1, Math.ceil(height / 4));
      let ptr = 0;
      for (let by = 0; by < byCount; by++) {
        for (let bx = 0; bx < bxCount; bx++) {
          encodeDxtColorBlock(rgba, width, height, bx, by, out, ptr, true);
          ptr += 8;
        }
      }
      return out;
    }
    case 12: {
      // DXT3
      const bxCount = Math.max(1, Math.ceil(width / 4));
      const byCount = Math.max(1, Math.ceil(height / 4));
      let ptr = 0;
      for (let by = 0; by < byCount; by++) {
        for (let bx = 0; bx < bxCount; bx++) {
          for (let py = 0; py < 4; py++) {
            const y = Math.min(height - 1, by * 4 + py);
            let row = 0;
            for (let px = 0; px < 4; px++) {
              const x = Math.min(width - 1, bx * 4 + px);
              const a = rgba[(y * width + x) * 4 + 3];
              const a4 = Math.round(a / 17) & 0x0f;
              row |= a4 << (px * 4);
            }
            out[ptr + py * 2] = row & 0xff;
            out[ptr + py * 2 + 1] = (row >> 8) & 0xff;
          }
          encodeDxtColorBlock(rgba, width, height, bx, by, out, ptr + 8, false);
          ptr += 16;
        }
      }
      return out;
    }
    case 14: {
      // DXT5
      const bxCount = Math.max(1, Math.ceil(width / 4));
      const byCount = Math.max(1, Math.ceil(height / 4));
      let ptr = 0;
      const aLut = new Uint8Array(8);
      for (let by = 0; by < byCount; by++) {
        for (let bx = 0; bx < bxCount; bx++) {
          let aMin = 255;
          let aMax = 0;
          const aVals = new Uint8Array(16);
          for (let py = 0; py < 4; py++) {
            const y = Math.min(height - 1, by * 4 + py);
            for (let px = 0; px < 4; px++) {
              const x = Math.min(width - 1, bx * 4 + px);
              const a = rgba[(y * width + x) * 4 + 3];
              aVals[py * 4 + px] = a;
              if (a < aMin) aMin = a;
              if (a > aMax) aMax = a;
            }
          }
          out[ptr] = aMax;
          out[ptr + 1] = aMin;
          aLut[0] = aMax;
          aLut[1] = aMin;
          if (aMax > aMin) {
            aLut[2] = Math.round((6 * aMax + aMin) / 7);
            aLut[3] = Math.round((5 * aMax + 2 * aMin) / 7);
            aLut[4] = Math.round((4 * aMax + 3 * aMin) / 7);
            aLut[5] = Math.round((3 * aMax + 4 * aMin) / 7);
            aLut[6] = Math.round((2 * aMax + 5 * aMin) / 7);
            aLut[7] = Math.round((aMax + 6 * aMin) / 7);
          } else {
            aLut[2] = aLut[3] = aLut[4] = aLut[5] = aLut[6] = aLut[7] = aMax;
          }

          let lo = 0;
          let hi = 0;
          for (let i = 0; i < 16; i++) {
            const a = aVals[i];
            let bestCode = 0;
            let bestDiff = 256;
            for (let k = 0; k < 8; k++) {
              const diff = Math.abs(a - aLut[k]);
              if (diff < bestDiff) {
                bestDiff = diff;
                bestCode = k;
              }
            }
            if (i < 8) lo |= bestCode << (i * 3);
            else hi |= bestCode << ((i - 8) * 3);
          }
          out[ptr + 2] = lo & 0xff;
          out[ptr + 3] = (lo >>> 8) & 0xff;
          out[ptr + 4] = (lo >>> 16) & 0xff;
          out[ptr + 5] = hi & 0xff;
          out[ptr + 6] = (hi >>> 8) & 0xff;
          out[ptr + 7] = (hi >>> 16) & 0xff;

          encodeDxtColorBlock(rgba, width, height, bx, by, out, ptr + 8, false);
          ptr += 16;
        }
      }
      return out;
    }
    default: {
      // Fallback to B8G8R8A8
      const count = width * height;
      for (let i = 0; i < count; i++) {
        const p = i * 4;
        out[p] = rgba[p + 2];
        out[p + 1] = rgba[p + 1];
        out[p + 2] = rgba[p];
        out[p + 3] = rgba[p + 3];
      }
      return out;
    }
  }
}

function downsampleBox(
  src: Uint8ClampedArray,
  srcW: number,
  srcH: number,
): { width: number; height: number; rgba: Uint8ClampedArray } {
  const dstW = Math.max(1, srcW >> 1);
  const dstH = Math.max(1, srcH >> 1);
  const dst = new Uint8ClampedArray(dstW * dstH * 4);

  for (let y = 0; y < dstH; y++) {
    const sy0 = Math.min(srcH - 1, y * 2);
    const sy1 = Math.min(srcH - 1, sy0 + 1);
    for (let x = 0; x < dstW; x++) {
      const sx0 = Math.min(srcW - 1, x * 2);
      const sx1 = Math.min(srcW - 1, sx0 + 1);
      const i00 = (sy0 * srcW + sx0) * 4;
      const i10 = (sy0 * srcW + sx1) * 4;
      const i01 = (sy1 * srcW + sx0) * 4;
      const i11 = (sy1 * srcW + sx1) * 4;
      const d = (y * dstW + x) * 4;
      dst[d] = (src[i00] + src[i10] + src[i01] + src[i11]) >> 2;
      dst[d + 1] = (src[i00 + 1] + src[i10 + 1] + src[i01 + 1] + src[i11 + 1]) >> 2;
      dst[d + 2] = (src[i00 + 2] + src[i10 + 2] + src[i01 + 2] + src[i11 + 2]) >> 2;
      dst[d + 3] = (src[i00 + 3] + src[i10 + 3] + src[i01 + 3] + src[i11 + 3]) >> 2;
    }
  }

  return { width: dstW, height: dstH, rgba: dst };
}

export function encodeRgbaToZtex(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  format: ZtexFormatId,
  generateMipmaps = true,
  refWidth = width,
  refHeight = height,
): Uint8Array {
  const safeFormat: ZtexFormatId = [0, 3, 4, 10, 12, 14].includes(format) ? format : 10;

  // Build mipmap chain from level 0 (largest) down to 1x1
  const levels: Array<{ width: number; height: number; rgba: Uint8ClampedArray }> = [
    { width, height, rgba },
  ];
  if (generateMipmaps) {
    let cw = width;
    let ch = height;
    let current = rgba;
    // Limit minimum mipmap to 4x4 for compressed formats? No, ZenGin commonly stores down to 1x1 (or 4x4)
    // Storing down to 1x1 matches standard ZenGin -C.TEX files cleanly.
    while (cw > 1 || ch > 1) {
      const next = downsampleBox(current, cw, ch);
      levels.push(next);
      cw = next.width;
      ch = next.height;
      current = next.rgba;
    }
  }

  // Average color from base level
  let sumR = 0, sumG = 0, sumB = 0, sumA = 0;
  const pxCount = width * height;
  for (let i = 0; i < pxCount; i++) {
    const p = i * 4;
    sumR += rgba[p];
    sumG += rgba[p + 1];
    sumB += rgba[p + 2];
    sumA += rgba[p + 3];
  }
  const avgR = Math.round(sumR / Math.max(1, pxCount));
  const avgG = Math.round(sumG / Math.max(1, pxCount));
  const avgB = Math.round(sumB / Math.max(1, pxCount));
  const avgA = Math.round(sumA / Math.max(1, pxCount));

  // Encode smallest to largest for ZTEX file order
  const encodedChunks: Uint8Array[] = [];
  let totalPayload = 0;
  for (let i = levels.length - 1; i >= 0; i--) {
    const lvl = levels[i];
    const encoded = encodeMipmapLevel(safeFormat, lvl.width, lvl.height, lvl.rgba);
    encodedChunks.push(encoded);
    totalPayload += encoded.byteLength;
  }

  const out = new Uint8Array(ZTEX_HEADER_SIZE + totalPayload);
  const view = new DataView(out.buffer);
  out[0] = 0x5a; // Z
  out[1] = 0x54; // T
  out[2] = 0x45; // E
  out[3] = 0x58; // X
  view.setUint32(4, 0, true); // version
  view.setUint32(8, safeFormat, true);
  view.setUint32(12, width, true);
  view.setUint32(16, height, true);
  view.setUint32(20, levels.length, true);
  view.setUint32(24, refWidth, true);
  view.setUint32(28, refHeight, true);
  out[32] = avgB;
  out[33] = avgG;
  out[34] = avgR;
  out[35] = avgA;

  let offset = ZTEX_HEADER_SIZE;
  for (const chunk of encodedChunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return out;
}
