import type { TextEncoding } from './types';

const reverseMapCache = new Map<TextEncoding, Map<number, number>>();

/**
 * Builds a Unicode code point -> single byte lookup table for legacy Windows
 * code pages (1250, 1251, 1252) by probing the browser's TextDecoder.
 */
function getReverseMap(encoding: Exclude<TextEncoding, 'utf-8'>): Map<number, number> {
  const cached = reverseMapCache.get(encoding);
  if (cached) return cached;

  const decoder = new TextDecoder(encoding);
  const map = new Map<number, number>();
  for (let b = 0; b < 256; b++) {
    const ch = decoder.decode(new Uint8Array([b]));
    if (ch.length === 1) {
      map.set(ch.charCodeAt(0), b);
    }
  }
  reverseMapCache.set(encoding, map);
  return map;
}

export function decodeBytesToText(bytes: Uint8Array, encoding: TextEncoding): string {
  try {
    const decoder = new TextDecoder(encoding, { fatal: false });
    return decoder.decode(bytes);
  } catch {
    return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  }
}

export function encodeTextToBytes(text: string, encoding: TextEncoding): Uint8Array {
  if (encoding === 'utf-8') {
    return new TextEncoder().encode(text);
  }

  const reverseMap = getReverseMap(encoding);
  const out = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code < 0x80) {
      out[i] = code;
    } else {
      const mapped = reverseMap.get(code);
      out[i] = mapped !== undefined ? mapped : 0x3f; // '?'
    }
  }
  return out;
}

export function getEncodingLabel(encoding: TextEncoding): string {
  switch (encoding) {
    case 'windows-1250':
      return 'Windows-1250 (PL / CE)';
    case 'windows-1252':
      return 'Windows-1252 (DE / EN)';
    case 'windows-1251':
      return 'Windows-1251 (RU)';
    case 'utf-8':
      return 'UTF-8';
  }
}

export function detectDefaultEncodingForLanguage(lang: string): TextEncoding {
  switch (lang) {
    case 'pl':
      return 'windows-1250';
    case 'ru':
      return 'windows-1251';
    case 'de':
    case 'en':
      return 'windows-1252';
    default:
      return 'windows-1250';
  }
}
