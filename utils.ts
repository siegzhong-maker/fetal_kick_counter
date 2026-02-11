export function safeParseJSON<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function loadFromStorage<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  return safeParseJSON<T>(window.localStorage.getItem(key));
}

export function saveToStorage<T>(key: string, value: T): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (e) {
    console.error('[fkc] Failed to save to localStorage:', e);
    return false;
  }
}

export function removeFromStorage(key: string): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(key);
}

export function clamp(n: number, min: number, max: number): number {
  if (typeof n !== 'number' || Number.isNaN(n)) return min;
  return Math.min(max, Math.max(min, n));
}

export function pad2(n: number): string {
  return n.toString().padStart(2, '0');
}

export function formatHM(iso: string): string {
  const d = new Date(iso);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function parseISODate(isoDate: string): Date {
  const [y, m, dd] = isoDate.split('-').map((v) => Number(v));
  return new Date(y, (m ?? 1) - 1, dd ?? 1);
}

export function addDays(d: Date, days: number): Date {
  const next = new Date(d);
  next.setDate(next.getDate() + days);
  return next;
}

export function formatCount(n: number): string {
  if (n >= 10000) return `${(n / 10000).toFixed(n >= 100000 ? 0 : 1)}w`;
  if (n >= 1000) return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k`;
  return `${n}`;
}

export function formatDurationSeconds(seconds: number): string {
  if (!Number.isFinite(seconds)) return '0分钟';
  const mins = Math.max(0, Math.round(seconds / 60));
  if (mins >= 60) return `${Math.round(mins / 60)}小时`;
  if (mins <= 0) return '不足1分钟';
  return `${mins}分钟`;
}

export function computeDueDateFromWeek(today: Date, currentWeek: number): string {
  const remainingWeeks = 40 - currentWeek;
  const due = addDays(startOfDay(today), remainingWeeks * 7);
  return due.toISOString();
}

export function computeWeekFromDueDate(today: Date, dueDateISO: string): number {
  const due = startOfDay(new Date(dueDateISO));
  const t = startOfDay(today);
  const diffDays = Math.round((due.getTime() - t.getTime()) / 86400000);
  const remainingWeeks = Math.ceil(diffDays / 7);
  return clamp(40 - remainingWeeks, 1, 42);
}

export function downloadText(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  downloadBlob(filename, blob);
}

export function downloadBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function toCSV(rows: Array<Record<string, string | number | boolean | null | undefined>>): string {
  const keys = Array.from(
    rows.reduce((s, r) => {
      Object.keys(r).forEach((k) => s.add(k));
      return s;
    }, new Set<string>())
  );
  const escape = (v: unknown) => {
    const str = v == null ? '' : String(v);
    if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
    return str;
  };
  const header = keys.map(escape).join(',');
  const lines = rows.map((r) => keys.map((k) => escape(r[k])).join(','));
  return [header, ...lines].join('\n');
}

export interface ReportRow {
  date: string;
  ts: number;
  morning: string;
  noon: string;
  afternoon: string;
  evening: string;
  night: string;
}

/** Build report rows from kick records: group by day, 5 time slots, last N days. */
export function buildReportRows(
  records: Array<{ timestamp: string; count: number }>,
  lastNDays = 14
): ReportRow[] {
  const days: Record<string, ReportRow> = {};
  const append = (current: string, val: string) => (current ? `${current}, ${val}` : val);

  records.forEach((r) => {
    const d = new Date(r.timestamp);
    const dateStr = d.toLocaleDateString();
    if (!days[dateStr]) {
      days[dateStr] = {
        date: dateStr,
        ts: d.getTime(),
        morning: '',
        noon: '',
        afternoon: '',
        evening: '',
        night: '',
      };
    }
    const h = d.getHours();
    const val = `${r.count}`;
    if (h >= 5 && h < 11) days[dateStr].morning = append(days[dateStr].morning, val);
    else if (h >= 11 && h < 13) days[dateStr].noon = append(days[dateStr].noon, val);
    else if (h >= 13 && h < 18) days[dateStr].afternoon = append(days[dateStr].afternoon, val);
    else if (h >= 18 && h < 23) days[dateStr].evening = append(days[dateStr].evening, val);
    else days[dateStr].night = append(days[dateStr].night, val);
  });

  return Object.values(days)
    .sort((a, b) => b.ts - a.ts)
    .slice(0, lastNDays);
}

export async function importFromJson<T>(file: File): Promise<T> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const data = safeParseJSON<T>(text);
      if (data) resolve(data);
      else reject(new Error('Invalid JSON'));
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsText(file);
  });
}

