import { dateToDosTimestamp } from './dosTime';
import {
  type ArchiveHeader,
  type GothicVersion,
  type VfsArchive,
  type VfsNode,
  generateId,
} from './types';

export const VDF_SIGNATURE_G1 = 'PSVDSC_V2.00\r\n\r\n';
export const VDF_SIGNATURE_G2 = 'PSVDSC_V2.00\n\r\n\r';
export const VDF_HEADER_SIZE = 296;
export const VDF_ENTRY_SIZE = 80;
export const VDF_ENTRY_DIR = 0x80000000;
export const VDF_ENTRY_LAST = 0x40000000;
export const VDF_ATTR_ARCHIVE = 0x20;
export const VDF_ATTR_DIR = 0x10;
export const VDF_VERSION_DEFAULT = 0x50;

const asciiDecoder = new TextDecoder('ascii');
const win1250Decoder = new TextDecoder('windows-1250');

function readFixedAscii(bytes: Uint8Array, start: number, length: number, stripCtrlZ = false): string {
  let end = start + length;
  for (let i = start; i < end; i++) {
    const b = bytes[i];
    if (b === 0 || (stripCtrlZ && b === 0x1a)) {
      end = i;
      break;
    }
  }
  while (end > start && bytes[end - 1] === 0x20) {
    end--;
  }
  const slice = bytes.subarray(start, end);
  return stripCtrlZ ? win1250Decoder.decode(slice) : asciiDecoder.decode(slice);
}

function writeFixedComment(target: Uint8Array, offset: number, length: number, text: string): void {
  target.fill(0x1a, offset, offset + length);
  const maxLen = Math.min(text.length, length);
  for (let i = 0; i < maxLen; i++) {
    const code = text.charCodeAt(i);
    target[offset + i] = code < 0x80 ? code : 0x3f;
  }
}

function writeFixedName(target: Uint8Array, offset: number, length: number, name: string): void {
  target.fill(0x20, offset, offset + length);
  const upper = name.toUpperCase();
  const maxLen = Math.min(upper.length, length);
  for (let i = 0; i < maxLen; i++) {
    const code = upper.charCodeAt(i);
    target[offset + i] = code < 0x80 ? code : 0x5f;
  }
}

interface RawEntry {
  name: string;
  offset: number;
  size: number;
  type: number;
  attributes: number;
}

export function createEmptyArchive(fileName = 'NEW_MOD.VDF', version: GothicVersion = 'G2'): VfsArchive {
  return {
    fileName,
    header: {
      comment: 'Created with VDF Studio',
      version,
      signatureRaw: version === 'G1' ? VDF_SIGNATURE_G1 : VDF_SIGNATURE_G2,
      timestamp: dateToDosTimestamp(new Date()),
      formatVersion: VDF_VERSION_DEFAULT,
      catalogOffset: VDF_HEADER_SIZE,
      entryCount: 0,
      fileCount: 0,
      dataSize: 0,
    },
    root: {
      id: 'root',
      name: '',
      type: 'dir',
      attributes: VDF_ATTR_DIR,
      children: [],
    },
    isDirty: false,
  };
}

