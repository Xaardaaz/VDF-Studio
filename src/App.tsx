import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Binary,
  FileCode2,
  Folder,
  Image as ImageIcon,
  PanelRightOpen,
  X,
} from 'lucide-react';
import { EmptyStartView } from './components/EmptyStartView';
import { FileTreePanel } from './components/FileTreePanel';
import { HexInspector } from './components/HexInspector';
import { InspectorPanel } from './components/InspectorPanel';
import { ReplaceTextureModal } from './components/ReplaceTextureModal';
import { ScriptEditor } from './components/ScriptEditor';
import {
  ArchiveSettingsModal,
  ConfirmDiscardModal,
  TextPromptModal,
} from './components/SimpleModals';
import { TextureViewer } from './components/TextureViewer';
import { TopBar } from './components/TopBar';
import { exportAllTexturesAsPngZip, exportNodeAsZip, triggerDownload } from './core/imageExport';
import { buildSampleGothicArchive } from './core/sampleArchive';
import { detectDefaultEncodingForLanguage } from './core/textCodec';
import {
  formatBytes,
  generateId,
  getDefaultViewerMode,
  type GothicVersion,
  type Language,
  type ToastMessage,
  type VfsArchive,
  type VfsNode,
  type ViewerMode,
  type ZtexHeader,
} from './core/types';
import {
  collectFilesWithPaths,
  computeArchiveStats,
  createEmptyArchive,
  findNodeById,
  insertChildIntoDir,
  parseVdfBuffer,
  removeNodeFromTree,
  serializeVdfArchive,
  updateNodeInTree,
  VDF_ATTR_ARCHIVE,
  VDF_ATTR_DIR,
} from './core/vdf';
import { isZtexBuffer, parseZtexHeader } from './core/ztex';
import { TRANSLATIONS } from './i18n/translations';

const LANG_STORAGE_KEY = 'vdf_studio_lang';

function readStoredLanguage(): Language {
  try {
    const val = localStorage.getItem(LANG_STORAGE_KEY);
    if (val === 'pl' || val === 'en' || val === 'de' || val === 'ru') return val;
  } catch {
    // ignore storage failures
  }
  return 'pl';
}

function collectAllDirIds(root: VfsNode): Set<string> {
  const ids = new Set<string>([root.id]);
  const walk = (nodes?: VfsNode[]) => {
    if (!nodes) return;
    for (const n of nodes) {
      if (n.type === 'dir') {
        ids.add(n.id);
        walk(n.children);
      }
    }
  };
  walk(root.children);
  return ids;
}

function findFirstInterestingFile(root: VfsNode): VfsNode | null {
  const files = collectFilesWithPaths(root);
  if (files.length === 0) return null;
  const tex = files.find((f) => f.node.name.toUpperCase().endsWith('-C.TEX'));
  return (tex ?? files[0]).node;
}

