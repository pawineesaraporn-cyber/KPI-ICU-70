import { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { AnnualOverviewView } from './components/AnnualOverviewView';
import { ConfirmActionModal, type ConfirmDialogState } from './components/ConfirmActionModal';
import { DashboardView } from './components/DashboardView';
import { EntryAndCorrectiveView } from './components/EntryAndCorrectiveView';
import { HistoryView } from './components/HistoryView';
import { KpiDetailModal } from './components/KpiDetailModal';
import { SheetSetupModal } from './components/SheetSetupModal';
import { Sidebar } from './components/Sidebar';
import { SignedOutLanding } from './components/SignedOutLanding';
import { KPI_DEFS, THAI_MONTHS, YEARS, isKpiPassing, makePeriodKey } from './data/kpiData';
import { clearAccessToken, googleSignIn, initAuth, logout } from './services/googleAuth';
import {
  DEFAULT_SHEET_TAB_NAME,
  SheetsApiError,
  createIcuSpreadsheet,
  fetchRecordsFromSheet,
  initializeSheetHeaders,
  loadSavedSheetConfig,
  saveMonthlyRecordToSheet,
  saveSheetConfig,
  type SavedSheetConfig,
} from './services/googleSheets';
import type {
  EntitlementFilter,
  EntryFormMode,
  KpiItemData,
  MainView,
  MonthlyRecord,
  RecordsMap,
} from './types/kpi';

interface InspectedKpiState {
  kpiId: number;
  periodLabel: string;
  item: KpiItemData;
  year: string;
  monthIndex: number;
}

export default function App() {
  // Auth state (gated before rendering Workspace data)
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Google Sheets state (real data only — no seeded mock data)
  const [sheetConfig, setSheetConfig] = useState<SavedSheetConfig | null>(() =>
    loadSavedSheetConfig()
  );
  const [isSheetSetupOpen, setIsSheetSetupOpen] = useState(false);
  const [records, setRecords] = useState<RecordsMap>({});
  const [isSyncing, setIsSyncing] = useState(false);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [sheetError, setSheetError] = useState<string | null>(null);
  const [needsHeaderInit, setNeedsHeaderInit] = useState(false);
  const [isMutatingSheet, setIsMutatingSheet] = useState(false);

  // Confirmation dialog state (mandatory before any Google Sheets write/create)
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);

  // App UI state
  const [currentView, setCurrentView] = useState<MainView>('dashboard');
  const [selectedYear, setSelectedYear] = useState<string>('2569');
  const [selectedMonth, setSelectedMonth] = useState<number>(11); // ธันวาคม
  const [entitlementFilter, setEntitlementFilter] = useState<EntitlementFilter>('all');
  const [entryFormMode, setEntryFormMode] = useState<EntryFormMode>('corrective');
  const [draftIssueCount, setDraftIssueCount] = useState<number | null>(null);
  const [saveSignal, setSaveSignal] = useState<number>(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [inspectedKpi, setInspectedKpi] = useState<InspectedKpiState | null>(null);

  const handleAuthExpired = useCallback((message?: string) => {
    clearAccessToken();
    setAccessToken(null);
    setUser(null);
    setNeedsAuth(true);
    setAuthNotice(
      message ?? 'สิทธิ์การเชื่อมต่อ Google Sheets หมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง'
    );
  }, []);

  const syncFromSheet = useCallback(
    async (config: SavedSheetConfig, token: string) => {
      setIsSyncing(true);
      setSheetError(null);
      try {
        const result = await fetchRecordsFromSheet(
          config.spreadsheetId,
          config.sheetTabName,
          token
        );
        setRecords(result.records);
        setNeedsHeaderInit(result.rowCount === 0 && !result.hasHeader);
        setHasLoadedOnce(true);

        // If data exists and the currently selected month is empty, auto-focus the latest recorded period on initial load
        if (Object.keys(result.records).length > 0 && !hasLoadedOnce) {
          const latestKey = Object.keys(result.records).sort().pop();
          if (latestKey) {
            const latest = result.records[latestKey];
            if (latest) {
              setSelectedYear(latest.year);
              setSelectedMonth(latest.monthIndex);
            }
          }
        }
      } catch (err) {
        if (err instanceof SheetsApiError && err.status === 401) {
          handleAuthExpired();
          return;
        }
        setSheetError(
          err instanceof Error
            ? err.message
            : 'ไม่สามารถโหลดข้อมูลจาก Google Sheets ได้ กรุณาลองใหม่อีกครั้ง'
        );
        setHasLoadedOnce(true);
      } finally {
        setIsSyncing(false);
      }
    },
    [handleAuthExpired, hasLoadedOnce]
  );

  // Initialize Firebase Auth listener
  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, token) => {
        setUser(signedInUser);
        setAccessToken(token);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      () => {
        setUser(null);
        setAccessToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  // Load Google Sheets data automatically once authenticated and sheetConfig exists
  useEffect(() => {
    if (needsAuth || !accessToken) return;
    if (sheetConfig) {
      void syncFromSheet(sheetConfig, accessToken);
    } else {
      setIsSheetSetupOpen(true);
      setHasLoadedOnce(true);
    }
  }, [needsAuth, accessToken, sheetConfig, syncFromSheet]);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    try {
      const result = await googleSignIn();
      setUser(result.user);
      setAccessToken(result.accessToken);
      setNeedsAuth(false);
      setHasLoadedOnce(false);
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'การเข้าสู่ระบบถูกยกเลิกหรือถูกบล็อก กรุณาอนุญาตป๊อปอัปและลองใหม่อีกครั้ง';
      setAuthNotice(message);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    setRecords({});
    setHasLoadedOnce(false);
    setSheetError(null);
    setIsSheetSetupOpen(false);
    setConfirmDialog(null);
    setToastMessage(null);
  };

  const handleRequestCreateSheet = useCallback(
    (title: string) => {
      if (!accessToken) {
        handleAuthExpired();
        return;
      }
      setConfirmDialog({
        title: 'ยืนยันการสร้างไฟล์ Google Sheets ใหม่',
        description:
          'ระบบจะสร้างสเปรดชีตใหม่ในบัญชี Google ของคุณ พร้อมกำหนดหัวตารางสำหรับจัดเก็บตัวชี้วัดทั้ง 14 ข้อ',
        details: [
          { label: 'ชื่อไฟล์', value: title },
          { label: 'แผ่นงานเริ่มต้น', value: DEFAULT_SHEET_TAB_NAME },
          { label: 'คอลัมน์ข้อมูล', value: '16 คอลัมน์ (แยกตามสิทธิ์และแผนแก้ไข)' },
        ],
        confirmLabel: 'ยืนยันสร้างไฟล์',
        onConfirm: async () => {
          setIsMutatingSheet(true);
          setConfirmDialog((prev) => (prev ? { ...prev, isBusy: true } : null));
          try {
            const newConfig = await createIcuSpreadsheet(title, accessToken);
            saveSheetConfig(newConfig);
            setSheetConfig(newConfig);
            setRecords({});
            setNeedsHeaderInit(false);
            setSheetError(null);
            setIsSheetSetupOpen(false);
            setConfirmDialog(null);
            setToastMessage(`สร้างและเชื่อมต่อไฟล์ "${newConfig.title}" เรียบร้อยแล้ว`);
          } catch (err) {
            setConfirmDialog(null);
            if (err instanceof SheetsApiError && err.status === 401) {
              handleAuthExpired();
              return;
            }
            setSheetError(
              err instanceof Error ? err.message : 'ไม่สามารถสร้าง Google Sheets ใหม่ได้'
            );
          } finally {
            setIsMutatingSheet(false);
          }
        },
      });
    },
    [accessToken, handleAuthExpired]
  );

  const handleConnectExistingSheet = useCallback((config: SavedSheetConfig) => {
    saveSheetConfig(config);
    setSheetConfig(config);
    setHasLoadedOnce(false);
    setIsSheetSetupOpen(false);
    setSheetError(null);
    setToastMessage(`เชื่อมต่อ "${config.title}" (แผ่นงาน ${config.sheetTabName}) เรียบร้อยแล้ว`);
  }, []);

  const handleDisconnectSheet = useCallback(() => {
    saveSheetConfig(null);
    setSheetConfig(null);
    setRecords({});
    setNeedsHeaderInit(false);
    setSheetError(null);
    setIsSheetSetupOpen(true);
  }, []);

  const handleRequestInitHeaders = useCallback(() => {
    if (!sheetConfig || !accessToken) return;
    setConfirmDialog({
      title: 'ยืนยันการสร้างหัวตารางในแผ่นงาน',
      description:
        'ระบบจะเพิ่มหัวตารางทั้ง 16 คอลัมน์ลงในแถวที่ 1 (A1:P1) ของแผ่นงานที่เชื่อมต่ออยู่',
      details: [
        { label: 'ไฟล์ Google Sheets', value: sheetConfig.title },
        { label: 'แผ่นงาน (Tab)', value: sheetConfig.sheetTabName },
        { label: 'ช่วงเซลล์ที่จะเขียน', value: 'A1:P1' },
      ],
      confirmLabel: 'ยืนยันสร้างหัวตาราง',
      onConfirm: async () => {
        setIsMutatingSheet(true);
        setConfirmDialog((prev) => (prev ? { ...prev, isBusy: true } : null));
        try {
          await initializeSheetHeaders(
            sheetConfig.spreadsheetId,
            sheetConfig.sheetTabName,
            accessToken
          );
          setNeedsHeaderInit(false);
          setConfirmDialog(null);
          setToastMessage('สร้างหัวตารางใน Google Sheets เรียบร้อยแล้ว');
        } catch (err) {
          setConfirmDialog(null);
          if (err instanceof SheetsApiError && err.status === 401) {
            handleAuthExpired();
            return;
          }
          setSheetError(
            err instanceof Error ? err.message : 'ไม่สามารถสร้างหัวตารางได้'
          );
        } finally {
          setIsMutatingSheet(false);
        }
      },
    });
  }, [sheetConfig, accessToken, handleAuthExpired]);

  const currentPeriodFailCount = useMemo(() => {
    if (currentView === 'entry' && draftIssueCount !== null) {
      return draftIssueCount;
    }
    const rec = records[makePeriodKey(selectedYear, selectedMonth)];
    if (!rec) return 0;
    let fails = 0;
    KPI_DEFS.forEach((k) => {
      if (!isKpiPassing(k, rec.items[k.id], 'all')) fails++;
    });
    return fails;
  }, [currentView, draftIssueCount, records, selectedYear, selectedMonth]);

  const handleSelectView = useCallback((view: MainView) => {
    setCurrentView(view);
    if (view !== 'entry') {
      setDraftIssueCount(null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleJumpToEditPeriod = useCallback((year: string, monthIndex: number) => {
    setSelectedYear(year);
    setSelectedMonth(monthIndex);
    setCurrentView('entry');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Mandatory confirmation dialog before writing/updating Google Sheets
  const handleSaveRecord = useCallback(
    (draftRecord: MonthlyRecord, stayOnForm: boolean) => {
      if (!accessToken) {
        handleAuthExpired();
        return;
      }
      if (!sheetConfig) {
        setIsSheetSetupOpen(true);
        return;
      }

      const record: MonthlyRecord = {
        ...draftRecord,
        recordedBy: user?.displayName || user?.email || 'หัวหน้าพยาบาลแผนก ICU',
      };

      const isUpdatingExisting = Boolean(records[record.key]);
      const failCount = KPI_DEFS.filter(
        (k) => !isKpiPassing(k, record.items[k.id], 'all')
      ).length;

      setConfirmDialog({
        title: isUpdatingExisting
          ? 'ยืนยันการอัปเดตข้อมูลใน Google Sheets'
          : 'ยืนยันการบันทึกข้อมูลลง Google Sheets',
        description: isUpdatingExisting
          ? `คุณต้องการอัปเดตข้อมูลตัวชี้วัดทั้ง 14 ข้อสำหรับเดือน ${THAI_MONTHS[record.monthIndex]} พ.ศ. ${record.year} ทับข้อมูลเดิมใน Google Sheets หรือไม่?`
          : `คุณต้องการบันทึกข้อมูลตัวชี้วัดทั้ง 14 ข้อสำหรับเดือน ${THAI_MONTHS[record.monthIndex]} พ.ศ. ${record.year} ลงใน Google Sheets หรือไม่?`,
        details: [
          { label: 'ไฟล์ Google Sheets', value: sheetConfig.title },
          { label: 'แผ่นงาน (Tab)', value: sheetConfig.sheetTabName },
          {
            label: 'รอบเดือนที่บันทึก',
            value: `${THAI_MONTHS[record.monthIndex]} พ.ศ. ${record.year}`,
          },
          {
            label: 'รายการที่บันทึก',
            value: `14 ตัวชี้วัด (ไม่ผ่านเกณฑ์ ${failCount} ข้อ)`,
          },
        ],
        warningNote: isUpdatingExisting
          ? 'ข้อมูลเดิมของเดือนนี้ใน Google Sheets จะถูกแทนที่ด้วยข้อมูลล่าสุด'
          : 'ข้อมูลจะถูกเขียนเพิ่มในแผ่นงานและจัดเรียงตามปี/เดือนโดยอัตโนมัติ',
        confirmLabel: isUpdatingExisting ? 'ยืนยันอัปเดตข้อมูล' : 'ยืนยันบันทึกข้อมูล',
        onConfirm: async () => {
          setIsMutatingSheet(true);
          setConfirmDialog((prev) => (prev ? { ...prev, isBusy: true } : null));
          try {
            const updatedRecords = await saveMonthlyRecordToSheet(
              sheetConfig.spreadsheetId,
              sheetConfig.sheetTabName,
              record,
              records,
              accessToken
            );
            setRecords(updatedRecords);
            setNeedsHeaderInit(false);
            setSelectedYear(record.year);
            setSelectedMonth(record.monthIndex);
            setSheetError(null);
            setConfirmDialog(null);
            setToastMessage(
              `บันทึกข้อมูลประจำเดือน ${THAI_MONTHS[record.monthIndex]} พ.ศ. ${record.year} ลง Google Sheets เรียบร้อยแล้ว`
            );
            if (!stayOnForm) {
              setDraftIssueCount(null);
              setCurrentView('dashboard');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          } catch (err) {
            setConfirmDialog(null);
            if (err instanceof SheetsApiError && err.status === 401) {
              handleAuthExpired();
              return;
            }
            setSheetError(
              err instanceof Error
                ? err.message
                : 'ไม่สามารถบันทึกข้อมูลลง Google Sheets ได้ กรุณาลองใหม่อีกครั้ง'
            );
          } finally {
            setIsMutatingSheet(false);
          }
        },
      });
    },
    [accessToken, sheetConfig, user, records, handleAuthExpired]
  );

  const handleInspectKpi = useCallback(
    (
      kpiId: number,
      periodLabel: string,
      item: KpiItemData,
      year: string,
      monthIndex: number
    ) => {
      setInspectedKpi({ kpiId, periodLabel, item, year, monthIndex });
    },
    []
  );

  // Loading state while checking auth status
  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-light-surface flex flex-col items-center justify-center gap-gutter-md p-gutter-lg">
        <div className="w-12 h-12 rounded-md bg-light-primary text-light-on-primary flex items-center justify-center shadow-sm">
          <span className="material-symbols-outlined text-headline-lg animate-spin" aria-hidden="true">
            progress_activity
          </span>
        </div>
        <p className="font-body text-body-md text-light-on-surface-variant">
          กำลังตรวจสอบสถานะการเชื่อมต่อ Google Sheets...
        </p>
      </div>
    );
  }

  // Signed-out gate (no fake/seed data displayed)
  if (needsAuth || !user || !accessToken) {
    return (
      <SignedOutLanding
        onSignIn={handleLogin}
        isSigningIn={isLoggingIn}
        notice={authNotice}
      />
    );
  }

  const headerMeta: Record<MainView, { title: string; subtitle: string }> = {
    dashboard: {
      title: 'แดชบอร์ดภาพรวมตัวชี้วัด ICU',
      subtitle:
        'ติดตามผลลัพธ์ 14 ตัวชี้วัดคุณภาพ แยกตามสิทธิ์การรักษา ประกันสังคม เงินสด และ UCEP (ซิงก์กับ Google Sheets)',
    },
    'annual-overview': {
      title: 'แดชบอร์ดภาพรวมตัวชี้วัดรายเดือนและรายปี',
      subtitle: 'เปรียบเทียบผลลัพธ์ประจำเดือนกับค่าเฉลี่ยสะสมทั้งปี พ.ศ. พร้อมตารางติดตาม 12 เดือน',
    },
    entry: {
      title:
        entryFormMode === 'corrective'
          ? 'ฟอร์มบันทึกรายละเอียดและแนวทางแก้ไข (ตัวชี้วัดไม่ถึงเป้าหมาย)'
          : 'บันทึกตัวชี้วัดรายเดือน (14 ตัวชี้วัด)',
      subtitle:
        entryFormMode === 'corrective'
          ? 'ตัวชี้วัดที่ไม่ได้ตามเป้าหมายที่ตั้งไว้ ระบบบังคับให้ลงรายละเอียดและแนวทางการแก้ไขก่อนบันทึกลง Google Sheets'
          : 'กรอกข้อมูลแยกสิทธิ์การรักษา • หากไม่ผ่านเป้าหมายระบบจะบังคับลงรายละเอียดและแนวทางแก้ไข',
    },
    history: {
      title: 'ประวัติย้อนหลัง & แนวทางการแก้ไข',
      subtitle: 'ตรวจสอบข้อมูลตัวชี้วัดย้อนหลังรายเดือนที่จัดเก็บใน Google Sheets',
    },
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface">
      {/* Left Sidebar Navigation */}
      <Sidebar
        currentView={currentView}
        onSelectView={handleSelectView}
        issueCount={currentPeriodFailCount}
        user={user}
        onSignOut={handleSignOut}
        sheetConfig={sheetConfig}
        onOpenSheetSetup={() => setIsSheetSetupOpen(true)}
        onRefreshSheet={() => {
          if (sheetConfig && accessToken) {
            void syncFromSheet(sheetConfig, accessToken);
          }
        }}
        isSyncing={isSyncing}
      />

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-20 bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="min-w-0">
            <h2 className="font-headline text-headline-lg text-light-on-surface text-balance">
              {headerMeta[currentView].title}
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {headerMeta[currentView].subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
            {currentView === 'annual-overview' ? (
              <>
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(Number(e.target.value))}
                  aria-label="เลือกเดือน"
                  className="px-gutter-md py-gutter-xs min-h-[40px] rounded-md bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                >
                  {THAI_MONTHS.map((m, i) => (
                    <option key={m} value={i}>
                      {m}
                    </option>
                  ))}
                </select>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  aria-label="เลือกปี พ.ศ."
                  className="px-gutter-md py-gutter-xs min-h-[40px] rounded-md bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-mono text-mono-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                >
                  {YEARS.map((y) => (
                    <option key={y} value={y}>
                      พ.ศ. {y}
                    </option>
                  ))}
                </select>
              </>
            ) : currentView === 'entry' ? (
              <button
                type="button"
                disabled={isMutatingSheet}
                onClick={() => setSaveSignal((s) => s + 1)}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-[40px] rounded-md bg-light-primary text-light-on-primary font-label hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-120 shadow-sm whitespace-nowrap disabled:opacity-60 cursor-pointer"
              >
                <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
                  save
                </span>
                <span className="font-label text-label-lg">บันทึกลง Google Sheets</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSelectView('entry')}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm min-h-[40px] rounded-md bg-light-primary text-light-on-primary font-label hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-120 shadow-sm whitespace-nowrap cursor-pointer"
              >
                <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
                  add_circle
                </span>
                <span className="font-label text-label-lg">ลงข้อมูลรายเดือน</span>
              </button>
            )}
          </div>
        </header>

        {/* Mobile Quick Google Sheets Strip */}
        <div className="lg:hidden px-gutter-lg pt-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm">
          <button
            type="button"
            onClick={() => setIsSheetSetupOpen(true)}
            className="inline-flex items-center gap-1.5 text-body-sm font-label text-light-primary cursor-pointer"
          >
            <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
              table_view
            </span>
            <span className="truncate max-w-[200px]">
              {sheetConfig ? sheetConfig.title : 'ตั้งค่า Google Sheets'}
            </span>
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="text-body-sm font-label text-light-on-surface-variant hover:text-light-error cursor-pointer"
          >
            ออกจากระบบ
          </button>
        </div>

        {/* Toast Notification Banner */}
        {toastMessage && (
          <div
            className="mx-gutter-lg mt-gutter-md p-gutter-md rounded-md bg-success-container text-on-success-container border border-success flex items-center justify-between gap-gutter-md shadow-sm"
            role="status"
          >
            <div className="flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-headline-md shrink-0" aria-hidden="true">
                check_circle
              </span>
              <span className="font-label text-label-lg">{toastMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              aria-label="ปิดการแจ้งเตือน"
              className="p-gutter-xs rounded-full hover:bg-light-surface-container-lowest/50 cursor-pointer"
            >
              <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        )}

        {/* Inline Error Banner with Retry */}
        {sheetError && (
          <div
            role="alert"
            className="mx-gutter-lg mt-gutter-md p-gutter-md rounded-md bg-light-error-container text-light-on-error-container border border-light-error flex flex-wrap items-center justify-between gap-gutter-md"
          >
            <div className="flex items-start gap-gutter-sm">
              <span className="material-symbols-outlined text-headline-md shrink-0" aria-hidden="true">
                error
              </span>
              <span className="font-body text-body-md">{sheetError}</span>
            </div>
            <div className="flex items-center gap-gutter-sm shrink-0">
              {sheetConfig && (
                <button
                  type="button"
                  onClick={() => void syncFromSheet(sheetConfig, accessToken)}
                  className="px-gutter-md py-gutter-xs rounded-md bg-light-surface-container-lowest text-light-error border border-light-error/30 font-label text-label-sm hover:bg-light-surface-container-low cursor-pointer"
                >
                  ลองใหม่
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsSheetSetupOpen(true)}
                className="px-gutter-md py-gutter-xs rounded-md bg-light-error text-light-on-error font-label text-label-sm cursor-pointer"
              >
                ตั้งค่าไฟล์ใหม่
              </button>
            </div>
          </div>
        )}

        {/* Prompt to initialize headers if connected to a completely empty sheet tab */}
        {sheetConfig && needsHeaderInit && !isSyncing && !sheetError && (
          <div className="mx-gutter-lg mt-gutter-md p-gutter-md rounded-md bg-info-container text-on-info-container border border-info/30 flex flex-wrap items-center justify-between gap-gutter-md">
            <div className="flex items-start gap-gutter-sm">
              <span className="material-symbols-outlined text-headline-md shrink-0" aria-hidden="true">
                info
              </span>
              <p className="font-body text-body-sm">
                แผ่นงาน <strong>{sheetConfig.sheetTabName}</strong> ยังว่างเปล่า กดสร้างหัวตารางเพื่อเตรียมคอลัมน์ หรือบันทึกข้อมูลเดือนแรกได้เลย
              </p>
            </div>
            <button
              type="button"
              onClick={handleRequestInitHeaders}
              className="px-gutter-md py-gutter-xs rounded-md bg-info text-on-info font-label text-label-sm whitespace-nowrap cursor-pointer"
            >
              สร้างหัวตาราง
            </button>
          </div>
        )}

        {/* Missing Sheet Config Empty Prompt */}
        {!sheetConfig ? (
          <main className="p-gutter-lg flex flex-col items-center justify-center flex-1">
            <div className="max-w-lg w-full p-gutter-xl rounded-xl bg-light-surface-container-lowest border border-light-outline-variant text-center flex flex-col items-center gap-gutter-md">
              <div className="w-12 h-12 rounded-md bg-info-container text-on-info-container flex items-center justify-center">
                <span className="material-symbols-outlined text-headline-lg" aria-hidden="true">
                  table_view
                </span>
              </div>
              <h3 className="font-headline text-headline-md text-light-on-surface">
                ยังไม่ได้เชื่อมต่อไฟล์ Google Sheets
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                เลือกสร้างสเปรดชีตใหม่หรือเชื่อมต่อไฟล์ Google Sheets ที่มีอยู่เดิมเพื่อเริ่มจัดเก็บและดูตัวชี้วัด ICU
              </p>
              <button
                type="button"
                onClick={() => setIsSheetSetupOpen(true)}
                className="px-gutter-lg py-gutter-sm min-h-[42px] rounded-md bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg cursor-pointer"
              >
                เชื่อมต่อ Google Sheets
              </button>
            </div>
          </main>
        ) : isSyncing && !hasLoadedOnce ? (
          /* Loading Skeleton while fetching live Google Sheets rows */
          <main className="p-gutter-lg flex flex-col gap-gutter-lg" aria-busy="true">
            <div className="h-16 rounded-lg bg-light-surface-container-low animate-pulse border border-light-outline-variant" />
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-36 rounded-lg bg-light-surface-container-low animate-pulse border border-light-outline-variant"
                />
              ))}
            </div>
            <div className="h-64 rounded-lg bg-light-surface-container-low animate-pulse border border-light-outline-variant" />
          </main>
        ) : (
          <>
            {currentView === 'dashboard' && (
              <DashboardView
                records={records}
                selectedYear={selectedYear}
                selectedMonth={selectedMonth}
                onChangeYear={setSelectedYear}
                onChangeMonth={setSelectedMonth}
                entitlementFilter={entitlementFilter}
                onChangeEntitlement={setEntitlementFilter}
                onInspectKpi={handleInspectKpi}
                onStartEntry={() => handleSelectView('entry')}
              />
            )}

            {currentView === 'annual-overview' && (
              <AnnualOverviewView
                records={records}
                selectedYear={selectedYear}
                selectedMonth={selectedMonth}
                onChangeMonth={setSelectedMonth}
                entitlementFilter={entitlementFilter}
                onChangeEntitlement={setEntitlementFilter}
                onInspectKpi={handleInspectKpi}
              />
            )}

            {currentView === 'entry' && (
              <EntryAndCorrectiveView
                records={records}
                selectedYear={selectedYear}
                selectedMonth={selectedMonth}
                onChangeYear={setSelectedYear}
                onChangeMonth={setSelectedMonth}
                formMode={entryFormMode}
                onChangeFormMode={setEntryFormMode}
                onSaveRecord={handleSaveRecord}
                onDraftIssueCountChange={setDraftIssueCount}
                saveSignal={saveSignal}
              />
            )}

            {currentView === 'history' && (
              <HistoryView records={records} onEditPeriod={handleJumpToEditPeriod} />
            )}
          </>
        )}
      </div>

      {/* KPI Detail Modal */}
      <KpiDetailModal
        kpiId={inspectedKpi?.kpiId ?? null}
        periodLabel={inspectedKpi?.periodLabel ?? ''}
        item={inspectedKpi?.item ?? null}
        entitlementFilter={entitlementFilter}
        onClose={() => setInspectedKpi(null)}
        onEditPeriod={() => {
          if (!inspectedKpi) return;
          const { year, monthIndex } = inspectedKpi;
          setInspectedKpi(null);
          handleJumpToEditPeriod(year, monthIndex);
        }}
      />

      {/* Google Sheets Setup Modal */}
      <SheetSetupModal
        isOpen={isSheetSetupOpen}
        canClose={Boolean(sheetConfig)}
        accessToken={accessToken}
        currentConfig={sheetConfig}
        onClose={() => setIsSheetSetupOpen(false)}
        onAuthExpired={() => handleAuthExpired()}
        onRequestCreateSheet={handleRequestCreateSheet}
        onConnectExistingSheet={handleConnectExistingSheet}
        onDisconnectSheet={handleDisconnectSheet}
        isBusy={isMutatingSheet}
      />

      {/* Explicit Confirmation Dialog for Mutating Operations */}
      <ConfirmActionModal
        dialog={confirmDialog}
        onCancel={() => {
          if (!isMutatingSheet) setConfirmDialog(null);
        }}
      />
    </div>
  );
}
