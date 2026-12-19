import type {
  EntitlementFilter,
  EntitlementKey,
  KpiDefinition,
  KpiItemData,
  MonthlyRecord,
  RecordsMap,
} from '../types/kpi';

export const KPI_DEFS: KpiDefinition[] = [
  {
    id: 1,
    name: 'อัตราการ Identification ผิดพลาด',
    targetLabel: '≤ 0.3%',
    op: 'lte',
    target: 0.3,
    unit: '%',
    agg: 'avg',
    step: '0.01',
  },
  {
    id: 2,
    name: 'อัตราการบริหารยาผู้ป่วยในระดับ C ขึ้นไป ผิดพลาด',
    targetLabel: '≤ 3 ครั้ง/1,000 วันนอน',
    op: 'lte',
    target: 3,
    unit: 'ครั้ง/1,000 วันนอน',
    agg: 'avg',
    step: '0.1',
  },
  {
    id: 3,
    name: 'อัตราการเกิด VAP',
    targetLabel: '≤ 3 ครั้ง/1,000 วันนอน',
    op: 'lte',
    target: 3,
    unit: 'ครั้ง/1,000 วันนอน',
    agg: 'avg',
    step: '0.1',
  },
  {
    id: 4,
    name: 'อัตราการติดเชื้อในกระแสเลือด (CLABSI)',
    targetLabel: '≤ 3 ครั้ง/1,000 วันนอน',
    op: 'lte',
    target: 3,
    unit: 'ครั้ง/1,000 วันนอน',
    agg: 'avg',
    step: '0.1',
  },
  {
    id: 5,
    name: 'อัตราการเกิด Phlebitis',
    targetLabel: '≤ 0.3%',
    op: 'lte',
    target: 0.3,
    unit: '%',
    agg: 'avg',
    step: '0.01',
  },
  {
    id: 6,
    name: 'อัตราการติดเชื้อทางเดินปัสสาวะที่สัมพันธ์กับการคาสายสวนปัสสาวะ',
    targetLabel: '≤ 3 ครั้ง/1,000 Catheter Days',
    op: 'lte',
    target: 3,
    unit: 'ครั้ง/1,000 Catheter Days',
    agg: 'avg',
    step: '0.1',
  },
  {
    id: 7,
    name: 'อัตราการเสียชีวิตของผู้ป่วย Sepsis',
    targetLabel: '0%',
    op: 'eq0',
    target: 0,
    unit: '%',
    agg: 'avg',
    step: '0.1',
  },
  {
    id: 8,
    name: 'อัตราการเกิดแผลกดทับทุกระดับ',
    targetLabel: '≤ 3 ครั้ง/1,000 วันนอน',
    op: 'lte',
    target: 3,
    unit: 'ครั้ง/1,000 วันนอน',
    agg: 'avg',
    step: '0.1',
  },
  {
    id: 9,
    name: 'อุบัติการณ์ผู้ป่วยดึงท่อช่วยหายใจ',
    targetLabel: '0 ราย',
    op: 'eq0',
    target: 0,
    unit: 'ราย',
    agg: 'sum',
    step: '1',
  },
  {
    id: 10,
    name: 'อัตราการย้ายลง ICU ภายใน 24 hrs หลังย้ายขึ้น',
    targetLabel: '0%',
    op: 'eq0',
    target: 0,
    unit: '%',
    agg: 'avg',
    step: '0.1',
  },
  {
    id: 11,
    name: 'อัตราการ Refer ผู้ป่วยที่เกินศักยภาพ',
    targetLabel: '≤ 0.5%',
    op: 'lte',
    target: 0.5,
    unit: '%',
    agg: 'avg',
    step: '0.01',
  },
  {
    id: 12,
    name: 'อัตราความพึงพอใจในการให้บริการเกณฑ์ดี',
    targetLabel: '≥ 85%',
    op: 'gte',
    target: 85,
    unit: '%',
    agg: 'avg',
    step: '0.1',
  },
  {
    id: 13,
    name: 'อุบัติการณ์ความไม่พร้อมของ (อุปกรณ์ เครื่องมือ ยา) ส่งผลให้การทำ CPR ไม่มีประสิทธิผล',
    targetLabel: '0 ครั้ง',
    op: 'eq0',
    target: 0,
    unit: 'ครั้ง',
    agg: 'sum',
    step: '1',
  },
  {
    id: 14,
    name: 'อัตราผู้ป่วย Readmission ที่สัมพันธ์กับโรคเดิมโดยไม่ได้วางแผน ภายใน 28 วัน',
    targetLabel: '≤ 0.3%',
    op: 'lte',
    target: 0.3,
    unit: '%',
    agg: 'avg',
    step: '0.01',
  },
];

