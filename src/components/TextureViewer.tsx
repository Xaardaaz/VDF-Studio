import { useEffect, useMemo, useRef, useState, type WheelEvent } from 'react';
import {
  Download,
  Grid2x2,
  Maximize2,
  RefreshCw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { decodeTgaBuffer } from '../core/tga';
import { rgbaToPngBlob, getPngFileNameFromTexture, triggerDownload } from '../core/imageExport';
import {
  formatBytes,
  isRasterImageFile,
  isTgaFile,
  type VfsNode,
  type ZtexHeader,
} from '../core/types';
import { decodeZtexMipmap, isZtexBuffer, parseZtexHeader } from '../core/ztex';
import type { Translations } from '../i18n/translations';

type ChannelMode = 'RGBA' | 'RGB' | 'R' | 'G' | 'B' | 'A';

interface TextureViewerProps {
  t: Translations;
  node: VfsNode;
  onRequestReplace: () => void;
  onNotify: (kind: 'success' | 'error', text: string) => void;
}

interface DecodedImage {
  width: number;
  height: number;
  rgba: Uint8ClampedArray;
  formatLabel: string;
}

export function TextureViewer({ t, node, onRequestReplace, onNotify }: TextureViewerProps) {
  const [selectedMip, setSelectedMip] = useState(0);
  const [zoom, setZoom] = useState<number | 'fit'>('fit');
  const [channel, setChannel] = useState<ChannelMode>('RGBA');
  const [checker, setChecker] = useState(true);
  const [tile2x2, setTile2x2] = useState(false);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, px: 0, py: 0 });
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rasterImage, setRasterImage] = useState<DecodedImage | null>(null);
  const [decodeErr, setDecodeErr] = useState<string | null>(null);

  const data = node.data;

  // Reset view when switching files
  useEffect(() => {
    setSelectedMip(0);
    setZoom('fit');
    setPan({ x: 0, y: 0 });
    setChannel('RGBA');
    setDecodeErr(null);
    setRasterImage(null);
  }, [node.id]);

  // Parse ZTEX header if applicable
  const ztexHeader: ZtexHeader | null = useMemo(() => {
    if (!data || !isZtexBuffer(data)) return null;
    try {
      return parseZtexHeader(data);
    } catch {
      return null;
    }
  }, [data]);

  // Decode raster images (PNG/JPG/WEBP) asynchronously
  useEffect(() => {
    if (!data || ztexHeader || isTgaFile(node.name) || !isRasterImageFile(node.name)) {
      return;
    }
    let cancelled = false;
    const blob = new Blob([data.slice().buffer as ArrayBuffer]);
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const ctx = off.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        const raw = ctx.getImageData(0, 0, w, h);
        setRasterImage({ width: w, height: h, rgba: raw.data, formatLabel: 'Image' });
      }
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      if (!cancelled) setDecodeErr(t.texDecodeError);
      URL.revokeObjectURL(url);
    };
    img.src = url;
    return () => {
      cancelled = true;
      URL.revokeObjectURL(url);
    };
  }, [data, node.name, ztexHeader, t.texDecodeError]);

  // Decode active texture pixels synchronously for ZTEX & TGA
  const decodeResult: { image: DecodedImage | null; error: string | null } = useMemo(() => {
    if (!data) return { image: null, error: null };
    if (ztexHeader) {
      try {
        const clampedLevel = Math.min(selectedMip, ztexHeader.mipmaps.length - 1);
        const mip = decodeZtexMipmap(data, ztexHeader, clampedLevel);
        return {
          image: {
            ...mip,
            formatLabel: ztexHeader.formatName,
          },
          error: null,
        };
      } catch (err) {
        return {
          image: null,
          error: err instanceof Error ? err.message : t.texDecodeError,
        };
      }
    }
    if (isTgaFile(node.name)) {
      try {
        const tga = decodeTgaBuffer(data);
        return { image: { ...tga, formatLabel: 'TGA' }, error: null };
      } catch (err) {
        return {
          image: null,
          error: err instanceof Error ? err.message : t.texDecodeError,
        };
      }
    }
    if (rasterImage) return { image: rasterImage, error: null };
    return { image: null, error: decodeErr };
  }, [data, ztexHeader, selectedMip, node.name, rasterImage, decodeErr, t.texDecodeError]);

  const decoded = decodeResult.image;
  const activeError = decodeResult.error;

  // Apply channel filter & draw to canvas (supports 2x2 tiling)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !decoded) return;

    const { width, height, rgba } = decoded;
    const filtered = new Uint8ClampedArray(rgba.length);
    for (let i = 0; i < rgba.length; i += 4) {
      const r = rgba[i];
      const g = rgba[i + 1];
      const b = rgba[i + 2];
      const a = rgba[i + 3];
      switch (channel) {
        case 'RGBA':
          filtered[i] = r;
          filtered[i + 1] = g;
          filtered[i + 2] = b;
          filtered[i + 3] = a;
          break;
        case 'RGB':
          filtered[i] = r;
          filtered[i + 1] = g;
          filtered[i + 2] = b;
          filtered[i + 3] = 255;
          break;
        case 'R':
          filtered[i] = r;
          filtered[i + 1] = 0;
          filtered[i + 2] = 0;
          filtered[i + 3] = 255;
          break;
        case 'G':
          filtered[i] = 0;
          filtered[i + 1] = g;
          filtered[i + 2] = 0;
          filtered[i + 3] = 255;
          break;
        case 'B':
          filtered[i] = 0;
          filtered[i + 1] = 0;
          filtered[i + 2] = b;
          filtered[i + 3] = 255;
          break;
        case 'A':
          filtered[i] = a;
          filtered[i + 1] = a;
          filtered[i + 2] = a;
          filtered[i + 3] = 255;
          break;
      }
    }

    const tile = tile2x2 ? 2 : 1;
    canvas.width = width * tile;
    canvas.height = height * tile;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const off = document.createElement('canvas');
    off.width = width;
    off.height = height;
    const offCtx = off.getContext('2d');
    if (!offCtx) return;
    offCtx.putImageData(new ImageData(filtered, width, height), 0, 0);

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let ty = 0; ty < tile; ty++) {
      for (let tx = 0; tx < tile; tx++) {
        ctx.drawImage(off, tx * width, ty * height);
      }
    }
  }, [decoded, channel, tile2x2]);

  const handleExportPng = async () => {
    if (!decoded) return;
    try {
      // Export full resolution (level 0) when ZTEX
      let src = decoded;
      if (ztexHeader && data) {
        const base = decodeZtexMipmap(data, ztexHeader, 0);
        src = { ...base, formatLabel: ztexHeader.formatName };
      }
      const blob = await rgbaToPngBlob(src.rgba, src.width, src.height);
      triggerDownload(blob, getPngFileNameFromTexture(node.name));
      onNotify('success', `${t.toastExportedPng}: ${getPngFileNameFromTexture(node.name)}`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : t.toastErrorGeneric);
    }
  };

  const handleWheel = (e: WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.2 : 0.85;
    setZoom((prev) => {
      const current = prev === 'fit' ? 1 : prev;
      return Math.min(16, Math.max(0.125, Number((current * factor).toFixed(3))));
    });
  };

  if (!data || (!ztexHeader && !isTgaFile(node.name) && !isRasterImageFile(node.name))) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-[#737C91]">
        <p className="text-[13px] mb-4 max-w-md">{t.texNotTexture}</p>
        <button
          type="button"
          onClick={onRequestReplace}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[12.5px] font-medium text-[#E6E9EF] bg-[#181C24] hover:bg-[#222733] border border-[#2C3342] rounded-md transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#D99B26]" />
          <span>{t.texReplace}</span>
        </button>
      </div>
    );
  }

  if (activeError && !decoded) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
        <p className="text-[13px] text-[#F87171] mb-2">{t.texDecodeError}</p>
        <p className="text-[12px] font-mono text-[#737C91] mb-4">{activeError}</p>
      </div>
    );
  }

  const canvasZoomStyle =
    zoom === 'fit'
      ? {
          maxWidth: '90%',
          maxHeight: '90%',
          width: 'auto',
          height: 'auto',
          imageRendering: decoded && Math.max(decoded.width, decoded.height) <= 128 ? ('pixelated' as const) : ('auto' as const),
        }
      : {
          width: decoded ? decoded.width * (tile2x2 ? 2 : 1) * zoom : undefined,
          height: decoded ? decoded.height * (tile2x2 ? 2 : 1) * zoom : undefined,
          imageRendering: zoom >= 2 ? ('pixelated' as const) : ('auto' as const),
        };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-[#0C0E12]">
      {/* Viewer toolbar */}
      <div className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 bg-[#12151B] border-b border-[#1E232D] shrink-0">
        {/* Left: Zoom & view toggles */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <div className="flex items-center bg-[#0C0E12] border border-[#262B38] rounded-md overflow-hidden">
            <button
              type="button"
              onClick={() => setZoom('fit')}
              className={`px-2 py-1 text-[11.5px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                zoom === 'fit' ? 'bg-[#1E232D] text-[#F1F3F7]' : 'text-[#8B93A7] hover:text-[#E6E9EF]'
              }`}
            >
              {t.texZoomFit}
            </button>
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
              className={`px-2 py-1 text-[11.5px] font-mono transition-colors cursor-pointer border-l border-[#262B38] ${
                zoom === 1 ? 'bg-[#1E232D] text-[#F1F3F7]' : 'text-[#8B93A7] hover:text-[#E6E9EF]'
              }`}
            >
              {t.texZoomActual}
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.125, Number(((z === 'fit' ? 1 : z) / 1.5).toFixed(2))))}
              className="p-1.5 text-[#8B93A7] hover:text-[#E6E9EF] border-l border-[#262B38] cursor-pointer"
              aria-label="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(16, Number(((z === 'fit' ? 1 : z) * 1.5).toFixed(2))))}
              className="p-1.5 text-[#8B93A7] hover:text-[#E6E9EF] border-l border-[#262B38] cursor-pointer"
              aria-label="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setTile2x2((v) => !v)}
            className={`inline-flex items-center gap-1 px-2 py-1 text-[11.5px] font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              tile2x2
                ? 'bg-[#1E232D] text-[#D99B26] border-[#3E331A]'
                : 'bg-[#0C0E12] text-[#8B93A7] hover:text-[#E6E9EF] border-[#262B38]'
            }`}
          >
            <Grid2x2 className="w-3.5 h-3.5" />
            <span>{t.texTile2x2}</span>
          </button>

          <button
            type="button"
            onClick={() => setChecker((v) => !v)}
            className={`inline-flex items-center gap-1 px-2 py-1 text-[11.5px] font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              checker
                ? 'bg-[#1E232D] text-[#E6E9EF] border-[#343B4D]'
                : 'bg-[#0C0E12] text-[#8B93A7] hover:text-[#E6E9EF] border-[#262B38]'
            }`}
          >
            <Maximize2 className="w-3 h-3" />
            <span>{t.texChecker}</span>
          </button>

          {/* Channel switcher */}
          <div className="flex items-center bg-[#0C0E12] border border-[#262B38] rounded-md p-0.5">
            {(['RGBA', 'RGB', 'R', 'G', 'B', 'A'] as ChannelMode[]).map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => setChannel(ch)}
                className={`px-1.5 py-0.5 text-[10.5px] font-mono rounded-[3px] transition-colors cursor-pointer ${
                  channel === ch
                    ? 'bg-[#1E232D] text-[#F1F3F7]'
                    : 'text-[#737C91] hover:text-[#C8CEDB]'
                }`}
              >
                {ch}
              </button>
            ))}
          </div>
        </div>

        {/* Right: Export & Replace actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleExportPng}
            disabled={!decoded}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[12px] font-medium text-[#E6E9EF] bg-[#181C24] hover:bg-[#222733] border border-[#2C3342] rounded-md transition-colors cursor-pointer whitespace-nowrap disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5 text-[#8B93A7]" />
            <span>{t.texExportPng}</span>
          </button>
          <button
            type="button"
            onClick={onRequestReplace}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[12px] font-semibold text-[#0C0E12] bg-[#D99B26] hover:bg-[#E5AA38] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t.texReplace}</span>
          </button>
        </div>
      </div>

      {/* Main canvas viewport */}
      <div
        onWheel={handleWheel}
        onMouseDown={(e) => {
          if (zoom === 'fit') return;
          setDragging(true);
          dragStartRef.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
        }}
        onMouseMove={(e) => {
          if (!dragging) return;
          setPan({
            x: dragStartRef.current.px + (e.clientX - dragStartRef.current.x),
            y: dragStartRef.current.py + (e.clientY - dragStartRef.current.y),
          });
        }}
        onMouseUp={() => setDragging(false)}
        onMouseLeave={() => setDragging(false)}
        className={`relative flex-1 flex items-center justify-center overflow-hidden select-none ${
          checker ? 'checkerboard-bg' : 'bg-[#090B0E]'
        } ${zoom !== 'fit' ? (dragging ? 'cursor-grabbing' : 'cursor-grab') : ''}`}
      >
        <canvas
          ref={canvasRef}
          style={{
            ...canvasZoomStyle,
            transform: zoom === 'fit' ? undefined : `translate(${pan.x}px, ${pan.y}px)`,
          }}
          className="block shadow-[0_8px_32px_rgba(0,0,0,0.45)]"
        />

        {/* Subtle unboxed info readout in corner */}
        {decoded && (
          <div className="absolute bottom-3 left-3 px-2.5 py-1 bg-[#0C0E12]/80 border border-[#262B38]/80 rounded text-[11px] font-mono tabular-nums text-[#C8CEDB] flex items-center gap-2 pointer-events-none">
            <span>{decoded.formatLabel}</span>
            <span className="text-[#5C6478]">·</span>
            <span>
              {decoded.width}×{decoded.height}
            </span>
            <span className="text-[#5C6478]">·</span>
            <span>{zoom === 'fit' ? t.texZoomFit : `${Math.round(zoom * 100)}%`}</span>
            {ztexHeader && (
              <>
                <span className="text-[#5C6478]">·</span>
                <span>
                  Mip {selectedMip}/{ztexHeader.mipmapCount - 1}
                </span>
              </>
            )}
          </div>
        )}
      </div>

      {/* Mipmap strip for ZTEX textures */}
      {ztexHeader && ztexHeader.mipmaps.length > 0 && (
        <div className="px-3 py-2 bg-[#12151B] border-t border-[#1E232D] flex items-center gap-2 overflow-x-auto shrink-0">
          <span className="text-[11px] text-[#737C91] whitespace-nowrap shrink-0 pr-1">
            {t.texMipmap} ({ztexHeader.mipmapCount} {t.texAllLevels})
          </span>
          {ztexHeader.mipmaps.map((mip) => {
            const active = selectedMip === mip.level;
            return (
              <button
                key={mip.level}
                type="button"
                onClick={() => setSelectedMip(mip.level)}
                className={`px-2 py-1 text-[11px] font-mono tabular-nums rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#1E232D] text-[#F1F3F7] border-[#D99B26]/70'
                    : 'bg-[#0C0E12] text-[#8B93A7] border-[#262B38] hover:text-[#E6E9EF] hover:border-[#343B4D]'
                }`}
              >
                L{mip.level} · {mip.width}×{mip.height} · {formatBytes(mip.byteLength)}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
