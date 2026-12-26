import type { Language } from '../core/types';

export interface Translations {
  // Top bar
  navNew: string;
  navOpen: string;
  navUnpackZip: string;
  navSave: string;

  // Empty state
  emptyTitle: string;
  emptySubtitle: string;
  emptyDropHint: string;
  emptyOpenBtn: string;
  emptyNewBtn: string;
  emptySampleBtn: string;
  emptyFeatureVdfTitle: string;
  emptyFeatureVdfDesc: string;
  emptyFeatureTexTitle: string;
  emptyFeatureTexDesc: string;
  emptyFeatureScriptTitle: string;
  emptyFeatureScriptDesc: string;
  emptyFeatureHexTitle: string;
  emptyFeatureHexDesc: string;

  // Left tree panel
  explorerTitle: string;
  searchPlaceholder: string;
  filterAll: string;
  filterTex: string;
  filterScript: string;
  filterOther: string;
  actionAddFiles: string;
  actionNewFolder: string;
  actionExportTextures: string;
  actionExtractFile: string;
  actionExtractFolderZip: string;
  actionRename: string;
  actionDelete: string;
  noFilesFound: string;
  emptyFolder: string;
  dropToAddFiles: string;

  // Viewer tabs
  tabPreview: string;
  tabText: string;
  tabHex: string;
  selectFileHint: string;
  folderSelectedTitle: string;
  folderContainsFiles: string;

  // Texture viewer
  texMipmap: string;
  texAllLevels: string;
  texZoomFit: string;
  texZoomActual: string;
  texTile2x2: string;
  texChecker: string;
  texChannel: string;
  texExportPng: string;
  texReplace: string;
  texDecodeError: string;
  texDimensions: string;
  texFormat: string;
  texMipmaps: string;
  texAverageColor: string;
  texNotTexture: string;

  // Replace texture modal
  replaceTitle: string;
  replaceSubtitle: string;
  replaceChooseFile: string;
  replaceTargetFormat: string;
  replaceGenMipmaps: string;
  replaceKeepName: string;
  replacePreviewSource: string;
  replaceSourceSize: string;
  replaceConfirm: string;
  replaceCancel: string;
  replaceSuccess: string;
  replaceNonPow2Warn: string;

  // Text / Script editor
  textEncoding: string;
  textSaveChanges: string;
  textRevert: string;
  textModified: string;
  textSearchPlaceholder: string;
  textLargeFileWarn: string;
  textOpenAnyway: string;
  textSavedToast: string;
  textLines: string;
  textChars: string;
  textNoMatches: string;

  // Hex inspector
  hexOffset: string;
  hexJump: string;
  hexJumpBtn: string;
  hexPrevPage: string;
  hexNextPage: string;
  hexPageOf: string;
  hexInspectorTitle: string;
  hexSelectByteHint: string;
  hexSigned8: string;
  hexUnsigned8: string;
  hexSigned16: string;
  hexUnsigned16: string;
  hexSigned32: string;
  hexUnsigned32: string;
  hexFloat32: string;
  hexAscii: string;
  hexBinary: string;

  // Right inspector
  inspectorTitle: string;
  inspectorArchiveTab: string;
  inspectorFileTab: string;
  propComment: string;
  propGameFormat: string;
  propTimestamp: string;
  propSetNow: string;
  propSet2039: string;
  propSignature: string;
  propCatalogOffset: string;
  propEntries: string;
  propFiles: string;
  propDirs: string;
  propDataSize: string;
  propFileName: string;
  propPath: string;
  propSize: string;
  propOffset: string;
  propAttributes: string;
  propRefSize: string;
  propModified: string;
  propYes: string;
  propNo: string;
  propSaveArchiveAs: string;
  propHideInspector: string;
  propShowInspector: string;

  // Dialogs & prompts
  modalNewFolderTitle: string;
  modalFolderNameLabel: string;
  modalRenameTitle: string;
  modalNewNameLabel: string;
  modalCreate: string;
  modalSaveTitle: string;
  modalFileNameLabel: string;
  modalDownloadVdf: string;
  modalCancel: string;
  modalClose: string;
  modalNewArchiveTitle: string;
  modalUnsavedDiscardTitle: string;
  modalUnsavedDiscardBody: string;
  modalDiscard: string;

  // Status bar
  statusEntries: string;
  statusFiles: string;
  statusDirty: string;
  statusClean: string;
  statusNoArchive: string;

