import JSZip from 'jszip';
import { decodeTgaBuffer } from './tga';
import { isTgaFile, isZtexFile, type VfsNode } from './types';
import { collectFilesWithPaths } from './vdf';
import { decodeZtexMipmap, isZtexBuffer, parseZtexHeader } from './ztex';

export async function rgbaToPngBlob(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');
  const imgData = new ImageData(new Uint8ClampedArray(rgba), width, height);
  ctx.putImageData(imgData, 0, 0);
  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to encode PNG blob.'));
    }, 'image/png');
  });
}

export async function decodeImageFileToRgba(
  file: File,
): Promise<{ width: number; height: number; rgba: Uint8ClampedArray }> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.tga')) {
    const buf = new Uint8Array(await file.arrayBuffer());
    return decodeTgaBuffer(buf);
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image file.'));
      el.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable.');
    ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
    return {
      width: canvas.width,
      height: canvas.height,
      rgba: data.data,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function triggerDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function getPngFileNameFromTexture(name: string): string {
  const upper = name.toUpperCase();
  if (upper.endsWith('-C.TEX')) {
    return `${name.slice(0, -6)}.png`;
  }
  const dot = name.lastIndexOf('.');
  return dot !== -1 ? `${name.slice(0, dot)}.png` : `${name}.png`;
}

export async function exportNodeAsZip(node: VfsNode, zipFileName: string): Promise<number> {
  const zip = new JSZip();
  const files = collectFilesWithPaths(node);
  for (const item of files) {
    if (item.node.data) {
      zip.file(item.path, item.node.data);
    }
  }
  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  triggerDownload(blob, zipFileName);
  return files.length;
}

export async function exportAllTexturesAsPngZip(root: VfsNode, zipFileName: string): Promise<number> {
  const zip = new JSZip();
  const files = collectFilesWithPaths(root);
  let exported = 0;

  for (const item of files) {
    const data = item.node.data;
    if (!data) continue;
    try {
      if ((isZtexFile(item.node.name) && isZtexBuffer(data)) || isZtexBuffer(data)) {
        const hdr = parseZtexHeader(data);
        const decoded = decodeZtexMipmap(data, hdr, 0);
        const pngBlob = await rgbaToPngBlob(decoded.rgba, decoded.width, decoded.height);
        const outPath = getPngFileNameFromTexture(item.path);
        zip.file(outPath, pngBlob);
        exported++;
      } else if (isTgaFile(item.node.name)) {
        const decoded = decodeTgaBuffer(data);
        const pngBlob = await rgbaToPngBlob(decoded.rgba, decoded.width, decoded.height);
        const outPath = getPngFileNameFromTexture(item.path);
        zip.file(outPath, pngBlob);
        exported++;
      }
    } catch {
      // Skip unreadable/corrupt textures during batch export
    }
  }

  if (exported > 0) {
    const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
    triggerDownload(blob, zipFileName);
  }
  return exported;
}