export function parseVdfBuffer(buffer: ArrayBuffer, fileName: string): VfsArchive {
  const bytes = new Uint8Array(buffer);
  if (bytes.byteLength < VDF_HEADER_SIZE) {
    throw new Error('File is smaller than a valid VDF header (296 bytes).');
  }

  const view = new DataView(buffer);
  const comment = readFixedAscii(bytes, 0, 256, true);
  const signatureRaw = asciiDecoder.decode(bytes.subarray(256, 272));

  if (!signatureRaw.startsWith('PSVDSC_V2.00')) {
    throw new Error(`Invalid VDF signature: "${signatureRaw.replace(/[\r\n]/g, ' ')}"`);
  }

  const version: GothicVersion =
    signatureRaw === VDF_SIGNATURE_G1
      ? 'G1'
      : signatureRaw === VDF_SIGNATURE_G2
      ? 'G2'
      : signatureRaw.startsWith('PSVDSC_V2.00\r\n')
      ? 'G1'
      : 'G2';

  const entryCount = view.getUint32(0x110, true);
  const fileCount = view.getUint32(0x114, true);
  const timestamp = view.getUint32(0x118, true);
  const dataSize = view.getUint32(0x11c, true);
  const catalogOffset = view.getUint32(0x120, true);
  const formatVersion = view.getUint32(0x124, true);

  if (catalogOffset + entryCount * VDF_ENTRY_SIZE > bytes.byteLength) {
    throw new Error('VDF catalog table extends beyond the end of the file.');
  }

  const entries: RawEntry[] = new Array(entryCount);
  for (let i = 0; i < entryCount; i++) {
    const base = catalogOffset + i * VDF_ENTRY_SIZE;
    const name = readFixedAscii(bytes, base, 64, false);
    const offset = view.getUint32(base + 0x40, true);
    const size = view.getUint32(base + 0x44, true);
    const type = view.getUint32(base + 0x48, true);
    const attributes = view.getUint32(base + 0x4c, true);
    entries[i] = { name, offset, size, type, attributes };
  }

  const visited = new Set<number>();

  const buildDirectory = (startIndex: number): VfsNode[] => {
    const children: VfsNode[] = [];
    if (startIndex < 0 || startIndex >= entries.length || visited.has(startIndex)) {
      return children;
    }

    for (let i = startIndex; i < entries.length; i++) {
      if (visited.has(i)) break;
      visited.add(i);

      const entry = entries[i];
      const isDir = (entry.type & VDF_ENTRY_DIR) !== 0;
      const isLast = (entry.type & VDF_ENTRY_LAST) !== 0;

      if (isDir) {
        const dirChildren =
          entry.offset > 0 && entry.offset < entries.length && entry.offset !== 0xffffffff
            ? buildDirectory(entry.offset)
            : [];
        children.push({
          id: generateId(),
          name: entry.name || 'FOLDER',
          type: 'dir',
          attributes: entry.attributes || VDF_ATTR_DIR,
          originalOffset: entry.offset,
          children: dirChildren,
        });
      } else {
        const safeEnd = Math.min(bytes.byteLength, entry.offset + entry.size);
        const safeStart = Math.min(safeEnd, entry.offset);
        const payload = bytes.slice(safeStart, safeEnd);
        children.push({
          id: generateId(),
          name: entry.name || 'FILE',
          type: 'file',
          attributes: entry.attributes || VDF_ATTR_ARCHIVE,
          originalOffset: entry.offset,
          data: payload,
        });
      }

      if (isLast) break;
    }

    return sortNodes(children);
  };

  const root: VfsNode = {
    id: 'root',
    name: '',
    type: 'dir',
    attributes: VDF_ATTR_DIR,
    children: entryCount > 0 ? buildDirectory(0) : [],
  };

  const header: ArchiveHeader = {
    comment,
    version,
    signatureRaw,
    timestamp,
    formatVersion,
    catalogOffset,
    entryCount,
    fileCount,
    dataSize,
  };

  return {
    fileName,
    header,
    root,
    isDirty: false,
  };
}

export function sortNodes(nodes: VfsNode[]): VfsNode[] {
  return [...nodes].sort((a, b) => {
    if (a.type !== b.type) {
      return a.type === 'dir' ? -1 : 1;
    }
    return a.name.localeCompare(b.name, 'en', { sensitivity: 'base' });
  });
}

/**
 * Serializes a VfsArchive into a valid Gothic 1 or Gothic 2 binary VDF/MOD buffer.
 * Uses breadth-first catalog ordering so each directory's children form a contiguous
 * block with the last sibling marked by VDF_ENTRY_LAST (0x40000000).
 */
