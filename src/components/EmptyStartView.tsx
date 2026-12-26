import { useState, type DragEvent } from 'react';
import { Binary, FileCode2, FilePlus2, FolderOpen, Image as ImageIcon, Package, Upload } from 'lucide-react';
import type { Translations } from '../i18n/translations';

interface EmptyStartViewProps {
  t: Translations;
  onOpenArchive: () => void;
  onCreateArchive: () => void;
  onLoadSample: () => void;
  onDropVdfFile: (file: File) => void;
}

export function EmptyStartView({
  t,
  onOpenArchive,
  onCreateArchive,
  onLoadSample,
  onDropVdfFile,
}: EmptyStartViewProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onDropVdfFile(file);
  };

  return (
    <main
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="flex-1 flex flex-col items-center justify-center p-8 overflow-y-auto bg-[#0C0E12]"
    >
      <div className="w-full max-w-3xl">
        {/* Heading block */}
        <div className="mb-8">
          <h1 className="font-[var(--font-display)] text-3xl sm:text-4xl font-semibold tracking-tight text-[#F1F3F7] mb-3 [text-wrap:balance]">
            {t.emptyTitle}
          </h1>
          <p className="text-[15px] leading-relaxed text-[#8B93A7] max-w-2xl">
            {t.emptySubtitle}
          </p>
        </div>

        {/* Interactive dropzone */}
        <div
          className={`rounded-xl border border-dashed p-10 flex flex-col items-center justify-center text-center transition-colors duration-200 ${
            isDragging
              ? 'border-[#D99B26] bg-[#18150E]'
              : 'border-[#2E3545] bg-[#12151B] hover:border-[#3E475C]'
          }`}
        >
          <div
            className={`w-12 h-12 rounded-lg flex items-center justify-center mb-4 border transition-colors ${
              isDragging
                ? 'border-[#D99B26]/60 bg-[#D99B26]/10 text-[#E5AA38]'
                : 'border-[#262B38] bg-[#181C24] text-[#8B93A7]'
            }`}
          >
            <Upload className="w-5 h-5" />
          </div>

          <p className="text-[14px] font-medium text-[#E6E9EF] mb-6">{t.emptyDropHint}</p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onOpenArchive}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-[13px] font-semibold text-[#0C0E12] bg-[#D99B26] hover:bg-[#E5AA38] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FolderOpen className="w-4 h-4" />
              <span>{t.emptyOpenBtn}</span>
            </button>

            <button
              type="button"
              onClick={onCreateArchive}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-[13px] font-medium text-[#E6E9EF] bg-[#181C24] hover:bg-[#222733] border border-[#2C3342] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FilePlus2 className="w-4 h-4 text-[#8B93A7]" />
              <span>{t.emptyNewBtn}</span>
            </button>

            <button
              type="button"
              onClick={onLoadSample}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-[13px] font-medium text-[#D99B26] hover:text-[#E5AA38] bg-transparent hover:bg-[#1E1A12] border border-[#3E331A] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Package className="w-4 h-4" />
              <span>{t.emptySampleBtn}</span>
            </button>
          </div>
        </div>

        {/* Clean hairline-divided feature summary (no card boxes) */}
        <div className="mt-10 pt-8 border-t border-[#1F2430] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <div className="flex items-center gap-2 text-[13px] font-medium text-[#E6E9EF] mb-1.5">
              <Package className="w-4 h-4 text-[#D99B26] shrink-0" />
              <span>{t.emptyFeatureVdfTitle}</span>
            </div>
            <p className="text-[12.5px] leading-relaxed text-[#7E879C]">{t.emptyFeatureVdfDesc}</p>
          </div>

          <div>
            <div className="flex items-center gap-2 text-[13px] font-medium text-[#E6E9EF] mb-1.5">
              <ImageIcon className="w-4 h-4 text-[#D99B26] shrink-0" />
              <span>{t.emptyFeatureTexTitle}</span>
            </div>
            <p className="text-[12.5px] leading-relaxed text-[#7E879C]">{t.emptyFeatureTexDesc}</p>
          </div>

          <div>
            <div className="flex items-center gap-2 text-[13px] font-medium text-[#E6E9EF] mb-1.5">
              <FileCode2 className="w-4 h-4 text-[#D99B26] shrink-0" />
              <span>{t.emptyFeatureScriptTitle}</span>
            </div>
            <p className="text-[12.5px] leading-relaxed text-[#7E879C]">{t.emptyFeatureScriptDesc}</p>
          </div>

          <div>
            <div className="flex items-center gap-2 text-[13px] font-medium text-[#E6E9EF] mb-1.5">
              <Binary className="w-4 h-4 text-[#D99B26] shrink-0" />
              <span>{t.emptyFeatureHexTitle}</span>
            </div>
            <p className="text-[12.5px] leading-relaxed text-[#7E879C]">{t.emptyFeatureHexDesc}</p>
          </div>
        </div>
      </div>
    </main>
  );
}
