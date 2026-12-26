/**
 * Minimal client-side TGA image decoder supporting uncompressed & RLE-compressed
 * truecolor (24/32 bpp) and grayscale (8 bpp) images, plus bottom/top origin.
 */
export function decodeTgaBuffer(bytes: Uint8Array): { width: number; height: number; rgba: Uint8ClampedArray } {
  if (bytes.byteLength < 18) {
    throw new Error('TGA file is smaller than the 18-byte header.');
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const idLength = bytes[0];
  const colorMapType = bytes[1];
  const imageType = bytes[2];
  const colorMapLength = view.getUint16(5, true);
  const colorMapDepth = bytes[7];
  const width = view.getUint16(12, true);
  const height = view.getUint16(14, true);
  const pixelDepth = bytes[16];
  const descriptor = bytes[17];

  if (width === 0 || height === 0) {
    throw new Error('Invalid TGA dimensions.');
  }
  if (colorMapType !== 0) {
    throw new Error('Color-mapped TGA files are not supported.');
  }

  const topToBottom = (descriptor & 0x20) !== 0;
  const bytesPerPixel = Math.ceil(pixelDepth / 8);
  const colorMapBytes = colorMapType ? colorMapLength * Math.ceil(colorMapDepth / 8) : 0;
  let offset = 18 + idLength + colorMapBytes;

  const totalPixels = width * height;
  const rgba = new Uint8ClampedArray(totalPixels * 4);

  const readPixel = (outIdx: number, src: Uint8Array, p: number) => {
    const d = outIdx * 4;
    if (pixelDepth === 32) {
      rgba[d] = src[p + 2];
      rgba[d + 1] = src[p + 1];
      rgba[d + 2] = src[p];
      rgba[d + 3] = src[p + 3];
    } else if (pixelDepth === 24) {
      rgba[d] = src[p + 2];
      rgba[d + 1] = src[p + 1];
      rgba[d + 2] = src[p];
      rgba[d + 3] = 255;
    } else if (pixelDepth === 16) {
      const val = src[p] | (src[p + 1] << 8);
      const r = (val >> 10) & 0x1f;
      const g = (val >> 5) & 0x1f;
      const b = val & 0x1f;
      const a = (val >> 15) & 0x01 ? 255 : 255;
      rgba[d] = (r << 3) | (r >> 2);
      rgba[d + 1] = (g << 3) | (g >> 2);
      rgba[d + 2] = (b << 3) | (b >> 2);
      rgba[d + 3] = a;
    } else if (pixelDepth === 8) {
      const v = src[p];
      rgba[d] = v;
      rgba[d + 1] = v;
      rgba[d + 2] = v;
      rgba[d + 3] = 255;
    }
  };

  const setPixelCoords = (x: number, y: number, r: number, g: number, b: number, a: number) => {
    const dy = topToBottom ? y : height - 1 - y;
    const d = (dy * width + x) * 4;
    rgba[d] = r;
    rgba[d + 1] = g;
    rgba[d + 2] = b;
    rgba[d + 3] = a;
  };

  if (imageType === 2 || imageType === 3) {
    // Uncompressed truecolor or grayscale
    for (let y = 0; y < height; y++) {
      const dy = topToBottom ? y : height - 1 - y;
      for (let x = 0; x < width; x++) {
        if (offset + bytesPerPixel > bytes.byteLength) break;
        readPixel(dy * width + x, bytes, offset);
        offset += bytesPerPixel;
      }
    }
  } else if (imageType === 10 || imageType === 11) {
    // RLE compressed truecolor or grayscale
    let i = 0;
    while (i < totalPixels && offset < bytes.byteLength) {
      const packet = bytes[offset++];
      const count = (packet & 0x7f) + 1;
      if (packet & 0x80) {
        // Run-length packet
        if (offset + bytesPerPixel > bytes.byteLength) break;
        const tmpIdx = i;
        const dTmp = tmpIdx * 4;
        const p = offset;
        let r = 0, g = 0, b = 0, a = 255;
        if (pixelDepth === 32) {
          r = bytes[p + 2]; g = bytes[p + 1]; b = bytes[p]; a = bytes[p + 3];
        } else if (pixelDepth === 24) {
          r = bytes[p + 2]; g = bytes[p + 1]; b = bytes[p]; a = 255;
        } else if (pixelDepth === 8) {
          r = g = b = bytes[p]; a = 255;
        } else {
          readPixel(tmpIdx, bytes, p);
          r = rgba[dTmp]; g = rgba[dTmp + 1]; b = rgba[dTmp + 2]; a = rgba[dTmp + 3];
        }
        offset += bytesPerPixel;
        for (let k = 0; k < count && i < totalPixels; k++, i++) {
          setPixelCoords(i % width, Math.floor(i / width), r, g, b, a);
        }
      } else {
        // Raw packet
        for (let k = 0; k < count && i < totalPixels; k++, i++) {
          if (offset + bytesPerPixel > bytes.byteLength) break;
          const x = i % width;
          const y = Math.floor(i / width);
          const dy = topToBottom ? y : height - 1 - y;
          readPixel(dy * width + x, bytes, offset);
          offset += bytesPerPixel;
        }
      }
    }
  } else {
    throw new Error(`Unsupported TGA image type: ${imageType}`);
  }

  return { width, height, rgba };
}