export function serializeVdfArchive(archive: VfsArchive): Uint8Array {
  const flatEntries: Array<{
    node: VfsNode;
    isLast: boolean;
    childStartIndex: number;
    dataOffset: number;
    size: number;
  }> = [];

  // Map directory index in flatEntries -> children to expand in BFS order
  const pendingDirs: Array<{ entryIndex: number; children: VfsNode[] }> = [];

  const pushLevel = (children: VfsNode[]): number => {
    const sorted = sortNodes(children);
    const startIndex = flatEntries.length;
    for (let i = 0; i < sorted.length; i++) {
      const node = sorted[i];
      const isLast = i === sorted.length - 1;
      const entryIndex = flatEntries.length;
      if (node.type === 'dir') {
        const sub = node.children ? sortNodes(node.children) : [];
        flatEntries.push({
          node,
          isLast,
          childStartIndex: 0xffffffff,
          dataOffset: 0,
          size: 0,
        });
        if (sub.length > 0) {
          pendingDirs.push({ entryIndex, children: sub });
        }
      } else {
        const len = node.data ? node.data.byteLength : 0;
        flatEntries.push({
          node,
          isLast,
          childStartIndex: 0,
          dataOffset: 0,
          size: len,
        });
      }
    }
    return startIndex;
  };

  if (archive.root.children && archive.root.children.length > 0) {
    pushLevel(archive.root.children);
  }

  let cursor = 0;
  while (cursor < pendingDirs.length) {
    const item = pendingDirs[cursor++];
    const startIdx = pushLevel(item.children);
    flatEntries[item.entryIndex].childStartIndex = startIdx;
  }

  const entryCount = flatEntries.length;
  let fileCount = 0;
  let dataSize = 0;
  const catalogOffset = VDF_HEADER_SIZE;
  const dataStart = catalogOffset + entryCount * VDF_ENTRY_SIZE;

  for (const entry of flatEntries) {
    if (entry.node.type === 'file') {
      fileCount++;
      entry.dataOffset = dataStart + dataSize;
      dataSize += entry.size;
    }
  }

  const totalSize = dataStart + dataSize;
  const out = new Uint8Array(totalSize);
  const view = new DataView(out.buffer);

  // Header (296 bytes)
  writeFixedComment(out, 0, 256, archive.header.comment || '');
  const sig = archive.header.version === 'G1' ? VDF_SIGNATURE_G1 : VDF_SIGNATURE_G2;
  for (let i = 0; i < 16; i++) {
    out[256 + i] = sig.charCodeAt(i);
  }
  view.setUint32(0x110, entryCount, true);
  view.setUint32(0x114, fileCount, true);
  view.setUint32(0x118, archive.header.timestamp >>> 0, true);
  view.setUint32(0x11c, dataSize, true);
  view.setUint32(0x120, catalogOffset, true);
  view.setUint32(0x124, archive.header.formatVersion || VDF_VERSION_DEFAULT, true);

  // Catalog table
  for (let i = 0; i < entryCount; i++) {
    const item = flatEntries[i];
    const base = catalogOffset + i * VDF_ENTRY_SIZE;
    writeFixedName(out, base, 64, item.node.name);
    const isDir = item.node.type === 'dir';
    let typeFlags = 0;
    if (isDir) typeFlags |= VDF_ENTRY_DIR;
    if (item.isLast) typeFlags |= VDF_ENTRY_LAST;

    view.setUint32(base + 0x40, isDir ? item.childStartIndex : item.dataOffset, true);
    view.setUint32(base + 0x44, isDir ? 0 : item.size, true);
    view.setUint32(base + 0x48, typeFlags >>> 0, true);
    view.setUint32(base + 0x4c, item.node.attributes ?? (isDir ? VDF_ATTR_DIR : VDF_ATTR_ARCHIVE), true);
  }

  // File payloads
  for (const item of flatEntries) {
    if (item.node.type === 'file' && item.node.data && item.node.data.byteLength > 0) {
      out.set(item.node.data, item.dataOffset);
    }
  }

  return out;
}

export function computeArchiveStats(root: VfsNode): {
  entries: number;
  dirs: number;
  files: number;
  totalBytes: number;
  textureCount: number;
} {
  let entries = 0;
  let dirs = 0;
  let files = 0;
  let totalBytes = 0;
  let textureCount = 0;

  const walk = (nodes: VfsNode[] | undefined) => {
    if (!nodes) return;
    for (const node of nodes) {
      entries++;
      if (node.type === 'dir') {
        dirs++;
        walk(node.children);
      } else {
        files++;
        totalBytes += node.data?.byteLength ?? 0;
        const upper = node.name.toUpperCase();
        if (upper.endsWith('-C.TEX') || upper.endsWith('.TEX') || upper.endsWith('.TGA') || upper.endsWith('.PNG')) {
          textureCount++;
        }
      }
    }
  };

  walk(root.children);
  return { entries, dirs, files, totalBytes, textureCount };
}

