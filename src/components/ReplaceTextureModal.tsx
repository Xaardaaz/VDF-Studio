import { useEffect, useRef, useState } from 'react';
import { Upload, X } from 'lucide-react';
import { decodeImageFileToRgba } from '../core/imageExport';
import { formatBytes, type ZtexFormatId } from '../core/types';
import { encodeRgbaToZtex, ZTEX_ENCODABLE_FORMATS } from '../core/ztex';
import type { Translations } from '../i18n/translations';

interface ReplaceTextureModalProps {
  t: Translations;
  targetName: string;
  initialFormat: ZtexFormatId;
  onCancel: () => void;
  onConfirm: (compiledBytes: Uint8Array) => void;
}

function isPow2(n: number): boolean {
  return n > 0 && (n & (n - 1)) === 0;
}

export function ReplaceTextureModal({
  t,
  targetName,
  initialFormat,
  onCancel,
  onConfirm,
}: ReplaceTextureModalProps) {
  const defaultFmt: ZtexFormatId = [0, 3, 4, 10, 12, 14].includes(initialFormat) ? initialFormat : 10;
  const [format, setFormat] = useState<ZtexFormatId>(defaultFmt);
  const [genMipmaps, setGenMipmaps] = useState(true);
  const [source, setSource] = useState<{
    fileName: string;
    width: number;
    height: number;
    rgba: Uint8ClampedArray;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [compiling, setCompiling] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!source || !previewCanvasRef.current) return;
    const canvas = previewCanvasRef.current;
    canvas.width = source.width;
    canvas.height = source.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.putImageData(new ImageData(new Uint8ClampedArray(source.rgba), source.width, source.height), 0, 0);
  }, [source]);

  const handleFilePicked = async (file: File) => {
    setError(null);
    try {
      const decoded = await decodeImageFileToRgba(file);
      setSource({ fileName: file.name, ...decoded });
    } catch (err) {
      setSource(null);
      setError(err instanceof Error ? err.message : t.toastErrorGeneric);
    }
  };

  const handleConfirm = () => {
    if (!source) return;
    setCompiling(true);
    setError(null);
    try {
      const compiled = encodeRgbaToZtex(source.rgba, source.width, source.height, format, genMipmaps);
      onConfirm(compiled);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.toastErrorGeneric);
      setCompiling(false);
    }
  };

  const nonPow2 = source ? !isPow2(source.width) || !isPow2(source.height) : false;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-lg bg-[#12151B] border border-[#2C3342] rounded-lg shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-[#1E232D] flex items-center justify-between">
          <div>
            <h2 className="font-[var(--font-display)] text-[15px] font-semibold text-[#F1F3F7]">
              {t.replaceTitle}
            </h2>
            <p className="text-[12px] text-[#7E879C] mt-0.5">{t.replaceSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 text-[#737C91] hover:text-[#E6E9EF] rounded hover:bg-[#1E232D] cursor-pointer"
            aria-label={t.modalClose}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between text-[12px]">
            <span className="text-[#737C91]">{t.replaceKeepName}</span>
            <span className="font-mono text-[#E6E9EF] truncate max-w-[260px]">{targetName}</span>
          </div>

          {/* File picker */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".png,.jpg,.jpeg,.webp,.tga,image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFilePicked(f);
              e.target.value = '';
            }}
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full h-36 checkerboard-bg border border-dashed border-[#343B4D] hover:border-[#D99B26]/80 rounded-md flex flex-col items-center justify-center overflow-hidden transition-colors cursor-pointer p-3"
          >
            {source ? (
              <canvas
                ref={previewCanvasRef}
                className="max-h-full max-w-full object-contain shadow"
              />
            ) : (
              <>
                <Upload className="w-5 h-5 text-[#8B93A7] mb-2" />
                <span className="text-[12.5px] font-medium text-[#C8CEDB]">{t.replaceChooseFile}</span>
              </>
            )}
          </button>

          {source && (
            <div className="flex items-center justify-between text-[11.5px] font-mono tabular-nums text-[#8B93A7]">
              <span className="truncate max-w-[240px]">{source.fileName}</span>
              <span>
                {source.width}×{source.height} · {formatBytes(source.rgba.byteLength)}
              </span>
            </div>
          )}

          {nonPow2 && (
            <p className="text-[11.5px] leading-relaxed text-[#E5AA38] bg-[#1D180E] border border-[#3E331A] rounded-md px-3 py-2">
              {t.replaceNonPow2Warn}
            </p>
          )}

          {/* Target ZTEX Format */}
          <div className="space-y-1.5">
            <label className="block text-[12px] font-medium text-[#A9B1C3]">
              {t.replaceTargetFormat}
            </label>
            <select
              value={format}
              onChange={(e) => setFormat(Number(e.target.value) as ZtexFormatId)}
              className="w-full h-9 px-2.5 text-[12.5px] font-mono bg-[#0C0E12] text-[#E6E9EF] border border-[#262B38] rounded-md focus:outline-none focus:border-[#D99B26]/70"
            >
              {ZTEX_ENCODABLE_FORMATS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label} — {opt.note}
                </option>
              ))}
            </select>
          </div>

          <label className="flex items-center gap-2.5 text-[12.5px] text-[#C8CEDB] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={genMipmaps}
              onChange={(e) => setGenMipmaps(e.target.checked)}
              className="w-4 h-4 accent-[#D99B26]"
            />
            <span>{t.replaceGenMipmaps}</span>
          </label>

          {error && <p className="text-[12px] text-[#F87171]">{error}</p>}
        </div>

        <div className="px-5 py-3.5 bg-[#0F1218] border-t border-[#1E232D] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-1.5 text-[12.5px] font-medium text-[#C8CEDB] hover:text-[#F1F3F7] bg-[#181C24] hover:bg-[#222733] border border-[#2C3342] rounded-md transition-colors cursor-pointer"
          >
            {t.replaceCancel}
          </button>
          <button
            type="button"
            disabled={!source || compiling}
            onClick={handleConfirm}
            className="px-4 py-1.5 text-[12.5px] font-semibold text-[#0C0E12] bg-[#D99B26] hover:bg-[#E5AA38] disabled:opacity-40 disabled:pointer-events-none rounded-md transition-colors cursor-pointer"
          >
            {t.replaceConfirm}
          </button>
        </div>
      </div>
    </div>
  );
}
