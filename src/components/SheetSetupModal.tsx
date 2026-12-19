import { useState } from 'react';
import {
  DEFAULT_SHEET_TAB_NAME,
  SheetsApiError,
  extractSpreadsheetId,
  getSpreadsheetMetadata,
  type SavedSheetConfig,
  type SpreadsheetMetadata,
} from '../services/googleSheets';

interface SheetSetupModalProps {
  isOpen: boolean;
  canClose: boolean;
  accessToken: string;
  currentConfig: SavedSheetConfig | null;
  onClose: () => void;
  onAuthExpired: () => void;
  onRequestCreateSheet: (title: string) => void;
  onConnectExistingSheet: (config: SavedSheetConfig) => void;
  onDisconnectSheet: () => void;
  isBusy: boolean;
}

export function SheetSetupModal({
  isOpen,
  canClose,
  accessToken,
  currentConfig,
  onClose,
  onAuthExpired,
  onRequestCreateSheet,
  onConnectExistingSheet,
  onDisconnectSheet,
  isBusy,
}: SheetSetupModalProps) {
  const [mode, setMode] = useState<'create' | 'connect'>(currentConfig ? 'connect' : 'create');
  const [newSheetTitle, setNewSheetTitle] = useState('ICU KPI Pulse — รพ.ราชธานีหนองแค');
  const [sheetInput, setSheetInput] = useState(currentConfig?.spreadsheetUrl ?? '');
  const [metadata, setMetadata] = useState<SpreadsheetMetadata | null>(null);
  const [selectedTab, setSelectedTab] = useState<string>(currentConfig?.sheetTabName ?? '');
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleLookupSheet = async () => {
    setErrorMsg(null);
    setMetadata(null);
    const id = extractSpreadsheetId(sheetInput);
    if (!id) {
      setErrorMsg('กรุณาวางลิงก์ URL ของ Google Sheets หรือรหัสสเปรดชีตให้ถูกต้อง');
      return;
    }

    setIsLookingUp(true);
    try {
      const meta = await getSpreadsheetMetadata(id, accessToken);
      setMetadata(meta);
      const preferredTab =
        meta.tabs.find((t) => t.title === DEFAULT_SHEET_TAB_NAME)?.title ??
        meta.tabs[0]?.title ??
        '';
      setSelectedTab(preferredTab);
    } catch (err) {
      if (err instanceof SheetsApiError && err.status === 401) {
        onAuthExpired();
        return;
      }
      setErrorMsg(
        err instanceof Error ? err.message : 'ไม่สามารถดึงข้อมูลสเปรดชีตได้ กรุณาลองใหม่อีกครั้ง'
      );
    } finally {
      setIsLookingUp(false);
    }
  };

  const handleConfirmConnect = () => {
    if (!metadata || !selectedTab) return;
    onConnectExistingSheet({
      spreadsheetId: metadata.spreadsheetId,
      title: metadata.title,
      sheetTabName: selectedTab,
      spreadsheetUrl: metadata.spreadsheetUrl,
    });
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-light-on-surface/45 flex items-center justify-center p-gutter-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sheet-setup-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && canClose && !isBusy) onClose();
      }}
    >
      <div className="w-full max-w-xl rounded-xl bg-light-surface-container-lowest border border-light-outline-variant shadow-xl p-gutter-lg flex flex-col gap-gutter-md max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-gutter-md border-b border-light-outline-variant pb-gutter-md">
          <div className="flex items-start gap-gutter-sm">
            <div className="w-10 h-10 rounded-md bg-success-container text-on-success-container flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                table_view
              </span>
            </div>
            <div>
              <h3
                id="sheet-setup-title"
                className="font-headline text-headline-md text-light-on-surface"
              >
                ตั้งค่าการเชื่อมต่อ Google Sheets
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                เลือกสร้างสเปรดชีตใหม่หรือเชื่อมต่อไฟล์ Google Sheets ที่มีอยู่เดิมเพื่อเก็บข้อมูลตัวชี้วัด ICU
              </p>
            </div>
          </div>
          {canClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดหน้าต่าง"
              className="w-9 h-9 rounded-full bg-light-surface-container-low text-light-on-surface-variant hover:text-light-on-surface flex items-center justify-center shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                close
              </span>
            </button>
          )}
        </div>

        {/* Currently connected banner */}
        {currentConfig && (
          <div className="p-gutter-md rounded-md bg-success-container/50 border border-success/30 flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="min-w-0">
              <p className="font-label text-label-md text-on-success-container truncate">
                เชื่อมต่ออยู่: {currentConfig.title}
              </p>
              <p className="font-body text-body-sm text-on-success-container/90 truncate">
                แผ่นงาน (Tab): {currentConfig.sheetTabName}
              </p>
            </div>
            <div className="flex items-center gap-gutter-xs shrink-0">
              <a
                href={currentConfig.spreadsheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded-md bg-white text-on-success-container border border-success/30 font-label text-label-sm hover:bg-light-surface-container-low whitespace-nowrap"
              >
                <span>เปิดไฟล์</span>
                <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                  open_in_new
                </span>
              </a>
              <button
                type="button"
                onClick={onDisconnectSheet}
                className="px-gutter-sm py-gutter-xs rounded-md bg-light-error-container text-light-on-error-container font-label text-label-sm hover:brightness-95 whitespace-nowrap cursor-pointer"
              >
                ยกเลิกการเชื่อมต่อ
              </button>
            </div>
          </div>
        )}

        {/* Mode Switcher */}
        <div
          role="tablist"
          aria-label="วิธีเชื่อมต่อ Google Sheets"
          className="grid grid-cols-2 gap-gutter-xs p-gutter-xs rounded-md bg-light-surface-container border border-light-outline-variant"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'create'}
            onClick={() => {
              setMode('create');
              setErrorMsg(null);
            }}
            className={`px-gutter-md py-gutter-xs min-h-[38px] rounded-sm font-label text-label-md transition-colors duration-120 cursor-pointer ${
              mode === 'create'
                ? 'bg-light-surface-container-lowest text-light-primary shadow-sm'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            สร้าง Google Sheets ใหม่
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'connect'}
            onClick={() => {
              setMode('connect');
              setErrorMsg(null);
            }}
            className={`px-gutter-md py-gutter-xs min-h-[38px] rounded-sm font-label text-label-md transition-colors duration-120 cursor-pointer ${
              mode === 'connect'
                ? 'bg-light-surface-container-lowest text-light-primary shadow-sm'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            เชื่อมไฟล์ที่มีอยู่เดิม
          </button>
        </div>

        {/* Create Mode */}
        {mode === 'create' && (
          <div className="flex flex-col gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">
                ชื่อไฟล์ Google Sheets ใหม่
              </span>
              <input
                type="text"
                value={newSheetTitle}
                onChange={(e) => setNewSheetTitle(e.target.value)}
                placeholder="เช่น ICU KPI Pulse — รพ.ราชธานีหนองแค"
                className="w-full px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
              />
            </label>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              ระบบจะสร้างไฟล์สเปรดชีตใหม่ในบัญชี Google ของคุณ พร้อมแผ่นงานชื่อ{' '}
              <strong className="font-mono">{DEFAULT_SHEET_TAB_NAME}</strong> และหัวตารางทั้ง 16 คอลัมน์โดยอัตโนมัติ
            </p>
            <div className="flex justify-end gap-gutter-sm pt-gutter-xs">
              <button
                type="button"
                disabled={isBusy || !newSheetTitle.trim()}
                onClick={() => onRequestCreateSheet(newSheetTitle.trim())}
                className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm min-h-[42px] rounded-md bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg shadow-sm disabled:opacity-60 cursor-pointer"
              >
                <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
                  add_box
                </span>
                <span>สร้างและเชื่อมต่อ Google Sheets</span>
              </button>
            </div>
          </div>
        )}

        {/* Connect Existing Mode */}
        {mode === 'connect' && (
          <div className="flex flex-col gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">
                ลิงก์ URL หรือรหัสสเปรดชีต (Spreadsheet ID)
              </span>
              <div className="flex flex-col sm:flex-row gap-gutter-sm">
                <input
                  type="text"
                  value={sheetInput}
                  onChange={(e) => {
                    setSheetInput(e.target.value);
                    setMetadata(null);
                    setErrorMsg(null);
                  }}
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  className="flex-1 px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={isLookingUp || !sheetInput.trim()}
                  onClick={handleLookupSheet}
                  className="px-gutter-md py-gutter-sm min-h-[42px] rounded-md bg-light-surface-container-low border border-light-outline-variant text-light-primary hover:bg-light-surface-variant font-label text-label-md whitespace-nowrap disabled:opacity-60 cursor-pointer"
                >
                  {isLookingUp ? 'กำลังตรวจสอบ...' : 'ตรวจสอบไฟล์'}
                </button>
              </div>
            </label>

            {errorMsg && (
              <div
                role="alert"
                className="p-gutter-sm rounded-md bg-light-error-container text-light-on-error-container border border-light-error/40 flex items-start gap-gutter-xs"
              >
                <span className="material-symbols-outlined text-body-lg shrink-0" aria-hidden="true">
                  error
                </span>
                <p className="font-body text-body-sm">{errorMsg}</p>
              </div>
            )}

            {metadata && (
              <div className="p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-sm">
                <div>
                  <span className="font-label text-label-sm text-light-on-surface-variant block">
                    พบสเปรดชีต
                  </span>
                  <span className="font-headline text-headline-sm text-light-on-surface">
                    {metadata.title}
                  </span>
                </div>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface">
                    เลือกแผ่นงาน (Sheet Tab) ที่ต้องการใช้งาน
                  </span>
                  <select
                    value={selectedTab}
                    onChange={(e) => setSelectedTab(e.target.value)}
                    className="px-gutter-md py-gutter-xs min-h-[40px] rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:outline-none"
                  >
                    {metadata.tabs.map((tab) => (
                      <option key={tab.sheetId} value={tab.title}>
                        {tab.title}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="flex justify-end pt-gutter-xs">
                  <button
                    type="button"
                    disabled={!selectedTab || isBusy}
                    onClick={handleConfirmConnect}
                    className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm min-h-[42px] rounded-md bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg shadow-sm disabled:opacity-60 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
                      link
                    </span>
                    <span>เชื่อมต่อแผ่นงานนี้</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