export function findNodeById(root: VfsNode, id: string): { node: VfsNode; parent: VfsNode | null; path: string } | null {
  if (root.id === id) return { node: root, parent: null, path: '' };

  const search = (parent: VfsNode, prefix: string): { node: VfsNode; parent: VfsNode; path: string } | null => {
    if (!parent.children) return null;
    for (const child of parent.children) {
      const fullPath = prefix ? `${prefix}/${child.name}` : child.name;
      if (child.id === id) return { node: child, parent, path: fullPath };
      if (child.type === 'dir') {
        const found = search(child, fullPath);
        if (found) return found;
      }
    }
    return null;
  };

  return search(root, '');
}

export function collectFilesWithPaths(node: VfsNode, prefix = ''): Array<{ path: string; node: VfsNode }> {
  const result: Array<{ path: string; node: VfsNode }> = [];
  if (node.type === 'file') {
    result.push({ path: prefix || node.name, node });
    return result;
  }
  if (!node.children) return result;
  for (const child of node.children) {
    const childPath = prefix ? `${prefix}/${child.name}` : child.name;
    if (child.type === 'dir') {
      result.push(...collectFilesWithPaths(child, childPath));
    } else {
      result.push({ path: childPath, node: child });
    }
  }
  return result;
}

export function updateNodeInTree(root: VfsNode, targetId: string, updater: (node: VfsNode) => VfsNode): VfsNode {
  if (root.id === targetId) return updater(root);
  if (!root.children) return root;
  let changed = false;
  const nextChildren = root.children.map((child) => {
    const updated = updateNodeInTree(child, targetId, updater);
    if (updated !== child) changed = true;
    return updated;
  });
  if (!changed) return root;
  return { ...root, children: sortNodes(nextChildren) };
}

export function removeNodeFromTree(root: VfsNode, targetId: string): VfsNode {
  if (!root.children) return root;
  const filtered = root.children.filter((c) => c.id !== targetId);
  if (filtered.length !== root.children.length) {
    return { ...root, children: filtered };
  }
  let changed = false;
  const nextChildren = root.children.map((child) => {
    const next = removeNodeFromTree(child, targetId);
    if (next !== child) changed = true;
    return next;
  });
  return changed ? { ...root, children: nextChildren } : root;
}

export function insertChildIntoDir(root: VfsNode, targetDirId: string, newNode: VfsNode): VfsNode {
  return updateNodeInTree(root, targetDirId, (dir) => {
    const existing = dir.children ?? [];
    // Replace if file with exact same name (case-insensitive) exists
    const dupIndex = existing.findIndex(
      (c) => c.type === newNode.type && c.name.toUpperCase() === newNode.name.toUpperCase(),
    );
    const next = [...existing];
    if (dupIndex !== -1 && newNode.type === 'file') {
      next[dupIndex] = { ...newNode, isModified: true };
    } else {
      next.push(newNode);
    }
    return { ...dir, children: sortNodes(next) };
  });
}

export function insertFileAtPath(root: VfsNode, relativePath: string, data: Uint8Array): VfsNode {
  const parts = relativePath
    .replace(/\\/g, '/')
    .split('/')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return root;

  const insertRecursive = (dir: VfsNode, idx: number): VfsNode => {
    const name = parts[idx].toUpperCase();
    const children = [...(dir.children ?? [])];
    if (idx === parts.length - 1) {
      const existingIdx = children.findIndex((c) => c.type === 'file' && c.name.toUpperCase() === name);
      const fileNode: VfsNode = {
        id: existingIdx !== -1 ? children[existingIdx].id : generateId(),
        name,
        type: 'file',
        attributes: VDF_ATTR_ARCHIVE,
        data,
        isModified: true,
      };
      if (existingIdx !== -1) {
        children[existingIdx] = fileNode;
      } else {
        children.push(fileNode);
      }
      return { ...dir, children: sortNodes(children) };
    }

    const dirIdx = children.findIndex((c) => c.type === 'dir' && c.name.toUpperCase() === name);
    if (dirIdx !== -1) {
      children[dirIdx] = insertRecursive(children[dirIdx], idx + 1);
    } else {
      const newDir: VfsNode = {
        id: generateId(),
        name,
        type: 'dir',
        attributes: VDF_ATTR_DIR,
        children: [],
      };
      children.push(insertRecursive(newDir, idx + 1));
    }
    return { ...dir, children: sortNodes(children) };
  };

  return insertRecursive(root, 0);
}