  // Toasts
  toastOpened: string;
  toastCreated: string;
  toastSampleLoaded: string;
  toastSavedVdf: string;
  toastExtractedZip: string;
  toastExportedPngZip: string;
  toastNoTexturesFound: string;
  toastAddedFiles: string;
  toastDeleted: string;
  toastRenamed: string;
  toastErrorInvalidVdf: string;
  toastErrorGeneric: string;
  toastExportedPng: string;
  toastExtractedFile: string;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  pl: {
    navNew: 'Nowe',
    navOpen: 'Otwórz',
    navUnpackZip: 'Rozpakuj ZIP',
    navSave: 'Zapisz',

    emptyTitle: 'Edytor archiwów Gothic VDF i MOD',
    emptySubtitle: 'Otwieraj, edytuj, rozpakowuj i pakuj archiwa silnika ZenGin wraz z podglądem i podmianą tekstur -C.TEX — lokalnie w przeglądarce.',
    emptyDropHint: 'Przeciągnij i upuść plik .VDF lub .MOD tutaj',
    emptyOpenBtn: 'Otwórz archiwum',
    emptyNewBtn: 'Nowe archiwum',
    emptySampleBtn: 'Załaduj przykładowe archiwum',
    emptyFeatureVdfTitle: 'Gothic 1 i Gothic 2',
    emptyFeatureVdfDesc: 'Pełny odczyt i zapis kontenerów PSVDSC_V2.00 (.VDF oraz .MOD) z edycją daty DOS.',
    emptyFeatureTexTitle: 'Tekstury -C.TEX i TGA',
    emptyFeatureTexDesc: 'Dekodowanie DXT1–5, BGRA, RGB i P8 z podglądem mipmap, eksportem PNG i podmianą.',
    emptyFeatureScriptTitle: 'Skrypty i strony kodowe',
    emptyFeatureScriptDesc: 'Edytor .D, .SRC i .INI z obsługą Windows-1250, 1251, 1252 oraz UTF-8.',
    emptyFeatureHexTitle: 'Inspektor binarny Hex',
    emptyFeatureHexDesc: 'Przegląd dowolnego pliku bajt po bajcie z podglądem typów liczbowych.',

    explorerTitle: 'Zawartość archiwum',
    searchPlaceholder: 'Szukaj pliku...',
    filterAll: 'Wszystkie',
    filterTex: 'Tekstury',
    filterScript: 'Skrypty',
    filterOther: 'Inne',
    actionAddFiles: 'Dodaj pliki',
    actionNewFolder: 'Nowy folder',
    actionExportTextures: 'Eksportuj tekstury (PNG ZIP)',
    actionExtractFile: 'Wypakuj plik',
    actionExtractFolderZip: 'Wypakuj folder (ZIP)',
    actionRename: 'Zmień nazwę',
    actionDelete: 'Usuń',
    noFilesFound: 'Brak plików pasujących do filtra.',
    emptyFolder: 'Folder jest pusty.',
    dropToAddFiles: 'Upuść pliki, aby dodać je do archiwum',

    tabPreview: 'Podgląd',
    tabText: 'Tekst',
    tabHex: 'Hex',
    selectFileHint: 'Wybierz plik z drzewa po lewej stronie, aby go podejrzeć lub edytować.',
    folderSelectedTitle: 'Wybrano katalog',
    folderContainsFiles: 'Liczba plików wewnątrz',

    texMipmap: 'Mipmapa',
    texAllLevels: 'poziomów',
    texZoomFit: 'Dopasuj',
    texZoomActual: '1:1',
    texTile2x2: 'Kafelki 2×2',
    texChecker: 'Szachownica',
    texChannel: 'Kanał',
    texExportPng: 'Eksportuj PNG',
    texReplace: 'Zamień z PNG/TGA',
    texDecodeError: 'Nie udało się zdekodować tekstury',
    texDimensions: 'Wymiary',
    texFormat: 'Format',
    texMipmaps: 'Mipmapy',
    texAverageColor: 'Kolor średni',
    texNotTexture: 'Ten plik nie jest obsługiwanym formatem tekstury (-C.TEX, .TGA, .PNG).',

    replaceTitle: 'Zamień teksturę',
    replaceSubtitle: 'Wybierz plik PNG, JPG, WEBP lub TGA, aby skompilować go do formatu ZenGin (-C.TEX).',
    replaceChooseFile: 'Wybierz obraz (PNG / TGA)',
    replaceTargetFormat: 'Format docelowy ZTEX',
    replaceGenMipmaps: 'Wygeneruj łańcuch mipmap (od największej do 1×1)',
    replaceKeepName: 'Docelowy plik w archiwum',
    replacePreviewSource: 'Podgląd źródła',
    replaceSourceSize: 'Rozmiar obrazu',
    replaceConfirm: 'Kompiluj i zamień',
    replaceCancel: 'Anuluj',
    replaceSuccess: 'Zaktualizowano teksturę',
    replaceNonPow2Warn: 'Uwaga: wymiary nie są potęgą dwójki. Silnik Gothic najlepiej obsługuje np. 128×128, 256×256, 512×512.',

    textEncoding: 'Kodowanie',
    textSaveChanges: 'Zapisz plik',
    textRevert: 'Cofnij zmiany',
    textModified: 'Zmodyfikowano',
    textSearchPlaceholder: 'Znajdź w tekście...',
    textLargeFileWarn: 'Ten plik jest duży lub zawiera dane binarne. Otwarcie w edytorze tekstowym może spowolnić przeglądarkę.',
    textOpenAnyway: 'Otwórz mimo to',
    textSavedToast: 'Zapisano zmiany w pliku',
    textLines: 'linii',
    textChars: 'znaków',
    textNoMatches: 'Brak wyników',

    hexOffset: 'Offset',
    hexJump: 'Skocz do offsetu (hex)',
    hexJumpBtn: 'Idź',
    hexPrevPage: 'Poprzednia',
    hexNextPage: 'Następna',
    hexPageOf: 'Strona',
    hexInspectorTitle: 'Interpretacja wartości (Little-Endian)',
    hexSelectByteHint: 'Kliknij dowolny bajt, aby podejrzeć jego wartości.',
    hexSigned8: 'Int8',
    hexUnsigned8: 'UInt8',
    hexSigned16: 'Int16',
    hexUnsigned16: 'UInt16',
    hexSigned32: 'Int32',
    hexUnsigned32: 'UInt32',
    hexFloat32: 'Float32',
    hexAscii: 'ASCII',
    hexBinary: 'Binarnie',

    inspectorTitle: 'Inspektor',
    inspectorArchiveTab: 'Archiwum',
    inspectorFileTab: 'Plik',
    propComment: 'Komentarz nagłówka (256 B)',
    propGameFormat: 'Wersja Gothic',
    propTimestamp: 'Znacznik czasu DOS',
    propSetNow: 'Teraz',
    propSet2039: '2039 (Priorytet)',
    propSignature: 'Sygnatura',
    propCatalogOffset: 'Offset katalogu',
    propEntries: 'Wpisy (łącznie)',
    propFiles: 'Pliki',
    propDirs: 'Foldery',
    propDataSize: 'Rozmiar danych',
    propFileName: 'Nazwa',
    propPath: 'Ścieżka',
    propSize: 'Rozmiar',
    propOffset: 'Oryginalny offset',
    propAttributes: 'Atrybuty',
    propRefSize: 'Wymiary referencyjne',
    propModified: 'Zmodyfikowano',
    propYes: 'Tak',
    propNo: 'Nie',
    propSaveArchiveAs: 'Spakuj i pobierz archiwum',
    propHideInspector: 'Ukryj inspektor',
    propShowInspector: 'Pokaż inspektor',

    modalNewFolderTitle: 'Utwórz nowy folder',
    modalFolderNameLabel: 'Nazwa folderu',
    modalRenameTitle: 'Zmień nazwę',
    modalNewNameLabel: 'Nowa nazwa',
    modalCreate: 'Utwórz',
    modalSaveTitle: 'Spakuj i pobierz archiwum',
    modalFileNameLabel: 'Nazwa pliku (.VDF lub .MOD)',
    modalDownloadVdf: 'Pobierz archiwum',
    modalCancel: 'Anuluj',
    modalClose: 'Zamknij',
    modalNewArchiveTitle: 'Nowe archiwum VDF/MOD',
    modalUnsavedDiscardTitle: 'Niezapisane zmiany',
    modalUnsavedDiscardBody: 'Otwarty plik tekstowy ma niezapisane zmiany. Czy na pewno chcesz je odrzucić?',
    modalDiscard: 'Odrzuć zmiany',

    statusEntries: 'wpisów',
    statusFiles: 'plików',
    statusDirty: 'Niezapisane zmiany',
    statusClean: 'Zapisano',
    statusNoArchive: 'Brak otwartego archiwum',

    toastOpened: 'Otwarto archiwum',
    toastCreated: 'Utworzono nowe archiwum',
    toastSampleLoaded: 'Załadowano przykładowe archiwum Gothic 2',
    toastSavedVdf: 'Spakowano i pobrano archiwum',
    toastExtractedZip: 'Wypakowano pliki do ZIP',
    toastExportedPngZip: 'Wyeksportowano tekstury do PNG ZIP',
    toastNoTexturesFound: 'Nie znaleziono tekstur do eksportu',
    toastAddedFiles: 'Dodano pliki do archiwum',
    toastDeleted: 'Usunięto element',
    toastRenamed: 'Zmieniono nazwę',
    toastErrorInvalidVdf: 'Nieprawidłowy plik VDF/MOD',
    toastErrorGeneric: 'Wystąpił błąd',
    toastExportedPng: 'Wyeksportowano obraz PNG',
    toastExtractedFile: 'Wypakowano plik',
  },