export const THAI_MONTHS = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

export const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

export const YEARS = ['2569', '2568'];

export const STORAGE_KEY = 'ratchathani_icu_kpi_records_v1';

export const ENTITLEMENTS: {
  id: EntitlementKey;
  label: string;
  shortLabel: string;
  barColor: string;
  textColor: string;
  badgeClass: string;
}[] = [
  {
    id: 'sso',
    label: '1. ประกันสังคม',
    shortLabel: 'ประกันสังคม',
    barColor: 'bg-info',
    textColor: 'text-info',
    badgeClass: 'bg-info-container text-on-info-container',
  },
  {
    id: 'cash',
    label: '2. เงินสด',
    shortLabel: 'เงินสด',
    barColor: 'bg-light-primary',
    textColor: 'text-light-primary',
    badgeClass: 'bg-light-surface-variant text-light-on-surface',
  },
  {
    id: 'ucep',
    label: '3. UCEP',
    shortLabel: 'UCEP',
    barColor: 'bg-light-secondary-container',
    textColor: 'text-light-secondary',
    badgeClass: 'bg-warning-container text-on-warning-container',
  },
];

export function makePeriodKey(year: string, monthIndex: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
}

export function createDefaultItem(kpiId: number): KpiItemData {
  if (kpiId === 12) {
    return { sso: 88, cash: 90, ucep: 86, detail: '', action: '', owner: '', followUp: '' };
  }
  return { sso: 0, cash: 0, ucep: 0, detail: '', action: '', owner: '', followUp: '' };
}

function makeCleanMonth(
  year: string,
  monthIndex: number,
  overrides: Partial<Record<number, Partial<KpiItemData>>> = {}
): MonthlyRecord {
  const items: Record<number, KpiItemData> = {};
  KPI_DEFS.forEach((k) => {
    let base: KpiItemData = {
      sso: 0,
      cash: 0,
      ucep: 0,
      detail: '',
      action: '',
      owner: '',
      followUp: '',
    };
    if (k.id === 1) base = { ...base, sso: 0.1, cash: 0.0, ucep: 0.2 };
    if (k.id === 2) base = { ...base, sso: 1.2, cash: 0.8, ucep: 1.5 };
    if (k.id === 3) base = { ...base, sso: 1.8, cash: 1.1, ucep: 2.1 };
    if (k.id === 4) base = { ...base, sso: 1.4, cash: 0.9, ucep: 1.6 };
    if (k.id === 5) base = { ...base, sso: 0.15, cash: 0.1, ucep: 0.2 };
    if (k.id === 6) base = { ...base, sso: 1.9, cash: 1.2, ucep: 2.0 };
    if (k.id === 8) base = { ...base, sso: 1.5, cash: 1.0, ucep: 2.2 };
    if (k.id === 11) base = { ...base, sso: 0.2, cash: 0.1, ucep: 0.3 };
    if (k.id === 12) base = { ...base, sso: 89.5, cash: 92.0, ucep: 88.0 };
    if (k.id === 14) base = { ...base, sso: 0.1, cash: 0.0, ucep: 0.2 };
    if (overrides[k.id]) {
      base = { ...base, ...overrides[k.id] };
    }
    items[k.id] = base;
  });

  return {
    key: makePeriodKey(year, monthIndex),
    year,
    monthIndex,
    updatedAt: `${THAI_MONTHS[monthIndex]} ${year} เวลา 16:30 น.`,
    recordedBy: 'หัวหน้าพยาบาลแผนก ICU',
    items,
  };
}

