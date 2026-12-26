import { getOverrideDosTimestamp } from './dosTime';
import { encodeTextToBytes } from './textCodec';
import type { VfsArchive } from './types';
import { createEmptyArchive, insertFileAtPath, parseVdfBuffer, serializeVdfArchive } from './vdf';
import { encodeRgbaToZtex } from './ztex';

function hash2d(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

/**
 * Generates a realistic 256x256 tileable Khorinis stone masonry texture.
 */
function buildStoneWallTexture(): Uint8ClampedArray {
  const w = 256;
  const h = 256;
  const rgba = new Uint8ClampedArray(w * h * 4);
  const rows = 8;
  const rowH = h / rows;

  for (let y = 0; y < h; y++) {
    const rowIdx = Math.floor(y / rowH);
    const localY = y - rowIdx * rowH;
    const cols = rowIdx % 2 === 0 ? 4 : 4;
    const colW = w / cols;
    const rowShift = (rowIdx % 2) * (colW * 0.5);

    for (let x = 0; x < w; x++) {
      const shiftedX = (x + rowShift) % w;
      const colIdx = Math.floor(shiftedX / colW);
      const localX = shiftedX - colIdx * colW;

      const brickSeed = hash2d(colIdx + rowIdx * 13, rowIdx * 7);
      const mortarDistY = Math.min(localY, rowH - localY);
      const mortarDistX = Math.min(localX, colW - localX);
      const jitter = (hash2d(Math.floor(x / 3), Math.floor(y / 3)) - 0.5) * 1.4;
      const isMortar = mortarDistY + jitter < 2.2 || mortarDistX + jitter < 2.4;

      const fine = hash2d(x * 0.7, y * 0.7) * 20 - 10;
      const coarse = hash2d(Math.floor(x / 8), Math.floor(y / 8)) * 22 - 11;
      const mossMask =
        Math.max(0, 1 - mortarDistY / 9) * (0.45 + 0.55 * hash2d(colIdx * 3 + 1, rowIdx * 5 + 2));
      const isMoss = mossMask > 0.72 && hash2d(x * 0.35, y * 0.35) > 0.38;

      let r: number;
      let g: number;
      let b: number;

      if (isMortar) {
        r = 44 + fine * 0.5;
        g = 41 + fine * 0.5;
        b = 36 + fine * 0.4;
      } else {
        const edgeShade = Math.min(1, Math.min(mortarDistY, mortarDistX) / 6);
        const warmShift = (brickSeed - 0.5) * 26;
        const base = 92 + warmShift + fine * 0.65 + coarse * 0.6;
        r = (base + 10) * (0.72 + 0.28 * edgeShade);
        g = (base + 2) * (0.72 + 0.28 * edgeShade);
        b = (base - 11) * (0.72 + 0.28 * edgeShade);
      }

      if (isMoss) {
        r = r * 0.45 + 48 * 0.55;
        g = g * 0.45 + 78 * 0.55;
        b = b * 0.45 + 34 * 0.55;
      }

      const d = (y * w + x) * 4;
      rgba[d] = Math.max(0, Math.min(255, Math.round(r)));
      rgba[d + 1] = Math.max(0, Math.min(255, Math.round(g)));
      rgba[d + 2] = Math.max(0, Math.min(255, Math.round(b)));
      rgba[d + 3] = 255;
    }
  }
  return rgba;
}

/**
 * Generates a 128x128 wrought-iron grate with sharp alpha transparency (ideal for DXT3).
 */
function buildIronGrateTexture(): Uint8ClampedArray {
  const w = 128;
  const h = 128;
  const rgba = new Uint8ClampedArray(w * h * 4);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const gx = x % 32;
      const gy = y % 32;
      const vBar = Math.abs(gx - 16) < 4;
      const hBar = Math.abs(gy - 16) < 3.5;
      const rivet = Math.hypot(gx - 16, gy - 16) < 6;
      const solid = vBar || hBar || rivet;

      const d = (y * w + x) * 4;
      if (!solid) {
        rgba[d] = 0;
        rgba[d + 1] = 0;
        rgba[d + 2] = 0;
        rgba[d + 3] = 0;
      } else {
        const rust = hash2d(x * 0.25, y * 0.25);
        const specular = vBar
          ? Math.max(0, 1 - Math.abs(gx - 14.5) / 3) * 42
          : Math.max(0, 1 - Math.abs(gy - 14.5) / 3) * 32;
        const grit = (hash2d(x, y) - 0.5) * 18;
        let r = 68 + specular + grit;
        let g = 70 + specular + grit;
        let b = 76 + specular + grit;
        if (rust > 0.68) {
          r += 34;
          g += 8;
          b -= 10;
        }
        rgba[d] = Math.max(0, Math.min(255, Math.round(r)));
        rgba[d + 1] = Math.max(0, Math.min(255, Math.round(g)));
        rgba[d + 2] = Math.max(0, Math.min(255, Math.round(b)));
        rgba[d + 3] = 255;
      }
    }
  }
  return rgba;
}

