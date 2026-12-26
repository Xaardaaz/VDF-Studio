import { useMemo, useState, type DragEvent } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Download,
  File as FileIcon,
  FileCode2,
  FilePlus,
  Folder,
  FolderOpen,
  FolderPlus,
  Image as ImageIcon,
  Images,
  Pencil,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { Translations } from '../i18n/translations';
import {
  formatBytes,
  getFileCategory,
  type FileCategory,
  type VfsNode,
} from '../core/types';

interface FileTreePanelProps {
  t: Translations;
  root: VfsNode;
  selectedId: string | null;
  expandedIds: Set<string>;
  onToggleExpand: (id: string) => void;
  onSelect: (id: string) => void;
  onAddFiles: (targetDirId: string) => void;
  onNewFolder: (targetDirId: string) => void;
  onExportAllTextures: () => void;
  onExtractNode: (node: VfsNode) => void;
  onRenameNode: (node: VfsNode) => void;
  onDeleteNode: (node: VfsNode) => void;
  onDropOsFiles: (files: FileList, targetDirId: string) => void;
}

function getFileIcon(name: string) {
  const cat = getFileCategory(name);
  if (cat === 'texture') return <ImageIcon className="w-3.5 h-3.5 text-[#D99B26] shrink-0" />;
  if (cat === 'script') return <FileCode2 className="w-3.5 h-3.5 text-[#7AA2F7] shrink-0" />;
  return <FileIcon className="w-3.5 h-3.5 text-[#737C91] shrink-0" />;
}

