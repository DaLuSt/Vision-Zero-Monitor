import type { Observation } from '../types/data';

export const CSV_COLUMNS: (keyof Observation & string)[] = [
  'geo', 'geo_name', 'period', 'indicator', 'value', 'unit', 'status', 'source_flag',
  'source_id', 'source_url', 'source_published_at', 'retrieved_at',
];

function cell(v: unknown): string {
  if (v == null) return '';
  let s = String(v);
  // Guard against spreadsheet formula injection from text fields.
  if (typeof v === 'string' && /^[=+@\t\r-]/.test(s) && !/^-?\d/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function csvText<T extends object>(columns: (keyof T & string)[], rows: T[]): string {
  const lines = [columns.join(',')];
  for (const r of rows) lines.push(columns.map((c) => cell(r[c])).join(','));
  return `${lines.join('\r\n')}\r\n`;
}

export function toCsv(rows: Observation[]): string {
  return csvText(CSV_COLUMNS, rows);
}
