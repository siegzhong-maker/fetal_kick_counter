import React, { useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { Modal } from './Modal';
import { useAppState } from '../appState';
import { addDays, buildReportRows, downloadBlob, startOfDay, toISODate } from '../utils';
import { BarChart, Bar, Cell, ResponsiveContainer, XAxis } from 'recharts';
import { ImageDown } from 'lucide-react';

const REPORT_DAYS = 14;

type ChartPoint = { label: string; count: number; isToday: boolean; date: string };

export function ReportModal({ onClose }: { onClose: () => void }) {
  const { kickRecords, profile } = useAppState();
  const reportRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState(false);

  const today = useMemo(() => startOfDay(new Date()), []);
  const chartData = useMemo((): ChartPoint[] => {
    const from = addDays(today, -(REPORT_DAYS - 1));
    const toMs = addDays(today, 1).getTime();
    const fromMs = from.getTime();
    const byDay = new Map<string, number>();
    kickRecords.forEach((r) => {
      const t = new Date(r.timestamp).getTime();
      if (t >= fromMs && t < toMs) {
        const dayISO = toISODate(startOfDay(new Date(r.timestamp)));
        byDay.set(dayISO, (byDay.get(dayISO) ?? 0) + r.count);
      }
    });
    const out: ChartPoint[] = [];
    for (let i = REPORT_DAYS - 1; i >= 0; i--) {
      const d = addDays(today, -i);
      const dayISO = toISODate(d);
      const count = byDay.get(dayISO) ?? 0;
      out.push({
        label: `${d.getMonth() + 1}月${d.getDate()}日`,
        count,
        isToday: i === 0,
        date: dayISO,
      });
    }
    return out;
  }, [kickRecords, today]);

  const reportRows = useMemo(() => buildReportRows(kickRecords, REPORT_DAYS), [kickRecords]);

  const handleExportImage = async () => {
    if (!reportRef.current) return;
    setExporting(true);
    try {
      await document.fonts.ready;
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 300)));
      const dataUrl = await toPng(reportRef.current, {
        pixelRatio: 2,
        backgroundColor: '#ffffff',
        cacheBust: true,
      });
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      if (blob) {
        downloadBlob(`产检报告_${toISODate(new Date())}.png`, blob);
      }
    } catch {
      // noop
    } finally {
      setExporting(false);
    }
  };

  return (
    <Modal
      title="产检报告"
      onClose={onClose}
      footer={
        <div className="flex flex-col gap-2">
          <button
            onClick={handleExportImage}
            disabled={exporting}
            className="w-full py-3 bg-gradient-to-r from-primary to-primary-dark text-white rounded-xl font-bold text-sm shadow-lg shadow-primary/30 active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <ImageDown size={18} />
            {exporting ? '生成中…' : '导出为图片'}
          </button>
          <button
            onClick={onClose}
            className="w-full py-3 bg-secondary text-primary-dark rounded-xl font-bold text-sm active:scale-95 transition-all"
          >
            关闭
          </button>
        </div>
      }
    >
      <div ref={reportRef} className="bg-white rounded-2xl p-4 space-y-4 w-[320px] max-w-full box-border" style={{ width: 320 }}>
        <div className="text-center text-sm text-text-sub">
          <p>生成日期：{new Date().toLocaleDateString()}</p>
          <p>当前孕周：{profile.currentWeek} 周</p>
        </div>

        <div>
          <h4 className="text-sm font-bold text-text-main mb-2">胎动趋势（近 14 天）</h4>
          <div className="h-40 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#9C7C83', fontSize: 9, dy: 8 }}
                  interval={1}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} animationDuration={800}>
                  {chartData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.isToday ? '#FF9EAA' : '#FFE5EC'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div>
          <h4 className="text-sm font-bold text-text-main mb-2">记录表格</h4>
          <div className="overflow-x-auto -mx-1">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-secondary/30">
                  <th className="border border-secondary px-2 py-1.5 text-left font-semibold text-text-main">日期</th>
                  <th className="border border-secondary px-1 py-1.5 text-center font-semibold text-text-main">早(05-11)</th>
                  <th className="border border-secondary px-1 py-1.5 text-center font-semibold text-text-main">午(11-13)</th>
                  <th className="border border-secondary px-1 py-1.5 text-center font-semibold text-text-main">午后(13-18)</th>
                  <th className="border border-secondary px-1 py-1.5 text-center font-semibold text-text-main">晚(18-23)</th>
                  <th className="border border-secondary px-1 py-1.5 text-center font-semibold text-text-main">深夜(23-05)</th>
                </tr>
              </thead>
              <tbody>
                {reportRows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="border border-secondary px-2 py-4 text-center text-text-sub">暂无记录</td>
                  </tr>
                ) : (
                  reportRows.map((row) => (
                    <tr key={row.date} className="even:bg-background-light">
                      <td className="border border-secondary px-2 py-1.5 text-text-main">{row.date}</td>
                      <td className="border border-secondary px-1 py-1.5 text-center text-text-sub">{row.morning || '-'}</td>
                      <td className="border border-secondary px-1 py-1.5 text-center text-text-sub">{row.noon || '-'}</td>
                      <td className="border border-secondary px-1 py-1.5 text-center text-text-sub">{row.afternoon || '-'}</td>
                      <td className="border border-secondary px-1 py-1.5 text-center text-text-sub">{row.evening || '-'}</td>
                      <td className="border border-secondary px-1 py-1.5 text-center text-text-sub">{row.night || '-'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <p className="text-[10px] text-text-sub/80 text-center">
          此表仅供参考，不作为医学诊断依据。数值代表每次监测的有效胎动次数。
        </p>
      </div>
    </Modal>
  );
}
