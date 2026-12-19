export type KpiOperator = 'lte' | 'gte' | 'eq0';
export type KpiAggregation = 'avg' | 'sum';
export type EntitlementKey = 'sso' | 'cash' | 'ucep';
export type EntitlementFilter = 'all' | EntitlementKey;
export type MainView = 'dashboard' | 'annual-overview' | 'entry' | 'history';
export type DashboardPeriodMode = 'monthly' | 'yearly';
export type EntryFormMode = 'corrective' | 'all-kpis';

export interface KpiDefinition {
  id: number;
  name: string;
  targetLabel: string;
  op: KpiOperator;
  target: number;
  unit: string;
  agg: KpiAggregation;
  step: '1' | '0.1' | '0.01';
}

export interface KpiItemData {
  sso: number;
  cash: number;
  ucep: number;
  detail: string;
  action: string;
  owner?: string;
  followUp?: string;
}

export interface MonthlyRecord {
  key: string; // e.g., "2569-12"
  year: string;
  monthIndex: number; // 0..11
  updatedAt: string;
  recordedBy: string;
  items: Record<number, KpiItemData>;
}

export type RecordsMap = Record<string, MonthlyRecord>;
