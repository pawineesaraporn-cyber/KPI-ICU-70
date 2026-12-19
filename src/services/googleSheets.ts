import { KPI_DEFS, THAI_MONTHS, makePeriodKey } from '../data/kpiData';
import type { KpiItemData, MonthlyRecord, RecordsMap } from '../types/kpi';

const SHEETS_API_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';
const SHEET_CONFIG_STORAGE_KEY = 'ratchathani_icu_sheets_config_v1';

export const DEFAULT_SHEET_TAB_NAME = 'ICU_KPI_Data';

export const SHEET_HEADERS = [
  'key',
  'ปี พ.ศ.',
  'เดือนที่',
  'ชื่อเดือน',
  'ข้อตัวชี้วัด',
  'ชื่อตัวชี้วัด',
  'เป้าหมาย',
  'ประกันสังคม',
  'เงินสด',
  'UCEP',
  'รายละเอียดและสาเหตุที่พบ',
  'แนวทางการแก้ไขและป้องกัน',
  'ผู้รับผิดชอบหลัก',
  'กำหนดติดตามประเมินผลซ้ำ',
  'ผู้บันทึก',
  'อัปเดตล่าสุด',
];

export interface SheetTabInfo {
  sheetId: number;
  title: string;
}

export interface SpreadsheetMetadata {
  spreadsheetId: string;
  title: string;
  spreadsheetUrl: string;
  tabs: SheetTabInfo[];
}

export interface SavedSheetConfig {
  spreadsheetId: string;
  title: string;
  sheetTabName: string;
  spreadsheetUrl: string;
}

export class SheetsApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'SheetsApiError';
    this.status = status;
  }
}

export function extractSpreadsheetId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  // Match full Google Sheets URL
  const urlMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (urlMatch?.[1]) return urlMatch[1];
  // Match bare spreadsheet ID
  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) return trimmed;
  return null;
}

