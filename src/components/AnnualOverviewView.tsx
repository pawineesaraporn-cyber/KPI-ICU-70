import { useMemo } from 'react';
import {
  ENTITLEMENTS,
  KPI_DEFS,
  THAI_MONTHS,
  THAI_MONTHS_SHORT,
  checkValuePasses,
  formatNum,
  getMetricValue,
  isKpiPassing,
  makePeriodKey,
} from '../data/kpiData';
import type { EntitlementFilter, KpiItemData, MonthlyRecord, RecordsMap } from '../types/kpi';

interface AnnualOverviewViewProps {
  records: RecordsMap;
  selectedYear: string;
  selectedMonth: number;
  onChangeMonth: (monthIndex: number) => void;
  entitlementFilter: EntitlementFilter;
  onChangeEntitlement: (ent: EntitlementFilter) => void;
  onInspectKpi: (
    kpiId: number,
    periodLabel: string,
    item: KpiItemData,
    year: string,
    monthIndex: number
  ) => void;
}

export function AnnualOverviewView({
  records,
  selectedYear,
  selectedMonth,
  onChangeMonth,
  entitlementFilter,
  onChangeEntitlement,
  onInspectKpi,
}: AnnualOverviewViewProps) {
  const currentMonthRec = records[makePeriodKey(selectedYear, selectedMonth)];

  const yearRecs = useMemo(() => {
    const list: MonthlyRecord[] = [];
    for (let m = 0; m < 12; m++) {
      const rec = records[makePeriodKey(selectedYear, m)];
      if (rec) list.push(rec);
    }
    return list;
  }, [records, selectedYear]);

  const monthlyStats = useMemo(() => {
    if (!currentMonthRec) {
      return {
        pass: 0,
        fail: 0,
        rate: '0.0',
      };
    }
    let pass = 0;
    let fail = 0;
    KPI_DEFS.forEach((k) => {
      const it = currentMonthRec.items[k.id];
      if (isKpiPassing(k, it, entitlementFilter)) pass++;
      else fail++;
    });
    return {
      pass,
      fail,
      rate: ((pass / KPI_DEFS.length) * 100).toFixed(1),
    };
  }, [currentMonthRec, entitlementFilter]);

  const yearlyStats = useMemo(() => {
    let pass = 0;
    let fail = 0;
    yearRecs.forEach((r) => {
      KPI_DEFS.forEach((k) => {
        if (isKpiPassing(k, r.items[k.id], entitlementFilter)) pass++;
        else fail++;
      });
    });
    const total = pass + fail;
    return {
      monthsCount: yearRecs.length,
      pass,
      fail,
      rate: total > 0 ? ((pass / total) * 100).toFixed(1) : '0.0',
    };
  }, [yearRecs, entitlementFilter]);

  const barData = useMemo(() => {
    return THAI_MONTHS_SHORT.map((shortLabel, mIdx) => {
      const rec = records[makePeriodKey(selectedYear, mIdx)];
      if (!rec) return { mIdx, shortLabel, hasRec: false, pct: 0 };
      let p = 0;
      KPI_DEFS.forEach((k) => {
        if (isKpiPassing(k, rec.items[k.id], entitlementFilter)) p++;
      });
      return {
        mIdx,
        shortLabel,
        hasRec: true,
        pct: Math.round((p / KPI_DEFS.length) * 100),
      };
    });
  }, [records, selectedYear, entitlementFilter]);

  const entitlementComparison = useMemo(() => {
    return ENTITLEMENTS.map((e) => {
      let mPct = 0;
      if (currentMonthRec) {
        let mPass = 0;
        KPI_DEFS.forEach((k) => {
          const it = currentMonthRec.items[k.id] ?? { sso: 0, cash: 0, ucep: 0, detail: '', action: '' };
          if (checkValuePasses(k, it[e.id])) mPass++;
        });
        mPct = Math.round((mPass / KPI_DEFS.length) * 100);
      }

      let yPass = 0;
      yearRecs.forEach((r) => {
        KPI_DEFS.forEach((k) => {
          if (checkValuePasses(k, r.items[k.id]?.[e.id] ?? 0)) yPass++;
        });
      });
      const yPct =
        yearRecs.length > 0 ? Math.round((yPass / (yearRecs.length * KPI_DEFS.length)) * 100) : 0;

      return { ...e, mPct, yPct };
    });
  }, [currentMonthRec, yearRecs]);

  const filterButtons: { id: EntitlementFilter; label: string; hoverClass: string }[] = [
    {
      id: 'all',
      label: 'ภาพรวมทุกสิทธิ์',
      hoverClass: 'hover:bg-light-surface-variant hover:text-light-on-surface',
    },
    {
      id: 'sso',
      label: '1. ประกันสังคม',
      hoverClass: 'hover:bg-info-container hover:text-on-info-container',
    },
    {
      id: 'cash',
      label: '2. เงินสด',
      hoverClass: 'hover:bg-light-surface-variant hover:text-light-on-surface',
    },
    {
      id: 'ucep',
      label: '3. UCEP',
      hoverClass: 'hover:bg-warning-container hover:text-on-warning-container',
    },
  ];

  return (
    <main className="p-gutter-lg flex flex-col gap-gutter-lg">
      {/* Entitlement Filter Bar */}
      <section className="p-gutter-md rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-sm flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <span className="material-symbols-outlined text-light-primary text-headline-md" aria-hidden="true">
            filter_list
          </span>
          <span className="font-label text-label-lg text-light-on-surface">
            มุมมองสิทธิ์การรักษา:
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-gutter-xs" role="group" aria-label="กรองตามสิทธิ์การรักษา">
          {filterButtons.map((btn) => {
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

      {/* Monthly vs Yearly Comparison Cards */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-stretch">
        {/* Monthly Card */}
        <article className="h-full p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-sm flex flex-col justify-between gap-gutter-md">
          <div className="flex items-start justify-between gap-gutter-md">
            <div>
              <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-info-container text-on-info-container font-label text-label-sm mb-gutter-xs">
                สรุปผลรายเดือน
              </span>
              <h3 className="font-headline text-headline-md text-light-on-surface">
                ประจำเดือน {THAI_MONTHS[selectedMonth]} {selectedYear}
              </h3>
            </div>
            <span className="px-gutter-md py-gutter-xs rounded-full bg-light-primary/10 text-light-primary border border-light-primary/20 font-mono text-mono-md tabular-nums shrink-0">
              {monthlyStats.rate}%
            </span>
          </div>

          <div className="grid grid-cols-3 gap-gutter-sm">
            <div className="p-gutter-md rounded-md bg-light-surface-container-low">
              <span className="font-label text-label-sm text-light-on-surface-variant block">
                ตัวชี้วัดทั้งหมด
              </span>
              <span className="font-mono text-headline-lg text-light-on-surface tabular-nums">
                {KPI_DEFS.length}
              </span>
            </div>
            <div className="p-gutter-md rounded-md bg-success-container">
              <span className="font-label text-label-sm text-on-success-container block">
                ผ่านเกณฑ์
              </span>
              <span className="font-mono text-headline-lg text-on-success-container tabular-nums">
                {monthlyStats.pass}
              </span>
            </div>
            <div className="p-gutter-md rounded-md bg-light-error-container">
              <span className="font-label text-label-sm text-light-on-error-container block">
                ต้องแก้ไข
              </span>
              <span className="font-mono text-headline-lg text-light-on-error-container tabular-nums">
                {monthlyStats.fail}
              </span>
            </div>
          </div>
        </article>

        {/* Yearly Card */}
        <article className="h-full p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-sm flex flex-col justify-between gap-gutter-md">
          <div className="flex items-start justify-between gap-gutter-md">
            <div>
              <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-warning-container text-on-warning-container font-label text-label-sm mb-gutter-xs">
                สรุปผลสะสมรายปี
              </span>
              <h3 className="font-headline text-headline-md text-light-on-surface">
                ภาพรวมตลอดปี พ.ศ. {selectedYear}
              </h3>
            </div>
            <span className="px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-mono text-mono-md tabular-nums shrink-0">
              {yearlyStats.rate}%
            </span>
          </div>

          <div className="grid grid-cols-3 gap-gutter-sm">
            <div className="p-gutter-md rounded-md bg-light-surface-container-low">
              <span className="font-label text-label-sm text-light-on-surface-variant block">
                เดือนที่มีข้อมูล
              </span>
              <span className="font-mono text-headline-lg text-light-on-surface tabular-nums">
                {yearlyStats.monthsCount}
              </span>
            </div>
            <div className="p-gutter-md rounded-md bg-success-container">
              <span className="font-label text-label-sm text-on-success-container block">
                ผ่านเกณฑ์รวม
              </span>
              <span className="font-mono text-headline-lg text-on-success-container tabular-nums">
                {yearlyStats.pass}
              </span>
            </div>
            <div className="p-gutter-md rounded-md bg-light-error-container">
              <span className="font-label text-label-sm text-light-on-error-container block">
                พบไม่ถึงเป้า
              </span>
              <span className="font-mono text-headline-lg text-light-on-error-container tabular-nums">
                {yearlyStats.fail}
              </span>
            </div>
          </div>
        </article>
      </section>

      {/* Annual Trend & Entitlement Comparison */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-gutter-lg items-stretch">
        <article className="xl:col-span-2 p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-sm flex flex-col justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div>
              <h3 className="font-headline text-headline-md text-light-on-surface">
                กราฟอัตราการผ่านเกณฑ์รายเดือน (ม.ค. – ธ.ค.)
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                คลิกที่แท่งเดือนเพื่อดูสรุปผลของเดือนนั้น
              </p>
            </div>
            <div className="flex items-center gap-gutter-md">
              <span className="inline-flex items-center gap-gutter-xs text-body-sm text-light-on-surface-variant">
                <span className="w-3 h-3 rounded-sm bg-light-primary" aria-hidden="true" />
                <span>ผ่าน ≥ 85%</span>
              </span>
              <span className="inline-flex items-center gap-gutter-xs text-body-sm text-light-on-surface-variant">
                <span className="w-3 h-3 rounded-sm bg-light-secondary-container" aria-hidden="true" />
                <span>ต่ำกว่า 85%</span>
              </span>
            </div>
          </div>

          <div className="w-full pt-gutter-sm">
            <div className="grid grid-cols-12 gap-gutter-xs sm:gap-gutter-sm items-end h-44 pt-gutter-md">
              {barData.map((b) => {
                const isSelected = b.mIdx === selectedMonth;
                const barColor = !b.hasRec
                  ? 'bg-light-surface-container-high'
                  : b.pct >= 85
                    ? isSelected
                      ? 'bg-light-primary ring-2 ring-light-primary ring-offset-2'
                      : 'bg-light-primary-container hover:bg-light-primary'
                    : isSelected
                      ? 'bg-light-secondary-container ring-2 ring-light-secondary ring-offset-2'
                      : 'bg-light-secondary-container hover:opacity-90';

                return (
                  <button
                    key={b.mIdx}
                    type="button"
                    onClick={() => onChangeMonth(b.mIdx)}
                    className="flex flex-col items-center gap-gutter-xs h-full justify-end min-w-0 cursor-pointer focus-visible:outline-none"
                  >
                    <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                      {b.hasRec ? `${b.pct}%` : '-'}
                    </span>
                    <div
                      className={`w-full max-w-[32px] rounded-t-sm transition-colors duration-120 ${barColor}`}
                      style={{ height: `${b.hasRec ? Math.max(b.pct, 16) : 12}%` }}
                    />
                    <span
                      className={`font-body text-label-sm ${
                        isSelected ? 'text-light-primary font-semibold' : 'text-light-on-surface-variant'
                      }`}
                    >
                      {b.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </article>

        <article className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-sm flex flex-col justify-between gap-gutter-md">
          <div>
            <h3 className="font-headline text-headline-md text-light-on-surface">
              เทียบผลตามสิทธิ์การรักษา
            </h3>
            <p className="font-body text-body-sm text-light-on-surface-variant text-balance">
              สัดส่วนการผ่านเกณฑ์ในเดือนที่เลือก vs ค่าเฉลี่ยทั้งปี
            </p>
          </div>
          <div className="flex flex-col gap-gutter-md">
            {entitlementComparison.map((e) => (
              <div
                key={e.id}
                className="flex flex-col gap-gutter-xs p-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant"
              >
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-label text-label-md text-light-on-surface">{e.label}</span>
                  <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                    เดือนนี้ {e.mPct}% • ทั้งปี {e.yPct}%
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-light-surface-container overflow-hidden">
                  <div
                    className={`h-full rounded-full ${e.barColor} transition-all duration-200`}
                    style={{ width: `${e.mPct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </article>
      </section>

      {/* 14 KPIs x 12 Months Heatmap Matrix */}
      <section className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-sm flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div>
            <h3 className="font-headline text-headline-md text-light-on-surface">
              ตารางติดตามตัวชี้วัด 14 ข้อ ตลอด 12 เดือน
            </h3>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              เปรียบเทียบผลรายเดือน (ม.ค.–ธ.ค.) กับค่าเฉลี่ยทั้งปี • สีเขียว = ผ่านเกณฑ์, สีแดง = ไม่ผ่านเกณฑ์ (คลิกช่องตัวเลขเพื่อดูรายละเอียด)
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant text-light-on-surface-variant">
                <th className="py-gutter-sm px-gutter-xs font-label text-label-sm w-6">ข้อ</th>
                <th className="py-gutter-sm px-gutter-xs font-label text-label-sm min-w-[160px]">
                  ตัวชี้วัด (KPI)
                </th>
                <th className="py-gutter-sm px-gutter-xs font-label text-label-sm whitespace-nowrap">
                  เป้าหมาย
                </th>
                {THAI_MONTHS_SHORT.map((mShort, idx) => (
                  <th
                    key={mShort}
                    className={`py-gutter-sm px-gutter-xs font-label text-label-sm text-center whitespace-nowrap ${
                      idx === selectedMonth ? 'text-light-primary font-bold' : ''
                    }`}
                  >
                    {mShort}
                  </th>
                ))}
                <th className="py-gutter-sm px-gutter-xs font-label text-label-sm text-right whitespace-nowrap">
                  เฉลี่ยปี
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {KPI_DEFS.map((k) => {
                let ySum = 0;
                let yCount = 0;

                const cells = THAI_MONTHS_SHORT.map((_, mIdx) => {
                  const rec = records[makePeriodKey(selectedYear, mIdx)];
                  if (!rec) {
                    return (
                      <td
                        key={mIdx}
                        className="py-gutter-xs px-gutter-xs text-center font-mono text-label-sm text-light-on-surface-variant"
                      >
                        -
                      </td>
                    );
                  }
                  const it = rec.items[k.id];
                  const val = getMetricValue(k, it, entitlementFilter);
                  const pass = isKpiPassing(k, it, entitlementFilter);
                  ySum += val;
                  yCount++;

                  const pillCls = pass
                    ? 'bg-success-container text-on-success-container hover:brightness-95'
                    : 'bg-light-error-container text-light-on-error-container font-bold hover:brightness-95';
                  const ringCls = mIdx === selectedMonth ? 'ring-1 ring-light-primary' : '';

                  return (
                    <td key={mIdx} className="py-gutter-xs px-gutter-xs text-center">
                      <button
                        type="button"
                        onClick={() =>
                          onInspectKpi(
                            k.id,
                            `ประจำเดือน ${THAI_MONTHS[mIdx]} ${selectedYear}`,
                            it,
                            selectedYear,
                            mIdx
                          )
                        }
                        title={`${k.name} — ${THAI_MONTHS[mIdx]} ${selectedYear}: ${formatNum(val, k)} ${k.unit}`}
                        className={`inline-block min-w-[32px] px-gutter-xs py-gutter-xs rounded-sm font-mono text-label-sm tabular-nums transition-all duration-120 cursor-pointer ${pillCls} ${ringCls}`}
                      >
                        {formatNum(val, k)}
                      </button>
                    </td>
                  );
                });

                const yAvg = yCount > 0 ? (k.agg === 'sum' ? ySum : ySum / yCount) : 0;

                return (
                  <tr
                    key={k.id}
                    className="hover:bg-light-surface-container-low/60 transition-colors duration-120"
                  >
                    <td className="py-gutter-sm px-gutter-xs font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                      {k.id}
                    </td>
                    <td className="py-gutter-sm px-gutter-xs font-label text-label-md text-light-on-surface">
                      {k.name}
                    </td>
                    <td className="py-gutter-sm px-gutter-xs font-mono text-label-sm text-light-on-surface-variant whitespace-nowrap tabular-nums">
                      {k.targetLabel}
                    </td>
                    {cells}
                    <td className="py-gutter-sm px-gutter-xs text-right font-mono text-mono-sm font-bold text-light-primary tabular-nums">
                      {formatNum(yAvg, k)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
