import React, { useMemo, useRef, useState } from 'react';
import { AlertCircle, ArrowRight, Calendar, CheckCircle, Lightbulb } from 'lucide-react';
import { BarChart, Bar, Cell, ResponsiveContainer, XAxis } from 'recharts';
import { useAppState } from '../appState';
import { KickRecord } from '../types';
import { addDays, downloadText, formatHM, startOfDay, toCSV, toISODate } from '../utils';

type ChartPoint = { label: string; count: number; isToday: boolean; date?: string };

export const StatsView: React.FC = () => {
  const { kickRecords } = useAppState();
  const [mode, setMode] = useState<'day' | 'week' | 'month'>('week');
  const [anchorDateISO, setAnchorDateISO] = useState(() => toISODate(new Date()));
  const dateInputRef = useRef<HTMLInputElement | null>(null);

  const anchor = useMemo(() => startOfDay(new Date(anchorDateISO)), [anchorDateISO]);

  const range = useMemo(() => {
    if (mode === 'day') {
      const from = startOfDay(anchor);
      return { from, to: addDays(from, 1) };
    }
    if (mode === 'week') {
      const to = addDays(startOfDay(anchor), 1);
      const from = addDays(to, -7);
      return { from, to };
    }
    const from = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
    const to = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 1);
    return { from, to };
  }, [anchor, mode]);

  const recordsInRange = useMemo(() => {
    const fromMs = range.from.getTime();
    const toMs = range.to.getTime();
    return kickRecords
      .filter((r) => {
        const t = new Date(r.timestamp).getTime();
        return t >= fromMs && t < toMs;
      })
      .sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1));
  }, [kickRecords, range.from, range.to]);

  const { avgPerHour, metDays, chartData, activeHourLabel, totalSessions } = useMemo(() => {
    const byDay = new Map<string, KickRecord[]>();
    recordsInRange.forEach((r) => {
      const day = toISODate(startOfDay(new Date(r.timestamp)));
      const list = byDay.get(day) ?? [];
      list.push(r);
      byDay.set(day, list);
    });

    const calcAvgPerHour = (records: KickRecord[]) => {
      const totalKicks = records.reduce((s, r) => s + (r.count ?? 0), 0);
      const totalSeconds = records.reduce((s, r) => s + (r.elapsedSeconds ?? 3600), 0);
      const hours = Math.max(1 / 60, totalSeconds / 3600);
      return totalKicks / hours;
    };

    const calcDayMet = (records: KickRecord[]) => {
      if (records.length === 0) return false;
      return calcAvgPerHour(records) >= 3;
    };

    const metDaysCount = Array.from(byDay.values()).reduce((s, list) => s + (calcDayMet(list) ? 1 : 0), 0);

    const buildChartData = (): ChartPoint[] => {
      if (mode === 'day') {
        const list = byDay.get(anchorDateISO) ?? [];
        return [
          {
            label: '当天',
            count: list.reduce((s, r) => s + r.count, 0),
            isToday: true,
          },
        ];
      }
      if (mode === 'week') {
        const out: ChartPoint[] = [];
        for (let i = 6; i >= 0; i--) {
          const d = addDays(startOfDay(anchor), -i);
          const dayISO = toISODate(d);
          const list = byDay.get(dayISO) ?? [];
          const dayLabel = ['日', '一', '二', '三', '四', '五', '六'][d.getDay()] ?? '';
          out.push({
            label: dayLabel,
            count: list.reduce((s, r) => s + r.count, 0),
            isToday: i === 0,
            date: `${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`,
          });
        }
        return out;
      }
      const daysInMonth = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0).getDate();
      const out: ChartPoint[] = [];
      for (let d = 1; d <= daysInMonth; d++) {
        const date = new Date(anchor.getFullYear(), anchor.getMonth(), d);
        const dayISO = toISODate(date);
        const list = byDay.get(dayISO) ?? [];
        out.push({
          label: String(d),
          count: list.reduce((s, r) => s + r.count, 0),
          isToday: dayISO === anchorDateISO,
          date: `${String(anchor.getMonth() + 1).padStart(2, '0')}.${String(d).padStart(2, '0')}`,
        });
      }
      return out;
    };

    const hourBuckets = new Array<number>(24).fill(0);
    recordsInRange.forEach((r) => {
      const h = new Date(r.timestamp).getHours();
      hourBuckets[h] = (hourBuckets[h] ?? 0) + r.count;
    });
    const bestHour = hourBuckets.reduce((best, v, idx) => (v > (hourBuckets[best] ?? 0) ? idx : best), 0);
    const activeHour = `${String(bestHour).padStart(2, '0')}:00-${String((bestHour + 1) % 24).padStart(2, '0')}:00`;

    return {
      avgPerHour: calcAvgPerHour(mode === 'day' ? byDay.get(anchorDateISO) ?? [] : recordsInRange),
      metDays: metDaysCount,
      chartData: buildChartData(),
      activeHourLabel: activeHour,
      totalSessions: recordsInRange.length,
    };
  }, [anchor, anchorDateISO, mode, recordsInRange]);

  const hasAlertRecords = useMemo(
    () => recordsInRange.some((r) => r.targetMet === false),
    [recordsInRange]
  );

  return (
    <div className="flex flex-col h-full">
      <header className="px-6 pt-6 pb-2">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-text-main">数据统计</h1>
          <button
            onClick={() => dateInputRef.current?.showPicker?.() ?? dateInputRef.current?.click()}
            className="p-2 rounded-full hover:bg-secondary text-text-sub transition-colors"
          >
            <Calendar size={24} />
          </button>
        </div>
        <div className="bg-background-light p-1 rounded-xl flex border border-secondary mb-4">
          <button
            onClick={() => setMode('day')}
            className={`flex-1 py-2 rounded-lg text-sm transition-all ${mode === 'day' ? 'bg-white text-primary-dark shadow-sm font-bold' : 'text-text-sub hover:text-text-main font-medium'}`}
          >
            日
          </button>
          <button
            onClick={() => setMode('week')}
            className={`flex-1 py-2 rounded-lg text-sm transition-all ${mode === 'week' ? 'bg-white text-primary-dark shadow-sm font-bold' : 'text-text-sub hover:text-text-main font-medium'}`}
          >
            周
          </button>
          <button
            onClick={() => setMode('month')}
            className={`flex-1 py-2 rounded-lg text-sm transition-all ${mode === 'month' ? 'bg-white text-primary-dark shadow-sm font-bold' : 'text-text-sub hover:text-text-main font-medium'}`}
          >
            月
          </button>
        </div>
        <input
          ref={dateInputRef}
          type="date"
          value={anchorDateISO}
          onChange={(e) => setAnchorDateISO(e.target.value)}
          className="hidden"
        />
        <p className="mt-3 text-xs text-text-sub/80 leading-relaxed">
          这里展示的是你在选择时间范围内的数胎动记录，用来帮助你观察自己宝宝平时的大致节奏和变化趋势。
          所有数字仅作为自我观察参考，不作为是否正常的诊断依据。
        </p>
      </header>

      <div className="flex-1 overflow-y-auto px-6 pb-4 custom-scrollbar">
        {/* Top Stats Grid */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-gradient-to-br from-secondary to-white border border-secondary rounded-2xl p-4 flex flex-col shadow-sm">
            <div className="flex items-center gap-2 mb-2 text-text-sub">
              <span className="text-xs font-medium">平均</span>
            </div>
            <div className="mt-auto">
              <span className="text-2xl font-bold text-text-main">{Number.isFinite(avgPerHour) ? avgPerHour.toFixed(1) : '0.0'}</span>
              <span className="text-xs text-text-sub ml-1">次/小时</span>
            </div>
          </div>
          <div className="bg-gradient-to-br from-primary to-primary-dark rounded-2xl p-4 flex flex-col shadow-md text-white">
            <div className="flex items-center gap-2 mb-2 text-white/90">
              <CheckCircle size={18} />
              <span className="text-xs font-medium">达标天数</span>
            </div>
            <div className="mt-auto">
              <span className="text-2xl font-bold">{metDays}</span>
              <span className="text-xs text-white/80 ml-1">天/{mode === 'day' ? '当日' : mode === 'week' ? '近7天' : '本月'}</span>
            </div>
          </div>
        </div>

        {/* Chart Section */}
        <div className="bg-white border border-secondary rounded-2xl p-5 mb-6 shadow-sm">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-bold text-text-main">胎动趋势</h3>
            <div className="flex items-center gap-1 text-xs text-text-sub">
              <span className="w-2 h-2 rounded-full bg-primary"></span>
              <span>次数</span>
            </div>
          </div>
          <p className="mb-4 text-[11px] text-text-sub leading-relaxed">
            每一根柱子代表在选定范围内某一天（或当日）的胎动记录总次数。
            建议重点关注「和自己平时相比是否有明显变化」，而不是死记某一个固定数字。
          </p>
          
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis 
                    dataKey="label" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#9C7C83', fontSize: 10, dy: 10 }}
                    interval={0}
                />
                <Bar dataKey="count" radius={[10, 10, 10, 10]} animationDuration={1000}>
                  {chartData.map((entry, index) => (
                    <Cell 
                        key={`cell-${index}`} 
                        fill={entry.isToday ? '#FF9EAA' : '#FFE5EC'} 
                        className="hover:opacity-80 transition-opacity cursor-pointer"
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 text-[11px] text-text-sub flex items-center justify-between">
            <span>记录数：{totalSessions}</span>
            <span>锚点日期：{anchorDateISO}</span>
          </div>
        </div>

        {/* Insight Card */}
        <div className="bg-background-light border border-secondary rounded-2xl p-5 mb-4 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-secondary/30 rounded-full -mr-8 -mt-8 pointer-events-none"></div>
          <div className="flex items-start gap-4 relative z-10">
            <div className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center text-primary shrink-0">
              <Lightbulb size={20} />
            </div>
            <div className="flex-1">
              <h4 className="font-bold text-text-main mb-1">活跃时段分析</h4>
              <p className="text-sm text-text-sub leading-relaxed">
                {recordsInRange.length === 0 ? (
                  '当前时间范围内暂无记录。完成一次监测后，这里会自动生成大致的活跃时段，供你自己参考。'
                ) : (
                  <>
                    根据当前范围内的记录，宝宝通常在{' '}
                    <span className="font-bold text-primary-dark">{activeHourLabel}</span> 相对更活跃，仅反映你自己的记录习惯。
                  </>
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Alert guidance when some records are marked \"建议留意\" */}
        {hasAlertRecords ? (
          <div className="bg-white border border-amber-200 rounded-2xl p-4 mb-6 text-[11px] text-amber-900 leading-relaxed flex gap-3">
            <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
            <div className="space-y-1">
              <div className="font-semibold">看到「建议留意」时，可以这样做：</div>
              <ul className="list-disc list-inside space-y-0.5">
                <li>在宝宝平时比较爱动的时段，再用相同姿势和环境数一次 1 小时胎动。</li>
                <li>在备注里简单记下：从什么时候开始觉得不一样、大概少了多少、是否伴随腹痛/出血等不适。</li>
                <li>如果连续 2–3 次都明显少于你平时的感觉，或你主观上非常不安心，请尽快联系医生或到医院评估。</li>
              </ul>
              <p>以上建议仅帮你准备更完整的信息，真正的判断仍以专业产科医生意见为准。</p>
            </div>
          </div>
        ) : null}

        {/* History List */}
        <div className="flex justify-between items-end mb-3 px-2">
          <h3 className="font-semibold text-lg text-text-main">详细记录</h3>
          <button
            onClick={() => {
              const rows = recordsInRange
                .slice()
                .reverse()
                .map((r) => ({
                  id: r.id,
                  timestamp: r.timestamp,
                  time: formatHM(r.timestamp),
                  label: r.label,
                  count: r.count,
                  elapsedSeconds: r.elapsedSeconds ?? 3600,
                  duration: r.duration,
                  targetMet: r.targetMet,
                  notes: r.notes ?? '',
                }));
              const csv = toCSV(rows);
              downloadText(`fetal-kick-report_${mode}_${anchorDateISO}.csv`, csv, 'text/csv;charset=utf-8');
            }}
            className="text-xs text-primary-dark font-medium hover:underline flex items-center gap-0.5"
          >
            导出报告 <ArrowRight size={14} />
          </button>
        </div>
        <p className="px-2 mb-2 text-[11px] text-text-sub leading-relaxed">
          导出的记录文件可以在产检或就诊时展示给医生，帮助对方更快了解你最近的主观感受和数胎动情况。
        </p>
        <div className="space-y-3 pb-4">
          {recordsInRange.length === 0 ? (
            <div className="text-sm text-text-sub text-center py-10">暂无记录</div>
          ) : (
            recordsInRange.slice(0, 10).map((r) => (
              <div key={r.id} className="flex items-center justify-between p-3 rounded-xl bg-white border border-secondary">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-secondary/50 text-text-sub flex items-center justify-center shrink-0">
                    <span className="font-bold text-sm">{String(new Date(r.timestamp).getDate()).padStart(2, '0')}</span>
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="font-medium text-text-main truncate">{r.label}</span>
                    <span className="text-xs text-text-sub">{formatHM(r.timestamp)} · {r.duration}</span>
                  </div>
                </div>
                <div className="flex flex-col items-end">
                  <span className="text-sm font-bold text-primary-dark">{r.count}次</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded ${
                      r.targetMet ? 'text-green-700 bg-green-50' : 'text-amber-700 bg-amber-50'
                    }`}
                  >
                    {r.targetMet ? '大致稳定' : '建议留意'}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Disclaimer */}
        <div className="mt-2 mb-4 bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 text-[11px] text-amber-900 leading-relaxed flex gap-2">
          <AlertCircle size={14} className="mt-0.5 flex-shrink-0" />
          <p>
            本页所有统计结果仅基于你手动记录的数据，不能反映胎儿的完整情况，也不能用于判断是否一定正常或异常。
            如果你主观上觉得胎动明显异常或身体不适，请尽快联系专业医生或到医院就诊。
          </p>
        </div>
      </div>
    </div>
  );
};