export function loadSavedSheetConfig(): SavedSheetConfig | null {
  try {
    const raw = localStorage.getItem(SHEET_CONFIG_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedSheetConfig;
    if (parsed?.spreadsheetId && parsed?.sheetTabName) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveSheetConfig(config: SavedSheetConfig | null): void {
  try {
    if (!config) {
      localStorage.removeItem(SHEET_CONFIG_STORAGE_KEY);
    } else {
      localStorage.setItem(SHEET_CONFIG_STORAGE_KEY, JSON.stringify(config));
    }
  } catch {
    // Ignore storage errors
  }
}

function escapeSheetName(tabName: string): string {
  return `'${tabName.replace(/'/g, "''")}'`;
}

function parseErrorMessage(status: number, bodyText: string): string {
  if (status === 401) {
    return 'สิทธิ์การเชื่อมต่อหมดอายุ กรุณาเข้าสู่ระบบด้วย Google อีกครั้ง';
  }
  if (status === 403) {
    return 'บัญชีนี้ไม่มีสิทธิ์เข้าถึงหรือแก้ไขสเปรดชีตนี้ กรุณาตรวจสอบสิทธิ์การแชร์';
  }
  if (status === 404) {
    return 'ไม่พบ Google Sheets ที่ระบุ กรุณาตรวจสอบลิงก์หรือรหัสสเปรดชีตอีกครั้ง';
  }
  try {
    const json = JSON.parse(bodyText) as { error?: { message?: string } };
    if (json?.error?.message) return json.error.message;
  } catch {
    // Fallback below
  }
  return `เกิดข้อผิดพลาดในการเชื่อมต่อ Google Sheets (รหัส ${status})`;
}

async function sheetsFetch<T>(
  url: string,
  accessToken: string,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
  });

  if (!response.ok) {
    const text = await response.text();
    throw new SheetsApiError(parseErrorMessage(response.status, text), response.status);
  }

  return (await response.json()) as T;
}

export async function getSpreadsheetMetadata(
  spreadsheetId: string,
  accessToken: string
): Promise<SpreadsheetMetadata> {
  const url = `${SHEETS_API_BASE}/${encodeURIComponent(
    spreadsheetId
  )}?fields=spreadsheetId,spreadsheetUrl,properties.title,sheets.properties(sheetId,title)`;

  const data = await sheetsFetch<{
    spreadsheetId: string;
    spreadsheetUrl?: string;
    properties?: { title?: string };
    sheets?: { properties?: { sheetId?: number; title?: string } }[];
  }>(url, accessToken);

  const tabs: SheetTabInfo[] = (data.sheets ?? []).map((s) => ({
    sheetId: s.properties?.sheetId ?? 0,
    title: s.properties?.title ?? 'Sheet1',
  }));

  return {
    spreadsheetId: data.spreadsheetId,
    title: data.properties?.title ?? 'Google Sheets',
    spreadsheetUrl:
      data.spreadsheetUrl ?? `https://docs.google.com/spreadsheets/d/${data.spreadsheetId}/edit`,
    tabs,
  };
}

export async function createIcuSpreadsheet(
  title: string,
  accessToken: string
): Promise<SavedSheetConfig> {
  const createPayload = {
    properties: {
      title: title.trim() || 'ICU KPI Pulse — รพ.ราชธานีหนองแค',
      locale: 'th_TH',
    },
    sheets: [
      {
        properties: {
          title: DEFAULT_SHEET_TAB_NAME,
          gridProperties: {
            rowCount: 1000,
            columnCount: SHEET_HEADERS.length,
            frozenRowCount: 1,
          },
        },
      },
    ],
  };

  const created = await sheetsFetch<{
    spreadsheetId: string;
    spreadsheetUrl?: string;
    properties?: { title?: string };
  }>(SHEETS_API_BASE, accessToken, {
    method: 'POST',
    body: JSON.stringify(createPayload),
  });

  const spreadsheetId = created.spreadsheetId;
  const headerRange = `${escapeSheetName(DEFAULT_SHEET_TAB_NAME)}!A1:P1`;

  // Write header row
  await sheetsFetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(headerRange)}?valueInputOption=RAW`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({
        range: headerRange,
        majorDimension: 'ROWS',
        values: [SHEET_HEADERS],
      }),
    }
  );

  return {
    spreadsheetId,
    title: created.properties?.title ?? title,
    sheetTabName: DEFAULT_SHEET_TAB_NAME,
    spreadsheetUrl:
      created.spreadsheetUrl ?? `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
  };
}

function parseNumberSafe(val: string | undefined): number {
  if (val === undefined || val === null || val === '') return 0;
  const n = Number.parseFloat(String(val).replace(/,/g, ''));
  return Number.isFinite(n) ? n : 0;
}