  en: {
    navNew: 'New',
    navOpen: 'Open',
    navUnpackZip: 'Unpack ZIP',
    navSave: 'Save',

    emptyTitle: 'Gothic VDF & MOD Archive Editor',
    emptySubtitle: 'Open, edit, unpack, and repack ZenGin archives with built-in -C.TEX texture preview and replacement — 100% local in your browser.',
    emptyDropHint: 'Drag and drop a .VDF or .MOD file here',
    emptyOpenBtn: 'Open archive',
    emptyNewBtn: 'New archive',
    emptySampleBtn: 'Load sample archive',
    emptyFeatureVdfTitle: 'Gothic 1 & Gothic 2',
    emptyFeatureVdfDesc: 'Full read and write support for PSVDSC_V2.00 (.VDF and .MOD) with DOS timestamp editing.',
    emptyFeatureTexTitle: '-C.TEX & TGA Textures',
    emptyFeatureTexDesc: 'Decodes DXT1–5, BGRA, RGB, and P8 with mipmap preview, PNG export, and replacement.',
    emptyFeatureScriptTitle: 'Scripts & Code Pages',
    emptyFeatureScriptDesc: 'Edit .D, .SRC, and .INI files with Windows-1250, 1251, 1252, and UTF-8 support.',
    emptyFeatureHexTitle: 'Binary Hex Inspector',
    emptyFeatureHexDesc: 'Inspect any archive entry byte by byte with live numeric type decoding.',

    explorerTitle: 'Archive Contents',
    searchPlaceholder: 'Filter files...',
    filterAll: 'All',
    filterTex: 'Textures',
    filterScript: 'Scripts',
    filterOther: 'Other',
    actionAddFiles: 'Add files',
    actionNewFolder: 'New folder',
    actionExportTextures: 'Export textures (PNG ZIP)',
    actionExtractFile: 'Extract file',
    actionExtractFolderZip: 'Extract folder (ZIP)',
    actionRename: 'Rename',
    actionDelete: 'Delete',
    noFilesFound: 'No files match the current filter.',
    emptyFolder: 'This folder is empty.',
    dropToAddFiles: 'Drop files to add them to the archive',

    tabPreview: 'Preview',
    tabText: 'Text',
    tabHex: 'Hex',
    selectFileHint: 'Select a file from the explorer on the left to inspect or edit it.',
    folderSelectedTitle: 'Folder selected',
    folderContainsFiles: 'Files inside',

    texMipmap: 'Mipmap',
    texAllLevels: 'levels',
    texZoomFit: 'Fit',
    texZoomActual: '1:1',
    texTile2x2: 'Tile 2×2',
    texChecker: 'Checkerboard',
    texChannel: 'Channel',
    texExportPng: 'Export PNG',
    texReplace: 'Replace PNG/TGA',
    texDecodeError: 'Failed to decode texture',
    texDimensions: 'Dimensions',
    texFormat: 'Format',
    texMipmaps: 'Mipmaps',
    texAverageColor: 'Average color',
    texNotTexture: 'This file is not a supported texture format (-C.TEX, .TGA, .PNG).',

    replaceTitle: 'Replace texture',
    replaceSubtitle: 'Choose a PNG, JPG, WEBP, or TGA image to compile into ZenGin format (-C.TEX).',
    replaceChooseFile: 'Select image (PNG / TGA)',
    replaceTargetFormat: 'Target ZTEX format',
    replaceGenMipmaps: 'Generate mipmap chain (full size down to 1×1)',
    replaceKeepName: 'Target archive entry',
    replacePreviewSource: 'Source preview',
    replaceSourceSize: 'Image size',
    replaceConfirm: 'Compile & replace',
    replaceCancel: 'Cancel',
    replaceSuccess: 'Texture updated',
    replaceNonPow2Warn: 'Note: dimensions are not a power of two. Gothic works best with e.g. 128×128, 256×256, 512×512.',

    textEncoding: 'Encoding',
    textSaveChanges: 'Save file',
    textRevert: 'Revert',
    textModified: 'Modified',
    textSearchPlaceholder: 'Find in text...',
    textLargeFileWarn: 'This file is large or contains binary data. Opening it as text may slow down the browser.',
    textOpenAnyway: 'Open anyway',
    textSavedToast: 'Saved changes to file',
    textLines: 'lines',
    textChars: 'chars',
    textNoMatches: 'No matches',

    hexOffset: 'Offset',
    hexJump: 'Jump to offset (hex)',
    hexJumpBtn: 'Go',
    hexPrevPage: 'Previous',
    hexNextPage: 'Next',
    hexPageOf: 'Page',
    hexInspectorTitle: 'Value Inspector (Little-Endian)',
    hexSelectByteHint: 'Click any byte to inspect its decoded values.',
    hexSigned8: 'Int8',
    hexUnsigned8: 'UInt8',
    hexSigned16: 'Int16',
    hexUnsigned16: 'UInt16',
    hexSigned32: 'Int32',
    hexUnsigned32: 'UInt32',
    hexFloat32: 'Float32',
    hexAscii: 'ASCII',
    hexBinary: 'Binary',

    inspectorTitle: 'Inspector',
    inspectorArchiveTab: 'Archive',
    inspectorFileTab: 'File',
    propComment: 'Header comment (256 B)',
    propGameFormat: 'Gothic version',
    propTimestamp: 'DOS timestamp',
    propSetNow: 'Now',
    propSet2039: '2039 (Priority)',
    propSignature: 'Signature',
    propCatalogOffset: 'Catalog offset',
    propEntries: 'Total entries',
    propFiles: 'Files',
    propDirs: 'Folders',
    propDataSize: 'Data size',
    propFileName: 'Name',
    propPath: 'Path',
    propSize: 'Size',
    propOffset: 'Original offset',
    propAttributes: 'Attributes',
    propRefSize: 'Reference size',
    propModified: 'Modified',
    propYes: 'Yes',
    propNo: 'No',
    propSaveArchiveAs: 'Pack & download archive',
    propHideInspector: 'Hide inspector',
    propShowInspector: 'Show inspector',

    modalNewFolderTitle: 'Create new folder',
    modalFolderNameLabel: 'Folder name',
    modalRenameTitle: 'Rename item',
    modalNewNameLabel: 'New name',
    modalCreate: 'Create',
    modalSaveTitle: 'Pack & download archive',
    modalFileNameLabel: 'File name (.VDF or .MOD)',
    modalDownloadVdf: 'Download archive',
    modalCancel: 'Cancel',
    modalClose: 'Close',
    modalNewArchiveTitle: 'New VDF/MOD archive',
    modalUnsavedDiscardTitle: 'Unsaved changes',
    modalUnsavedDiscardBody: 'The open text file has unsaved changes. Discard them?',
    modalDiscard: 'Discard',

    statusEntries: 'entries',
    statusFiles: 'files',
    statusDirty: 'Unsaved changes',
    statusClean: 'Saved',
    statusNoArchive: 'No archive open',

    toastOpened: 'Opened archive',
    toastCreated: 'Created new archive',
    toastSampleLoaded: 'Loaded sample Gothic 2 archive',
    toastSavedVdf: 'Packed and downloaded archive',
    toastExtractedZip: 'Extracted files to ZIP',
    toastExportedPngZip: 'Exported textures to PNG ZIP',
    toastNoTexturesFound: 'No textures found to export',
    toastAddedFiles: 'Added files to archive',
    toastDeleted: 'Item deleted',
    toastRenamed: 'Item renamed',
    toastErrorInvalidVdf: 'Invalid VDF/MOD file',
    toastErrorGeneric: 'An error occurred',
    toastExportedPng: 'Exported PNG image',
    toastExtractedFile: 'Extracted file',
  },

