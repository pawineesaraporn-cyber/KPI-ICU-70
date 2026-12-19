import { useMemo, useState } from 'react';
import {
  KPI_DEFS,
  THAI_MONTHS,
  YEARS,
  formatNum,
  isKpiPassing,
} from '../data/kpiData';
import type { RecordsMap } from '../types/kpi';

interface HistoryViewProps {
  records: RecordsMap;
  onEditPeriod: (year: string, monthIndex: number) => void;
}

export function HistoryView({ records, onEditPeriod }: HistoryViewProps) {
  const [yearFilter, setYearFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'has-issues'>('all');

  const filteredRecords = useMemo(() => {
    return Object.values(records)
      .filter((r) => yearFilter === 'all' || r.year === yearFilter)
      .sort((a, b) => b.key.localeCompare(a.key))
      .filter((r) => {
        if (statusFilter === 'all') return true;
        return KPI_DEFS.some((k) => !isKpiPassing(k, r.items[k.id], 'all'));
      });
  }, [records, yearFilter, statusFilter]);

  return (
    <main className="p-gutter-lg flex flex-col gap-gutter-lg">
      {/* Header & Filter Bar */}
      <section className="p-gutter-md rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-sm flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <h3 className="font-headline text-headline-md text-light-on-surface">
            ประวัติการบันทึกตัวชี้วัดย้อนหลัง
          </h3>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            เรียกดูข้อมูลย้อนหลังรายเดือน พร้อมรายละเอียดและแนวทางการแก้ไขที่บันทึกไว้
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            aria-label="กรองปี"
            className="px-gutter-md py-gutter-xs min-h-[38px] rounded-md bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-mono text-mono-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
          >
            <option value="all">ทุกปี พ.ศ.</option>
            {YEARS.map((y) => (
              <option key={y} value={y}>
                พ.ศ. {y}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'has-issues')}
            aria-label="กรองสถานะประวัติ"
            className="px-gutter-md py-gutter-xs min-h-[38px] rounded-md bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
          >
            <option value="all">ทั้งหมด</option>
            <option value="has-issues">เฉพาะเดือนที่มีข้อไม่ผ่านเกณฑ์</option>
          </select>
        </div>
      </section>

      {/* History List */}
      <section className="flex flex-col gap-gutter-md">
        {filteredRecords.length === 0 ? (
          <div className="p-gutter-xl rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-center">
            <p className="font-body text-body-md text-light-on-surface-variant">
              ยังไม่มีข้อมูลย้อนหลังตามเงื่อนไขที่เลือก
            </p>
          </div>
        ) : (
          filteredRecords.map((r) => {
            let passCount = 0;
            const failedList: { kpi: (typeof KPI_DEFS)[number]; item: (typeof r.items)[number] }[] = [];

            KPI_DEFS.forEach((k) => {
              const it = r.items[k.id] ?? { sso: 0, cash: 0, ucep: 0, detail: '', action: '' };
              if (isKpiPassing(k, it, 'all')) {
                passCount++;
              } else {
                failedList.push({ kpi: k, item: it });
              }
            });

            return (
              <article
                key={r.key}
                className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-sm flex flex-col gap-gutter-md"
              >
                <div className="flex flex-wrap items-center justify-between gap-gutter-md">
                  <div className="flex items-center gap-gutter-md">
                    <div
                      className={`w-11 h-11 rounded-md flex items-center justify-center shrink-0 ${
                        failedList.length === 0
                          ? 'bg-success-container text-on-success-container'
                          : 'bg-warning-container text-on-warning-container'
                      }`}
                    >
                      <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                        {failedList.length === 0 ? 'event_available' : 'event_note'}
                      </span>
                    </div>
                    <div>
                      <h4 className="font-headline text-headline-sm text-light-on-surface">
                        {THAI_MONTHS[r.monthIndex]} พ.ศ. {r.year}
                      </h4>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        บันทึกโดย {r.recordedBy} • อัปเดตล่าสุด {r.updatedAt}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    <span className="px-gutter-md py-gutter-xs rounded-full bg-success-container text-on-success-container font-mono text-label-md tabular-nums whitespace-nowrap">
                      ผ่าน {passCount}/14
                    </span>
                    {failedList.length > 0 && (
                      <span className="px-gutter-md py-gutter-xs rounded-full bg-light-error-container text-light-on-error-container font-mono text-label-md tabular-nums whitespace-nowrap">
                        แก้ไข {failedList.length} ข้อ
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onEditPeriod(r.year, r.monthIndex)}
                      className="px-gutter-md py-gutter-xs min-h-[34px] rounded-md bg-light-surface-container-low text-light-primary hover:bg-light-surface-variant font-label text-label-md whitespace-nowrap transition-colors duration-120 cursor-pointer"
                    >
                      ดู/แก้ไขข้อมูล
                    </button>
                  </div>
                </div>

                {failedList.length > 0 ? (
                  <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
                    {failedList.map(({ kpi, item }) => (
                      <div
                        key={kpi.id}
                        className="p-gutter-md rounded-md bg-light-error-container/30 border border-light-error/40 flex flex-col gap-gutter-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                          <span className="font-label text-label-md text-light-error">
                            ข้อ {kpi.id}: {kpi.name} (เป้า {kpi.targetLabel})
                          </span>
                          <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                            ประกันสังคม: {formatNum(item.sso, kpi)} | เงินสด:{' '}
                            {formatNum(item.cash, kpi)} | UCEP: {formatNum(item.ucep, kpi)}
                          </span>
                        </div>
                        <p className="font-body text-body-sm text-light-on-surface">
                          <strong>รายละเอียด:</strong> {item.detail || '-'}
                        </p>
                        <p className="font-body text-body-sm text-light-primary">
                          <strong>แนวทางการแก้ไข:</strong> {item.action || '-'}
                        </p>
                        {(item.owner || item.followUp) && (
                          <p className="font-body text-body-sm text-light-on-surface-variant">
                            {item.owner && (
                              <span>
                                <strong>ผู้รับผิดชอบ:</strong> {item.owner}
                              </span>
                            )}
                            {item.owner && item.followUp && ' • '}
                            {item.followUp && (
                              <span>
                                <strong>กำหนดติดตาม:</strong> {item.followUp}
                              </span>
                            )}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="font-body text-body-sm text-success pt-gutter-sm border-t border-light-outline-variant">
                    ทุกตัวชี้วัดทั้ง 14 ข้อผ่านเกณฑ์เป้าหมายเรียบร้อย
                  </p>
                )}
              </article>
            );
          })
        )}
      </section>
    </main>
  );
}