/**
 * Generates a 128x128 Gothic fire-rune emblem with smooth alpha gradients (ideal for BGRA8).
 */
function buildRuneEmblemTexture(): Uint8ClampedArray {
  const w = 128;
  const h = 128;
  const rgba = new Uint8ClampedArray(w * h * 4);
  const cx = w / 2;
  const cy = h / 2;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (x - cx) / 56;
      const dy = (y - cy) / 56;
      const dist = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);

      // Stone disc base with smooth antialiased alpha edge
      const discMask = Math.max(0, Math.min(1, (0.96 - dist) * 14));
      const rimGlow = Math.exp(-Math.pow((dist - 0.78) * 16, 2));
      const runeLines =
        (Math.abs(dx) < 0.06 && Math.abs(dy) < 0.56) ||
        (Math.abs(dy - (Math.abs(dx) * 1.15 - 0.42)) < 0.055 && Math.abs(dx) < 0.36) ||
        (Math.abs(dy + (Math.abs(dx) * 0.9 - 0.38)) < 0.055 && Math.abs(dx) < 0.28);

      const glyphIntensity = runeLines && dist < 0.68 ? 1 : 0;
      const halo = Math.exp(-Math.pow(dist * 2.1, 2)) * 0.38;
      const grain = (hash2d(x * 0.8, y * 0.8) - 0.5) * 18;
      const ticks = Math.abs(Math.sin(angle * 6)) > 0.97 && dist > 0.7 && dist < 0.86 ? 0.65 : 0;

      let r = 34 + grain * 0.6;
      let g = 38 + grain * 0.6;
      let b = 48 + grain * 0.6;

      const glow = Math.max(glyphIntensity, rimGlow * 0.85, ticks * 0.7, halo);
      r = r * (1 - glow * 0.6) + 235 * glow;
      g = g * (1 - glow * 0.6) + 158 * glow;
      b = b * (1 - glow * 0.6) + 42 * glow;

      const d = (y * w + x) * 4;
      rgba[d] = Math.max(0, Math.min(255, Math.round(r)));
      rgba[d + 1] = Math.max(0, Math.min(255, Math.round(g)));
      rgba[d + 2] = Math.max(0, Math.min(255, Math.round(b)));
      rgba[d + 3] = Math.round(discMask * 255);
    }
  }
  return rgba;
}

const SAMPLE_SCRIPT_DAEDALUS = `// ************************************************************
// Sample Gothic 2 Daedalus Dialogue Script (Windows-1250)
// ************************************************************

instance DIA_MIL_305_Torwache_Entry(C_INFO)
{
\tnpc         = MIL_305_Torwache;
\tnr          = 1;
\tcondition   = DIA_MIL_305_Torwache_Entry_Condition;
\tinformation = DIA_MIL_305_Torwache_Entry_Info;
\tpermanent   = FALSE;
\timportant   = TRUE;
};

func int DIA_MIL_305_Torwache_Entry_Condition()
{
\treturn TRUE;
};

func void DIA_MIL_305_Torwache_Entry_Info()
{
\tAI_Output(self, other, "DIA_MIL_305_Torwache_Entry_14_00"); //Stój! Dokąd się wybierasz, przybyszu?
\tAI_Output(other, self, "DIA_MIL_305_Torwache_Entry_15_01"); //Chcę wejść do miasta Khorinis. Mam ważne wieści dla paladynów.
\tAI_Output(self, other, "DIA_MIL_305_Torwache_Entry_14_02"); //W porządku, przejdź. Ale nie sprawiaj kłopotów w dzielnicy portowej!
};
`;