export function FileTreePanel({
  t,
  root,
  selectedId,
  expandedIds,
  onToggleExpand,
  onSelect,
  onAddFiles,
  onNewFolder,
  onExportAllTextures,
  onExtractNode,
  onRenameNode,
  onDeleteNode,
  onDropOsFiles,
}: FileTreePanelProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<FileCategory>('all');
  const [isDragging, setIsDragging] = useState(false);

  const filterActive = search.trim().length > 0 || category !== 'all';

  const matchesNode = (node: VfsNode): boolean => {
    if (node.type === 'file') {
      const catMatch = category === 'all' || getFileCategory(node.name) === category;
      const query = search.trim().toLowerCase();
      const nameMatch = !query || node.name.toLowerCase().includes(query);
      return catMatch && nameMatch;
    }
    if (!node.children || node.children.length === 0) return !filterActive;
    return node.children.some((c) => matchesNode(c));
  };

  const targetDirId = useMemo(() => {
    if (!selectedId) return root.id;
    const findDir = (node: VfsNode, parentId: string): string | null => {
      if (node.id === selectedId) {
        return node.type === 'dir' ? node.id : parentId;
      }
      if (node.children) {
        for (const c of node.children) {
          const found = findDir(c, node.id);
          if (found) return found;
        }
      }
      return null;
    };
    return findDir(root, root.id) ?? root.id;
  }, [root, selectedId]);

  const handleDragOver = (e: DragEvent<HTMLElement>) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLElement>) => {
    if (!e.dataTransfer.files?.length) return;
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    onDropOsFiles(e.dataTransfer.files, targetDirId);
  };

  const visibleChildren = useMemo(() => {
    return (root.children ?? []).filter((c) => matchesNode(c));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root.children, search, category]);

  const renderNode = (node: VfsNode, depth: number) => {
    if (!matchesNode(node)) return null;
    const isDir = node.type === 'dir';
    const isExpanded = filterActive || expandedIds.has(node.id);
    const isSelected = selectedId === node.id;
    const paddingLeft = 10 + depth * 14;

    return (
      <div key={node.id}>
        <div
          role="treeitem"
          aria-selected={isSelected}
          aria-expanded={isDir ? isExpanded : undefined}
          onClick={() => {
            onSelect(node.id);
            if (isDir) onToggleExpand(node.id);
          }}
          style={{ paddingLeft }}
          className={`group flex items-center gap-1.5 pr-2 h-8 text-[12.5px] cursor-pointer select-none transition-colors ${
            isSelected
              ? 'bg-[#1F2531] text-[#F1F3F7]'
              : 'text-[#B8BFCE] hover:bg-[#171B23] hover:text-[#E6E9EF]'
          }`}
        >
          {isDir ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleExpand(node.id);
              }}
              className="w-4 h-4 flex items-center justify-center text-[#6B7489] hover:text-[#E6E9EF] shrink-0"
              aria-label="Toggle folder"
            >
              {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            </button>
          ) : (
            <span className="w-4 shrink-0" />
          )}

          {isDir ? (
            isExpanded ? (
              <FolderOpen className="w-3.5 h-3.5 text-[#8B93A7] shrink-0" />
            ) : (
              <Folder className="w-3.5 h-3.5 text-[#8B93A7] shrink-0" />
            )
          ) : (
            getFileIcon(node.name)
          )}

          <span className="truncate flex-1 font-mono text-[11.5px] tracking-tight">
            {node.name}
          </span>

          {node.isModified && (
            <span className="text-[10px] font-mono text-[#D99B26] shrink-0" title={t.propModified}>
              *
            </span>
          )}

          {!isDir && (
            <span className="text-[10.5px] font-mono tabular-nums text-[#5C6478] group-hover:hidden shrink-0">
              {formatBytes(node.data?.byteLength ?? 0)}
            </span>
          )}

          {/* Contextual hover actions */}
          <div className="hidden group-hover:flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              title={isDir ? t.actionExtractFolderZip : t.actionExtractFile}
              onClick={(e) => {
                e.stopPropagation();
                onExtractNode(node);
              }}
              className="p-1 text-[#8B93A7] hover:text-[#F1F3F7] rounded hover:bg-[#262C3A] cursor-pointer"
            >
              <Download className="w-3 h-3" />
            </button>
            <button
              type="button"
              title={t.actionRename}
              onClick={(e) => {
                e.stopPropagation();
                onRenameNode(node);
              }}
              className="p-1 text-[#8B93A7] hover:text-[#F1F3F7] rounded hover:bg-[#262C3A] cursor-pointer"
            >
              <Pencil className="w-3 h-3" />
            </button>
            <button
              type="button"
              title={t.actionDelete}
              onClick={(e) => {
                e.stopPropagation();
                onDeleteNode(node);
              }}
              className="p-1 text-[#8B93A7] hover:text-[#F87171] rounded hover:bg-[#2E1F24] cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        </div>

        {isDir && isExpanded && node.children && node.children.length > 0 && (
          <div>{node.children.map((child) => renderNode(child, depth + 1))}</div>
        )}
      </div>
    );
  };

  const categories: Array<{ id: FileCategory; label: string }> = [
    { id: 'all', label: t.filterAll },
    { id: 'texture', label: t.filterTex },
    { id: 'script', label: t.filterScript },
    { id: 'other', label: t.filterOther },
  ];

  return (
    <aside
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="relative flex flex-col w-full h-full bg-[#12151B] border-r border-[#262B38] overflow-hidden"
    >
      {/* Header + quick actions */}
      <div className="h-10 px-3 flex items-center justify-between border-b border-[#1E232D] shrink-0">
        <span className="text-[12px] font-medium text-[#C8CEDB] truncate">
          {t.explorerTitle}
        </span>
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            title={t.actionAddFiles}
            onClick={() => onAddFiles(targetDirId)}
            className="p-1.5 text-[#8B93A7] hover:text-[#F1F3F7] hover:bg-[#1E232D] rounded transition-colors cursor-pointer"
          >
            <FilePlus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title={t.actionNewFolder}
            onClick={() => onNewFolder(targetDirId)}
            className="p-1.5 text-[#8B93A7] hover:text-[#F1F3F7] hover:bg-[#1E232D] rounded transition-colors cursor-pointer"
          >
            <FolderPlus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title={t.actionExportTextures}
            onClick={onExportAllTextures}
            className="p-1.5 text-[#8B93A7] hover:text-[#D99B26] hover:bg-[#1E232D] rounded transition-colors cursor-pointer"
          >
            <Images className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Search + filter bar */}
      <div className="p-2.5 space-y-2 border-b border-[#1E232D] shrink-0">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#5C6478] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full h-7 pl-8 pr-7 text-[12px] bg-[#0C0E12] text-[#E6E9EF] placeholder-[#5C6478] border border-[#262B38] rounded-md focus:outline-none focus:border-[#D99B26]/70"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[#5C6478] hover:text-[#C8CEDB] cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-4 gap-0.5 p-0.5 bg-[#0C0E12] border border-[#222734] rounded-md">
          {categories.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`py-1 text-[10.5px] font-medium rounded-[4px] transition-colors truncate cursor-pointer ${
                  active
                    ? 'bg-[#1E232D] text-[#F1F3F7]'
                    : 'text-[#737C91] hover:text-[#C8CEDB]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tree list */}
      <div role="tree" className="flex-1 overflow-y-auto py-1">
        {visibleChildren.length === 0 ? (
          <div className="px-4 py-8 text-center text-[12px] text-[#5C6478]">
            {filterActive ? t.noFilesFound : t.emptyFolder}
          </div>
        ) : (
          visibleChildren.map((node) => renderNode(node, 0))
        )}
      </div>

      {/* Drag overlay */}
      {isDragging && (
        <div className="absolute inset-0 bg-[#0C0E12]/90 border-2 border-dashed border-[#D99B26] flex items-center justify-center p-4 text-center z-20 pointer-events-none">
          <p className="text-[13px] font-medium text-[#E5AA38]">{t.dropToAddFiles}</p>
        </div>
      )}
    </aside>
  );
}
