import { useEffect, useMemo, useState } from 'react';
import {
  KPI_DEFS,
  THAI_MONTHS,
  YEARS,
  checkValuePasses,
  computeAggregateValue,
  createDefaultItem,
  formatNum,
  isKpiPassing,
  makePeriodKey,
} from '../data/kpiData';
import type { EntryFormMode, KpiItemData, MonthlyRecord, RecordsMap } from '../types/kpi';

interface EntryAndCorrectiveViewProps {
  records: RecordsMap;
  selectedYear: string;
  selectedMonth: number;
  onChangeYear: (year: string) => void;
  onChangeMonth: (monthIndex: number) => void;
  formMode: EntryFormMode;
  onChangeFormMode: (mode: EntryFormMode) => void;
  onSaveRecord: (record: MonthlyRecord, stayOnForm: boolean) => void;
  onDraftIssueCountChange?: (count: number) => void;
  saveSignal: number;
}

function buildDraftFromRecord(existing?: MonthlyRecord): Record<number, KpiItemData> {
  const next: Record<number, KpiItemData> = {};
  KPI_DEFS.forEach((k) => {
    if (existing?.items[k.id]) {
      next[k.id] = {
        owner: '',
        followUp: '',
        ...existing.items[k.id],
      };
    } else {
      next[k.id] = createDefaultItem(k.id);
    }
  });
  return next;
}

