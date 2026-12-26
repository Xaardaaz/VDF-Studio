import { useState } from 'react';
import { X } from 'lucide-react';
import type { GothicVersion } from '../core/types';
import type { Translations } from '../i18n/translations';

interface TextPromptModalProps {
  title: string;
  label: string;
  initialValue: string;
  confirmText: string;
  cancelText: string;
  onCancel: () => void;
  onConfirm: (value: string) => void;
}

export function TextPromptModal({
  title,
  label,
  initialValue,
  confirmText,
  cancelText,
  onCancel,
  onConfirm,
}: TextPromptModalProps) {
  const [val, setVal] = useState(initialValue);

  const submit = () => {
    const trimmed = val.trim();
    if (!trimmed) return;
    onConfirm(trimmed);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-sm bg-[#12151B] border border-[#2C3342] rounded-lg shadow-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[#1E232D] flex items-center justify-between">
          <h2 className="font-[var(--font-display)] text-[14px] font-semibold text-[#F1F3F7]">{title}</h2>
          <button
            type="button"
            onClick={onCancel}
            className="p-1 text-[#737C91] hover:text-[#E6E9EF] rounded hover:bg-[#1E232D] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 space-y-2">
          <label className="block text-[12px] text-[#8B93A7]">{label}</label>
          <input
            type="text"
            autoFocus
            value={val}
            onChange={(e) => setVal(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') submit();
              if (e.key === 'Escape') onCancel();
            }}
            className="w-full h-9 px-3 text-[13px] font-mono bg-[#0C0E12] text-[#F1F3F7] border border-[#2C3342] rounded-md focus:outline-none focus:border-[#D99B26]"
          />
        </div>
        <div className="px-4 py-3 bg-[#0F1218] border-t border-[#1E232D] flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-3 py-1.5 text-[12px] font-medium text-[#C8CEDB] bg-[#181C24] hover:bg-[#222733] border border-[#2C3342] rounded-md cursor-pointer"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={!val.trim()}
            className="px-3.5 py-1.5 text-[12px] font-semibold text-[#0C0E12] bg-[#D99B26] hover:bg-[#E5AA38] disabled:opacity-40 rounded-md cursor-pointer"
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

interface ArchiveSettingsModalProps {
  t: Translations;
  title: string;
  initialFileName: string;
  initialVersion: GothicVersion;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: (fileName: string, version: GothicVersion) => void;
}

export function ArchiveSettingsModal({
  t,
  title,
  initialFileName,
  initialVersion,
  confirmLabel,
  onCancel,
  onConfirm,
}: ArchiveSettingsModalProps) {
  const [name, setName] = useState(initialFileName);
  const [version, setVersion] = useState<GothicVersion>(initialVersion);

  const submit = () => {
    let trimmed = name.trim();
    if (!trimmed) return;
    if (!/\.(vdf|mod)$/i.test(trimmed)) {
      trimmed += '.VDF';
    }
    onConfirm(trimmed, version);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md bg-[#12151B] border border-[#2C3342] rounded-lg shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#1E232D] flex items-center justify-between">
          <h2 className="font-[var(--font-display)] text-[14.5px] font-semibold text-[#F1F3F7]">{title}</h2>
          <button
            type="button"
            onClick={onCancel}
            className="p-1 text-[#737C91] hover:text-[#E6E9EF] rounded hover:bg-[#1E232D] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-4">
          <div className="space-y-1.5">
            <label className="block text-[12px] text-[#8B93A7]">{t.modalFileNameLabel}</label>
            <input
              type="text"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') submit();
                if (e.key === 'Escape') onCancel();
              }}
              className="w-full h-9 px-3 text-[13px] font-mono bg-[#0C0E12] text-[#F1F3F7] border border-[#2C3342] rounded-md focus:outline-none focus:border-[#D99B26]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-[12px] text-[#8B93A7]">{t.propGameFormat}</label>
            <div className="grid grid-cols-2 gap-1 p-0.5 bg-[#0C0E12] border border-[#262B38] rounded-md">
              {(['G1', 'G2'] as GothicVersion[]).map((ver) => {
                const active = version === ver;
                return (
                  <button
                    key={ver}
                    type="button"
                    onClick={() => setVersion(ver)}
                    className={`py-2 text-[12.5px] font-medium rounded-[4px] transition-colors cursor-pointer ${
                      active ? 'bg-[#1E232D] text-[#F1F3F7]' : 'text-[#737C91] hover:text-[#C8CEDB]'
                    }`}
                  >
                    {ver === 'G1' ? 'Gothic 1' : 'Gothic 2'}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <div className="px-5 py-3.5 bg-[#0F1218] border-t border-[#1E232D] flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-1.5 text-[12.5px] font-medium text-[#C8CEDB] bg-[#181C24] hover:bg-[#222733] border border-[#2C3342] rounded-md cursor-pointer"
          >
            {t.modalCancel}
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={!name.trim()}
            className="px-4 py-1.5 text-[12.5px] font-semibold text-[#0C0E12] bg-[#D99B26] hover:bg-[#E5AA38] disabled:opacity-40 rounded-md cursor-pointer"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

interface ConfirmDiscardModalProps {
  t: Translations;
  onCancel: () => void;
  onDiscard: () => void;
}

export function ConfirmDiscardModal({ t, onCancel, onDiscard }: ConfirmDiscardModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-sm bg-[#12151B] border border-[#2C3342] rounded-lg shadow-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[#1E232D]">
          <h2 className="font-[var(--font-display)] text-[14px] font-semibold text-[#F1F3F7]">
            {t.modalUnsavedDiscardTitle}
          </h2>
        </div>
        <p className="p-4 text-[13px] leading-relaxed text-[#B8BFCE]">{t.modalUnsavedDiscardBody}</p>
        <div className="px-4 py-3 bg-[#0F1218] border-t border-[#1E232D] flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-3 py-1.5 text-[12px] font-medium text-[#C8CEDB] bg-[#181C24] hover:bg-[#222733] border border-[#2C3342] rounded-md cursor-pointer"
          >
            {t.modalCancel}
          </button>
          <button
            type="button"
            onClick={onDiscard}
            className="px-3.5 py-1.5 text-[12px] font-semibold text-[#0C0E12] bg-[#EF4444] hover:bg-[#F87171] rounded-md cursor-pointer"
          >
            {t.modalDiscard}
          </button>
        </div>
      </div>
    </div>
  );
}