const SAMPLE_GOTHIC_SRC = `// Gothic 2 Mod Script Source Index
_intern\\Constants.d
_intern\\Classes.d

Story\\Dialoge\\DIA_MIL_305_Torwache.d
Story\\Startup.d
`;

const SAMPLE_MOD_INI = `[INFO]
Title=Khorinis Sample Mod
Version=1.0.0
Authors=VDF Studio
Webpage=
Description=Przykładowe archiwum .MOD do testowania VDF Studio (tekstury -C.TEX, skrypty Daedalus i podgląd Hex).
Icon=

[FILES]
VDF=Khorinis_Sample.mod
Game=Content\\Gothic.src

[SETTINGS]
Player=PC_HERO
World=NewWorld\\NewWorld.zen

[OPTIONS]
show_Info=1
force_Parameters=
`;

function buildSampleBinarySnippet(): Uint8Array {
  const buf = new Uint8Array(512);
  const view = new DataView(buf.buffer);
  const magic = 'ZenGin Archive\nver 1\nzCArchiverGeneric\nBINARY\n';
  for (let i = 0; i < magic.length; i++) {
    buf[i] = magic.charCodeAt(i);
  }
  view.setUint32(0x40, 0x00000001, true); // version
  view.setUint32(0x44, 0x20390101, true); // date marker
  view.setFloat32(0x48, 3.1415927, true); // float sample
  view.setFloat32(0x4c, 1250.5, true); // coord X
  view.setFloat32(0x50, -420.25, true); // coord Y
  view.setFloat32(0x54, 890.0, true); // coord Z
  for (let i = 0x60; i < buf.length; i++) {
    buf[i] = (i * 37 + 13) & 0xff;
  }
  return buf;
}

/**
 * Builds a genuine binary Gothic 2 .MOD archive in memory and parses it back
 * through parseVdfBuffer so all offsets and catalog metadata match real files.
 */
export function buildSampleGothicArchive(): VfsArchive {
  const archive = createEmptyArchive('KHORINIS_SAMPLE.MOD', 'G2');
  archive.header.comment = 'Khorinis Sample Mod - Generated by VDF Studio';
  archive.header.timestamp = getOverrideDosTimestamp();

  const stoneTex = encodeRgbaToZtex(buildStoneWallTexture(), 256, 256, 10, true); // DXT1
  const grateTex = encodeRgbaToZtex(buildIronGrateTexture(), 128, 128, 12, true); // DXT3
  const runeTex = encodeRgbaToZtex(buildRuneEmblemTexture(), 128, 128, 0, true); // B8G8R8A8

  let root = archive.root;
  root = insertFileAtPath(root, '_WORK/DATA/TEXTURES/_COMPILED/NW_CITY_STONEWALL_01-C.TEX', stoneTex);
  root = insertFileAtPath(root, '_WORK/DATA/TEXTURES/_COMPILED/ITMI_IRON_GRATE_01-C.TEX', grateTex);
  root = insertFileAtPath(root, '_WORK/DATA/TEXTURES/_COMPILED/UI_RUNE_FIRE_01-C.TEX', runeTex);
  root = insertFileAtPath(
    root,
    '_WORK/DATA/SCRIPTS/CONTENT/STORY/DIALOGE/DIA_MIL_305_TORWACHE.D',
    encodeTextToBytes(SAMPLE_SCRIPT_DAEDALUS, 'windows-1250'),
  );
  root = insertFileAtPath(
    root,
    '_WORK/DATA/SCRIPTS/CONTENT/GOTHIC.SRC',
    encodeTextToBytes(SAMPLE_GOTHIC_SRC, 'windows-1250'),
  );
  root = insertFileAtPath(
    root,
    'SYSTEM/KHORINIS_SAMPLE.INI',
    encodeTextToBytes(SAMPLE_MOD_INI, 'windows-1250'),
  );
  root = insertFileAtPath(root, '_WORK/DATA/WORLDS/SAMPLE_HEADER.BIN', buildSampleBinarySnippet());

  archive.root = root;
  const packed = serializeVdfArchive(archive);
  const parsed = parseVdfBuffer(packed.buffer as ArrayBuffer, 'KHORINIS_SAMPLE.MOD');
  return parsed;
}