  de: {
    navNew: 'Neu',
    navOpen: 'Öffnen',
    navUnpackZip: 'ZIP entpacken',
    navSave: 'Speichern',

    emptyTitle: 'Gothic VDF- & MOD-Archiv-Editor',
    emptySubtitle: 'Öffne, bearbeite, entpacke und packe ZenGin-Archive mit integrierter -C.TEX-Texturvorschau und Ersetzung — direkt im Browser.',
    emptyDropHint: '.VDF- oder .MOD-Datei hierher ziehen',
    emptyOpenBtn: 'Archiv öffnen',
    emptyNewBtn: 'Neues Archiv',
    emptySampleBtn: 'Beispielarchiv laden',
    emptyFeatureVdfTitle: 'Gothic 1 & Gothic 2',
    emptyFeatureVdfDesc: 'Vollständige Unterstützung für PSVDSC_V2.00 (.VDF und .MOD) inkl. DOS-Zeitstempel.',
    emptyFeatureTexTitle: '-C.TEX- & TGA-Texturen',
    emptyFeatureTexDesc: 'Dekodiert DXT1–5, BGRA, RGB und P8 mit Mipmap-Vorschau, PNG-Export und Ersatz.',
    emptyFeatureScriptTitle: 'Skripte & Zeichensätze',
    emptyFeatureScriptDesc: 'Bearbeite .D-, .SRC- und .INI-Dateien mit Windows-1250, 1251, 1252 und UTF-8.',
    emptyFeatureHexTitle: 'Binärer Hex-Inspektor',
    emptyFeatureHexDesc: 'Untersuche jede Datei Byte für Byte mit Live-Wertinterpretation.',

    explorerTitle: 'Archivinhalt',
    searchPlaceholder: 'Datei suchen...',
    filterAll: 'Alle',
    filterTex: 'Texturen',
    filterScript: 'Skripte',
    filterOther: 'Andere',
    actionAddFiles: 'Dateien hinzufügen',
    actionNewFolder: 'Neuer Ordner',
    actionExportTextures: 'Texturen exportieren (PNG ZIP)',
    actionExtractFile: 'Datei entpacken',
    actionExtractFolderZip: 'Ordner entpacken (ZIP)',
    actionRename: 'Umbenennen',
    actionDelete: 'Löschen',
    noFilesFound: 'Keine passenden Dateien gefunden.',
    emptyFolder: 'Dieser Ordner ist leer.',
    dropToAddFiles: 'Dateien ablegen, um sie hinzuzufügen',

    tabPreview: 'Vorschau',
    tabText: 'Text',
    tabHex: 'Hex',
    selectFileHint: 'Wähle links eine Datei aus, um sie anzusehen oder zu bearbeiten.',
    folderSelectedTitle: 'Ordner ausgewählt',
    folderContainsFiles: 'Dateien enthalten',

    texMipmap: 'Mipmap',
    texAllLevels: 'Stufen',
    texZoomFit: 'Einpassen',
    texZoomActual: '1:1',
    texTile2x2: 'Kacheln 2×2',
    texChecker: 'Schachbrett',
    texChannel: 'Kanal',
    texExportPng: 'PNG exportieren',
    texReplace: 'PNG/TGA ersetzen',
    texDecodeError: 'Textur konnte nicht dekodiert werden',
    texDimensions: 'Abmessungen',
    texFormat: 'Format',
    texMipmaps: 'Mipmaps',
    texAverageColor: 'Durchschnittsfarbe',
    texNotTexture: 'Diese Datei ist kein unterstütztes Texturformat (-C.TEX, .TGA, .PNG).',

    replaceTitle: 'Textur ersetzen',
    replaceSubtitle: 'Wähle ein PNG-, JPG-, WEBP- oder TGA-Bild, um es als ZenGin (-C.TEX) zu kompilieren.',
    replaceChooseFile: 'Bild auswählen (PNG / TGA)',
    replaceTargetFormat: 'Zielformat ZTEX',
    replaceGenMipmaps: 'Mipmap-Kette erzeugen (bis 1×1)',
    replaceKeepName: 'Zieldatei im Archiv',
    replacePreviewSource: 'Quellvorschau',
    replaceSourceSize: 'Bildgröße',
    replaceConfirm: 'Kompilieren & ersetzen',
    replaceCancel: 'Abbrechen',
    replaceSuccess: 'Textur aktualisiert',
    replaceNonPow2Warn: 'Hinweis: Keine Zweierpotenz-Abmessungen. Gothic bevorzugt z. B. 128×128, 256×256, 512×512.',

    textEncoding: 'Kodierung',
    textSaveChanges: 'Datei speichern',
    textRevert: 'Zurücksetzen',
    textModified: 'Geändert',
    textSearchPlaceholder: 'Im Text suchen...',
    textLargeFileWarn: 'Diese Datei ist groß oder binär. Das Öffnen als Text kann den Browser verlangsamen.',
    textOpenAnyway: 'Trotzdem öffnen',
    textSavedToast: 'Änderungen gespeichert',
    textLines: 'Zeilen',
    textChars: 'Zeichen',
    textNoMatches: 'Keine Treffer',

    hexOffset: 'Offset',
    hexJump: 'Zu Offset springen (hex)',
    hexJumpBtn: 'Gehe',
    hexPrevPage: 'Zurück',
    hexNextPage: 'Weiter',
    hexPageOf: 'Seite',
    hexInspectorTitle: 'Wert-Inspektor (Little-Endian)',
    hexSelectByteHint: 'Klicke auf ein Byte, um seine Werte zu sehen.',
    hexSigned8: 'Int8',
    hexUnsigned8: 'UInt8',
    hexSigned16: 'Int16',
    hexUnsigned16: 'UInt16',
    hexSigned32: 'Int32',
    hexUnsigned32: 'UInt32',
    hexFloat32: 'Float32',
    hexAscii: 'ASCII',
    hexBinary: 'Binär',

    inspectorTitle: 'Inspektor',
    inspectorArchiveTab: 'Archiv',
    inspectorFileTab: 'Datei',
    propComment: 'Header-Kommentar (256 B)',
    propGameFormat: 'Gothic-Version',
    propTimestamp: 'DOS-Zeitstempel',
    propSetNow: 'Jetzt',
    propSet2039: '2039 (Priorität)',
    propSignature: 'Signatur',
    propCatalogOffset: 'Katalog-Offset',
    propEntries: 'Einträge gesamt',
    propFiles: 'Dateien',
    propDirs: 'Ordner',
    propDataSize: 'Datengröße',
    propFileName: 'Name',
    propPath: 'Pfad',
    propSize: 'Größe',
    propOffset: 'Original-Offset',
    propAttributes: 'Attribute',
    propRefSize: 'Referenzgröße',
    propModified: 'Geändert',
    propYes: 'Ja',
    propNo: 'Nein',
    propSaveArchiveAs: 'Archiv packen & laden',
    propHideInspector: 'Inspektor ausblenden',
    propShowInspector: 'Inspektor anzeigen',

    modalNewFolderTitle: 'Neuen Ordner erstellen',
    modalFolderNameLabel: 'Ordnername',
    modalRenameTitle: 'Umbenennen',
    modalNewNameLabel: 'Neuer Name',
    modalCreate: 'Erstellen',
    modalSaveTitle: 'Archiv packen & herunterladen',
    modalFileNameLabel: 'Dateiname (.VDF oder .MOD)',
    modalDownloadVdf: 'Archiv herunterladen',
    modalCancel: 'Abbrechen',
    modalClose: 'Schließen',
    modalNewArchiveTitle: 'Neues VDF/MOD-Archiv',
    modalUnsavedDiscardTitle: 'Ungespeicherte Änderungen',
    modalUnsavedDiscardBody: 'Die geöffnete Textdatei enthält ungespeicherte Änderungen. Verwerfen?',
    modalDiscard: 'Verwerfen',

    statusEntries: 'Einträge',
    statusFiles: 'Dateien',
    statusDirty: 'Ungespeicherte Änderungen',
    statusClean: 'Gespeichert',
    statusNoArchive: 'Kein Archiv geöffnet',

    toastOpened: 'Archiv geöffnet',
    toastCreated: 'Neues Archiv erstellt',
    toastSampleLoaded: 'Gothic-2-Beispielarchiv geladen',
    toastSavedVdf: 'Archiv gepackt und heruntergeladen',
    toastExtractedZip: 'Dateien als ZIP entpackt',
    toastExportedPngZip: 'Texturen als PNG-ZIP exportiert',
    toastNoTexturesFound: 'Keine Texturen zum Export gefunden',
    toastAddedFiles: 'Dateien hinzugefügt',
    toastDeleted: 'Eintrag gelöscht',
    toastRenamed: 'Umbenannt',
    toastErrorInvalidVdf: 'Ungültige VDF/MOD-Datei',
    toastErrorGeneric: 'Ein Fehler ist aufgetreten',
    toastExportedPng: 'PNG-Bild exportiert',
    toastExtractedFile: 'Datei entpackt',
  },

