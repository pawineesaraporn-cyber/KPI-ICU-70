import type { User } from 'firebase/auth';
import type { SavedSheetConfig } from '../services/googleSheets';
import type { MainView } from '../types/kpi';

interface SidebarProps {
  currentView: MainView;
  onSelectView: (view: MainView) => void;
  issueCount: number;
  user: User;
  onSignOut: () => void;
  sheetConfig: SavedSheetConfig | null;
  onOpenSheetSetup: () => void;
  onRefreshSheet: () => void;
  isSyncing: boolean;
}

export function Sidebar({
  currentView,
  onSelectView,
  issueCount,
  user,
  onSignOut,
  sheetConfig,
  onOpenSheetSetup,
  onRefreshSheet,
  isSyncing,
}: SidebarProps) {
  const navItems: {
    id: MainView;
    label: string;
    icon: string;
    badge?: number;
  }[] = [
    { id: 'dashboard', label: 'แดชบอร์ดภาพรวม', icon: 'monitoring' },
    { id: 'annual-overview', label: 'ภาพรวมรายเดือน & รายปี', icon: 'calendar_month' },
    {
      id: 'entry',
      label: 'บันทึกตัวชี้วัดรายเดือน',
      icon: 'edit_note',
      badge: issueCount > 0 ? issueCount : undefined,
    },
    { id: 'history', label: 'ประวัติย้อนหลัง & แก้ไข', icon: 'history' },
  ];

  return (
    <aside className="w-full lg:w-72 shrink-0 bg-light-surface-container-lowest border-b lg:border-b-0 lg:border-r border-light-outline-variant flex flex-col justify-between p-gutter-lg gap-gutter-lg lg:min-h-screen">
      <div className="flex flex-col gap-gutter-lg">
        {/* Brand Header */}
        <div className="flex items-center gap-gutter-md">
          <div className="w-11 h-11 rounded-md bg-light-primary text-light-on-primary flex items-center justify-center shrink-0 shadow-sm">
            <span className="material-symbols-outlined text-headline-lg" aria-hidden="true">
              monitor_heart
            </span>
          </div>
          <div className="min-w-0">
            <h1 className="font-headline text-headline-sm text-light-on-surface leading-tight truncate">
              ICU KPI Pulse
            </h1>
            <p className="font-body text-body-sm text-light-on-surface-variant truncate">
              รพ.ราชธานีหนองแค
            </p>
          </div>
        </div>

        {/* Department Info Card */}
        <div className="p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-xs">
          <div className="flex items-center gap-gutter-xs text-light-primary">
            <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
              local_hospital
            </span>
            <span className="font-label text-label-md">แผนกผู้ป่วยวิกฤต (ICU)</span>
          </div>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            หัวหน้าพยาบาล • ตัวชี้วัดคุณภาพ 14 ด้าน
          </p>
        </div>

        {/* Main Navigation */}
        <nav aria-label="เมนูหลัก" className="flex flex-row lg:flex-col gap-gutter-xs overflow-x-auto pb-1 lg:pb-0">
          {navItems.map((item) => {
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectView(item.id)}
                className={`flex items-center justify-between gap-gutter-sm px-gutter-md py-gutter-sm min-h-[42px] rounded-md font-label transition-colors duration-120 text-left shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                  isActive
                    ? 'bg-light-primary text-light-on-primary shadow-sm'
                    : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface'
                }`}
              >
                <span className="flex items-center gap-gutter-sm whitespace-nowrap">
                  <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
                    {item.icon}
                  </span>
                  <span className="font-label text-label-lg whitespace-nowrap">{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`inline-flex items-center justify-center min-w-[24px] h-6 px-gutter-xs rounded-full font-mono text-label-sm tabular-nums ${
                      isActive
                        ? 'bg-light-error text-light-on-error ring-1 ring-light-on-primary/30'
                        : 'bg-light-error text-light-on-error'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Google Sheets Connection Panel */}
        <div className="p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-xs">
            <span className="flex items-center gap-gutter-xs font-label text-label-md text-light-on-surface">
              <span className="material-symbols-outlined text-success text-body-lg" aria-hidden="true">
                table_view
              </span>
              <span>Google Sheets</span>
            </span>
            {sheetConfig && (
              <button
                type="button"
                onClick={onRefreshSheet}
                disabled={isSyncing}
                aria-label="รีเฟรชข้อมูลจาก Google Sheets"
                title="ดึงข้อมูลล่าสุดจาก Google Sheets"
                className="p-1 rounded-sm text-light-on-surface-variant hover:text-light-primary hover:bg-light-surface-container disabled:opacity-50 cursor-pointer"
              >
                <span
                  className={`material-symbols-outlined text-body-lg ${isSyncing ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                >
                  sync
                </span>
              </button>
            )}
          </div>

          {sheetConfig ? (
            <>
              <div className="min-w-0">
                <p className="font-label text-label-sm text-light-on-surface truncate">
                  {sheetConfig.title}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                  แผ่นงาน: {sheetConfig.sheetTabName}
                </p>
              </div>
              <div className="flex items-center gap-gutter-xs">
                <a
                  href={sheetConfig.spreadsheetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-1 px-gutter-sm py-1.5 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant text-light-primary hover:bg-light-surface-variant font-label text-label-sm whitespace-nowrap"
                >
                  <span>เปิดไฟล์</span>
                  <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                    open_in_new
                  </span>
                </a>
                <button
                  type="button"
                  onClick={onOpenSheetSetup}
                  className="px-gutter-sm py-1.5 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container font-label text-label-sm whitespace-nowrap cursor-pointer"
                >
                  เปลี่ยน
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenSheetSetup}
              className="w-full px-gutter-sm py-gutter-xs rounded-sm bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-sm whitespace-nowrap cursor-pointer"
            >
              เลือกหรือสร้าง Google Sheets
            </button>
          )}
        </div>
      </div>

      {/* Bottom: Entitlement Legend & User Account */}
      <div className="hidden lg:flex flex-col gap-gutter-md pt-gutter-lg border-t border-light-outline-variant">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant">
            สิทธิ์การรักษาที่ติดตาม
          </span>
          <div className="flex items-center gap-gutter-sm">
            <span className="w-2.5 h-2.5 rounded-full bg-info shrink-0" aria-hidden="true" />
            <span className="font-body text-body-sm text-light-on-surface">1. ประกันสังคม</span>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <span className="w-2.5 h-2.5 rounded-full bg-light-primary shrink-0" aria-hidden="true" />
            <span className="font-body text-body-sm text-light-on-surface">2. เงินสด</span>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <span
              className="w-2.5 h-2.5 rounded-full bg-light-secondary-container shrink-0"
              aria-hidden="true"
            />
            <span className="font-body text-body-sm text-light-on-surface">3. UCEP</span>
          </div>
        </div>

        {/* User Account Row */}
        <div className="pt-gutter-sm border-t border-light-outline-variant flex items-center justify-between gap-gutter-sm">
          <div className="min-w-0">
            <p className="font-label text-label-sm text-light-on-surface truncate">
              {user.displayName || 'บัญชี Google'}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant truncate">
              {user.email}
            </p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            aria-label="ออกจากระบบ"
            title="ออกจากระบบ"
            className="p-2 rounded-md text-light-on-surface-variant hover:text-light-error hover:bg-light-error-container/40 shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
              logout
            </span>
          </button>
        </div>
      </div>
    </aside>
  );
}