export default function App() {
  const [language, setLanguage] = useState<Language>(readStoredLanguage);
  const t = TRANSLATIONS[language];

  const [archive, setArchive] = useState<VfsArchive | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [viewerMode, setViewerMode] = useState<ViewerMode>('preview');
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [sidebarWidth, setSidebarWidth] = useState(280);
  const [textEditorDirty, setTextEditorDirty] = useState(false);

  // Modals state
  const [showNewModal, setShowNewModal] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [showReplaceModal, setShowReplaceModal] = useState(false);
  const [newFolderDirId, setNewFolderDirId] = useState<string | null>(null);
  const [renameTarget, setRenameTarget] = useState<VfsNode | null>(null);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Hidden file inputs
  const openArchiveInputRef = useRef<HTMLInputElement | null>(null);
  const addFilesInputRef = useRef<HTMLInputElement | null>(null);
  const addFilesTargetDirRef = useRef<string>('root');

  const notify = useCallback((kind: ToastMessage['kind'], text: string) => {
    const id = generateId();
    setToasts((prev) => [...prev.slice(-3), { id, kind, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  const handleLanguageChange = (lang: Language) => {
    setLanguage(lang);
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const selectedEntry = useMemo(() => {
    if (!archive || !selectedId) return null;
    return findNodeById(archive.root, selectedId);
  }, [archive, selectedId]);

  const selectedNode = selectedEntry?.node ?? null;
  const selectedPath = selectedEntry?.path ?? '';

  const selectedZtex: ZtexHeader | null = useMemo(() => {
    if (!selectedNode || selectedNode.type !== 'file' || !selectedNode.data) return null;
    if (!isZtexBuffer(selectedNode.data)) return null;
    try {
      return parseZtexHeader(selectedNode.data);
    } catch {
      return null;
    }
  }, [selectedNode]);

  const stats = useMemo(() => {
    if (!archive) return null;
    return computeArchiveStats(archive.root);
  }, [archive]);

  const guardUnsavedText = (action: () => void) => {
    if (textEditorDirty && viewerMode === 'text') {
      setPendingAction(() => action);
    } else {
      action();
    }
  };

  const openParsedArchive = (parsed: VfsArchive, toastLabel: string) => {
    setArchive(parsed);
    setExpandedIds(collectAllDirIds(parsed.root));
    const initial = findFirstInterestingFile(parsed.root);
    if (initial) {
      setSelectedId(initial.id);
      setViewerMode(getDefaultViewerMode(initial.name, initial.data));
    } else {
      setSelectedId(null);
      setViewerMode('preview');
    }
    setTextEditorDirty(false);
    notify('success', `${toastLabel}: ${parsed.fileName}`);
  };

  const handleOpenVdfFile = async (file: File) => {
    try {
      const buf = await file.arrayBuffer();
      const parsed = parseVdfBuffer(buf, file.name);
      openParsedArchive(parsed, t.toastOpened);
    } catch (err) {
      const msg = err instanceof Error ? err.message : t.toastErrorGeneric;
      notify('error', `${t.toastErrorInvalidVdf}: ${msg}`);
    }
  };

  const handleLoadSample = () => {
    guardUnsavedText(() => {
      try {
        const sample = buildSampleGothicArchive();
        openParsedArchive(sample, t.toastSampleLoaded);
      } catch (err) {
        notify('error', err instanceof Error ? err.message : t.toastErrorGeneric);
      }
    });
  };

  const handleCreateArchive = (fileName: string, version: GothicVersion) => {
    const fresh = createEmptyArchive(fileName, version);
    setShowNewModal(false);
    setArchive(fresh);
    setExpandedIds(new Set([fresh.root.id]));
    setSelectedId(null);
    setTextEditorDirty(false);
    notify('success', `${t.toastCreated}: ${fileName}`);
  };

  const handleSaveArchiveDownload = (fileName: string, version: GothicVersion) => {
    if (!archive) return;
    try {
      const updatedArchive: VfsArchive = {
        ...archive,
        fileName,
        header: { ...archive.header, version },
      };
      const bytes = serializeVdfArchive(updatedArchive);
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/octet-stream' });
      triggerDownload(blob, fileName);
      setArchive({ ...updatedArchive, isDirty: false });
      setShowSaveModal(false);
      notify('success', `${t.toastSavedVdf}: ${fileName} (${formatBytes(bytes.byteLength)})`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : t.toastErrorGeneric);
    }
  };

  const handleUnpackAllZip = async () => {
    if (!archive) return;
    try {
      const zipName = archive.fileName.replace(/\.(vdf|mod)$/i, '') + '.zip';
      const count = await exportNodeAsZip(archive.root, zipName);
      notify('success', `${t.toastExtractedZip}: ${zipName} (${count})`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : t.toastErrorGeneric);
    }
  };

  const handleExportAllTextures = async () => {
    if (!archive) return;
    try {
      const zipName = archive.fileName.replace(/\.(vdf|mod)$/i, '') + '_textures_png.zip';
      const count = await exportAllTexturesAsPngZip(archive.root, zipName);
      if (count === 0) {
        notify('warning', t.toastNoTexturesFound);
      } else {
        notify('success', `${t.toastExportedPngZip}: ${zipName} (${count})`);
      }
    } catch (err) {
      notify('error', err instanceof Error ? err.message : t.toastErrorGeneric);
    }
  };

  const handleExtractNode = async (node: VfsNode) => {
    try {
      if (node.type === 'file' && node.data) {
        const blob = new Blob([node.data.slice().buffer as ArrayBuffer], {
          type: 'application/octet-stream',
        });
        triggerDownload(blob, node.name);
        notify('success', `${t.toastExtractedFile}: ${node.name}`);
      } else if (node.type === 'dir') {
        const zipName = `${node.name || 'archive'}.zip`;
        const count = await exportNodeAsZip(node, zipName);
        notify('success', `${t.toastExtractedZip}: ${zipName} (${count})`);
      }
    } catch (err) {
      notify('error', err instanceof Error ? err.message : t.toastErrorGeneric);
    }
  };

  const handleAddFilesList = async (files: FileList, targetDirId: string) => {
    if (!archive || files.length === 0) return;
    let nextRoot = archive.root;
    let lastAddedId: string | null = null;
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const bytes = new Uint8Array(await f.arrayBuffer());
      const newNode: VfsNode = {
        id: generateId(),
        name: f.name.toUpperCase(),
        type: 'file',
        attributes: VDF_ATTR_ARCHIVE,
        data: bytes,
        isModified: true,
      };
      nextRoot = insertChildIntoDir(nextRoot, targetDirId, newNode);
      lastAddedId = newNode.id;
    }
    setArchive({ ...archive, root: nextRoot, isDirty: true });
    setExpandedIds((prev) => new Set([...prev, targetDirId]));
    if (lastAddedId && files.length === 1) {
      const f = files[0];
      setSelectedId(lastAddedId);
      setViewerMode(getDefaultViewerMode(f.name));
    }
    notify('success', `${t.toastAddedFiles}: ${files.length}`);
  };

  const handleCreateFolder = (folderName: string) => {
    if (!archive || !newFolderDirId) return;
    const newDir: VfsNode = {
      id: generateId(),
      name: folderName.toUpperCase(),
      type: 'dir',
      attributes: VDF_ATTR_DIR,
      children: [],
      isModified: true,
    };
    const nextRoot = insertChildIntoDir(archive.root, newFolderDirId, newDir);
    setArchive({ ...archive, root: nextRoot, isDirty: true });
    setExpandedIds((prev) => new Set([...prev, newFolderDirId, newDir.id]));
    setNewFolderDirId(null);
  };

  const handleRenameNode = (newName: string) => {
    if (!archive || !renameTarget) return;
    const nextRoot = updateNodeInTree(archive.root, renameTarget.id, (n) => ({
      ...n,
      name: newName.toUpperCase(),
      isModified: true,
    }));
    setArchive({ ...archive, root: nextRoot, isDirty: true });
    setRenameTarget(null);
    notify('success', `${t.toastRenamed}: ${newName.toUpperCase()}`);
  };

  const handleDeleteNode = (node: VfsNode) => {
    if (!archive) return;
    const doDelete = () => {
      const nextRoot = removeNodeFromTree(archive.root, node.id);
      setArchive({ ...archive, root: nextRoot, isDirty: true });
      if (selectedId === node.id) {
        setSelectedId(null);
        setTextEditorDirty(false);
      }
      notify('info', `${t.toastDeleted}: ${node.name}`);
    };
    if (selectedId === node.id && textEditorDirty) {
      setPendingAction(() => doDelete);
    } else {
      doDelete();
    }
  };

  const handleSaveScriptText = (nodeId: string, bytes: Uint8Array) => {
    if (!archive) return;
    const nextRoot = updateNodeInTree(archive.root, nodeId, (n) => ({
      ...n,
      data: bytes,
      isModified: true,
    }));
    setArchive({ ...archive, root: nextRoot, isDirty: true });
    notify('success', t.textSavedToast);
  };

  const handleReplaceTextureConfirmed = (compiledBytes: Uint8Array) => {
    if (!archive || !selectedNode) return;
    const nextRoot = updateNodeInTree(archive.root, selectedNode.id, (n) => ({
      ...n,
      data: compiledBytes,
      isModified: true,
    }));
    setArchive({ ...archive, root: nextRoot, isDirty: true });
    setShowReplaceModal(false);
    setViewerMode('preview');
    notify('success', `${t.replaceSuccess}: ${selectedNode.name} (${formatBytes(compiledBytes.byteLength)})`);
  };

  const handleSelectNode = (id: string) => {
    if (id === selectedId || !archive) return;
    guardUnsavedText(() => {
      const found = findNodeById(archive.root, id);
      setSelectedId(id);
      setTextEditorDirty(false);
      if (found && found.node.type === 'file') {
        setViewerMode(getDefaultViewerMode(found.node.name, found.node.data));
      }
    });
  };

  const startResizeSidebar = (e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = sidebarWidth;
    const onMove = (ev: MouseEvent) => {
      const next = Math.min(440, Math.max(210, startW + (ev.clientX - startX)));
      setSidebarWidth(next);
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#0C0E12] text-[#E6E9EF]">
      {/* Hidden file inputs */}
      <input
        ref={openArchiveInputRef}
        type="file"
        accept=".vdf,.mod"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) guardUnsavedText(() => void handleOpenVdfFile(f));
          e.target.value = '';
        }}
      />
      <input
        ref={addFilesInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files) void handleAddFilesList(e.target.files, addFilesTargetDirRef.current);
          e.target.value = '';
        }}
      />

      {/* Top Bar */}
      <TopBar
        t={t}
        language={language}
        onLanguageChange={handleLanguageChange}
        hasArchive={Boolean(archive)}
        onNew={() => guardUnsavedText(() => setShowNewModal(true))}
        onOpen={() => openArchiveInputRef.current?.click()}
        onUnpackZip={() => void handleUnpackAllZip()}
        onSave={() => setShowSaveModal(true)}
      />

      {/* Workspace body */}
      {!archive ? (
        <EmptyStartView
          t={t}
          onOpenArchive={() => openArchiveInputRef.current?.click()}
          onCreateArchive={() => setShowNewModal(true)}
          onLoadSample={handleLoadSample}
          onDropVdfFile={(file) => void handleOpenVdfFile(file)}
        />
      ) : (
        <div className="flex-1 flex min-h-0 overflow-hidden">
          {/* Left resizable Explorer */}
          <div style={{ width: sidebarWidth }} className="shrink-0 h-full min-w-0">
            <FileTreePanel
              t={t}
              root={archive.root}
              selectedId={selectedId}
              expandedIds={expandedIds}
              onToggleExpand={(id) => {
                setExpandedIds((prev) => {
                  const next = new Set(prev);
                  if (next.has(id)) next.delete(id);
                  else next.add(id);
                  return next;
                });
              }}
              onSelect={handleSelectNode}
              onAddFiles={(dirId) => {
                addFilesTargetDirRef.current = dirId;
                addFilesInputRef.current?.click();
              }}
              onNewFolder={(dirId) => setNewFolderDirId(dirId)}
              onExportAllTextures={() => void handleExportAllTextures()}
              onExtractNode={(node) => void handleExtractNode(node)}
              onRenameNode={(node) => setRenameTarget(node)}
              onDeleteNode={handleDeleteNode}
              onDropOsFiles={(files, dirId) => void handleAddFilesList(files, dirId)}
            />
          </div>

          {/* Resize handle */}
          <div
            onMouseDown={startResizeSidebar}
            className="w-[3px] -ml-[1px] z-10 cursor-col-resize hover:bg-[#D99B26]/60 active:bg-[#D99B26] transition-colors shrink-0"
          />

          {/* Center Multi-Mode Viewer / Editor */}
          <main className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden bg-[#0C0E12]">
            {/* Tab bar for selected entry */}
            <div className="h-10 px-3 bg-[#12151B] border-b border-[#1E232D] flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                {selectedNode && selectedNode.type === 'file' ? (
                  <>
                    <div className="flex items-center gap-0.5 bg-[#0C0E12] border border-[#262B38] rounded-md p-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => guardUnsavedText(() => setViewerMode('preview'))}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11.5px] font-medium rounded-[4px] transition-colors cursor-pointer whitespace-nowrap ${
                          viewerMode === 'preview'
                            ? 'bg-[#1E232D] text-[#F1F3F7]'
                            : 'text-[#737C91] hover:text-[#C8CEDB]'
                        }`}
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span>{t.tabPreview}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewerMode('text')}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11.5px] font-medium rounded-[4px] transition-colors cursor-pointer whitespace-nowrap ${
                          viewerMode === 'text'
                            ? 'bg-[#1E232D] text-[#F1F3F7]'
                            : 'text-[#737C91] hover:text-[#C8CEDB]'
                        }`}
                      >
                        <FileCode2 className="w-3.5 h-3.5" />
                        <span>{t.tabText}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => guardUnsavedText(() => setViewerMode('hex'))}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11.5px] font-medium rounded-[4px] transition-colors cursor-pointer whitespace-nowrap ${
                          viewerMode === 'hex'
                            ? 'bg-[#1E232D] text-[#F1F3F7]'
                            : 'text-[#737C91] hover:text-[#C8CEDB]'
                        }`}
                      >
                        <Binary className="w-3.5 h-3.5" />
                        <span>{t.tabHex}</span>
                      </button>
                    </div>

                    <span className="text-[11.5px] font-mono text-[#737C91] truncate">
                      /{selectedPath}
                    </span>
                  </>
                ) : (
                  <span className="text-[12px] font-mono text-[#737C91] truncate">
                    {archive.fileName}
                    {selectedNode ? ` / ${selectedPath}` : ''}
                  </span>
                )}
              </div>

              {!inspectorOpen && (
                <button
                  type="button"
                  onClick={() => setInspectorOpen(true)}
                  title={t.propShowInspector}
                  className="p-1.5 text-[#737C91] hover:text-[#E6E9EF] hover:bg-[#1E232D] rounded transition-colors cursor-pointer shrink-0"
                >
                  <PanelRightOpen className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Active viewer surface */}
            {!selectedNode ? (
              <div className="flex-1 flex items-center justify-center p-8 text-center text-[13px] text-[#737C91]">
                {t.selectFileHint}
              </div>
            ) : selectedNode.type === 'dir' ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
                <Folder className="w-8 h-8 text-[#5C6478] mb-3" />
                <div className="text-[14px] font-medium text-[#E6E9EF] font-mono mb-1">
                  /{selectedPath || selectedNode.name}
                </div>
                <p className="text-[12.5px] text-[#737C91] font-mono tabular-nums mb-5">
                  {t.folderContainsFiles}: {collectFilesWithPaths(selectedNode).length}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      addFilesTargetDirRef.current = selectedNode.id;
                      addFilesInputRef.current?.click();
                    }}
                    className="px-3.5 py-1.5 text-[12.5px] font-medium text-[#E6E9EF] bg-[#181C24] hover:bg-[#222733] border border-[#2C3342] rounded-md cursor-pointer"
                  >
                    {t.actionAddFiles}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleExtractNode(selectedNode)}
                    className="px-3.5 py-1.5 text-[12.5px] font-medium text-[#D99B26] bg-[#1A160D] hover:bg-[#251F12] border border-[#3E331A] rounded-md cursor-pointer"
                  >
                    {t.actionExtractFolderZip}
                  </button>
                </div>
              </div>
            ) : viewerMode === 'preview' ? (
              <TextureViewer
                t={t}
                node={selectedNode}
                onRequestReplace={() => setShowReplaceModal(true)}
                onNotify={(kind, text) => notify(kind, text)}
              />
            ) : viewerMode === 'text' ? (
              <ScriptEditor
                t={t}
                node={selectedNode}
                defaultEncoding={detectDefaultEncodingForLanguage(language)}
                onSaveText={handleSaveScriptText}
                onDirtyChange={setTextEditorDirty}
              />
            ) : (
              <HexInspector t={t} node={selectedNode} />
            )}
          </main>

          {/* Right collapsible Inspector */}
          {inspectorOpen && (
            <div className="w-[272px] shrink-0 h-full">
              <InspectorPanel
                t={t}
                archive={archive}
                selectedNode={selectedNode}
                selectedPath={selectedPath}
                selectedZtex={selectedZtex}
                onUpdateHeader={(patch) => {
                  setArchive((prev) =>
                    prev ? { ...prev, header: { ...prev.header, ...patch }, isDirty: true } : prev,
                  );
                }}
                onSaveArchive={() => setShowSaveModal(true)}
                onCollapse={() => setInspectorOpen(false)}
              />
            </div>
          )}
        </div>
      )}

      {/* Minimal factual bottom strip */}
      <footer className="h-7 px-4 bg-[#12151B] border-t border-[#262B38] flex items-center justify-between text-[11px] font-mono tabular-nums text-[#7E879C] shrink-0 select-none">
        {archive && stats ? (
          <>
            <div className="flex items-center gap-2 min-w-0 truncate">
              <span className="text-[#C8CEDB] truncate">{archive.fileName}</span>
              <span className="text-[#3E475C]">·</span>
              <span>{archive.header.version === 'G1' ? 'Gothic 1' : 'Gothic 2'}</span>
              <span className="text-[#3E475C]">·</span>
              <span>
                {stats.entries} {t.statusEntries}
              </span>
              <span className="text-[#3E475C]">·</span>
              <span>
                {stats.files} {t.statusFiles}
              </span>
              <span className="text-[#3E475C]">·</span>
              <span>{formatBytes(stats.totalBytes)}</span>
            </div>
            <div className={archive.isDirty ? 'text-[#D99B26] shrink-0' : 'text-[#5C6478] shrink-0'}>
              {archive.isDirty ? t.statusDirty : t.statusClean}
            </div>
          </>
        ) : (
          <span>{t.statusNoArchive}</span>
        )}
      </footer>

      {/* Modals */}
      {showNewModal && (
        <ArchiveSettingsModal
          t={t}
          title={t.modalNewArchiveTitle}
          initialFileName="NEW_MOD.VDF"
          initialVersion="G2"
          confirmLabel={t.modalCreate}
          onCancel={() => setShowNewModal(false)}
          onConfirm={handleCreateArchive}
        />
      )}

      {showSaveModal && archive && (
        <ArchiveSettingsModal
          t={t}
          title={t.modalSaveTitle}
          initialFileName={archive.fileName}
          initialVersion={archive.header.version}
          confirmLabel={t.modalDownloadVdf}
          onCancel={() => setShowSaveModal(false)}
          onConfirm={handleSaveArchiveDownload}
        />
      )}

      {newFolderDirId && (
        <TextPromptModal
          title={t.modalNewFolderTitle}
          label={t.modalFolderNameLabel}
          initialValue="NEW_FOLDER"
          confirmText={t.modalCreate}
          cancelText={t.modalCancel}
          onCancel={() => setNewFolderDirId(null)}
          onConfirm={handleCreateFolder}
        />
      )}

      {renameTarget && (
        <TextPromptModal
          title={t.modalRenameTitle}
          label={t.modalNewNameLabel}
          initialValue={renameTarget.name}
          confirmText={t.actionRename}
          cancelText={t.modalCancel}
          onCancel={() => setRenameTarget(null)}
          onConfirm={handleRenameNode}
        />
      )}

      {showReplaceModal && selectedNode && (
        <ReplaceTextureModal
          t={t}
          targetName={selectedNode.name}
          initialFormat={selectedZtex?.format ?? 10}
          onCancel={() => setShowReplaceModal(false)}
          onConfirm={handleReplaceTextureConfirmed}
        />
      )}

      {pendingAction && (
        <ConfirmDiscardModal
          t={t}
          onCancel={() => setPendingAction(null)}
          onDiscard={() => {
            const act = pendingAction;
            setPendingAction(null);
            setTextEditorDirty(false);
            act();
          }}
        />
      )}

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div className="fixed bottom-10 right-4 z-50 flex flex-col gap-2 max-w-sm">
          {toasts.map((toast) => {
            const borderColor =
              toast.kind === 'error'
                ? 'border-[#EF4444]/60'
                : toast.kind === 'warning'
                ? 'border-[#D99B26]/60'
                : 'border-[#2C3342]';
            const textColor =
              toast.kind === 'error'
                ? 'text-[#FCA5A5]'
                : toast.kind === 'warning'
                ? 'text-[#FCD34D]'
                : 'text-[#E6E9EF]';
            return (
              <div
                key={toast.id}
                className={`px-3.5 py-2.5 bg-[#161A22] border ${borderColor} rounded-md shadow-xl flex items-center justify-between gap-3 text-[12.5px] ${textColor}`}
              >
                <span className="truncate">{toast.text}</span>
                <button
                  type="button"
                  onClick={() => setToasts((prev) => prev.filter((item) => item.id !== toast.id))}
                  className="text-[#737C91] hover:text-[#E6E9EF] shrink-0 cursor-pointer"
                  aria-label={t.modalClose}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