  ru: {
    navNew: 'Новый',
    navOpen: 'Открыть',
    navUnpackZip: 'Распаковать ZIP',
    navSave: 'Сохранить',

    emptyTitle: 'Редактор архивов Gothic VDF и MOD',
    emptySubtitle: 'Открывайте, редактируйте, распаковывайте и упаковывайте архивы ZenGin с просмотром и заменой текстур -C.TEX — локально в браузере.',
    emptyDropHint: 'Перетащите файл .VDF или .MOD сюда',
    emptyOpenBtn: 'Открыть архив',
    emptyNewBtn: 'Новый архив',
    emptySampleBtn: 'Загрузить пример архива',
    emptyFeatureVdfTitle: 'Gothic 1 и Gothic 2',
    emptyFeatureVdfDesc: 'Полное чтение и запись PSVDSC_V2.00 (.VDF и .MOD) с редактором метки времени DOS.',
    emptyFeatureTexTitle: 'Текстуры -C.TEX и TGA',
    emptyFeatureTexDesc: 'Декодирование DXT1–5, BGRA, RGB и P8, уровни mipmap, экспорт PNG и замена.',
    emptyFeatureScriptTitle: 'Скрипты и кодировки',
    emptyFeatureScriptDesc: 'Редактирование .D, .SRC и .INI с поддержкой Windows-1250, 1251, 1252 и UTF-8.',
    emptyFeatureHexTitle: 'Бинарный Hex-инспектор',
    emptyFeatureHexDesc: 'Просмотр любого файла побайтово с расшифровкой числовых типов.',

    explorerTitle: 'Содержимое архива',
    searchPlaceholder: 'Поиск файла...',
    filterAll: 'Все',
    filterTex: 'Текстуры',
    filterScript: 'Скрипты',
    filterOther: 'Прочее',
    actionAddFiles: 'Добавить файлы',
    actionNewFolder: 'Новая папка',
    actionExportTextures: 'Экспорт текстур (PNG ZIP)',
    actionExtractFile: 'Извлечь файл',
    actionExtractFolderZip: 'Извлечь папку (ZIP)',
    actionRename: 'Переименовать',
    actionDelete: 'Удалить',
    noFilesFound: 'Файлы по фильтру не найдены.',
    emptyFolder: 'Папка пуста.',
    dropToAddFiles: 'Отпустите файлы, чтобы добавить их в архив',

    tabPreview: 'Просмотр',
    tabText: 'Текст',
    tabHex: 'Hex',
    selectFileHint: 'Выберите файл в дереве слева для просмотра или редактирования.',
    folderSelectedTitle: 'Выбрана папка',
    folderContainsFiles: 'Файлов внутри',

    texMipmap: 'Mipmap',
    texAllLevels: 'уровней',
    texZoomFit: 'Вписать',
    texZoomActual: '1:1',
    texTile2x2: 'Плитка 2×2',
    texChecker: 'Сетка альфы',
    texChannel: 'Канал',
    texExportPng: 'Экспорт PNG',
    texReplace: 'Заменить PNG/TGA',
    texDecodeError: 'Не удалось декодировать текстуру',
    texDimensions: 'Размер',
    texFormat: 'Формат',
    texMipmaps: 'Mipmap',
    texAverageColor: 'Средний цвет',
    texNotTexture: 'Этот файл не является поддерживаемой текстурой (-C.TEX, .TGA, .PNG).',

    replaceTitle: 'Заменить текстуру',
    replaceSubtitle: 'Выберите PNG, JPG, WEBP или TGA, чтобы скомпилировать в формат ZenGin (-C.TEX).',
    replaceChooseFile: 'Выбрать изображение (PNG / TGA)',
    replaceTargetFormat: 'Целевой формат ZTEX',
    replaceGenMipmaps: 'Создать цепочку mipmap (до 1×1)',
    replaceKeepName: 'Целевой файл в архиве',
    replacePreviewSource: 'Предпросмотр исходника',
    replaceSourceSize: 'Размер изображения',
    replaceConfirm: 'Скомпилировать и заменить',
    replaceCancel: 'Отмена',
    replaceSuccess: 'Текстура обновлена',
    replaceNonPow2Warn: 'Внимание: размеры не кратны степени двойки. Для Gothic лучше 128×128, 256×256, 512×512.',

    textEncoding: 'Кодировка',
    textSaveChanges: 'Сохранить файл',
    textRevert: 'Отменить',
    textModified: 'Изменён',
    textSearchPlaceholder: 'Найти в тексте...',
    textLargeFileWarn: 'Файл большой или бинарный. Открытие как текст может замедлить браузер.',
    textOpenAnyway: 'Всё равно открыть',
    textSavedToast: 'Изменения сохранены',
    textLines: 'строк',
    textChars: 'символов',
    textNoMatches: 'Не найдено',

    hexOffset: 'Смещение',
    hexJump: 'Перейти к смещению (hex)',
    hexJumpBtn: 'Перейти',
    hexPrevPage: 'Назад',
    hexNextPage: 'Вперёд',
    hexPageOf: 'Стр.',
    hexInspectorTitle: 'Значения (Little-Endian)',
    hexSelectByteHint: 'Нажмите на любой байт для просмотра его значений.',
    hexSigned8: 'Int8',
    hexUnsigned8: 'UInt8',
    hexSigned16: 'Int16',
    hexUnsigned16: 'UInt16',
    hexSigned32: 'Int32',
    hexUnsigned32: 'UInt32',
    hexFloat32: 'Float32',
    hexAscii: 'ASCII',
    hexBinary: 'Двоичное',

    inspectorTitle: 'Инспектор',
    inspectorArchiveTab: 'Архив',
    inspectorFileTab: 'Файл',
    propComment: 'Комментарий заголовка (256 B)',
    propGameFormat: 'Версия Gothic',
    propTimestamp: 'Метка времени DOS',
    propSetNow: 'Сейчас',
    propSet2039: '2039 (Приоритет)',
    propSignature: 'Сигнатура',
    propCatalogOffset: 'Смещение каталога',
    propEntries: 'Всего записей',
    propFiles: 'Файлов',
    propDirs: 'Папок',
    propDataSize: 'Размер данных',
    propFileName: 'Имя',
    propPath: 'Путь',
    propSize: 'Размер',
    propOffset: 'Исходное смещение',
    propAttributes: 'Атрибуты',
    propRefSize: 'Опорный размер',
    propModified: 'Изменён',
    propYes: 'Да',
    propNo: 'Нет',
    propSaveArchiveAs: 'Упаковать и скачать архив',
    propHideInspector: 'Скрыть инспектор',
    propShowInspector: 'Показать инспектор',

    modalNewFolderTitle: 'Создать новую папку',
    modalFolderNameLabel: 'Имя папки',
    modalRenameTitle: 'Переименовать',
    modalNewNameLabel: 'Новое имя',
    modalCreate: 'Создать',
    modalSaveTitle: 'Упаковать и скачать архив',
    modalFileNameLabel: 'Имя файла (.VDF или .MOD)',
    modalDownloadVdf: 'Скачать архив',
    modalCancel: 'Отмена',
    modalClose: 'Закрыть',
    modalNewArchiveTitle: 'Новый архив VDF/MOD',
    modalUnsavedDiscardTitle: 'Несохранённые изменения',
    modalUnsavedDiscardBody: 'Открытый текстовый файл изменён. Отбросить изменения?',
    modalDiscard: 'Отбросить',

    statusEntries: 'записей',
    statusFiles: 'файлов',
    statusDirty: 'Есть изменения',
    statusClean: 'Сохранено',
    statusNoArchive: 'Архив не открыт',

    toastOpened: 'Архив открыт',
    toastCreated: 'Создан новый архив',
    toastSampleLoaded: 'Загружен пример архива Gothic 2',
    toastSavedVdf: 'Архив упакован и скачан',
    toastExtractedZip: 'Файлы распакованы в ZIP',
    toastExportedPngZip: 'Текстуры экспортированы в PNG ZIP',
    toastNoTexturesFound: 'Текстуры для экспорта не найдены',
    toastAddedFiles: 'Файлы добавлены в архив',
    toastDeleted: 'Элемент удалён',
    toastRenamed: 'Переименовано',
    toastErrorInvalidVdf: 'Некорректный файл VDF/MOD',
    toastErrorGeneric: 'Произошла ошибка',
    toastExportedPng: 'Изображение PNG экспортировано',
    toastExtractedFile: 'Файл извлечён',
  },
};

export const LANGUAGE_OPTIONS: Array<{ code: Language; label: string; name: string }> = [
  { code: 'pl', label: 'PL', name: 'Polski' },
  { code: 'en', label: 'EN', name: 'English' },
  { code: 'de', label: 'DE', name: 'Deutsch' },
  { code: 'ru', label: 'RU', name: 'Русский' },
];
