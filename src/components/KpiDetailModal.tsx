import { useEffect } from 'react';
import {
  KPI_DEFS,
  computeAggregateValue,
  formatNum,
  isKpiPassing,
} from '../data/kpiData';
import type { EntitlementFilter, KpiItemData } from '../types/kpi';

interface KpiDetailModalProps {
  kpiId: number | null;
  periodLabel: string;
  item: KpiItemData | null;
  entitlementFilter: EntitlementFilter;
  onClose: () => void;
  onEditPeriod: () => void;
}

export function KpiDetailModal({
  kpiId,
  periodLabel,
  item,
  entitlementFilter,
  onClose,
  onEditPeriod,
}: KpiDetailModalProps) {
  useEffect(() => {
    if (kpiId === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [kpiId, onClose]);

  if (kpiId === null || !item) return null;

  const kpi = KPI_DEFS.find((k) => k.id === kpiId);
  if (!kpi) return null;

  const passed = isKpiPassing(kpi, item, entitlementFilter);
  const aggVal = computeAggregateValue(kpi, item);

  return (
    <div
      className="fixed inset-0 z-50 bg-light-on-surface/40 flex items-center justify-center p-gutter-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-kpi-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl rounded-xl bg-light-surface-container-lowest border border-light-outline-variant shadow-xl p-gutter-lg flex flex-col gap-gutter-md max-h-[90vh] overflow-y-auto">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-gutter-md border-b border-light-outline-variant pb-gutter-md">
          <div>
            <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-light-surface-variant text-light-on-surface-variant font-label text-label-sm mb-gutter-xs">
              ตัวชี้วัดข้อที่ {kpi.id} • {periodLabel}
            </span>
            <h3
              id="modal-kpi-title"
              className="font-headline text-headline-md text-light-on-surface"
            >
              {kpi.name}
            </h3>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              เป้าหมายที่กำหนด: {kpi.targetLabel}
            </p>
          </div>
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
        </div>

        {/* 4 Breakdown Cards */}
        <div className="flex flex-col gap-gutter-md">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm">
            <div className="p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant">
              <span className="font-label text-label-sm text-info block">1. ประกันสังคม</span>
              <span className="font-mono text-headline-md text-light-on-surface tabular-nums">
                {formatNum(item.sso, kpi)}
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant block">
                {kpi.unit}
              </span>
            </div>

            <div className="p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant">
              <span className="font-label text-label-sm text-light-primary block">2. เงินสด</span>
              <span className="font-mono text-headline-md text-light-on-surface tabular-nums">
                {formatNum(item.cash, kpi)}
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant block">
                {kpi.unit}
              </span>
            </div>

            <div className="p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant">
              <span className="font-label text-label-sm text-light-secondary block">3. UCEP</span>
              <span className="font-mono text-headline-md text-light-on-surface tabular-nums">
                {formatNum(item.ucep, kpi)}
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant block">
                {kpi.unit}
              </span>
            </div>

            <div
              className={`p-gutter-md rounded-md ${
                passed
                  ? 'bg-success-container text-on-success-container'
                  : 'bg-light-error-container text-light-on-error-container'
              }`}
            >
              <span className="font-label text-label-sm block">ภาพรวม</span>
              <span className="font-mono text-headline-md tabular-nums">
                {formatNum(aggVal, kpi)}
              </span>
              <span className="font-label text-label-sm block">
                {passed ? 'ผ่านเกณฑ์' : 'ไม่ผ่านเกณฑ์'}
              </span>
            </div>
          </div>

          {(!passed || item.detail || item.action) && (
            <div className="p-gutter-md rounded-md bg-light-error-container/30 border border-light-error/50 flex flex-col gap-gutter-sm">
              <div>
                <span className="font-label text-label-md text-light-error block">
                  รายละเอียดตัวชี้วัดและสาเหตุที่พบ
                </span>
                <p className="font-body text-body-md text-light-on-surface">
                  {item.detail || 'ยังไม่ได้บันทึกรายละเอียด'}
                </p>
              </div>
              <div>
                <span className="font-label text-label-md text-light-primary block">
                  แนวทางการแก้ไขและป้องกันการเกิดซ้ำ
                </span>
                <p className="font-body text-body-md text-light-on-surface">
                  {item.action || 'ยังไม่ได้บันทึกแนวทางการแก้ไข'}
                </p>
              </div>
              {(item.owner || item.followUp) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm pt-gutter-xs border-t border-light-error/20">
                  {item.owner && (
                    <div>
                      <span className="font-label text-label-sm text-light-on-surface-variant block">
                        ผู้รับผิดชอบหลัก
                      </span>
                      <p className="font-body text-body-sm text-light-on-surface">{item.owner}</p>
                    </div>
                  )}
                  {item.followUp && (
                    <div>
                      <span className="font-label text-label-sm text-light-on-surface-variant block">
                        กำหนดติดตามประเมินผลซ้ำ
                      </span>
                      <p className="font-body text-body-sm text-light-on-surface">
                        {item.followUp}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-end gap-gutter-sm pt-gutter-md border-t border-light-outline-variant">
          <button
            type="button"
            onClick={onClose}
            className="px-gutter-md py-gutter-xs min-h-[38px] rounded-md bg-light-surface-container-low text-light-on-surface font-label text-label-md hover:bg-light-surface-container cursor-pointer"
          >
            ปิด
          </button>
          <button
            type="button"
            onClick={onEditPeriod}
            className="px-gutter-md py-gutter-xs min-h-[38px] rounded-md bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container cursor-pointer"
          >
            แก้ไขข้อมูลเดือนนี้
          </button>
        </div>
      </div>
    </div>
  );
}