export function EntryAndCorrectiveView({
  records,
  selectedYear,
  selectedMonth,
  onChangeYear,
  onChangeMonth,
  formMode,
  onChangeFormMode,
  onSaveRecord,
  onDraftIssueCountChange,
  saveSignal,
}: EntryAndCorrectiveViewProps) {
  const periodKey = makePeriodKey(selectedYear, selectedMonth);

  const [draftItems, setDraftItems] = useState<Record<number, KpiItemData>>(() =>
    buildDraftFromRecord(records[periodKey])
  );
  const [showPassing, setShowPassing] = useState(false);
  const [missingIds, setMissingIds] = useState<number[]>([]);

  // Reload draft whenever selected period changes
  useEffect(() => {
    setDraftItems(buildDraftFromRecord(records[periodKey]));
    setMissingIds([]);
  }, [periodKey, records]);

  const { offKpis, onKpis } = useMemo(() => {
    const off: typeof KPI_DEFS = [];
    const on: typeof KPI_DEFS = [];
    KPI_DEFS.forEach((k) => {
      if (isKpiPassing(k, draftItems[k.id], 'all')) {
        on.push(k);
      } else {
        off.push(k);
      }
    });
    return { offKpis: off, onKpis: on };
  }, [draftItems]);

  useEffect(() => {
    onDraftIssueCountChange?.(offKpis.length);
  }, [offKpis.length, onDraftIssueCountChange]);

  const updateField = (
    kpiId: number,
    field: keyof KpiItemData,
    rawValue: string
  ) => {
    setDraftItems((prev) => {
      const current = prev[kpiId] ?? createDefaultItem(kpiId);
      const isText =
        field === 'detail' ||
        field === 'action' ||
        field === 'owner' ||
        field === 'followUp';
      const parsedVal = isText
        ? rawValue
        : rawValue === ''
          ? 0
          : Math.max(0, Number.parseFloat(rawValue) || 0);
      return {
        ...prev,
        [kpiId]: {
          ...current,
          [field]: parsedVal,
        },
      };
    });
    if (missingIds.includes(kpiId)) {
      setMissingIds((prev) => prev.filter((id) => id !== kpiId));
    }
  };

  const handleResetToDefaults = () => {
    const resetDraft: Record<number, KpiItemData> = {};
    KPI_DEFS.forEach((k) => {
      resetDraft[k.id] = {
        sso: k.id === 12 ? 85 : 0,
        cash: k.id === 12 ? 85 : 0,
        ucep: k.id === 12 ? 85 : 0,
        detail: '',
        action: '',
        owner: '',
        followUp: '',
      };
    });
    setDraftItems(resetDraft);
    setMissingIds([]);
  };

  const handleSave = (stayOnForm: boolean) => {
    const missing: number[] = [];
    KPI_DEFS.forEach((k) => {
      const it = draftItems[k.id];
      if (!isKpiPassing(k, it, 'all')) {
        if (!it?.detail?.trim() || !it?.action?.trim()) {
          missing.push(k.id);
        }
      }
    });

    if (missing.length > 0) {
      setMissingIds(missing);
      const firstCard = document.getElementById(`kpi-form-card-${missing[0]}`);
      if (firstCard) {
        firstCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    setMissingIds([]);
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;

    const newRecord: MonthlyRecord = {
      key: periodKey,
      year: selectedYear,
      monthIndex: selectedMonth,
      updatedAt: `${THAI_MONTHS[selectedMonth]} ${selectedYear} เวลา ${timeStr} น.`,
      recordedBy: 'หัวหน้าพยาบาลแผนก ICU',
      items: JSON.parse(JSON.stringify(draftItems)) as Record<number, KpiItemData>,
    };

    onSaveRecord(newRecord, stayOnForm);
  };

  // Trigger save when header primary save button is clicked
  useEffect(() => {
    if (saveSignal > 0) {
      handleSave(formMode === 'corrective');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saveSignal]);

  return (
    <main className="p-gutter-lg flex flex-col gap-gutter-lg">
      {/* Validation Error Alert */}
      {missingIds.length > 0 && (
        <div
          className="p-gutter-md rounded-md bg-light-error-container text-light-on-error-container border border-light-error flex items-start gap-gutter-sm"
          role="alert"
        >
          <span className="material-symbols-outlined text-headline-md shrink-0" aria-hidden="true">
            error
          </span>
          <div>
            <p className="font-label text-label-lg">
              ไม่สามารถบันทึกข้อมูลได้ กรุณากรอกรายละเอียดและแนวทางการแก้ไขให้ครบถ้วน
            </p>
            <p className="font-body text-body-sm">
              กรุณาระบุรายละเอียดและแนวทางการแก้ไขให้ครบถ้วนในตัวชี้วัดข้อที่: {missingIds.join(', ')}
            </p>
          </div>
        </div>
      )}

      {/* Period Selector & Summary Bar */}
      <section className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-sm flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-md">
            <div>
              <span className="font-label text-label-md text-light-on-surface-variant block mb-gutter-xs">
                รอบเดือนและปีที่บันทึก
              </span>
              <div className="flex items-center gap-gutter-sm">
                <select
                  value={selectedMonth}
                  onChange={(e) => onChangeMonth(Number(e.target.value))}
                  aria-label="เลือกเดือนที่บันทึก"
                  className="px-gutter-md py-gutter-xs min-h-[38px] rounded-md bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                >
                  {THAI_MONTHS.map((m, idx) => (
                    <option key={m} value={idx}>
                      {m}
                    </option>
                  ))}
                </select>
                <select
                  value={selectedYear}
                  onChange={(e) => onChangeYear(e.target.value)}
                  aria-label="เลือกปีที่บันทึก"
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

            <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-md sm:pt-0">
              <div className="px-gutter-md py-gutter-xs rounded-md bg-light-error-container text-light-on-error-container font-label text-label-md flex items-center gap-gutter-xs">
                <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                  warning
                </span>
                <span>
                  ไม่ผ่านเกณฑ์ (ต้องลงแนวทางแก้ไข):{' '}
                  <strong className="font-mono tabular-nums">{offKpis.length}</strong> ข้อ
                </span>
              </div>
              <div className="px-gutter-md py-gutter-xs rounded-md bg-success-container text-on-success-container font-label text-label-md flex items-center gap-gutter-xs">
                <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                  check_circle
                </span>
                <span>
                  ผ่านเกณฑ์: <strong className="font-mono tabular-nums">{onKpis.length}</strong>/14 ข้อ
                </span>
              </div>
            </div>
          </div>

          {/* Mode Toggle + Quick Actions */}
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <div
              role="tablist"
              aria-label="รูปแบบการกรอกข้อมูล"
              className="inline-flex items-center gap-gutter-xs p-gutter-xs rounded-md bg-light-surface-container border border-light-outline-variant"
            >
              <button
                type="button"
                role="tab"
                aria-selected={formMode === 'corrective'}
                onClick={() => onChangeFormMode('corrective')}
                className={`px-gutter-md py-gutter-xs rounded-sm font-label text-label-md whitespace-nowrap transition-colors duration-120 cursor-pointer ${
                  formMode === 'corrective'
                    ? 'bg-light-surface-container-lowest text-light-primary shadow-sm'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                ฟอร์มแนวทางแก้ไข ({offKpis.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={formMode === 'all-kpis'}
                onClick={() => onChangeFormMode('all-kpis')}
                className={`px-gutter-md py-gutter-xs rounded-sm font-label text-label-md whitespace-nowrap transition-colors duration-120 cursor-pointer ${
                  formMode === 'all-kpis'
                    ? 'bg-light-surface-container-lowest text-light-primary shadow-sm'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                กรอกครบทั้ง 14 ข้อ
              </button>
            </div>

            {formMode === 'corrective' ? (
              <button
                type="button"
                onClick={() => setShowPassing((v) => !v)}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs min-h-[38px] rounded-md bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container font-label text-label-md whitespace-nowrap transition-colors duration-120 cursor-pointer"
              >
                <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
                  {showPassing ? 'unfold_less' : 'unfold_more'}
                </span>
                <span>
                  {showPassing
                    ? `ซ่อนตัวชี้วัดที่ผ่านเกณฑ์ (${onKpis.length} ข้อ)`
                    : `แสดงตัวชี้วัดที่ผ่านเกณฑ์ (${onKpis.length} ข้อ)`}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleResetToDefaults}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs min-h-[38px] rounded-md bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-low font-label text-label-md whitespace-nowrap transition-colors duration-120 cursor-pointer"
              >
                <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
                  restart_alt
                </span>
                <span>ล้างค่าเริ่มต้น</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* MODE A: CORRECTIVE ACTION FOCUSED FORM (Screen 3) */}
      {formMode === 'corrective' && (
        <>
          {/* Section 1: Off-target KPIs */}
          <section className="flex flex-col gap-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <span className="w-9 h-9 rounded-md bg-light-error-container text-light-on-error-container flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  assignment_late
                </span>
              </span>
              <div>
                <h3 className="font-headline text-headline-md text-light-on-surface">
                  รายการตัวชี้วัดที่ไม่ผ่านเป้าหมาย (บังคับลงรายละเอียดและแนวทางแก้ไข)
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  กรอกค่าตัวชี้วัดแยกตามสิทธิ์ ประกันสังคม / เงินสด / UCEP พร้อมระบุสาเหตุและแผนแก้ไข
                </p>
              </div>
            </div>

            {offKpis.length === 0 ? (
              <div className="p-gutter-xl rounded-lg bg-success-container/40 border border-success flex items-center gap-gutter-md">
                <span className="material-symbols-outlined text-headline-lg text-success" aria-hidden="true">
                  verified
                </span>
                <div>
                  <h4 className="font-headline text-headline-sm text-on-success-container">
                    ยอดเยี่ยม! ตัวชี้วัดทั้ง 14 ข้อผ่านเกณฑ์เป้าหมายทั้งหมด
                  </h4>
                  <p className="font-body text-body-md text-on-success-container">
                    ไม่มีตัวชี้วัดที่ต้องลงแนวทางการแก้ไขเพิ่มเติมในรอบเดือนนี้
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-gutter-lg">
                {offKpis.map((k) => {
                  const it = draftItems[k.id] ?? createDefaultItem(k.id);
                  const agg = computeAggregateValue(k, it);
                  const ssoPass = checkValuePasses(k, it.sso);
                  const cashPass = checkValuePasses(k, it.cash);
                  const ucepPass = checkValuePasses(k, it.ucep);
                  const hasMissing = missingIds.includes(k.id);

                  return (
                    <article
                      key={k.id}
                      id={`kpi-form-card-${k.id}`}
                      className={`p-gutter-lg rounded-lg bg-light-surface-container-lowest border shadow-sm flex flex-col gap-gutter-md ${
                        hasMissing
                          ? 'border-light-error ring-2 ring-light-error/30'
                          : 'border-light-error'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-gutter-md pb-gutter-sm border-b border-light-outline-variant">
                        <div className="flex items-start gap-gutter-sm">
                          <span className="w-9 h-9 rounded-md bg-light-error text-light-on-error font-mono text-mono-md flex items-center justify-center shrink-0 tabular-nums">
                            {k.id}
                          </span>
                          <div>
                            <h4 className="font-headline text-headline-sm text-light-on-surface">
                              {k.name}
                            </h4>
                            <p className="font-body text-body-sm text-light-on-surface-variant">
                              เป้าหมายที่กำหนด:{' '}
                              <span className="font-mono font-semibold text-light-primary">
                                {k.targetLabel}
                              </span>{' '}
                              • ค่าภาพรวมปัจจุบัน:{' '}
                              <span className="font-mono font-bold text-light-error tabular-nums">
                                {formatNum(agg, k)} {k.unit}
                              </span>
                            </p>
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-error-container text-light-on-error-container font-label text-label-sm whitespace-nowrap">
                          <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                            warning
                          </span>
                          ไม่ผ่านเกณฑ์เป้าหมาย
                        </span>
                      </div>

                      {/* 3 Entitlement Values */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
                        <label
                          className={`flex flex-col gap-gutter-xs p-gutter-sm rounded-md border ${
                            ssoPass
                              ? 'bg-light-surface-container-low border-light-outline-variant'
                              : 'bg-light-error-container/30 border-light-error'
                          }`}
                        >
                          <span
                            className={`flex items-center justify-between font-label text-label-md ${
                              ssoPass ? 'text-info' : 'text-light-error'
                            }`}
                          >
                            <span>1. ประกันสังคม ({k.unit})</span>
                            {!ssoPass && <span className="text-label-sm">ไม่ถึงเป้า</span>}
                          </span>
                          <input
                            type="number"
                            min="0"
                            step={k.step}
                            value={it.sso}
                            onChange={(e) => updateField(k.id, 'sso', e.target.value)}
                            className="w-full px-gutter-sm py-gutter-xs rounded-sm bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-md text-light-on-surface tabular-nums focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                          />
                        </label>

                        <label
                          className={`flex flex-col gap-gutter-xs p-gutter-sm rounded-md border ${
                            cashPass
                              ? 'bg-light-surface-container-low border-light-outline-variant'
                              : 'bg-light-error-container/30 border-light-error'
                          }`}
                        >
                          <span
                            className={`flex items-center justify-between font-label text-label-md ${
                              cashPass ? 'text-light-primary' : 'text-light-error'
                            }`}
                          >
                            <span>2. เงินสด ({k.unit})</span>
                            {!cashPass && <span className="text-label-sm">ไม่ถึงเป้า</span>}
                          </span>
                          <input
                            type="number"
                            min="0"
                            step={k.step}
                            value={it.cash}
                            onChange={(e) => updateField(k.id, 'cash', e.target.value)}
                            className="w-full px-gutter-sm py-gutter-xs rounded-sm bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-md text-light-on-surface tabular-nums focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                          />
                        </label>

                        <label
                          className={`flex flex-col gap-gutter-xs p-gutter-sm rounded-md border ${
                            ucepPass
                              ? 'bg-light-surface-container-low border-light-outline-variant'
                              : 'bg-light-error-container/30 border-light-error'
                          }`}
                        >
                          <span
                            className={`flex items-center justify-between font-label text-label-md ${
                              ucepPass ? 'text-light-secondary' : 'text-light-error'
                            }`}
                          >
                            <span>3. UCEP ({k.unit})</span>
                            {!ucepPass && <span className="text-label-sm">ไม่ถึงเป้า</span>}
                          </span>
                          <input
                            type="number"
                            min="0"
                            step={k.step}
                            value={it.ucep}
                            onChange={(e) => updateField(k.id, 'ucep', e.target.value)}
                            className="w-full px-gutter-sm py-gutter-xs rounded-sm bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-md text-light-on-surface tabular-nums focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                          />
                        </label>
                      </div>

                      {/* Mandatory Details & Corrective Action Form */}
                      <div className="p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-md">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                          <label className="flex flex-col gap-gutter-xs">
                            <span className="font-label text-label-md text-light-on-surface">
                              รายละเอียดตัวชี้วัดและสาเหตุที่พบ{' '}
                              <span className="text-light-error">* (บังคับ)</span>
                            </span>
                            <textarea
                              rows={3}
                              value={it.detail}
                              onChange={(e) => updateField(k.id, 'detail', e.target.value)}
                              placeholder="ระบุจำนวนราย เหตุการณ์ ปัจจัยเสี่ยง หรือสาเหตุที่ไม่เป็นไปตามเป้าหมาย..."
                              className={`w-full px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest border font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none ${
                                hasMissing && !it.detail.trim()
                                  ? 'border-light-error'
                                  : 'border-light-outline-variant'
                              }`}
                            />
                          </label>

                          <label className="flex flex-col gap-gutter-xs">
                            <span className="font-label text-label-md text-light-on-surface">
                              แนวทางการแก้ไขและป้องกันการเกิดซ้ำ{' '}
                              <span className="text-light-error">* (บังคับ)</span>
                            </span>
                            <textarea
                              rows={3}
                              value={it.action}
                              onChange={(e) => updateField(k.id, 'action', e.target.value)}
                              placeholder="ระบุมาตรการปรับปรุง แนวทางปฏิบัติสำหรับทีมพยาบาล ICU..."
                              className={`w-full px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest border font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none ${
                                hasMissing && !it.action.trim()
                                  ? 'border-light-error'
                                  : 'border-light-outline-variant'
                              }`}
                            />
                          </label>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                          <label className="flex flex-col gap-gutter-xs">
                            <span className="font-label text-label-md text-light-on-surface-variant">
                              ผู้รับผิดชอบหลัก
                            </span>
                            <input
                              type="text"
                              value={it.owner ?? ''}
                              onChange={(e) => updateField(k.id, 'owner', e.target.value)}
                              placeholder="เช่น พว.หัวหน้าทีม / ICWN ประจำ ICU"
                              className="w-full px-gutter-md py-gutter-xs rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                            />
                          </label>

                          <label className="flex flex-col gap-gutter-xs">
                            <span className="font-label text-label-md text-light-on-surface-variant">
                              กำหนดติดตามประเมินผลซ้ำ
                            </span>
                            <input
                              type="text"
                              value={it.followUp ?? ''}
                              onChange={(e) => updateField(k.id, 'followUp', e.target.value)}
                              placeholder="เช่น ประเมินซ้ำทุกสัปดาห์ในเดือนถัดไป"
                              className="w-full px-gutter-md py-gutter-xs rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                            />
                          </label>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Section 2: On-target KPIs (Collapsible) */}
          {showPassing && (
            <section className="flex flex-col gap-gutter-md pt-gutter-md border-t border-light-outline-variant">
              <div className="flex items-center gap-gutter-sm">
                <span className="w-9 h-9 rounded-md bg-success-container text-on-success-container flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                    verified
                  </span>
                </span>
                <div>
                  <h3 className="font-headline text-headline-md text-light-on-surface">
                    ตัวชี้วัดที่ผ่านเกณฑ์เป้าหมาย
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    สามารถปรับแก้ตัวเลขแยกตามสิทธิ์ได้ หากค่าที่แก้ใหม่ไม่ถึงเกณฑ์ ระบบจะย้ายไปส่วนบังคับลงแนวทางแก้ไขอัตโนมัติ
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                {onKpis.map((k) => {
                  const it = draftItems[k.id] ?? createDefaultItem(k.id);
                  return (
                    <article
                      key={k.id}
                      className="p-gutter-md rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-sm"
                    >
                      <div className="flex items-start justify-between gap-gutter-sm">
                        <div>
                          <h4 className="font-label text-label-lg text-light-on-surface">
                            {k.id}. {k.name}
                          </h4>
                          <span className="font-mono text-mono-sm text-light-on-surface-variant">
                            เป้าหมาย: {k.targetLabel}
                          </span>
                        </div>
                        <span className="px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container font-label text-label-sm shrink-0 whitespace-nowrap">
                          ผ่านเกณฑ์
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-gutter-sm">
                        <label className="flex flex-col gap-gutter-xs">
                          <span className="font-label text-label-sm text-info">ประกันสังคม</span>
                          <input
                            type="number"
                            min="0"
                            step={k.step}
                            value={it.sso}
                            onChange={(e) => updateField(k.id, 'sso', e.target.value)}
                            className="w-full px-gutter-sm py-gutter-xs rounded-sm bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-sm tabular-nums focus:border-light-primary focus:outline-none"
                          />
                        </label>
                        <label className="flex flex-col gap-gutter-xs">
                          <span className="font-label text-label-sm text-light-primary">เงินสด</span>
                          <input
                            type="number"
                            min="0"
                            step={k.step}
                            value={it.cash}
                            onChange={(e) => updateField(k.id, 'cash', e.target.value)}
                            className="w-full px-gutter-sm py-gutter-xs rounded-sm bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-sm tabular-nums focus:border-light-primary focus:outline-none"
                          />
                        </label>
                        <label className="flex flex-col gap-gutter-xs">
                          <span className="font-label text-label-sm text-light-secondary">UCEP</span>
                          <input
                            type="number"
                            min="0"
                            step={k.step}
                            value={it.ucep}
                            onChange={(e) => updateField(k.id, 'ucep', e.target.value)}
                            className="w-full px-gutter-sm py-gutter-xs rounded-sm bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-sm tabular-nums focus:border-light-primary focus:outline-none"
                          />
                        </label>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}

      {/* MODE B: ALL 14 KPIs MONTHLY ENTRY FORM (Screen 2 View 2) */}
      {formMode === 'all-kpis' && (
        <section className="grid grid-cols-1 gap-gutter-md">
          {KPI_DEFS.map((k) => {
            const it = draftItems[k.id] ?? createDefaultItem(k.id);
            const passed = isKpiPassing(k, it, 'all');
            const aggVal = computeAggregateValue(k, it);
            const hasMissing = missingIds.includes(k.id);

            return (
              <article
                key={k.id}
                id={`kpi-form-card-${k.id}`}
                className={`p-gutter-lg rounded-lg bg-light-surface-container-lowest border shadow-sm flex flex-col gap-gutter-md ${
                  passed
                    ? 'border-light-outline-variant'
                    : hasMissing
                      ? 'border-light-error ring-2 ring-light-error/30'
                      : 'border-light-error'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-gutter-md">
                  <div className="flex items-start gap-gutter-sm">
                    <span
                      className={`w-8 h-8 rounded-md font-mono text-mono-md flex items-center justify-center shrink-0 tabular-nums ${
                        passed
                          ? 'bg-light-primary text-light-on-primary'
                          : 'bg-light-error text-light-on-error'
                      }`}
                    >
                      {k.id}
                    </span>
                    <div>
                      <h4 className="font-headline text-headline-sm text-light-on-surface">
                        {k.name}
                      </h4>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        เป้าหมาย:{' '}
                        <span className="font-mono font-semibold text-light-primary">
                          {k.targetLabel}
                        </span>{' '}
                        • ผลรวม/เฉลี่ย:{' '}
                        <span
                          className={`font-mono font-semibold tabular-nums ${
                            passed ? 'text-light-on-surface' : 'text-light-error'
                          }`}
                        >
                          {formatNum(aggVal, k)} {k.unit}
                        </span>
                      </p>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm whitespace-nowrap ${
                      passed
                        ? 'bg-success-container text-on-success-container'
                        : 'bg-light-error-container text-light-on-error-container'
                    }`}
                  >
                    <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                      {passed ? 'check_circle' : 'warning'}
                    </span>
                    {passed ? 'ผ่านเกณฑ์' : 'ไม่ผ่านเกณฑ์ (บังคับลงแนวทางแก้ไข)'}
                  </span>
                </div>

                {/* 3 Entitlement Inputs */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
                  <label className="flex flex-col gap-gutter-xs p-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant">
                    <span className="flex items-center gap-gutter-xs font-label text-label-md text-info">
                      <span className="w-2 h-2 rounded-full bg-info" aria-hidden="true" />
                      1. ประกันสังคม ({k.unit})
                    </span>
                    <input
                      type="number"
                      min="0"
                      step={k.step}
                      value={it.sso}
                      onChange={(e) => updateField(k.id, 'sso', e.target.value)}
                      className="w-full px-gutter-sm py-gutter-xs rounded-sm bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none tabular-nums"
                    />
                  </label>

                  <label className="flex flex-col gap-gutter-xs p-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant">
                    <span className="flex items-center gap-gutter-xs font-label text-label-md text-light-primary">
                      <span className="w-2 h-2 rounded-full bg-light-primary" aria-hidden="true" />
                      2. เงินสด ({k.unit})
                    </span>
                    <input
                      type="number"
                      min="0"
                      step={k.step}
                      value={it.cash}
                      onChange={(e) => updateField(k.id, 'cash', e.target.value)}
                      className="w-full px-gutter-sm py-gutter-xs rounded-sm bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none tabular-nums"
                    />
                  </label>

                  <label className="flex flex-col gap-gutter-xs p-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant">
                    <span className="flex items-center gap-gutter-xs font-label text-label-md text-light-secondary">
                      <span
                        className="w-2 h-2 rounded-full bg-light-secondary-container"
                        aria-hidden="true"
                      />
                      3. UCEP ({k.unit})
                    </span>
                    <input
                      type="number"
                      min="0"
                      step={k.step}
                      value={it.ucep}
                      onChange={(e) => updateField(k.id, 'ucep', e.target.value)}
                      className="w-full px-gutter-sm py-gutter-xs rounded-sm bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none tabular-nums"
                    />
                  </label>
                </div>

                {/* Mandatory Corrective Action Box when off-target */}
                {!passed && (
                  <div className="p-gutter-md rounded-md bg-light-error-container/40 border border-light-error flex flex-col gap-gutter-md">
                    <div className="flex items-center gap-gutter-xs text-light-error">
                      <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
                        assignment_late
                      </span>
                      <span className="font-label text-label-lg">
                        ตัวชี้วัดไม่ได้ตามเป้าหมายที่ตั้งไว้ — บังคับกรอกรายละเอียดและแนวทางการแก้ไข
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                      <label className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-md text-light-on-surface">
                          รายละเอียดตัวชี้วัด / สาเหตุที่พบ <span className="text-light-error">*</span>
                        </span>
                        <textarea
                          rows={2}
                          value={it.detail}
                          onChange={(e) => updateField(k.id, 'detail', e.target.value)}
                          placeholder="ระบุรายละเอียดเหตุการณ์ จำนวนราย และสาเหตุ..."
                          className="w-full px-gutter-sm py-gutter-xs rounded-sm bg-light-surface-container-lowest border border-light-error/60 font-body text-body-md text-light-on-surface focus:border-light-error focus:ring-2 focus:ring-light-error/20 focus:outline-none"
                        />
                      </label>
                      <label className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-md text-light-on-surface">
                          แนวทางการแก้ไขและป้องกัน <span className="text-light-error">*</span>
                        </span>
                        <textarea
                          rows={2}
                          value={it.action}
                          onChange={(e) => updateField(k.id, 'action', e.target.value)}
                          placeholder="ระบุมาตรการแก้ไข แนวทางปฏิบัติ และผู้รับผิดชอบ..."
                          className="w-full px-gutter-sm py-gutter-xs rounded-sm bg-light-surface-container-lowest border border-light-error/60 font-body text-body-md text-light-on-surface focus:border-light-error focus:ring-2 focus:ring-light-error/20 focus:outline-none"
                        />
                      </label>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                      <label className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-md text-light-on-surface-variant">
                          ผู้รับผิดชอบหลัก
                        </span>
                        <input
                          type="text"
                          value={it.owner ?? ''}
                          onChange={(e) => updateField(k.id, 'owner', e.target.value)}
                          placeholder="เช่น พว.หัวหน้าทีม / ICWN ประจำ ICU"
                          className="w-full px-gutter-sm py-gutter-xs rounded-sm bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                        />
                      </label>
                      <label className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-md text-light-on-surface-variant">
                          กำหนดติดตามประเมินผลซ้ำ
                        </span>
                        <input
                          type="text"
                          value={it.followUp ?? ''}
                          onChange={(e) => updateField(k.id, 'followUp', e.target.value)}
                          placeholder="เช่น ประเมินซ้ำทุกสัปดาห์ในเดือนถัดไป"
                          className="w-full px-gutter-sm py-gutter-xs rounded-sm bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                        />
                      </label>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}

      {/* Bottom Save Action Bar */}
      <div className="flex flex-wrap items-center justify-end gap-gutter-sm pt-gutter-sm">
        <button
          type="button"
          onClick={() => handleSave(false)}
          className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-[42px] rounded-md bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg shadow-sm transition-colors duration-120 cursor-pointer"
        >
          <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
            save
          </span>
          <span>บันทึกข้อมูลประจำเดือน {THAI_MONTHS[selectedMonth]} {selectedYear}</span>
        </button>
      </div>
    </main>
  );
}