export async function fetchRecordsFromSheet(
  spreadsheetId: string,
  sheetTabName: string,
  accessToken: string
): Promise<{ records: RecordsMap; rowCount: number; hasHeader: boolean }> {
  const range = `${escapeSheetName(sheetTabName)}!A1:P5000`;
  const data = await sheetsFetch<{ values?: string[][] }>(
    `${SHEETS_API_BASE}/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(range)}?valueRenderOption=UNFORMATTED_VALUE`,
    accessToken
  );

  const values = data.values ?? [];
  if (values.length === 0) {
    return { records: {}, rowCount: 0, hasHeader: false };
  }

  const firstRow = values[0].map((c) => String(c ?? '').trim());
  const hasHeader =
    firstRow[0] === 'key' ||
    firstRow[0] === 'รหัสเดือน' ||
    firstRow[4] === 'ข้อตัวชี้วัด';

  const dataRows = hasHeader ? values.slice(1) : values;
  const records: RecordsMap = {};

  dataRows.forEach((row) => {
    const rawKey = String(row[0] ?? '').trim();
    const rawYear = String(row[1] ?? '').trim();
    const rawMonthNum = Number.parseInt(String(row[2] ?? ''), 10);
    const kpiId = Number.parseInt(String(row[4] ?? ''), 10);

    if (!rawYear || Number.isNaN(rawMonthNum) || rawMonthNum < 1 || rawMonthNum > 12) return;
    if (Number.isNaN(kpiId) || kpiId < 1 || kpiId > 14) return;

    const monthIndex = rawMonthNum - 1;
    const key = rawKey || makePeriodKey(rawYear, monthIndex);

    if (!records[key]) {
      const emptyItems: Record<number, KpiItemData> = {};
      KPI_DEFS.forEach((k) => {
        emptyItems[k.id] = {
          sso: 0,
          cash: 0,
          ucep: 0,
          detail: '',
          action: '',
          owner: '',
          followUp: '',
        };
      });
      records[key] = {
        key,
        year: rawYear,
        monthIndex,
        recordedBy: String(row[14] ?? '').trim() || 'หัวหน้าพยาบาลแผนก ICU',
        updatedAt: String(row[15] ?? '').trim() || `${THAI_MONTHS[monthIndex]} ${rawYear}`,
        items: emptyItems,
      };
    }

    records[key].items[kpiId] = {
      sso: parseNumberSafe(row[7]),
      cash: parseNumberSafe(row[8]),
      ucep: parseNumberSafe(row[9]),
      detail: String(row[10] ?? ''),
      action: String(row[11] ?? ''),
      owner: String(row[12] ?? ''),
      followUp: String(row[13] ?? ''),
    };

    const updatedAt = String(row[15] ?? '').trim();
    const recordedBy = String(row[14] ?? '').trim();
    if (updatedAt) records[key].updatedAt = updatedAt;
    if (recordedBy) records[key].recordedBy = recordedBy;
  });

  return { records, rowCount: dataRows.length, hasHeader };
}

function recordToRows(record: MonthlyRecord): (string | number)[][] {
  return KPI_DEFS.map((k) => {
    const item = record.items[k.id] ?? {
      sso: 0,
      cash: 0,
      ucep: 0,
      detail: '',
      action: '',
      owner: '',
      followUp: '',
    };
    return [
      record.key,
      record.year,
      record.monthIndex + 1,
      THAI_MONTHS[record.monthIndex] ?? '',
      k.id,
      k.name,
      k.targetLabel,
      Number(item.sso) || 0,
      Number(item.cash) || 0,
      Number(item.ucep) || 0,
      item.detail ?? '',
      item.action ?? '',
      item.owner ?? '',
      item.followUp ?? '',
      record.recordedBy,
      record.updatedAt,
    ];
  });
}

export async function saveMonthlyRecordToSheet(
  spreadsheetId: string,
  sheetTabName: string,
  record: MonthlyRecord,
  allExistingRecords: RecordsMap,
  accessToken: string
): Promise<RecordsMap> {
  const merged: RecordsMap = {
    ...allExistingRecords,
    [record.key]: record,
  };

  // Sort periods descending (newest month first) or ascending for easy reading in Sheets
  const sortedPeriods = Object.values(merged).sort((a, b) => a.key.localeCompare(b.key));
  const allRows: (string | number)[][] = [SHEET_HEADERS];
  sortedPeriods.forEach((rec) => {
    allRows.push(...recordToRows(rec));
  });

  const clearRange = `${escapeSheetName(sheetTabName)}!A1:P5000`;
  await sheetsFetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(clearRange)}:clear`,
    accessToken,
    { method: 'POST', body: JSON.stringify({}) }
  );

  const writeRange = `${escapeSheetName(sheetTabName)}!A1:P${allRows.length}`;
  await sheetsFetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(writeRange)}?valueInputOption=RAW`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({
        range: writeRange,
        majorDimension: 'ROWS',
        values: allRows,
      }),
    }
  );

  return merged;
}

export async function initializeSheetHeaders(
  spreadsheetId: string,
  sheetTabName: string,
  accessToken: string
): Promise<void> {
  const headerRange = `${escapeSheetName(sheetTabName)}!A1:P1`;
  await sheetsFetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(headerRange)}?valueInputOption=RAW`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({
        range: headerRange,
        majorDimension: 'ROWS',
        values: [SHEET_HEADERS],
      }),
    }
  );
}
