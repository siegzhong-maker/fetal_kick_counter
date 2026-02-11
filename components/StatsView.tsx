import React, { useMemo, useState } from 'react';
import { AlertCircle, ArrowRight, Calendar, CheckCircle, ChevronDown, ChevronUp, Lightbulb, FileText } from 'lucide-react';
import { BarChart, Bar, Cell, ResponsiveContainer, XAxis } from 'recharts';
import { useAppState } from '../appState';
import { KickRecord } from '../types';
import { addDays, downloadText, formatHM, startOfDay, toCSV, toISODate } from '../utils';
import { ReportModal } from './ReportModal';
import { DatePickerModal } from './DatePickerModal';

type ChartPoint = { label: string; count: number; isToday: boolean; date?: string };

export const StatsView: React.FC = () => {
  const { kickRecords, nightMode } = useAppState();
  const [mode, setMode] = useState<'day' | 'week' | 'month'>('week');
  const [anchorDateISO, setAnchorDateISO] = useState(() => toISODate(new Date()));
  const [showReport, setShowReport] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showHeaderNote, setShowHeaderNote] = useState(false);
  const [showActiveDetail, setShowActiveDetail] = useState(false);
  const [showAlertDetail, setShowAlertDetail] = useState(false);
  const [recordsExpanded, setRecordsExpanded] = useState(false);
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  const [showChartNote, setShowChartNote] = useState(false);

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
    <div className={`flex flex-col h-full ${nightMode ? 'text-stone-200' : 'text-text-main'}`}>
      {showReport && <ReportModal onClose={() => setShowReport(false)} />}
      {showDatePicker && (
        <DatePickerModal
          value={anchorDateISO}
          onSelect={(iso) => setAnchorDateISO(iso)}
          onClose={() => setShowDatePicker(false)}
        />
      )}
      <header className="px-6 pt-6 pb-2">
        <div className="flex justify-between items-center mb-3">
          <h1 className={`text-3xl font-bold ${nightMode ? 'text-stone-200' : 'text-text-main'}`}>数据统计</h1>
          <button
            onClick={() => setShowDatePicker(true)}
            className={`p-2 rounded-full transition-colors ${nightMode ? 'hover:bg-stone-800 text-stone-500' : 'hover:bg-secondary text-text-sub'}`}
          >
            <Calendar size={24} />
          </button>
        </div>
        <div className={`p-1 rounded-xl flex border mb-3 ${nightMode ? 'bg-stone-900 border-stone-800' : 'bg-background-light border-secondary'}`}>
          <button
            onClick={() => setMode('day')}
            className={`flex-1 py-2 rounded-lg text-sm transition-all ${mode === 'day' ? (nightMode ? 'bg-stone-800 text-rose-300 shadow-sm font-bold' : 'bg-white text-primary-dark shadow-sm font-bold') : (nightMode ? 'text-stone-500 hover:text-stone-300 font-medium' : 'text-text-sub hover:text-text-main font-medium')}`}
          >
            日
          </button>
          <button
            onClick={() => setMode('week')}
            className={`flex-1 py-2 rounded-lg text-sm transition-all ${mode === 'week' ? (nightMode ? 'bg-stone-800 text-rose-300 shadow-sm font-bold' : 'bg-white text-primary-dark shadow-sm font-bold') : (nightMode ? 'text-stone-500 hover:text-stone-300 font-medium' : 'text-text-sub hover:text-text-main font-medium')}`}
          >
            周
          </button>
          <button
            onClick={() => setMode('month')}
            className={`flex-1 py-2 rounded-lg text-sm transition-all ${mode === 'month' ? (nightMode ? 'bg-stone-800 text-rose-300 shadow-sm font-bold' : 'bg-white text-primary-dark shadow-sm font-bold') : (nightMode ? 'text-stone-500 hover:text-stone-300 font-medium' : 'text-text-sub hover:text-text-main font-medium')}`}
          >
            月
          </button>
        </div>
        <div className={`text-xs ${nightMode ? 'text-stone-400' : 'text-text-sub/80'}`}>
          {showHeaderNote ? (
            <p className="leading-relaxed">
              这里展示的是你在选择时间范围内的数胎动记录，用来帮助你观察自己宝宝平时的大致节奏和变化趋势。
              所有数字仅作为自我观察参考，不作为是否正常的诊断依据。
              <button type="button" onClick={() => setShowHeaderNote(false)} className="ml-1 inline-flex items-center gap-0.5 text-primary-dark font-medium">收起</button>
            </p>
          ) : (
            <button type="button" onClick={() => setShowHeaderNote(true)} className="inline-flex items-center gap-0.5 hover:underline">
              本页数据仅供自我观察参考，不作为诊断依据 <ChevronDown size={12} />
            </button>
          )}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-6 pb-4 custom-scrollbar">
        {/* Top Stats Grid */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className={`border rounded-xl p-3 flex flex-col shadow-sm ${nightMode ? 'bg-stone-900 border-stone-800' : 'bg-gradient-to-br from-secondary to-white border-secondary'}`}>
            <div className={`flex items-center gap-2 mb-1 ${nightMode ? 'text-stone-500' : 'text-text-sub'}`}>
              <span className="text-xs font-medium">平均</span>
            </div>
            <div className="mt-auto">
              <span className={`text-2xl font-bold ${nightMode ? 'text-stone-200' : 'text-text-main'}`}>{Number.isFinite(avgPerHour) ? avgPerHour.toFixed(1) : '0.0'}</span>
              <span className={`text-xs ml-1 ${nightMode ? 'text-stone-500' : 'text-text-sub'}`}>次/小时</span>
            </div>
          </div>
          <div className={`rounded-xl p-3 flex flex-col shadow-md text-white ${nightMode ? 'bg-stone-800' : 'bg-gradient-to-br from-primary to-primary-dark'}`}>
            <div className={`flex items-center gap-2 mb-1 ${nightMode ? 'text-rose-300/90' : 'text-white/90'}`}>
              <CheckCircle size={18} />
              <span className="text-xs font-medium">达标天数</span>
            </div>
            <div className="mt-auto">
              <span className={`text-2xl font-bold ${nightMode ? 'text-rose-300' : 'text-white'}`}>{metDays}</span>
              <span className={`text-xs ml-1 ${nightMode ? 'text-rose-300/80' : 'text-white/80'}`}>天/{mode === 'day' ? '当日' : mode === 'week' ? '近7天' : '本月'}</span>
            </div>
          </div>
        </div>

        {/* Chart Section */}
        <div className={`border rounded-xl p-4 mb-4 shadow-sm ${nightMode ? 'bg-stone-900 border-stone-800' : 'bg-white border-secondary'}`}>
          <div className="flex justify-between items-center mb-2">
            <h3 className={`font-bold ${nightMode ? 'text-stone-200' : 'text-text-main'}`}>胎动趋势</h3>
            <div className={`flex items-center gap-1 text-xs ${nightMode ? 'text-stone-500' : 'text-text-sub'}`}>
              <span className={`w-2 h-2 rounded-full ${nightMode ? 'bg-rose-300' : 'bg-primary'}`}></span>
              <span>次数</span>
            </div>
          </div>
          {showChartNote ? (
            <p className={`mb-3 text-[11px] leading-relaxed ${nightMode ? 'text-stone-500' : 'text-text-sub'}`}>
              每一根柱子代表在选定范围内某一天（或当日）的胎动记录总次数。建议重点关注「和自己平时相比是否有明显变化」。
              <button type="button" onClick={() => setShowChartNote(false)} className="ml-1 text-primary-dark font-medium">收起</button>
            </p>
          ) : (
            <button type="button" onClick={() => setShowChartNote(true)} className={`mb-2 inline-flex items-center gap-0.5 text-[11px] ${nightMode ? 'text-stone-500' : 'text-text-sub'}`}>
              说明 <ChevronDown size={12} />
            </button>
          )}
          <div className="h-40 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis 
                    dataKey="label" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: nightMode ? '#78716c' : '#9C7C83', fontSize: 10, dy: 10 }}
                    interval={0}
                />
                <Bar dataKey="count" radius={[10, 10, 10, 10]} animationDuration={1000}>
                  {chartData.map((entry, index) => (
                    <Cell 
                        key={`cell-${index}`} 
                        fill={entry.isToday ? (nightMode ? '#fda4af' : '#FF9EAA') : (nightMode ? '#44403c' : '#FFE5EC')} 
                        className="hover:opacity-80 transition-opacity cursor-pointer"
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className={`mt-2 text-[11px] flex items-center justify-between ${nightMode ? 'text-stone-500' : 'text-text-sub'}`}>
            <span>记录数：{totalSessions}</span>
            <span>锚点日期：{anchorDateISO}</span>
          </div>
        </div>

        {/* Insight Card - single line with expand */}
        <div className={`border rounded-xl p-3 mb-4 relative overflow-hidden ${nightMode ? 'bg-stone-900 border-stone-800' : 'bg-background-light border-secondary'}`}>
          <div className={`absolute top-0 right-0 w-16 h-16 rounded-full -mr-6 -mt-6 pointer-events-none ${nightMode ? 'bg-stone-800/30' : 'bg-secondary/30'}`}></div>
          <div className="flex items-center gap-3 relative z-10">
            <div className={`w-8 h-8 rounded-full shadow-sm flex items-center justify-center shrink-0 ${nightMode ? 'bg-stone-800 text-rose-300' : 'bg-white text-primary'}`}>
              <Lightbulb size={16} />
            </div>
            <div className="flex-1 min-w-0">
              {showActiveDetail ? (
                <div className={`text-sm leading-relaxed ${nightMode ? 'text-stone-400' : 'text-text-sub'}`}>
                  {recordsInRange.length === 0 ? (
                    '当前时间范围内暂无记录。完成一次监测后，这里会自动生成大致的活跃时段，供你自己参考。'
                  ) : (
                    <>
                      根据当前范围内的记录，宝宝通常在 <span className={`font-bold ${nightMode ? 'text-rose-300' : 'text-primary-dark'}`}>{activeHourLabel}</span> 相对更活跃，仅反映你自己的记录习惯。
                    </>
                  )}
                  <button type="button" onClick={() => setShowActiveDetail(false)} className="ml-1 text-primary-dark font-medium text-xs">收起</button>
                </div>
              ) : (
                <button type="button" onClick={() => setShowActiveDetail(true)} className={`text-left w-full text-sm ${nightMode ? 'text-stone-300' : 'text-text-main'}`}>
                  {recordsInRange.length === 0 ? (
                    '活跃时段：暂无记录'
                  ) : (
                    <>活跃时段：<span className={`font-semibold ${nightMode ? 'text-rose-300' : 'text-primary-dark'}`}>{activeHourLabel}</span></>
                  )}
                  <ChevronDown size={14} className="inline-block ml-0.5 align-middle" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Alert guidance - collapsible */}
        {hasAlertRecords ? (
          <div className={`border rounded-xl p-3 mb-4 text-[11px] leading-relaxed ${nightMode ? 'bg-stone-900 border-stone-800 text-stone-400' : 'bg-white border-amber-200 text-amber-900'}`}>
            <button
              type="button"
              onClick={() => setShowAlertDetail((v) => !v)}
              className="w-full flex items-center justify-between gap-2 text-left"
            >
              <span className="font-semibold flex items-center gap-2">
                <AlertCircle size={14} className="flex-shrink-0" />
                看到「建议留意」时，可以这样做
              </span>
              {showAlertDetail ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
            {showAlertDetail && (
              <div className="mt-3 space-y-1 pl-6">
                <ul className="list-disc list-inside space-y-0.5">
                  <li>在宝宝平时比较爱动的时段，再用相同姿势和环境数一次 1 小时胎动。</li>
                  <li>在备注里简单记下：从什么时候开始觉得不一样、大概少了多少、是否伴随腹痛/出血等不适。</li>
                  <li>如果连续 2–3 次都明显少于你平时的感觉，或你主观上非常不安心，请尽快联系医生或到医院评估。</li>
                </ul>
                <p>以上建议仅帮你准备更完整的信息，真正的判断仍以专业产科医生意见为准。</p>
              </div>
            )}
          </div>
        ) : null}

        {/* History List */}
        <div className="flex justify-between items-end mb-2 px-2">
          <h3 className={`font-semibold text-lg ${nightMode ? 'text-stone-200' : 'text-text-main'}`}>详细记录</h3>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowReport(true)}
              className={`text-xs font-medium hover:underline flex items-center gap-0.5 ${nightMode ? 'text-rose-300' : 'text-primary-dark'}`}
            >
              <FileText size={14} /> 产检报告
            </button>
            <button
              onClick={() => {
                const rows = recordsInRange
                  .slice()
                  .reverse()
                  .map((r) => ({
                    日期: new Date(r.timestamp).toLocaleDateString(),
                    时间: formatHM(r.timestamp),
                    记录名称: r.label,
                    胎动次数: r.count,
                    监测时长: r.duration,
                    是否达标: r.targetMet ? '达标' : '建议留意',
                    备注: r.notes ?? '',
                  }));
                const csv = toCSV(rows);
                downloadText(`fetal-kick-report_${mode}_${anchorDateISO}.csv`, csv, 'text/csv;charset=utf-8');
              }}
              className={`text-xs font-medium hover:underline flex items-center gap-0.5 ${nightMode ? 'text-rose-300' : 'text-primary-dark'}`}
            >
              导出报告 <ArrowRight size={14} />
            </button>
          </div>
        </div>
        <p className={`px-2 mb-2 text-[11px] ${nightMode ? 'text-stone-500' : 'text-text-sub'}`}>
          导出后可给医生参考。
        </p>
        <div className="space-y-2 pb-2">
          {recordsInRange.length === 0 ? (
            <div className={`text-sm text-center py-6 ${nightMode ? 'text-stone-600' : 'text-text-sub'}`}>暂无记录</div>
          ) : (
            recordsInRange.slice(0, recordsExpanded ? 10 : 3).map((r) => (
              <div key={r.id} className={`flex items-center justify-between p-3 rounded-xl border ${nightMode ? 'bg-stone-900 border-stone-800' : 'bg-white border-secondary'}`}>
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${nightMode ? 'bg-stone-800 text-stone-500' : 'bg-secondary/50 text-text-sub'}`}>
                    <span className="font-bold text-sm">{String(new Date(r.timestamp).getDate()).padStart(2, '0')}</span>
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className={`font-medium truncate ${nightMode ? 'text-stone-200' : 'text-text-main'}`}>{r.label}</span>
                    <span className={`text-xs ${nightMode ? 'text-stone-500' : 'text-text-sub'}`}>{formatHM(r.timestamp)} · {r.duration}</span>
                  </div>
                </div>
                <div className="flex flex-col items-end">
                  <span className={`text-sm font-bold ${nightMode ? 'text-rose-300' : 'text-primary-dark'}`}>{r.count}次</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded ${
                      r.targetMet ? (nightMode ? 'text-green-300 bg-green-900/30' : 'text-green-700 bg-green-50') : (nightMode ? 'text-amber-300 bg-amber-900/30' : 'text-amber-700 bg-amber-50')
                    }`}
                  >
                    {r.targetMet ? '大致稳定' : '建议留意'}
                  </span>
                </div>
              </div>
            ))
          )}
          {recordsInRange.length > 3 && !recordsExpanded && (
            <button
              type="button"
              onClick={() => setRecordsExpanded(true)}
              className={`w-full py-2 rounded-xl border text-sm font-medium ${nightMode ? 'border-stone-800 text-stone-400 hover:bg-stone-800' : 'border-secondary text-text-sub hover:bg-secondary/50'}`}
            >
              展开更多（共 {recordsInRange.length} 条）
            </button>
          )}
        </div>

        {/* Disclaimer - collapsible */}
        <div className={`mt-2 mb-4 border rounded-xl px-3 py-2 text-[11px] ${nightMode ? 'bg-stone-900 border-stone-800 text-stone-500' : 'bg-amber-50 border-amber-200 text-amber-900'}`}>
          <button
            type="button"
            onClick={() => setShowDisclaimer((v) => !v)}
            className="w-full flex items-center justify-between gap-2 text-left"
          >
            <span className="flex items-center gap-2">
              <AlertCircle size={12} className="flex-shrink-0" />
              本页数据仅供自我观察参考，不作为诊断依据
            </span>
            {showDisclaimer ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
          {showDisclaimer && (
            <p className="mt-2 leading-relaxed pl-5">
              本页所有统计结果仅基于你手动记录的数据，不能反映胎儿的完整情况，也不能用于判断是否一定正常或异常。
              如果你主观上觉得胎动明显异常或身体不适，请尽快联系专业医生或到医院就诊。
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
