import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatBytes, type VfsNode } from '../core/types';
import type { Translations } from '../i18n/translations';

const BYTES_PER_ROW = 16;
const ROWS_PER_PAGE = 256; // 4 KB per page for instant rendering on large archives
const BYTES_PER_PAGE = BYTES_PER_ROW * ROWS_PER_PAGE;

interface HexInspectorProps {
  t: Translations;
  node: VfsNode;
}

export function HexInspector({ t, node }: HexInspectorProps) {
  const data = node.data ?? new Uint8Array(0);
  const totalPages = Math.max(1, Math.ceil(data.byteLength / BYTES_PER_PAGE));

  const [page, setPage] = useState(0);
  const [selectedOffset, setSelectedOffset] = useState<number | null>(data.byteLength > 0 ? 0 : null);
  const [jumpInput, setJumpInput] = useState('');

  useEffect(() => {
    setPage(0);
    setSelectedOffset(data.byteLength > 0 ? 0 : null);
    setJumpInput('');
  }, [node.id, data.byteLength]);

  const pageStart = page * BYTES_PER_PAGE;
  const pageEnd = Math.min(data.byteLength, pageStart + BYTES_PER_PAGE);
  const rowCount = Math.ceil((pageEnd - pageStart) / BYTES_PER_ROW);

  const interpreted = useMemo(() => {
    if (selectedOffset === null || selectedOffset < 0 || selectedOffset >= data.byteLength) {
      return null;
    }
    const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    const remain = data.byteLength - selectedOffset;
    const u8 = data[selectedOffset];
    const i8 = view.getInt8(selectedOffset);
    const u16 = remain >= 2 ? view.getUint16(selectedOffset, true) : null;
    const i16 = remain >= 2 ? view.getInt16(selectedOffset, true) : null;
    const u32 = remain >= 4 ? view.getUint32(selectedOffset, true) : null;
    const i32 = remain >= 4 ? view.getInt32(selectedOffset, true) : null;
    const f32 = remain >= 4 ? view.getFloat32(selectedOffset, true) : null;
    const ascii = u8 >= 32 && u8 <= 126 ? String.fromCharCode(u8) : '.';
    const binary = u8.toString(2).padStart(8, '0');
    return { u8, i8, u16, i16, u32, i32, f32, ascii, binary };
  }, [data, selectedOffset]);

  const handleJump = () => {
    const clean = jumpInput.trim().replace(/^0x/i, '');
    if (!clean) return;
    const val = parseInt(clean, 16);
    if (Number.isNaN(val) || val < 0 || val >= data.byteLength) return;
    const targetPage = Math.floor(val / BYTES_PER_PAGE);
    setPage(targetPage);
    setSelectedOffset(val);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-[#0C0E12]">
      {/* Toolbar */}
      <div className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 bg-[#12151B] border-b border-[#1E232D] shrink-0">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={jumpInput}
            onChange={(e) => setJumpInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleJump()}
            placeholder={t.hexJump}
            className="w-44 h-7 px-2.5 text-[11.5px] font-mono bg-[#0C0E12] text-[#E6E9EF] placeholder-[#5C6478] border border-[#262B38] rounded-md focus:outline-none focus:border-[#D99B26]/70"
          />
          <button
            type="button"
            onClick={handleJump}
            className="px-2.5 h-7 text-[11.5px] font-medium text-[#E6E9EF] bg-[#181C24] hover:bg-[#222733] border border-[#2C3342] rounded-md transition-colors cursor-pointer"
          >
            {t.hexJumpBtn}
          </button>
          <span className="text-[11px] font-mono tabular-nums text-[#737C91] pl-1">
            {formatBytes(data.byteLength)}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={page <= 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            className="inline-flex items-center gap-1 px-2 h-7 text-[11.5px] text-[#C8CEDB] bg-[#181C24] hover:bg-[#222733] border border-[#262B38] rounded-md cursor-pointer disabled:opacity-35 disabled:pointer-events-none"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>{t.hexPrevPage}</span>
          </button>
          <span className="text-[11px] font-mono tabular-nums text-[#8B93A7] px-1.5 whitespace-nowrap">
            {t.hexPageOf} {page + 1}/{totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages - 1}
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            className="inline-flex items-center gap-1 px-2 h-7 text-[11.5px] text-[#C8CEDB] bg-[#181C24] hover:bg-[#222733] border border-[#262B38] rounded-md cursor-pointer disabled:opacity-35 disabled:pointer-events-none"
          >
            <span>{t.hexNextPage}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Column headers */}
      <div className="px-4 py-1.5 bg-[#0F1218] border-b border-[#1E232D] font-mono text-[10.5px] text-[#5C6478] flex items-center gap-4 shrink-0 select-none">
        <span className="w-[74px] shrink-0">{t.hexOffset}</span>
        <div className="flex gap-1.5 w-[396px] shrink-0">
          {Array.from({ length: 16 }).map((_, i) => (
            <span key={i} className={`w-[19px] text-center ${i === 8 ? 'ml-2' : ''}`}>
              {i.toString(16).toUpperCase().padStart(2, '0')}
            </span>
          ))}
        </div>
        <span>ASCII</span>
      </div>

      {/* Hex rows */}
      <div className="flex-1 overflow-auto font-mono text-[12px] leading-[22px] px-4 py-2 select-none">
        {data.byteLength === 0 ? (
          <div className="py-10 text-center text-[#5C6478] font-sans text-[12.5px]">0 B</div>
        ) : (
          Array.from({ length: rowCount }).map((_, r) => {
            const rowOffset = pageStart + r * BYTES_PER_ROW;
            const len = Math.min(BYTES_PER_ROW, data.byteLength - rowOffset);
            return (
              <div key={rowOffset} className="flex items-center gap-4 hover:bg-[#141820] rounded px-1 -mx-1">
                <span className="w-[74px] shrink-0 text-[#667085] tabular-nums">
                  {rowOffset.toString(16).toUpperCase().padStart(8, '0')}
                </span>

                <div className="flex gap-1.5 w-[396px] shrink-0">
                  {Array.from({ length: BYTES_PER_ROW }).map((_, c) => {
                    if (c >= len) {
                      return <span key={c} className={`w-[19px] ${c === 8 ? 'ml-2' : ''}`} />;
                    }
                    const byteOffset = rowOffset + c;
                    const val = data[byteOffset];
                    const isSelected = selectedOffset === byteOffset;
                    return (
                      <span
                        key={c}
                        onClick={() => setSelectedOffset(byteOffset)}
                        className={`w-[19px] text-center rounded-[2px] cursor-pointer transition-colors ${
                          c === 8 ? 'ml-2' : ''
                        } ${
                          isSelected
                            ? 'bg-[#D99B26] text-[#0C0E12] font-semibold'
                            : val === 0
                            ? 'text-[#3D4557]'
                            : 'text-[#C8CEDB] hover:bg-[#232938]'
                        }`}
                      >
                        {val.toString(16).toUpperCase().padStart(2, '0')}
                      </span>
                    );
                  })}
                </div>

                <div className="flex whitespace-pre">
                  {Array.from({ length: len }).map((_, c) => {
                    const byteOffset = rowOffset + c;
                    const val = data[byteOffset];
                    const ch = val >= 32 && val <= 126 ? String.fromCharCode(val) : '·';
                    const isSelected = selectedOffset === byteOffset;
                    return (
                      <span
                        key={c}
                        onClick={() => setSelectedOffset(byteOffset)}
                        className={`cursor-pointer ${
                          isSelected
                            ? 'bg-[#D99B26] text-[#0C0E12] font-semibold'
                            : val >= 32 && val <= 126
                            ? 'text-[#9AA3B7]'
                            : 'text-[#3D4557]'
                        }`}
                      >
                        {ch}
                      </span>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Bottom Data Interpreter bar */}
      <div className="px-4 py-2.5 bg-[#12151B] border-t border-[#1E232D] shrink-0">
        {interpreted && selectedOffset !== null ? (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px] font-mono tabular-nums">
            <span className="text-[#D99B26] font-medium">
              0x{selectedOffset.toString(16).toUpperCase().padStart(8, '0')}
            </span>
            <span>
              <span className="text-[#5C6478] mr-1">{t.hexUnsigned8}:</span>
              <span className="text-[#E6E9EF]">{interpreted.u8}</span>
            </span>
            <span>
              <span className="text-[#5C6478] mr-1">{t.hexSigned8}:</span>
              <span className="text-[#E6E9EF]">{interpreted.i8}</span>
            </span>
            <span>
              <span className="text-[#5C6478] mr-1">{t.hexUnsigned16}:</span>
              <span className="text-[#E6E9EF]">{interpreted.u16 ?? '—'}</span>
            </span>
            <span>
              <span className="text-[#5C6478] mr-1">{t.hexSigned16}:</span>
              <span className="text-[#E6E9EF]">{interpreted.i16 ?? '—'}</span>
            </span>
            <span>
              <span className="text-[#5C6478] mr-1">{t.hexUnsigned32}:</span>
              <span className="text-[#E6E9EF]">{interpreted.u32 ?? '—'}</span>
            </span>
            <span>
              <span className="text-[#5C6478] mr-1">{t.hexSigned32}:</span>
              <span className="text-[#E6E9EF]">{interpreted.i32 ?? '—'}</span>
            </span>
            <span>
              <span className="text-[#5C6478] mr-1">{t.hexFloat32}:</span>
              <span className="text-[#E6E9EF]">
                {interpreted.f32 !== null && Number.isFinite(interpreted.f32)
                  ? interpreted.f32.toPrecision(5)
                  : '—'}
              </span>
            </span>
            <span>
              <span className="text-[#5C6478] mr-1">{t.hexAscii}:</span>
              <span className="text-[#E6E9EF]">'{interpreted.ascii}'</span>
            </span>
            <span>
              <span className="text-[#5C6478] mr-1">{t.hexBinary}:</span>
              <span className="text-[#E6E9EF]">{interpreted.binary}</span>
            </span>
          </div>
        ) : (
          <div className="text-[11.5px] text-[#5C6478]">{t.hexSelectByteHint}</div>
        )}
      </div>
    </div>
  );
}