export function buildSeedRecords(): RecordsMap {
  const records: RecordsMap = {};

  // Year 2569 (Jan - Dec) — Exact match to Stitch design data
  records['2569-12'] = makeCleanMonth('2569', 11, {
    3: {
      sso: 3.4,
      cash: 1.5,
      ucep: 3.8,
      detail:
        'พบผู้ป่วยติดเชื้อ VAP เพิ่มขึ้นในกลุ่มผู้ป่วยใช้เครื่องช่วยหายใจนานเกิน 7 วัน สิทธิ์ประกันสังคมและ UCEP',
      action:
        'ทบทวน VAP Bundle Checklist ทุกเวร เน้นการดูดเสมหะระบบปิด การดูแลช่องปากด้วย Chlorhexidine 0.12% และยกหัวเตียง 30-45 องศาอย่างเคร่งครัด',
      owner: 'พว.สุภาภรณ์ ใจดี (ICWN ประจำ ICU)',
      followUp: 'ประเมินซ้ำทุกสัปดาห์ ตลอดเดือน มกราคม 2570',
    },
    12: {
      sso: 82.5,
      cash: 88.0,
      ucep: 81.0,
      detail:
        'ความพึงพอใจเกณฑ์ดีในกลุ่มญาติผู้ป่วยสิทธิ์ประกันสังคมและ UCEP ต่ำกว่าเป้าเล็กน้อย เนื่องจากความล่าช้าในการแจ้งอาการช่วงเวรบ่าย',
      action:
        'กำหนดรอบสื่อสารอาการผู้ป่วยกับญาติอย่างเป็นระบบวันละ 2 รอบ พร้อมจัดทำป้ายข้อมูลขั้นตอนการเยี่ยมและสิทธิ์ UCEP หน้าหอผู้ป่วย',
      owner: 'หัวหน้าเวรบ่าย / พยาบาลหัวหน้าทีม ICU',
      followUp: 'สรุปผลแบบประเมินความพึงพอใจรอบวันที่ 15 และ 30 ของเดือน',
    },
  });

  records['2569-11'] = makeCleanMonth('2569', 10, {
    9: {
      sso: 1,
      cash: 0,
      ucep: 0,
      detail:
        'พบอุบัติการณ์ผู้ป่วยดึงท่อช่วยหายใจ 1 ราย (สิทธิ์ประกันสังคม) ช่วงพลิกตะแคงตัวเวรดึก',
      action:
        'ประเมิน RASS Score ทุก 4 ชั่วโมง เพิ่มการเฝ้าระวังผู้ป่วยกระสับกระส่ายและตรวจสอบการผูกยึดท่อช่วยหายใจก่อนทำหัตถการทุกครั้ง',
      owner: 'พว.หัวหน้าเวรดึก แผนก ICU',
      followUp: 'ทบทวนอุบัติการณ์ในการประชุมประจำสัปดาห์และสุ่มตรวจเวรดึก 14 วัน',
    },
  });

  records['2569-10'] = makeCleanMonth('2569', 9, {});

  records['2569-09'] = makeCleanMonth('2569', 8, {
    8: {
      sso: 2.8,
      cash: 1.4,
      ucep: 3.5,
      detail:
        'พบแผลกดทับระดับ 1 ในผู้ป่วยวิกฤตฉุกเฉิน (UCEP) ที่มีภาวะช็อกและได้รับยาหดหลอดเลือดขนาดสูง',
      action:
        'ใช้ที่นอนลมทุกรายที่มี Braden Score ≤ 12 และพลิกตะแคงตัวทุก 2 ชั่วโมงร่วมกับแผ่นรองลดแรงเสียดสีบริเวณก้นกบ',
      owner: 'พว.วิภาดา สุขสันต์ (ทีมดูแลแผล ICU)',
      followUp: 'ติดตามประเมินผิวหนังทุกเวรและสรุปผลสิ้นเดือนถัดไป',
    },
  });

  records['2569-08'] = makeCleanMonth('2569', 7, {});
  records['2569-07'] = makeCleanMonth('2569', 6, {});

  records['2569-06'] = makeCleanMonth('2569', 5, {
    2: {
      sso: 3.2,
      cash: 1.0,
      ucep: 2.1,
      detail:
        'พบความคลาดเคลื่อนการบริหารยาระดับ C ในขั้นตอนการเตรียมยา High Alert Drug เวรเช้า',
      action:
        'เน้นย้ำระบบ Double Check โดยพยาบาล 2 ท่านก่อนให้ยา High Alert Drug ทุกครั้งและติดสติ๊กเกอร์สีเตือนที่ขวดยา',
      owner: 'พว.นฤมล ชำนาญการ (หัวหน้าทีมบริหารยา ICU)',
      followUp: 'สุ่มตรวจการ Double Check ทุกวันเป็นเวลา 30 วัน',
    },
  });

  records['2569-05'] = makeCleanMonth('2569', 4, {});
  records['2569-04'] = makeCleanMonth('2569', 3, {});
  records['2569-03'] = makeCleanMonth('2569', 2, {});
  records['2569-02'] = makeCleanMonth('2569', 1, {});
  records['2569-01'] = makeCleanMonth('2569', 0, {});

  // Year 2568 (Jan - Dec) — Realistic historical baseline for year-over-year switching
  for (let m = 0; m < 12; m++) {
    const ov: Partial<Record<number, Partial<KpiItemData>>> = {
      3: { sso: 2.1, cash: 1.3, ucep: 2.4 },
      12: { sso: 88.0, cash: 90.5, ucep: 86.5 },
    };
    if (m === 10) {
      ov[6] = {
        sso: 3.3,
        cash: 1.5,
        ucep: 2.8,
        detail:
          'พบอัตราการติดเชื้อ CAUTI สูงกว่าเกณฑ์ในผู้ป่วยคาสายสวนปัสสาวะนานเกิน 10 วัน สิทธิ์ประกันสังคม',
        action:
          'ประเมินความจำเป็นในการคาสายสวนปัสสาวะทุกวันช่วง Round แพทย์ และเข้มงวดหลัก Aseptic Technique ในการดูแลสายสวน',
        owner: 'พว.สุภาภรณ์ ใจดี (ICWN ประจำ ICU)',
        followUp: 'ติดตาม CAUTI Bundle Compliance รายสัปดาห์',
      };
    }
    if (m === 4) {
      ov[5] = {
        sso: 0.35,
        cash: 0.15,
        ucep: 0.25,
        detail:
          'พบภาวะ Phlebitis ระดับ 2 ในผู้ป่วยที่ได้รับสารน้ำทางหลอดเลือดดำส่วนปลายสิทธิ์ประกันสังคม',
        action:
          'ตรวจประเมิน VIP Score ทุก 8 ชั่วโมง และเปลี่ยนตำแหน่งแทงเข็มทันทีเมื่อพบอาการบวมแดงหรือครบ 72 ชั่วโมง',
        owner: 'พยาบาลหัวหน้าทีม ICU',
        followUp: 'ประเมินซ้ำในรอบเดือนมิถุนายน 2568',
      };
    }
    records[makePeriodKey('2568', m)] = makeCleanMonth('2568', m, ov);
  }

  return records;
}

