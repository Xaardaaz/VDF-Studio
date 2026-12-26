import { useState } from 'react';
import { Clock, Download, PanelRightClose } from 'lucide-react';
import {
  dateToDosTimestamp,
  formatDosTimestamp,
  fromDateTimeInputValue,
  getOverrideDosTimestamp,
  toDateTimeInputValue,
} from '../core/dosTime';
import { formatBytes, type GothicVersion, type VfsArchive, type VfsNode, type ZtexHeader } from '../core/types';
import { computeArchiveStats } from '../core/vdf';
import type { Translations } from '../i18n/translations';

interface InspectorPanelProps {
  t: Translations;
  archive: VfsArchive;
  selectedNode: VfsNode | null;
  selectedPath: string;
  selectedZtex: ZtexHeader | null;
  onUpdateHeader: (patch: Partial<VfsArchive['header']>) => void;
  onSaveArchive: () => void;
  onCollapse: () => void;
}

export function InspectorPanel({
  t,
  archive,
  selectedNode,
  selectedPath,
  selectedZtex,
  onUpdateHeader,
  onSaveArchive,
  onCollapse,
}: InspectorPanelProps) {
  const [tab, setTab] = useState<'archive' | 'file'>('archive');
  const stats = computeArchiveStats(archive.root);
  const effectiveTab = selectedNode ? tab : 'archive';

  return (
    <aside className="flex flex-col w-full h-full bg-[#12151B] border-l border-[#262B38] overflow-hidden">
      {/* Header + segmented tabs */}
      <div className="h-10 px-3 flex items-center justify-between border-b border-[#1E232D] shrink-0">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setTab('archive')}
            className={`px-2 py-1 text-[12px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
              effectiveTab === 'archive'
                ? 'text-[#F1F3F7] bg-[#1E232D]'
                : 'text-[#737C91] hover:text-[#C8CEDB]'
            }`}
          >
            {t.inspectorArchiveTab}
          </button>
          <button
            type="button"
            onClick={() => setTab('file')}
            disabled={!selectedNode}
            className={`px-2 py-1 text-[12px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap disabled:opacity-35 disabled:pointer-events-none ${
              effectiveTab === 'file'
                ? 'text-[#F1F3F7] bg-[#1E232D]'
                : 'text-[#737C91] hover:text-[#C8CEDB]'
            }`}
          >
            {t.inspectorFileTab}
          </button>
        </div>

        <button
          type="button"
          onClick={onCollapse}
          title={t.propHideInspector}
          className="p-1 text-[#737C91] hover:text-[#E6E9EF] hover:bg-[#1E232D] rounded transition-colors cursor-pointer"
        >
          <PanelRightClose className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-5">
        {effectiveTab === 'archive' ? (
          <>
            {/* Game format */}
            <div className="space-y-1.5">
              <label className="block text-[11.5px] font-medium text-[#8B93A7]">
                {t.propGameFormat}
              </label>
              <div className="grid grid-cols-2 gap-1 p-0.5 bg-[#0C0E12] border border-[#262B38] rounded-md">
                {(['G1', 'G2'] as GothicVersion[]).map((ver) => {
                  const active = archive.header.version === ver;
                  return (
                    <button
                      key={ver}
                      type="button"
                      onClick={() => onUpdateHeader({ version: ver })}
                      className={`py-1.5 text-[12px] font-medium rounded-[4px] transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#1E232D] text-[#F1F3F7]'
                          : 'text-[#737C91] hover:text-[#C8CEDB]'
                      }`}
                    >
                      {ver === 'G1' ? 'Gothic 1' : 'Gothic 2'}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] font-mono text-[#5C6478]">
                {t.propSignature}: PSVDSC_V2.00 {archive.header.version === 'G1' ? '\\r\\n\\r\\n' : '\\n\\r\\n\\r'}
              </p>
            </div>

            {/* Header Comment */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[11.5px] font-medium text-[#8B93A7]">
                  {t.propComment}
                </label>
                <span className="text-[10.5px] font-mono tabular-nums text-[#5C6478]">
                  {archive.header.comment.length}/256
                </span>
              </div>
              <textarea
                value={archive.header.comment}
                maxLength={256}
                rows={4}
                onChange={(e) => onUpdateHeader({ comment: e.target.value })}
                className="w-full p-2 text-[12px] font-mono bg-[#0C0E12] text-[#E6E9EF] border border-[#262B38] rounded-md resize-none focus:outline-none focus:border-[#D99B26]/70"
              />
            </div>

            {/* DOS Timestamp */}
            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#8B93A7]">
                <Clock className="w-3.5 h-3.5 text-[#5C6478]" />
                <span>{t.propTimestamp}</span>
              </label>
              <input
                type="datetime-local"
                value={toDateTimeInputValue(archive.header.timestamp)}
                onChange={(e) => {
                  const dos = fromDateTimeInputValue(e.target.value);
                  if (dos !== null) onUpdateHeader({ timestamp: dos });
                }}
                className="w-full h-8 px-2 text-[11.5px] font-mono tabular-nums bg-[#0C0E12] text-[#E6E9EF] border border-[#262B38] rounded-md focus:outline-none focus:border-[#D99B26]/70 [color-scheme:dark]"
              />
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onUpdateHeader({ timestamp: dateToDosTimestamp(new Date()) })}
                  className="flex-1 py-1 text-[11px] font-medium text-[#C8CEDB] bg-[#181C24] hover:bg-[#222733] border border-[#262B38] rounded transition-colors cursor-pointer"
                >
                  {t.propSetNow}
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateHeader({ timestamp: getOverrideDosTimestamp() })}
                  className="flex-1 py-1 text-[11px] font-medium text-[#D99B26] bg-[#1A160D] hover:bg-[#251F12] border border-[#3E331A] rounded transition-colors cursor-pointer"
                >
                  {t.propSet2039}
                </button>
              </div>
              <p className="text-[10.5px] font-mono tabular-nums text-[#5C6478]">
                {formatDosTimestamp(archive.header.timestamp)} · 0x
                {archive.header.timestamp.toString(16).toUpperCase().padStart(8, '0')}
              </p>
            </div>

            {/* Archive metrics table */}
            <div className="pt-4 border-t border-[#1E232D] space-y-2 text-[12px]">
              <div className="flex justify-between">
                <span className="text-[#737C91]">{t.propEntries}</span>
                <span className="font-mono tabular-nums text-[#E6E9EF]">{stats.entries}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#737C91]">{t.propFiles}</span>
                <span className="font-mono tabular-nums text-[#E6E9EF]">{stats.files}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#737C91]">{t.propDirs}</span>
                <span className="font-mono tabular-nums text-[#E6E9EF]">{stats.dirs}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#737C91]">{t.propDataSize}</span>
                <span className="font-mono tabular-nums text-[#E6E9EF]">{formatBytes(stats.totalBytes)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#737C91]">{t.propCatalogOffset}</span>
                <span className="font-mono tabular-nums text-[#E6E9EF]">
                  0x{archive.header.catalogOffset.toString(16).toUpperCase().padStart(4, '0')}
                </span>
              </div>
            </div>

            {/* Primary Save button */}
            <button
              type="button"
              onClick={onSaveArchive}
              className="w-full inline-flex items-center justify-center gap-2 py-2 text-[12.5px] font-semibold text-[#0C0E12] bg-[#D99B26] hover:bg-[#E5AA38] rounded-md transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t.propSaveArchiveAs}</span>
            </button>
          </>
        ) : selectedNode ? (
          <>
            <div className="space-y-2.5 text-[12px]">
              <div>
                <div className="text-[11px] text-[#737C91] mb-0.5">{t.propFileName}</div>
                <div className="font-mono text-[12px] text-[#F1F3F7] break-all">{selectedNode.name}</div>
              </div>
              <div>
                <div className="text-[11px] text-[#737C91] mb-0.5">{t.propPath}</div>
                <div className="font-mono text-[11px] text-[#A9B1C3] break-all">
                  /{selectedPath || selectedNode.name}
                </div>
              </div>
            </div>

            <div className="pt-3.5 border-t border-[#1E232D] space-y-2 text-[12px]">
              {selectedNode.type === 'file' && (
                <div className="flex justify-between">
                  <span className="text-[#737C91]">{t.propSize}</span>
                  <span className="font-mono tabular-nums text-[#E6E9EF]">
                    {formatBytes(selectedNode.data?.byteLength ?? 0)}
                  </span>
                </div>
              )}
              {selectedNode.originalOffset !== undefined && (
                <div className="flex justify-between">
                  <span className="text-[#737C91]">{t.propOffset}</span>
                  <span className="font-mono tabular-nums text-[#E6E9EF]">
                    0x{selectedNode.originalOffset.toString(16).toUpperCase().padStart(8, '0')}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#737C91]">{t.propAttributes}</span>
                <span className="font-mono tabular-nums text-[#E6E9EF]">
                  0x{(selectedNode.attributes ?? 0).toString(16).toUpperCase().padStart(2, '0')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#737C91]">{t.propModified}</span>
                <span className={selectedNode.isModified ? 'text-[#D99B26]' : 'text-[#8B93A7]'}>
                  {selectedNode.isModified ? t.propYes : t.propNo}
                </span>
              </div>
            </div>

            {selectedZtex && (
              <div className="pt-4 border-t border-[#1E232D] space-y-2 text-[12px]">
                <div className="text-[11.5px] font-medium text-[#C8CEDB] mb-2">ZTEX (-C.TEX)</div>
                <div className="flex justify-between">
                  <span className="text-[#737C91]">{t.texFormat}</span>
                  <span className="font-mono text-[#D99B26]">{selectedZtex.formatName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#737C91]">{t.texDimensions}</span>
                  <span className="font-mono tabular-nums text-[#E6E9EF]">
                    {selectedZtex.width}×{selectedZtex.height}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#737C91]">{t.propRefSize}</span>
                  <span className="font-mono tabular-nums text-[#E6E9EF]">
                    {selectedZtex.refWidth}×{selectedZtex.refHeight}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#737C91]">{t.texMipmaps}</span>
                  <span className="font-mono tabular-nums text-[#E6E9EF]">{selectedZtex.mipmapCount}</span>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[#737C91]">{t.texAverageColor}</span>
                  <div className="flex items-center gap-2">
                    <span
                      className="w-4 h-4 rounded-[3px] border border-[#343B4D] shrink-0"
                      style={{
                        backgroundColor: `rgba(${selectedZtex.averageColor.r}, ${selectedZtex.averageColor.g}, ${selectedZtex.averageColor.b}, ${selectedZtex.averageColor.a / 255})`,
                      }}
                    />
                    <span className="font-mono tabular-nums text-[11px] text-[#C8CEDB]">
                      {`#${selectedZtex.averageColor.r.toString(16).padStart(2, '0')}${selectedZtex.averageColor.g.toString(16).padStart(2, '0')}${selectedZtex.averageColor.b.toString(16).padStart(2, '0')}`.toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </>
        ) : null}
      </div>
    </aside>
  );
}
