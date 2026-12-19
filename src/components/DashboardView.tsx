import { useMemo, useState } from 'react';
import {
  ENTITLEMENTS,
  KPI_DEFS,
  THAI_MONTHS,
  THAI_MONTHS_SHORT,
  YEARS,
  checkValuePasses,
  computeAggregateValue,
  formatNum,
  isKpiPassing,
  makePeriodKey,
} from '../data/kpiData';
import type {
  DashboardPeriodMode,
  EntitlementFilter,
  KpiItemData,
  RecordsMap,
} from '../types/kpi';

interface DashboardViewProps {
  records: RecordsMap;
  selectedYear: string;
  selectedMonth: number;
  onChangeYear: (year: string) => void;
  onChangeMonth: (monthIndex: number) => void;
  entitlementFilter: EntitlementFilter;
  onChangeEntitlement: (ent: EntitlementFilter) => void;
  onInspectKpi: (kpiId: number, periodLabel: string, item: KpiItemData, year: string, monthIndex: number) => void;
  onStartEntry?: () => void;
}

export function DashboardView({
  records,
  selectedYear,
  selectedMonth,
  onChangeYear,
  onChangeMonth,
  entitlementFilter,
  onChangeEntitlement,
  onInspectKpi,
  onStartEntry,
}: DashboardViewProps) {
  const [periodMode, setPeriodMode] = useState<DashboardPeriodMode>('monthly');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pass' | 'fail'>('all');

  const periodData = useMemo(() => {
    if (periodMode === 'monthly') {
      const key = makePeriodKey(selectedYear, selectedMonth);
      const rec = records[key];
      const items: Record<number, KpiItemData> = {};
      KPI_DEFS.forEach((k) => {
        items[k.id] =
          rec?.items[k.id] ?? { sso: 0, cash: 0, ucep: 0, detail: '', action: '', owner: '', followUp: '' };
      });
      return {
        periodLabel: `ประจำเดือน ${THAI_MONTHS[selectedMonth]} ${selectedYear}`,
        hasData: Boolean(rec),
        items,
      };
    }

    const yearRecs = Object.values(records)
      .filter((r) => r.year === selectedYear)
      .sort((a, b) => a.monthIndex - b.monthIndex);

    const items: Record<number, KpiItemData> = {};
    KPI_DEFS.forEach((k) => {
      if (yearRecs.length === 0) {
        items[k.id] = { sso: 0, cash: 0, ucep: 0, detail: '', action: '', owner: '', followUp: '' };
        return;
      }
      let ssoSum = 0;
      let cashSum = 0;
      let ucepSum = 0;
      const details: string[] = [];
      const actions: string[] = [];
      const owners: string[] = [];
      const followUps: string[] = [];

      yearRecs.forEach((r) => {
        const it = r.items[k.id];
        if (!it) return;
        ssoSum += Number(it.sso) || 0;
        cashSum += Number(it.cash) || 0;
        ucepSum += Number(it.ucep) || 0;
        if (it.detail?.trim()) details.push(`[${THAI_MONTHS_SHORT[r.monthIndex]}] ${it.detail.trim()}`);
        if (it.action?.trim()) actions.push(`[${THAI_MONTHS_SHORT[r.monthIndex]}] ${it.action.trim()}`);
        if (it.owner?.trim()) owners.push(it.owner.trim());
        if (it.followUp?.trim()) followUps.push(`[${THAI_MONTHS_SHORT[r.monthIndex]}] ${it.followUp.trim()}`);
      });

      const div = k.agg === 'sum' ? 1 : yearRecs.length;
      items[k.id] = {
        sso: Number((ssoSum / div).toFixed(2)),
        cash: Number((cashSum / div).toFixed(2)),
        ucep: Number((ucepSum / div).toFixed(2)),
        detail: details.join(' | '),
        action: actions.join(' | '),
        owner: Array.from(new Set(owners)).join(', '),
        followUp: followUps.join(' | '),
      };
    });

    return {
      periodLabel: `ภาพรวมรายปี พ.ศ. ${selectedYear} (${yearRecs.length} เดือนที่มีข้อมูล)`,
      hasData: yearRecs.length > 0,
      items,
    };
  }, [periodMode, records, selectedYear, selectedMonth]);

  const summary = useMemo(() => {
    if (!periodData.hasData) {
      return {
        passCount: 0,
        failCount: 0,
        actionCompleteCount: 0,
        passRate: '0.0',
      };
    }

    let passCount = 0;
    let failCount = 0;
    let actionCompleteCount = 0;

    KPI_DEFS.forEach((k) => {
      const it = periodData.items[k.id];
      const passed = isKpiPassing(k, it, entitlementFilter);
      if (passed) {
        passCount++;
      } else {
        failCount++;
        if (it.detail?.trim() && it.action?.trim()) {
          actionCompleteCount++;
        }
      }
    });

    return {
      passCount,
      failCount,
      actionCompleteCount,
      passRate: ((passCount / KPI_DEFS.length) * 100).toFixed(1),
    };
  }, [periodData.hasData, periodData.items, entitlementFilter]);

  const monthlyTrend = useMemo(() => {
    return THAI_MONTHS_SHORT.map((shortLabel, mIdx) => {
      const rec = records[makePeriodKey(selectedYear, mIdx)];
      if (!rec) {
        return { monthIndex: mIdx, shortLabel, hasRec: false, pct: 0 };
      }
      let mPass = 0;
      KPI_DEFS.forEach((k) => {
        if (isKpiPassing(k, rec.items[k.id], entitlementFilter)) mPass++;
      });
      return {
        monthIndex: mIdx,
        shortLabel,
        hasRec: true,
        pct: Math.round((mPass / KPI_DEFS.length) * 100),
      };
    });
  }, [records, selectedYear, entitlementFilter]);

  const entitlementStats = useMemo(() => {
    return ENTITLEMENTS.map((ent) => {
      if (!periodData.hasData) {
        return { ...ent, passCount: 0, pct: 0 };
      }
      let ePass = 0;
      KPI_DEFS.forEach((k) => {
        if (checkValuePasses(k, periodData.items[k.id][ent.id])) ePass++;
      });
      return {
        ...ent,
        passCount: ePass,
        pct: Math.round((ePass / KPI_DEFS.length) * 100),
      };
    });
  }, [periodData.hasData, periodData.items]);

  const filteredKpis = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return KPI_DEFS.filter((k) => {
      const it = periodData.items[k.id];
      const passed = isKpiPassing(k, it, entitlementFilter);
      if (q && !k.name.toLowerCase().includes(q) && !String(k.id).includes(q)) return false;
      if (statusFilter === 'pass' && !passed) return false;
      if (statusFilter === 'fail' && passed) return false;
      return true;
    });
  }, [periodData.items, entitlementFilter, searchQuery, statusFilter]);

  const entitlementButtons: { id: EntitlementFilter; label: string; hoverClass: string }[] = [
    { id: 'all', label: 'ทุกสิทธิ์ (ภาพรวม)', hoverClass: 'hover:bg-light-surface-variant hover:text-light-on-surface' },
    { id: 'sso', label: 'ประกันสังคม', hoverClass: 'hover:bg-info-container hover:text-on-info-container' },
    { id: 'cash', label: 'เงินสด', hoverClass: 'hover:bg-light-surface-variant hover:text-light-on-surface' },
    { id: 'ucep', label: 'UCEP', hoverClass: 'hover:bg-warning-container hover:text-on-warning-container' },
  ];

  return (
    <main className="p-gutter-lg flex flex-col gap-gutter-lg">
      {/* Filter Toolbar */}
      <section className="p-gutter-md rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-sm flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex flex-wrap items-center gap-gutter-md">
          {/* Monthly / Yearly Segmented Tabs */}
          <div
            role="tablist"
            aria-label="รูปแบบช่วงเวลา"
            className="inline-flex items-center gap-gutter-xs p-gutter-xs rounded-md bg-light-surface-container border border-light-outline-variant"
          >
            <button
              type="button"
              role="tab"
              aria-selected={periodMode === 'monthly'}
              onClick={() => setPeriodMode('monthly')}
              className={`px-gutter-md py-gutter-xs rounded-sm font-label text-label-lg whitespace-nowrap transition-colors duration-120 cursor-pointer ${
                periodMode === 'monthly'
                  ? 'bg-light-surface-container-lowest text-light-primary shadow-sm'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              รายเดือน
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={periodMode === 'yearly'}
              onClick={() => setPeriodMode('yearly')}
              className={`px-gutter-md py-gutter-xs rounded-sm font-label text-label-lg whitespace-nowrap transition-colors duration-120 cursor-pointer ${
                periodMode === 'yearly'
                  ? 'bg-light-surface-container-lowest text-light-primary shadow-sm'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              รายปี
            </button>
          </div>

          {/* Month & Year Selectors */}
          <div className="flex items-center gap-gutter-sm">
            {periodMode === 'monthly' && (
              <select
                value={selectedMonth}
                onChange={(e) => onChangeMonth(Number(e.target.value))}
                aria-label="เลือกเดือน"
                className="px-gutter-md py-gutter-xs min-h-[38px] rounded-md bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
              >
                {THAI_MONTHS.map((m, idx) => (
                  <option key={m} value={idx}>
                    {m}
                  </option>
                ))}
              </select>
            )}
            <select
              value={selectedYear}
              onChange={(e) => onChangeYear(e.target.value)}
              aria-label="เลือกปี พ.ศ."
              className="px-gutter-md py-gutter-xs min-h-[38px] rounded-md bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-mono text-mono-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
            >
              {YEARS.map((y) => (
                <option key={y} value={y}>
                  พ.ศ. {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Entitlement Filter Buttons */}
        <div className="flex flex-wrap items-center gap-gutter-xs" role="group" aria-label="กรองตามสิทธิ์การรักษา">
          {entitlementButtons.map((btn) => {
            const active = entitlementFilter === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => onChangeEntitlement(btn.id)}
                className={`px-gutter-md py-gutter-xs min-h-[34px] rounded-full font-label text-label-md whitespace-nowrap transition-colors duration-120 cursor-pointer ${
                  active
                    ? 'bg-light-primary text-light-on-primary shadow-sm'
                    : `bg-light-surface-container-low text-light-on-surface-variant ${btn.hoverClass}`
                }`}
              >
                {btn.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Empty Period Notice */}
      {!periodData.hasData && (
        <section className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-sm flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-start gap-gutter-md">
            <span className="w-10 h-10 rounded-md bg-info-container text-on-info-container flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                inbox
              </span>
            </span>
            <div>
              <h3 className="font-headline text-headline-sm text-light-on-surface">
                ยังไม่มีข้อมูลตัวชี้วัดสำหรับ {periodData.periodLabel} ใน Google Sheets
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                เริ่มบันทึกข้อมูลประจำเดือนเพื่อจัดเก็บลง Google Sheets และดูสรุปกราฟแนวโน้มได้ทันที
              </p>
            </div>
          </div>
          {onStartEntry && (
            <button
              type="button"
              onClick={onStartEntry}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-[40px] rounded-md bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-md whitespace-nowrap cursor-pointer"
            >
              <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
                add_circle
              </span>
              <span>บันทึกข้อมูลเดือนนี้</span>
            </button>
          )}
        </section>
      )}

      {/* 4 Summary Metric Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md items-stretch">
        <article className="h-full flex flex-col justify-between gap-gutter-sm p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-md text-light-on-surface-variant">
              ตัวชี้วัดทั้งหมด
            </span>
            <span className="w-9 h-9 rounded-md bg-info-container text-on-info-container flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                fact_check
              </span>
            </span>
          </div>
          <div className="flex items-baseline gap-gutter-sm">
            <span className="font-mono text-display-lg text-light-on-surface tabular-nums">
              {KPI_DEFS.length}
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant">รายการหลัก</span>
          </div>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            {periodData.periodLabel}
          </p>
        </article>

        <article className="h-full flex flex-col justify-between gap-gutter-sm p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-md text-light-on-surface-variant">
              ผ่านเกณฑ์เป้าหมาย
            </span>
            <span className="w-9 h-9 rounded-md bg-success-container text-on-success-container flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                verified
              </span>
            </span>
          </div>
          <div className="flex items-baseline gap-gutter-sm">
            <span className="font-mono text-display-lg text-success tabular-nums">
              {summary.passCount}
            </span>
            <span className="font-mono text-mono-md text-success tabular-nums">
              ({summary.passRate}%)
            </span>
          </div>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            เป็นไปตามเป้าหมายคุณภาพ
          </p>
        </article>

        <article className="h-full flex flex-col justify-between gap-gutter-sm p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-md text-light-on-surface-variant">
              ไม่ผ่านเกณฑ์ / ต้องแก้ไข
            </span>
            <span className="w-9 h-9 rounded-md bg-light-error-container text-light-on-error-container flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                report_problem
              </span>
            </span>
          </div>
          <div className="flex items-baseline gap-gutter-sm">
            <span className="font-mono text-display-lg text-light-error tabular-nums">
              {summary.failCount}
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant">ตัวชี้วัด</span>
          </div>
          <p className="font-body text-body-sm text-light-error">
            บังคับลงรายละเอียดและแนวทางแก้ไข
          </p>
        </article>

        <article className="h-full flex flex-col justify-between gap-gutter-sm p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-md text-light-on-surface-variant">
              แนวทางการแก้ไขครบถ้วน
            </span>
            <span className="w-9 h-9 rounded-md bg-warning-container text-on-warning-container flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                assignment_turned_in
              </span>
            </span>
          </div>
          <div className="flex items-baseline gap-gutter-sm">
            <span className="font-mono text-display-lg text-light-on-surface tabular-nums">
              {summary.failCount === 0
                ? 'ครบถ้วน'
                : `${summary.actionCompleteCount}/${summary.failCount}`}
            </span>
            {summary.failCount > 0 && (
              <span className="font-body text-body-sm text-light-on-surface-variant">รายการ</span>
            )}
          </div>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            บันทึกแผนปรับปรุงคุณภาพแล้ว
          </p>
        </article>
      </section>

      {/* Charts Row */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-gutter-lg items-stretch">
        {/* Monthly Trend Chart */}
        <article className="xl:col-span-2 p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-sm flex flex-col justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div>
              <h3 className="font-headline text-headline-md text-light-on-surface">
                แนวโน้มอัตราการผ่านเกณฑ์รายเดือน
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                ร้อยละของตัวชี้วัดที่ผ่านเป้าหมายตลอดปี พ.ศ. {selectedYear} (คลิกแท่งเดือนเพื่อดูรายละเอียด)
              </p>
            </div>
            <div className="flex items-center gap-gutter-md">
              <span className="inline-flex items-center gap-gutter-xs text-body-sm text-light-on-surface-variant">
                <span className="w-3 h-3 rounded-sm bg-light-primary" aria-hidden="true" />
                <span>ผ่านเกณฑ์ (≥ 85%)</span>
              </span>
              <span className="inline-flex items-center gap-gutter-xs text-body-sm text-light-on-surface-variant">
                <span className="w-3 h-3 rounded-sm bg-light-secondary-container" aria-hidden="true" />
                <span>ต้องเฝ้าระวัง (&lt; 85%)</span>
              </span>
            </div>
          </div>

          <div className="w-full pt-gutter-sm">
            <div className="grid grid-cols-12 gap-gutter-xs sm:gap-gutter-sm items-end h-44 pt-gutter-md">
              {monthlyTrend.map((bar) => {
                const isSelected = periodMode === 'monthly' && bar.monthIndex === selectedMonth;
                const barColor = !bar.hasRec
                  ? 'bg-light-surface-container-high'
                  : bar.pct >= 85
                    ? isSelected
                      ? 'bg-light-primary ring-2 ring-light-primary ring-offset-2'
                      : 'bg-light-primary/85 hover:bg-light-primary'
                    : isSelected
                      ? 'bg-light-secondary-container ring-2 ring-light-secondary ring-offset-2'
                      : 'bg-light-secondary-container hover:opacity-90';
                const heightPct = bar.hasRec ? Math.max(bar.pct, 15) : 12;

                return (
                  <button
                    key={bar.monthIndex}
                    type="button"
                    onClick={() => {
                      setPeriodMode('monthly');
                      onChangeMonth(bar.monthIndex);
                    }}
                    title={`${THAI_MONTHS[bar.monthIndex]} ${selectedYear}: ${bar.hasRec ? `${bar.pct}%` : 'ยังไม่มีข้อมูล'}`}
                    className="flex flex-col items-center gap-gutter-xs h-full justify-end min-w-0 cursor-pointer group focus-visible:outline-none"
                  >
                    <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                      {bar.hasRec ? `${bar.pct}%` : '-'}
                    </span>
                    <div
                      className={`w-full max-w-[32px] rounded-t-sm transition-colors duration-120 ${barColor}`}
                      style={{ height: `${heightPct}%` }}
                    />
                    <span
                      className={`font-body text-label-sm ${
                        isSelected
                          ? 'text-light-primary font-semibold'
                          : 'text-light-on-surface-variant group-hover:text-light-on-surface'
                      }`}
                    >
                      {bar.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </article>

        {/* Entitlement Breakdown Card */}
        <article className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-sm flex flex-col justify-between gap-gutter-md">
          <div>
            <h3 className="font-headline text-headline-md text-light-on-surface">
              สรุปแยกตามสิทธิ์การรักษา
            </h3>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              อัตราการผ่านเกณฑ์ของ 14 ตัวชี้วัดในแต่ละสิทธิ์
            </p>
          </div>

          <div className="flex flex-col gap-gutter-md">
            {entitlementStats.map((ent) => {
              const isSelected = entitlementFilter === ent.id;
              return (
                <button
                  key={ent.id}
                  type="button"
                  onClick={() =>
                    onChangeEntitlement(isSelected ? 'all' : ent.id)
                  }
                  className={`w-full text-left flex flex-col gap-gutter-xs p-gutter-sm rounded-md border transition-colors duration-120 cursor-pointer ${
                    isSelected
                      ? 'bg-light-surface-container-low border-light-primary'
                      : 'border-transparent hover:bg-light-surface-container-low'
                  }`}
                >
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span className="font-label text-label-lg text-light-on-surface">
                      {ent.label}
                    </span>
                    <span
                      className={`px-gutter-sm py-gutter-xs rounded-full font-mono text-label-sm tabular-nums ${ent.badgeClass}`}
                    >
                      {ent.passCount}/14 ({ent.pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-light-surface-container overflow-hidden">
                    <div
                      className={`h-full rounded-full ${ent.barColor} transition-all duration-200`}
                      style={{ width: `${ent.pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          <div className="p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant flex items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-sm text-light-on-surface-variant">
              คลิกที่สิทธิ์ด้านบนเพื่อกรองตาราง
            </span>
            <span className="material-symbols-outlined text-light-primary text-headline-sm" aria-hidden="true">
              filter_alt
            </span>
          </div>
        </article>
      </section>

      {/* 14 KPIs Status Table */}
      <section className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-sm flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div>
            <h3 className="font-headline text-headline-md text-light-on-surface">
              รายละเอียดตัวชี้วัดทั้ง 14 ข้อ
            </h3>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              แสดงผลลัพธ์เทียบเป้าหมาย พร้อมแยกค่าตามสิทธิ์ ประกันสังคม / เงินสด / UCEP
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <div className="relative flex items-center">
              <span
                aria-hidden="true"
                className="material-symbols-outlined absolute left-gutter-sm text-light-on-surface-variant text-headline-sm pointer-events-none"
              >
                search
              </span>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาชื่อตัวชี้วัด..."
                className="pl-9 pr-gutter-md py-gutter-xs min-h-[38px] rounded-md bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'pass' | 'fail')}
              aria-label="กรองตามสถานะ"
              className="px-gutter-md py-gutter-xs min-h-[38px] rounded-md bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
            >
              <option value="all">สถานะ: ทั้งหมด</option>
              <option value="pass">เฉพาะที่ผ่านเกณฑ์</option>
              <option value="fail">เฉพาะที่ไม่ผ่านเกณฑ์</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant text-light-on-surface-variant">
                <th className="py-gutter-sm px-gutter-xs font-label text-label-md w-10">ข้อ</th>
                <th className="py-gutter-sm px-gutter-xs font-label text-label-md min-w-[200px]">
                  ตัวชี้วัด (KPI)
                </th>
                <th className="py-gutter-sm px-gutter-xs font-label text-label-md whitespace-nowrap">
                  เป้าหมาย
                </th>
                <th className="py-gutter-sm px-gutter-xs font-label text-label-md text-right whitespace-nowrap">
                  ประกันสังคม
                </th>
                <th className="py-gutter-sm px-gutter-xs font-label text-label-md text-right whitespace-nowrap">
                  เงินสด
                </th>
                <th className="py-gutter-sm px-gutter-xs font-label text-label-md text-right whitespace-nowrap">
                  UCEP
                </th>
                <th className="py-gutter-sm px-gutter-xs font-label text-label-md text-right whitespace-nowrap">
                  ภาพรวม
                </th>
                <th className="py-gutter-sm px-gutter-xs font-label text-label-md whitespace-nowrap">
                  สถานะ
                </th>
                <th className="py-gutter-sm px-gutter-xs font-label text-label-md text-right whitespace-nowrap">
                  จัดการ
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {filteredKpis.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="py-gutter-xl text-center text-light-on-surface-variant font-body text-body-md"
                  >
                    ไม่พบตัวชี้วัดที่ตรงกับเงื่อนไขการค้นหา
                  </td>
                </tr>
              ) : (
                filteredKpis.map((k) => {
                  const it = periodData.items[k.id];
                  const passed = isKpiPassing(k, it, entitlementFilter);
                  const aggVal = computeAggregateValue(k, it);
                  const ssoPass = checkValuePasses(k, it.sso);
                  const cashPass = checkValuePasses(k, it.cash);
                  const ucepPass = checkValuePasses(k, it.ucep);

                  return (
                    <tr
                      key={k.id}
                      className="hover:bg-light-surface-container-low/70 transition-colors duration-120"
                    >
                      <td className="py-gutter-sm px-gutter-xs font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                        {k.id}
                      </td>
                      <td className="py-gutter-sm px-gutter-xs">
                        <div className="font-label text-label-lg text-light-on-surface">
                          {k.name}
                        </div>
                        {!passed && it.action && (
                          <div className="font-body text-body-sm text-light-error mt-gutter-xs">
                            แนวทางแก้ไข: {it.action.slice(0, 80)}
                            {it.action.length > 80 ? '...' : ''}
                          </div>
                        )}
                      </td>
                      <td className="py-gutter-sm px-gutter-xs font-mono text-mono-sm text-light-on-surface-variant whitespace-nowrap tabular-nums">
                        {k.targetLabel}
                      </td>
                      <td
                        className={`py-gutter-sm px-gutter-xs text-right font-mono text-mono-md tabular-nums ${
                          ssoPass ? 'text-light-on-surface' : 'text-light-error font-bold'
                        }`}
                      >
                        {formatNum(it.sso, k)}
                      </td>
                      <td
                        className={`py-gutter-sm px-gutter-xs text-right font-mono text-mono-md tabular-nums ${
                          cashPass ? 'text-light-on-surface' : 'text-light-error font-bold'
                        }`}
                      >
                        {formatNum(it.cash, k)}
                      </td>
                      <td
                        className={`py-gutter-sm px-gutter-xs text-right font-mono text-mono-md tabular-nums ${
                          ucepPass ? 'text-light-on-surface' : 'text-light-error font-bold'
                        }`}
                      >
                        {formatNum(it.ucep, k)}
                      </td>
                      <td
                        className={`py-gutter-sm px-gutter-xs text-right font-mono text-mono-md font-bold tabular-nums ${
                          passed ? 'text-light-primary' : 'text-light-error'
                        }`}
                      >
                        {formatNum(aggVal, k)}
                      </td>
                      <td className="py-gutter-sm px-gutter-xs">
                        {passed ? (
                          <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container font-label text-label-sm whitespace-nowrap">
                            <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                              check_circle
                            </span>
                            ผ่านเกณฑ์
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-error-container text-light-on-error-container font-label text-label-sm whitespace-nowrap">
                            <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                              warning
                            </span>
                            ไม่ผ่านเกณฑ์
                          </span>
                        )}
                      </td>
                      <td className="py-gutter-sm px-gutter-xs text-right">
                        <button
                          type="button"
                          onClick={() =>
                            onInspectKpi(
                              k.id,
                              periodData.periodLabel,
                              it,
                              selectedYear,
                              selectedMonth
                            )
                          }
                          className="px-gutter-sm py-gutter-xs rounded-md bg-light-surface-container-low text-light-primary hover:bg-light-surface-variant font-label text-label-sm whitespace-nowrap transition-colors duration-120 cursor-pointer"
                        >
                          รายละเอียด
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