export function loadStoredRecords(): RecordsMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as RecordsMap;
      if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
        return parsed;
      }
    }
    const seed = buildSeedRecords();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    return seed;
  } catch {
    return buildSeedRecords();
  }
}

export function saveStoredRecords(records: RecordsMap): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Fallback gracefully if storage is restricted
  }
}

export function checkValuePasses(kpi: KpiDefinition, val: number): boolean {
  const num = Number(val);
  if (Number.isNaN(num)) return true;
  if (kpi.op === 'lte') return num <= kpi.target;
  if (kpi.op === 'gte') return num >= kpi.target;
  if (kpi.op === 'eq0') return num === 0;
  return true;
}

export function computeAggregateValue(kpi: KpiDefinition, item?: KpiItemData): number {
  if (!item) return 0;
  const sso = Number(item.sso) || 0;
  const cash = Number(item.cash) || 0;
  const ucep = Number(item.ucep) || 0;
  if (kpi.agg === 'sum') {
    return Number((sso + cash + ucep).toFixed(2));
  }
  return Number(((sso + cash + ucep) / 3).toFixed(2));
}

export function getMetricValue(
  kpi: KpiDefinition,
  item: KpiItemData | undefined,
  filter: EntitlementFilter
): number {
  if (!item) return 0;
  if (filter !== 'all') {
    return Number(item[filter]) || 0;
  }
  return computeAggregateValue(kpi, item);
}

export function isKpiPassing(
  kpi: KpiDefinition,
  item: KpiItemData | undefined,
  filter: EntitlementFilter = 'all'
): boolean {
  if (!item) return true;
  if (filter !== 'all') {
    return checkValuePasses(kpi, item[filter]);
  }
  const aggVal = computeAggregateValue(kpi, item);
  return (
    checkValuePasses(kpi, aggVal) &&
    checkValuePasses(kpi, item.sso) &&
    checkValuePasses(kpi, item.cash) &&
    checkValuePasses(kpi, item.ucep)
  );
}

export function formatNum(val: number, kpi: KpiDefinition): string {
  const num = Number(val);
  if (Number.isNaN(num)) return '0';
  if (kpi.step === '1') return String(Math.round(num));
  if (kpi.step === '0.01') return num.toFixed(2);
  return num.toFixed(1);
}
