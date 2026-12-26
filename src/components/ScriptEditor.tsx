import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { RotateCcw, Save, Search } from 'lucide-react';
import { decodeBytesToText, encodeTextToBytes, getEncodingLabel } from '../core/textCodec';
import { getExtension, type TextEncoding, type VfsNode } from '../core/types';
import type { Translations } from '../i18n/translations';

interface ScriptEditorProps {
  t: Translations;
  node: VfsNode;
  defaultEncoding: TextEncoding;
  onSaveText: (nodeId: string, bytes: Uint8Array) => void;
  onDirtyChange: (dirty: boolean) => void;
}

const DAEDALUS_KEYWORDS = new Set([
  'instance', 'prototype', 'class', 'func', 'var', 'const', 'return',
  'if', 'else', 'int', 'float', 'string', 'void', 'true', 'false', 'null',
]);

function highlightLine(line: string, ext: string): ReactNode {
  if (ext === '.INI' || ext === '.CFG') {
    const trimmed = line.trim();
    if (trimmed.startsWith(';') || trimmed.startsWith('#')) {
      return <span className="text-[#5F697F] italic">{line}</span>;
    }
    if (/^\[[^\]]+\]$/.test(trimmed)) {
      return <span className="text-[#D99B26] font-medium">{line}</span>;
    }
    const eqIdx = line.indexOf('=');
    if (eqIdx > 0) {
      return (
        <>
          <span className="text-[#7AA2F7]">{line.slice(0, eqIdx)}</span>
          <span className="text-[#6B7489]">=</span>
          <span className="text-[#B8D8A3]">{line.slice(eqIdx + 1)}</span>
        </>
      );
    }
    return line;
  }

  // Daedalus (.D / .SRC) & general text highlighting
  if (ext === '.D' || ext === '.SRC') {
    const commentIdx = line.indexOf('//');
    // Ignore // inside strings roughly
    let splitIdx = -1;
    let inQuote = false;
    for (let i = 0; i < line.length - 1; i++) {
      if (line[i] === '"') inQuote = !inQuote;
      if (!inQuote && line[i] === '/' && line[i + 1] === '/') {
        splitIdx = i;
        break;
      }
    }
    const codePart = splitIdx !== -1 ? line.slice(0, splitIdx) : commentIdx === 0 ? '' : line;
    const commentPart = splitIdx !== -1 ? line.slice(splitIdx) : commentIdx === 0 ? line : '';

    const tokens = codePart.split(/("[^"]*"|\b[A-Za-z_][A-Za-z0-9_]*\b|[0-9]+(?:\.[0-9]+)?)/g);

    return (
      <>
        {tokens.map((tok, i) => {
          if (!tok) return null;
          if (tok.startsWith('"')) {
            return (
              <span key={i} className="text-[#9ECE6A]">
                {tok}
              </span>
            );
          }
          if (DAEDALUS_KEYWORDS.has(tok.toLowerCase())) {
            return (
              <span key={i} className="text-[#D99B26]">
                {tok}
              </span>
            );
          }
          if (/^[0-9]+(?:\.[0-9]+)?$/.test(tok)) {
            return (
              <span key={i} className="text-[#E0AF68]">
                {tok}
              </span>
            );
          }
          if (tok.startsWith('AI_') || tok.startsWith('Npc_') || tok.startsWith('Wld_') || tok.startsWith('B_')) {
            return (
              <span key={i} className="text-[#7AA2F7]">
                {tok}
              </span>
            );
          }
          return <span key={i}>{tok}</span>;
        })}
        {commentPart && <span className="text-[#5F697F] italic">{commentPart}</span>}
      </>
    );
  }

  return line;
}

const MAX_SAFE_TEXT_BYTES = 512 * 1024;

