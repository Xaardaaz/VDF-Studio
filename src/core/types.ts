export type Language = 'pl' | 'en' | 'de' | 'ru';

export type GothicVersion = 'G1' | 'G2';

export type TextEncoding = 'windows-1250' | 'windows-1252' | 'windows-1251' | 'utf-8';

export type ViewerMode = 'preview' | 'text' | 'hex';

export type FileCategory = 'all' | 'texture' | 'script' | 'other';

export interface ArchiveHeader {
  comment: string;
  version: GothicVersion;
  signatureRaw: string;
  timestamp: number; // DOS packed uint32
  formatVersion: number; // usually 0x50 (80)
  catalogOffset: number;
  entryCount: number;
  fileCount: number;
  dataSize: number;
}

export interface VfsNode {
  id: string;
  name: string;
  type: 'dir' | 'file';
  attributes: number;
  originalOffset?: number;
  data?: Uint8Array;
  children?: VfsNode[];
  isModified?: boolean;
}

export interface VfsArchive {
  fileName: string;
  header: ArchiveHeader;
  root: VfsNode;
  isDirty: boolean;
}

export type ZtexFormatId =
  | 0
  | 1
  | 2
  | 3
  | 4
  | 5
  | 6
  | 7
  | 8
  | 9
  | 10
  | 11
  | 12
  | 13
  | 14;

export interface ZtexMipmapSlice {
  level: number; // 0 = largest (full res), mipmapCount-1 = smallest
  width: number;
  height: number;
  offset: number; // byte offset inside file
  byteLength: number;
}

export interface ZtexHeader {
  version: number;
  format: ZtexFormatId;
  formatName: string;
  width: number;
  height: number;
  mipmapCount: number;
  refWidth: number;
  refHeight: number;
  averageColor: { r: number; g: number; b: number; a: number };
  palette?: Uint8Array; // 256 * 4 bytes (BGRA) for P8
  mipmaps: ZtexMipmapSlice[];
}

export interface ToastMessage {
  id: string;
  kind: 'success' | 'info' | 'warning' | 'error';
  text: string;
}

export function generateId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

export function formatBytes(bytes: number): string {
  if (bytes < 0 || !Number.isFinite(bytes)) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB'];
  let val = bytes / 1024;
  let u = 0;
  while (val >= 1024 && u < units.length - 1) {
    val /= 1024;
    u++;
  }
  return `${val < 10 ? val.toFixed(2) : val.toFixed(1)} ${units[u]}`;
}

export function getExtension(name: string): string {
  const idx = name.lastIndexOf('.');
  if (idx === -1) return '';
  return name.slice(idx).toUpperCase();
}

export function isZtexFile(name: string): boolean {
  const upper = name.toUpperCase();
  return upper.endsWith('-C.TEX') || upper.endsWith('.TEX');
}

export function isTgaFile(name: string): boolean {
  return name.toUpperCase().endsWith('.TGA');
}

export function isRasterImageFile(name: string): boolean {
  const upper = name.toUpperCase();
  return upper.endsWith('.PNG') || upper.endsWith('.JPG') || upper.endsWith('.JPEG') || upper.endsWith('.WEBP');
}

export function isTextureFile(name: string): boolean {
  return isZtexFile(name) || isTgaFile(name) || isRasterImageFile(name);
}

export function isTextScriptFile(name: string): boolean {
  const ext = getExtension(name);
  return ['.D', '.SRC', '.INI', '.TXT', '.CFG', '.LOG', '.ASC', '.XML', '.JSON', '.MD'].includes(ext);
}

export function getFileCategory(name: string): Exclude<FileCategory, 'all'> {
  if (isTextureFile(name)) return 'texture';
  if (isTextScriptFile(name)) return 'script';
  return 'other';
}

export function getDefaultViewerMode(name: string, data?: Uint8Array): ViewerMode {
  if (isTextureFile(name)) return 'preview';
  if (isTextScriptFile(name)) return 'text';
  if (data && data.length >= 4 && data[0] === 0x5a && data[1] === 0x54 && data[2] === 0x45 && data[3] === 0x58) {
    return 'preview';
  }
  return 'hex';
}
