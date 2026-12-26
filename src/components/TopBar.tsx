import { Archive, Download, FilePlus2, FolderOpen } from 'lucide-react';
import { LANGUAGE_OPTIONS, type Translations } from '../i18n/translations';
import type { Language } from '../core/types';

interface TopBarProps {
  t: Translations;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  hasArchive: boolean;
  onNew: () => void;
  onOpen: () => void;
  onUnpackZip: () => void;
  onSave: () => void;
}

export function TopBar({
  t,
  language,
  onLanguageChange,
  hasArchive,
  onNew,
  onOpen,
  onUnpackZip,
  onSave,
}: TopBarProps) {
  const activeIdx = Math.max(
    0,
    LANGUAGE_OPTIONS.findIndex((o) => o.code === language),
  );

  return (
    <header className="h-12 shrink-0 flex items-center justify-between gap-8 px-4 bg-[#12151B] border-b border-[#262B38] select-none">
      {/* Zone 1: Single-element brand wordmark */}
      <div className="shrink-0">
        <span className="font-[var(--font-display)] text-[15px] font-semibold tracking-tight text-[#F1F3F7] whitespace-nowrap">
          VDF Studio
        </span>
      </div>

      {/* Zone 2: Concise single-line workspace actions */}
      <nav className="flex items-center gap-1.5 min-w-0">
        <button
          type="button"
          onClick={onNew}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] font-medium text-[#C8CEDB] hover:text-[#F1F3F7] hover:bg-[#1E232D] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D99B26]"
        >
          <FilePlus2 className="w-3.5 h-3.5 text-[#8B93A7]" />
          <span>{t.navNew}</span>
        </button>

        <button
          type="button"
          onClick={onOpen}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] font-medium text-[#C8CEDB] hover:text-[#F1F3F7] hover:bg-[#1E232D] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D99B26]"
        >
          <FolderOpen className="w-3.5 h-3.5 text-[#8B93A7]" />
          <span>{t.navOpen}</span>
        </button>

        <button
          type="button"
          onClick={onUnpackZip}
          disabled={!hasArchive}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] font-medium text-[#C8CEDB] hover:text-[#F1F3F7] hover:bg-[#1E232D] disabled:opacity-35 disabled:pointer-events-none rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D99B26]"
        >
          <Archive className="w-3.5 h-3.5 text-[#8B93A7]" />
          <span>{t.navUnpackZip}</span>
        </button>

        <button
          type="button"
          onClick={onSave}
          disabled={!hasArchive}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[12.5px] font-semibold text-[#0C0E12] bg-[#D99B26] hover:bg-[#E5AA38] disabled:opacity-35 disabled:pointer-events-none rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#F2C363]"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{t.navSave}</span>
        </button>
      </nav>

      {/* Zone 3: Smooth sliding PL | EN | DE | RU language switcher */}
      <div
        role="radiogroup"
        aria-label="Language"
        className="relative grid grid-cols-4 items-center w-[164px] h-7 p-0.5 bg-[#0C0E12] border border-[#262B38] rounded-md shrink-0"
      >
        <div
          aria-hidden="true"
          className="absolute top-0.5 bottom-0.5 left-0.5 rounded-[4px] bg-[#1E232D] border border-[#343B4D] transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
          style={{
            width: 'calc(25% - 1px)',
            transform: `translateX(${activeIdx * 100}%)`,
          }}
        />
        {LANGUAGE_OPTIONS.map((opt) => {
          const active = opt.code === language;
          return (
            <button
              key={opt.code}
              type="button"
              role="radio"
              aria-checked={active}
              title={opt.name}
              onClick={() => onLanguageChange(opt.code)}
              className={`relative z-10 h-full flex items-center justify-center text-[11px] font-mono font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active ? 'text-[#F1F3F7]' : 'text-[#737C91] hover:text-[#C8CEDB]'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </header>
  );
}