export function ScriptEditor({
  t,
  node,
  defaultEncoding,
  onSaveText,
  onDirtyChange,
}: ScriptEditorProps) {
  const [encoding, setEncoding] = useState<TextEncoding>(defaultEncoding);
  const [text, setText] = useState('');
  const [originalText, setOriginalText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [forceOpenLarge, setForceOpenLarge] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const highlightRef = useRef<HTMLPreElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);

  const data = node.data;
  const ext = getExtension(node.name);
  const isTooLarge = (data?.byteLength ?? 0) > MAX_SAFE_TEXT_BYTES;

  // Detect if binary (contains null bytes in first 512 bytes)
  const looksBinary = useMemo(() => {
    if (!data) return false;
    const sample = data.subarray(0, Math.min(512, data.length));
    for (let i = 0; i < sample.length; i++) {
      if (sample[i] === 0) return true;
    }
    return false;
  }, [data]);

  useEffect(() => {
    setForceOpenLarge(false);
    setSearchQuery('');
  }, [node.id]);

  useEffect(() => {
    if (!data || ((isTooLarge || looksBinary) && !forceOpenLarge)) {
      setText('');
      setOriginalText('');
      onDirtyChange(false);
      return;
    }
    const decoded = decodeBytesToText(data, encoding);
    setText(decoded);
    setOriginalText(decoded);
    onDirtyChange(false);
  }, [node.id, data, encoding, isTooLarge, looksBinary, forceOpenLarge, onDirtyChange]);

  const isDirty = text !== originalText;

  useEffect(() => {
    onDirtyChange(isDirty);
  }, [isDirty, onDirtyChange]);

  const lines = useMemo(() => text.split('\n'), [text]);

  const matchCount = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return 0;
    const hay = text.toLowerCase();
    let count = 0;
    let pos = 0;
    while ((pos = hay.indexOf(q, pos)) !== -1) {
      count++;
      pos += q.length;
    }
    return count;
  }, [text, searchQuery]);

  const handleSave = () => {
    const encoded = encodeTextToBytes(text, encoding);
    onSaveText(node.id, encoded);
    setOriginalText(text);
    onDirtyChange(false);
  };

  const handleRevert = () => {
    setText(originalText);
    onDirtyChange(false);
  };

  const handleScroll = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    if (highlightRef.current) {
      highlightRef.current.scrollTop = ta.scrollTop;
      highlightRef.current.scrollLeft = ta.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = ta.scrollTop;
    }
  };

  if ((isTooLarge || looksBinary) && !forceOpenLarge) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
        <p className="text-[13px] text-[#C8CEDB] max-w-md mb-4">{t.textLargeFileWarn}</p>
        <button
          type="button"
          onClick={() => setForceOpenLarge(true)}
          className="px-4 py-2 text-[12.5px] font-medium text-[#E6E9EF] bg-[#181C24] hover:bg-[#222733] border border-[#2C3342] rounded-md transition-colors cursor-pointer"
        >
          {t.textOpenAnyway}
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-[#0C0E12]">
      {/* Editor toolbar */}
      <div className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 bg-[#12151B] border-b border-[#1E232D] shrink-0">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5">
            <span className="text-[11.5px] text-[#737C91]">{t.textEncoding}:</span>
            <select
              value={encoding}
              onChange={(e) => setEncoding(e.target.value as TextEncoding)}
              className="h-7 px-2 text-[11.5px] font-mono bg-[#0C0E12] text-[#E6E9EF] border border-[#262B38] rounded-md focus:outline-none focus:border-[#D99B26]/70"
            >
              {(['windows-1250', 'windows-1252', 'windows-1251', 'utf-8'] as TextEncoding[]).map((enc) => (
                <option key={enc} value={enc}>
                  {getEncodingLabel(enc)}
                </option>
              ))}
            </select>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#5C6478] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.textSearchPlaceholder}
              className="w-44 h-7 pl-7 pr-12 text-[11.5px] bg-[#0C0E12] text-[#E6E9EF] placeholder-[#5C6478] border border-[#262B38] rounded-md focus:outline-none focus:border-[#D99B26]/70"
            />
            {searchQuery.trim() && (
              <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-mono tabular-nums text-[#8B93A7]">
                {matchCount}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isDirty && (
            <span className="text-[11px] font-medium text-[#D99B26] pr-1">
              {t.textModified}
            </span>
          )}
          <button
            type="button"
            onClick={handleRevert}
            disabled={!isDirty}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[12px] font-medium text-[#C8CEDB] bg-[#181C24] hover:bg-[#222733] border border-[#2C3342] rounded-md transition-colors cursor-pointer disabled:opacity-35 disabled:pointer-events-none"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t.textRevert}</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!isDirty}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[12px] font-semibold text-[#0C0E12] bg-[#D99B26] hover:bg-[#E5AA38] rounded-md transition-colors cursor-pointer disabled:opacity-35 disabled:pointer-events-none"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{t.textSaveChanges}</span>
          </button>
        </div>
      </div>

      {/* Code editor body */}
      <div className="flex-1 flex min-h-0 overflow-hidden font-mono text-[12.5px] leading-[1.6]">
        {/* Line numbers */}
        <div
          ref={gutterRef}
          className="w-12 py-3 pr-2.5 pl-2 bg-[#0F1218] border-r border-[#1E232D] text-right text-[#4E566A] select-none overflow-hidden shrink-0 tabular-nums"
        >
          {lines.map((_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>

        {/* Highlighted overlay + editable transparent textarea */}
        <div className="relative flex-1 min-w-0 overflow-hidden">
          <pre
            ref={highlightRef}
            aria-hidden="true"
            className="absolute inset-0 m-0 p-3 font-mono text-[12.5px] leading-[1.6] text-[#DCE1EB] whitespace-pre overflow-hidden pointer-events-none tab-size-4"
            style={{ tabSize: 4 }}
          >
            {lines.map((line, i) => (
              <div key={i} className="min-h-[1.6em]">
                {line ? highlightLine(line, ext) : ' '}
              </div>
            ))}
          </pre>

          <textarea
            ref={textareaRef}
            value={text}
            spellCheck={false}
            onChange={(e) => setText(e.target.value)}
            onScroll={handleScroll}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
                e.preventDefault();
                if (isDirty) handleSave();
              } else if (e.key === 'Tab') {
                e.preventDefault();
                const ta = e.currentTarget;
                const start = ta.selectionStart;
                const end = ta.selectionEnd;
                const next = text.slice(0, start) + '\t' + text.slice(end);
                setText(next);
                requestAnimationFrame(() => {
                  ta.selectionStart = ta.selectionEnd = start + 1;
                });
              }
            }}
            style={{ tabSize: 4 }}
            className="absolute inset-0 w-full h-full m-0 p-3 font-mono text-[12.5px] leading-[1.6] bg-transparent text-transparent caret-[#D99B26] whitespace-pre overflow-auto resize-none focus:outline-none selection:bg-[#D99B26]/30 selection:text-transparent"
          />
        </div>
      </div>

      {/* Tiny editor footer */}
      <div className="h-6 px-3 bg-[#12151B] border-t border-[#1E232D] flex items-center justify-between text-[11px] font-mono tabular-nums text-[#737C91] shrink-0">
        <span>
          {lines.length} {t.textLines} · {text.length} {t.textChars}
        </span>
        <span>{getEncodingLabel(encoding)}</span>
      </div>
    </div>
  );
}
