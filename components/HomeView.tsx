import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Baby, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, HelpCircle, Hourglass, Info, Plus, Settings, StopCircle, X, Maximize, Zap, Eye, EyeOff, Minimize as MinimizeIcon } from 'lucide-react';
import { useAppState } from '../appState';
import { ConfirmModal } from './ConfirmModal';
import { AllRecordsModal } from './monitor/AllRecordsModal';
import { RecordEditorModal } from './monitor/RecordEditorModal';
import { WeekSettingsModal } from './monitor/WeekSettingsModal';
import { KickRecord } from '../types';
import { addDays, formatHM, isSameDay, startOfDay } from '../utils';

const HELP_TIPS: Array<{ title: string; body: React.ReactNode }> = [
  {
    title: '如何数胎动？',
    body: (
      <div className="space-y-2">
        <p>建议每天早中晚固定时间各监测 1 小时。</p>
        <p>尽量选择饭后、安静、放松的时间段进行，更容易感受到胎动。</p>
      </div>
    ),
  },
  {
    title: '怎么算一次胎动？',
    body: (
      <div className="space-y-2">
        <p>
          <strong>5 分钟内连续胎动计为 1 次</strong>，避免把同一波连续活动重复计数。
        </p>
        <p>如果 1 小时内明显少于 3 次，或与平时差异很大，请及时就医咨询。</p>
      </div>
    ),
  },
  {
    title: '什么姿势更容易感受？',
    body: (
      <div className="space-y-2">
        <p>推荐侧卧（尤其左侧卧）或半躺，双腿微屈，手放在腹部感受。</p>
        <p>避免走动、说话或分心，专注感受宝宝的踢、顶、翻滚等动作。</p>
      </div>
    ),
  },
  {
    title: '数胎动的小技巧',
    body: (
      <div className="space-y-2">
        <p>从“第一下明显胎动”开始计时计数，规律记录更容易发现变化。</p>
        <p>这页的“记一次胎动”支持自动过滤频繁误触，记录更接近真实感受。</p>
      </div>
    ),
  },
];

export const HomeView: React.FC = () => {
  const {
    profile,
    reminders,
    kickRecords,
    addKickRecord,
    updateKickRecord,
    deleteKickRecord,
    setCurrentWeek,
    updateReminders,
    nightMode,
    toggleNightMode,
  } = useAppState();

  const [isMonitoring, setIsMonitoring] = useState(false);
  const [kickCount, setKickCount] = useState(0);
  const [mode, setMode] = useState<'timer' | 'count_to_ten'>('timer');
  const [timeLeft, setTimeLeft] = useState(3600); // 1 hour in seconds
  const [elapsedTime, setElapsedTime] = useState(0); // For count_to_ten mode
  const [showRipple, setShowRipple] = useState(false);
  const [startTime, setStartTime] = useState<number>(Date.now());
  const [blindMode, setBlindMode] = useState(false);
  
  const [showMergedWarning, setShowMergedWarning] = useState(false);
  const [comboCount, setComboCount] = useState(0);
  const [showComboIndicator, setShowComboIndicator] = useState(false);

  const lastKickTimeRef = useRef<number>(0);
  const lastValidKickTimeRef = useRef<number>(0);
  
  const [showWeekSettings, setShowWeekSettings] = useState(false);
  const [showAllRecords, setShowAllRecords] = useState(false);
  const [editingRecord, setEditingRecord] = useState<KickRecord | null>(null);
  const [creating, setCreating] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<KickRecord | null>(null);

  const [helpIndex, setHelpIndex] = useState(0);
  const [helpPaused, setHelpPaused] = useState(false);
  const [showIntro, setShowIntro] = useState(() => {
    try {
      if (typeof window === 'undefined') return true;
      return window.localStorage.getItem('fkc:introDismissed') !== '1';
    } catch {
      return true;
    }
  });
  const [showTipsOpen, setShowTipsOpen] = useState(false);

  useEffect(() => {
    if (helpPaused) return;
    const t = window.setInterval(() => {
      setHelpIndex((i) => (i + 1) % HELP_TIPS.length);
    }, 20000);
    return () => window.clearInterval(t);
  }, [helpPaused]);

  // Timer logic
  useEffect(() => {
    let interval: number;
    if (isMonitoring) {
      interval = window.setInterval(() => {
        if (mode === 'timer') {
          if (timeLeft > 0) setTimeLeft((prev) => prev - 1);
        } else {
          setElapsedTime((prev) => prev + 1);
        }
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isMonitoring, timeLeft, mode]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getWeeklyDescription = (week: number) => {
    if (week < 24) {
        return "胎动感觉像小鱼游动或蝴蝶扇翅，轻柔而奇妙。";
    } else if (week < 28) {
        return "宝宝活动变得频繁有力，你可能会感觉到有规律的跳动。";
    } else if (week <= 32) {
        return "这个阶段宝宝力气变大，你会感到明显的踢踹感。";
    } else if (week <= 36) {
        return "宝宝体型变大，宫内空间减小，你会感觉到大幅度的翻滚。";
    } else {
        return "临近预产期，胎动频率可能略微降低，但依然强有力。";
    }
  };

  const getTrimesterLabel = (week: number) => {
      if (week < 14) return "孕早期";
      if (week < 28) return "孕中期";
      return "孕晚期";
  };

  const getWeeklyTip = (week: number) => {
      if (week < 14) {
        return "这个阶段胎动可能还不算特别规律，感觉到轻微的“翻泡泡”或“蝴蝶扇翅”都很正常。比起频繁数胎动，更重要的是好好休息、均衡饮食。";
      }
      if (week < 28) {
        return "可以尝试每天选择 1–2 个相对固定的时间段来感受胎动，例如饭后或睡前，慢慢熟悉自己宝宝爱动的节奏。";
      }
      if (week <= 36) {
        return "孕晚期数胎动更重要。若你觉得胎动和“自己平时”相比明显变少或持续不安稳，别犹豫，优先联系产科医生或到医院评估。";
      }
      return "临近预产期，情绪难免紧张。数胎动时尽量找一段安静的时间，放松呼吸，专注和宝宝的小互动，有任何不安随时咨询医生。";
  };

  const getTimeLabel = (date: Date) => {
      const hour = date.getHours();
      if (hour >= 5 && hour < 11) return "早间记录";
      if (hour >= 11 && hour < 13) return "午间记录";
      if (hour >= 13 && hour < 18) return "午后记录";
      if (hour >= 18 && hour < 23) return "晚间记录";
      return "深夜记录";
  };

  const handleFinishMonitoring = (autoCount?: number, autoElapsed?: number) => {
    // Safety check: ensure autoCount is a number if provided (prevent Event object leak)
    const validAutoCount = typeof autoCount === 'number' ? autoCount : undefined;
    const finalCount = validAutoCount ?? kickCount;
    const finalElapsed = (typeof autoElapsed === 'number' ? autoElapsed : undefined) ?? (mode === 'timer' ? 3600 - timeLeft : elapsedTime);
    
    const minutes = Math.max(1, Math.ceil(finalElapsed / 60));
    let durationText = '';
    
    if (mode === 'timer') {
      durationText = minutes < 60 ? `${minutes}分钟${finalCount}次` : `1小时${finalCount}次`;
    } else {
      durationText = `数${finalCount}次耗时${minutes}分`;
    }

    const newRecord: KickRecord = {
        id: Date.now().toString(),
        timestamp: new Date(startTime).toISOString(),
        duration: durationText,
        count: finalCount,
        status: 'completed',
        label: getTimeLabel(new Date(startTime)),
        targetMet: mode === 'timer' ? finalCount >= 3 : finalElapsed <= 7200, // < 2 hours for 10 kicks is generally good
        elapsedSeconds: clampSeconds(finalElapsed),
        mode
    };

    addKickRecord(newRecord);
    setIsMonitoring(false);
    setKickCount(0);
    setTimeLeft(3600);
    setElapsedTime(0);
  };

  const clampSeconds = (s: number) => {
    if (!Number.isFinite(s)) return 60;
    return Math.min(6 * 3600, Math.max(60, Math.round(s)));
  };

  const [touchRipple, setTouchRipple] = useState<{x: number, y: number, id: number} | null>(null);

  const handleKick = (e?: React.MouseEvent | React.TouchEvent) => {
    // Prevent event bubbling if triggered from blind mode overlay
    if (e) {
        e.stopPropagation();
    }

    // Handle touch ripple position
    if (e && blindMode) {
        let clientX, clientY;
        if ('touches' in e && e.touches.length > 0) {
            clientX = e.touches[0].clientX;
            clientY = e.touches[0].clientY;
        } else if ('clientX' in e) {
            clientX = (e as React.MouseEvent).clientX;
            clientY = (e as React.MouseEvent).clientY;
        }
        
        if (clientX !== undefined && clientY !== undefined) {
            setTouchRipple({ x: clientX, y: clientY, id: Date.now() });
            // Clear ripple after animation
            setTimeout(() => setTouchRipple(null), 600);
        }
    }

    const now = Date.now();

    // Throttle logic: Ignore clicks within 1.0 seconds to filter rapid accidental taps
    if (isMonitoring && now - lastKickTimeRef.current < 1000) {
        return;
    }
    lastKickTimeRef.current = now;

    // Smart Anti-jitter Logic: Group kicks within 5 minutes
    if (isMonitoring && now - lastValidKickTimeRef.current < 5 * 60 * 1000) {
        // Continuous movement detected - Log as combo
        if (navigator.vibrate) navigator.vibrate(50); // Feedback: Subtle tick for combo

        setShowMergedWarning(true);
        setTimeout(() => setShowMergedWarning(false), 2500);

        setComboCount(prev => prev + 1);
        setShowComboIndicator(true);
        setTimeout(() => setShowComboIndicator(false), 2500);
        return;
    }

    // Valid new kick
    lastValidKickTimeRef.current = now;
    if (navigator.vibrate) navigator.vibrate(200); // Feedback: Strong thud for new kick
    setComboCount(1); // Reset combo count for new group

    let nextCount = 1;

    if (!isMonitoring) {
        setIsMonitoring(true);
        setTimeLeft(3600);
        setElapsedTime(0);
        setKickCount(1);
        setStartTime(now);
        // lastValidKickTimeRef is already set above
        nextCount = 1;
    } else {
        setKickCount((prev) => {
            nextCount = prev + 1;
            return nextCount;
        });
    }
    
    // Check auto-finish for count_to_ten
    // Use requestAnimationFrame or setTimeout to ensure state updates are processed if needed, 
    // but critically, ensure we pass current values, not stale closures.
    // Actually, handleFinishMonitoring needs the *latest* elapsedTime.
    // When called from here, elapsedTime (state) is from the *current* render cycle.
    // But since we just updated kickCount, next render will have new count.
    // However, elapsedTime updates via timer every second.
    // We can just use the current 'elapsedTime' state variable which is reasonably accurate.
    
    if (mode === 'count_to_ten' && nextCount >= 10) {
        // Clear any existing timer to stop updates
        setIsMonitoring(false); 
        // We set isMonitoring false immediately to prevent further timer ticks or kicks
        // Then finish up.
        
        // Use a small delay to let the user see the "10"
        setTimeout(() => {
            // We pass nextCount explicitly. 
            // We also pass the current elapsedTime. 
            // Note: If the timer ticked during this delay, we might miss 1s, but it's acceptable.
            handleFinishMonitoring(nextCount, elapsedTime);
        }, 500);
    }
    
    // Trigger ripple animation
    setShowRipple(true);
    setTimeout(() => setShowRipple(false), 500);
  };

  // Prepare display records
  const currentRecord: KickRecord | null = isMonitoring ? {
      id: 'current',
      timestamp: new Date(startTime).toISOString(),
      duration: '进行中...',
      count: kickCount,
      status: 'ongoing',
      label: getTimeLabel(new Date(startTime)),
      targetMet: false
  } : null;

  const todayRecords = useMemo(() => {
    const today = startOfDay(new Date());
    return kickRecords.filter((r) => isSameDay(new Date(r.timestamp), today));
  }, [kickRecords]);

  const displayRecords = currentRecord ? [currentRecord, ...todayRecords] : todayRecords;

  const { lastSessionCount, weekAvgPerSession, weekSessions } = useMemo(() => {
    const today = startOfDay(new Date());
    const from = addDays(today, -6);
    const to = addDays(today, 1);

    const inRange = kickRecords.filter((r) => {
      const d = new Date(r.timestamp);
      return d >= from && d < to && r.status === 'completed';
    });

    const totalKicks = inRange.reduce((sum, r) => sum + (r.count ?? 0), 0);
    const sessions = inRange.length;
    const avgPerSession = sessions > 0 ? totalKicks / sessions : 0;

    const todayCompleted = todayRecords.filter((r) => r.status === 'completed');
    const last = todayCompleted.length > 0 ? todayCompleted[0].count : null;

    return {
      lastSessionCount: last,
      weekAvgPerSession: avgPerSession,
      weekSessions: sessions,
    };
  }, [kickRecords, todayRecords]);

  const reminderHint = useMemo(() => {
    if (!reminders.enabled) return null;
    const now = new Date();
    if (todayRecords.length > 0) return null;
    const hm = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    const [h, m] = hm.split(':').map((v) => Number(v));
    const nowMinutes = (h ?? 0) * 60 + (m ?? 0);
    const hit = reminders.times.some((t) => {
      const [th, tm] = t.split(':').map((v) => Number(v));
      const target = (th ?? 0) * 60 + (tm ?? 0);
      return Math.abs(target - nowMinutes) <= 5;
    });
    return hit ? '到点了，建议开始一次 1 小时胎动监测' : null;
  }, [reminders.enabled, reminders.times, todayRecords.length]);

  return (
    <div className={`flex flex-col h-full relative transition-colors duration-500 ${nightMode ? 'bg-stone-950' : ''}`}>
      {showWeekSettings ? (
        <WeekSettingsModal
          initialWeek={profile.currentWeek}
          reminders={reminders}
          onClose={() => setShowWeekSettings(false)}
          onSave={(w) => setCurrentWeek(w)}
          onSaveReminders={(next) => updateReminders(next)}
        />
      ) : null}

      {creating ? (
        <RecordEditorModal
          title="新增记录"
          onClose={() => setCreating(false)}
          onSave={(r) => {
            addKickRecord(r);
            setCreating(false);
          }}
        />
      ) : null}

      {editingRecord ? (
        <RecordEditorModal
          title="编辑记录"
          initial={editingRecord}
          onClose={() => setEditingRecord(null)}
          onSave={(r) => {
            updateKickRecord(r.id, r);
            setEditingRecord(null);
          }}
        />
      ) : null}

      {showAllRecords ? (
        <AllRecordsModal
          records={kickRecords}
          onClose={() => setShowAllRecords(false)}
          onEdit={(r) => setEditingRecord(r)}
          onDelete={(r) => setConfirmDelete(r)}
        />
      ) : null}

      {confirmDelete ? (
        <ConfirmModal
          title="删除记录"
          message={`确定删除“${confirmDelete.label}”（${formatHM(confirmDelete.timestamp)} · ${confirmDelete.duration}）吗？`}
          confirmText="删除"
          onConfirm={() => deleteKickRecord(confirmDelete.id)}
          onClose={() => setConfirmDelete(null)}
        />
      ) : null}

      {/* Header - Simplified */}
      <header className="px-6 pt-6 pb-2 relative flex items-start justify-between">
        <div>
          <span className={`inline-block py-0.5 px-2 rounded-full bg-secondary text-primary-dark text-[10px] font-bold uppercase tracking-wider mb-1 ${nightMode ? 'opacity-70' : ''}`}>
            {getTrimesterLabel(profile.currentWeek)}
          </span>
          <h1 className={`text-3xl font-bold mb-1 ${nightMode ? 'text-stone-200' : 'text-text-main'}`}>孕{profile.currentWeek}周</h1>
          <p className={`text-xs leading-relaxed max-w-[300px] ${nightMode ? 'text-stone-400' : 'text-text-sub'}`}>
            {getWeeklyDescription(profile.currentWeek)}
          </p>
        </div>
        <div className="flex items-center gap-1 -mr-2">
            <button
                onClick={toggleNightMode}
                className={`p-2 rounded-full transition-colors ${nightMode ? 'text-rose-300 hover:bg-stone-800' : 'hover:bg-secondary text-text-sub'}`}
            >
                {nightMode ? <Zap size={20} className="fill-current" /> : <EyeOff size={20} />}
            </button>
            <button
            onClick={() => setShowWeekSettings(true)}
            className={`p-2 rounded-full transition-colors ${nightMode ? 'text-rose-300 hover:bg-stone-800' : 'hover:bg-secondary text-text-sub'}`}
            >
            <Settings size={22} />
            </button>
        </div>
      </header>

      {reminderHint ? (
        <div className="px-6 mt-3">
          <div className="bg-gradient-to-r from-secondary to-white border border-secondary rounded-2xl p-4 flex items-start justify-between">
            <div>
              <div className="text-xs font-bold text-primary-dark">提醒</div>
              <div className="text-sm text-text-main mt-1">{reminderHint}</div>
            </div>
            <button
              onClick={() => setCreating(true)}
              className="shrink-0 ml-3 px-3 py-2 rounded-xl bg-white border border-secondary hover:bg-secondary/30 transition-colors text-xs font-semibold text-primary-dark"
            >
              立即记录
            </button>
          </div>
        </div>
      ) : null}

      {/* Action area - 开始数胎动 (first screen primary CTA) */}
      <div className="flex flex-col items-center justify-start relative px-6 pt-2 pb-2 shrink-0">
        <h2 className={`text-lg font-semibold mb-3 w-full text-center ${nightMode ? 'text-stone-200' : 'text-text-main'}`}>
          开始数胎动
        </h2>
        {/* Mode Switcher - Compact Tabs */}
        {!isMonitoring && (
          <div className={`flex p-1 rounded-full mb-4 relative z-10 ${nightMode ? 'bg-stone-900' : 'bg-secondary/30'}`}>
            <button
              onClick={() => setMode('timer')}
              className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all ${
                mode === 'timer'
                  ? (nightMode ? 'bg-stone-800 text-stone-200 shadow-sm' : 'bg-white text-primary-dark shadow-sm')
                  : (nightMode ? 'text-stone-500 hover:text-stone-300' : 'text-text-sub hover:text-text-main')
              }`}
            >
              限时计数
            </button>
            <button
              onClick={() => setMode('count_to_ten')}
              className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all ${
                mode === 'count_to_ten'
                  ? (nightMode ? 'bg-stone-800 text-stone-200 shadow-sm' : 'bg-white text-primary-dark shadow-sm')
                  : (nightMode ? 'text-stone-500 hover:text-stone-300' : 'text-text-sub hover:text-text-main')
              }`}
            >
              数到10次
            </button>
          </div>
        )}

        {/* Blind Mode Toggle */}
        {isMonitoring && !blindMode && (
             <button
                onClick={() => setBlindMode(true)}
                className="mb-6 px-4 py-2 rounded-full bg-secondary/30 text-primary-dark text-xs font-bold flex items-center gap-2 hover:bg-secondary/50 transition-colors"
             >
                <Maximize size={16} />
                开启全屏盲操模式
             </button>
        )}

        {/* Blind Mode Overlay */}
        {blindMode && isMonitoring && (
            <div 
                className="fixed inset-0 z-[100] w-full max-w-md mx-auto bg-slate-900 flex flex-col items-center justify-center text-white touch-none select-none overscroll-none overflow-hidden"
                style={{
                    background: 'radial-gradient(circle at center, #1e293b 0%, #020617 100%)'
                }}
                onClick={handleKick}
                onTouchStart={(e) => {
                    if (e.target instanceof HTMLElement && e.target.closest('button')) return;
                    handleKick(e);
                }}
            >
                {/* Touch Ripple Effect */}
                {touchRipple && (
                    <div 
                        className="absolute rounded-full bg-white/10 pointer-events-none animate-ping"
                        style={{
                            left: touchRipple.x,
                            top: touchRipple.y,
                            width: '150px',
                            height: '150px',
                            transform: 'translate(-50%, -50%)'
                        }}
                    />
                )}

                {/* Exit Button - Top Right */}
                <div className="absolute top-6 right-6 z-50">
                     <button 
                        onClick={(e) => {
                            e.stopPropagation();
                            setBlindMode(false);
                        }}
                        className="flex items-center gap-2 bg-white/10 backdrop-blur-md pl-3 pr-4 py-2 rounded-full text-sm font-medium text-white/80 active:bg-white/20 transition-all border border-white/5"
                     >
                        <MinimizeIcon size={18} /> 
                        <span>退出</span>
                     </button>
                </div>

                <div className="flex flex-col items-center pointer-events-none px-6 text-center w-full relative z-10">
                     <div className="relative">
                        <div className="text-[12rem] font-light font-display tracking-tighter leading-none text-white drop-shadow-2xl">
                            {kickCount}
                        </div>
                        {showComboIndicator && comboCount > 1 && (
                            <div className="absolute -right-4 bottom-8 animate-in fade-in slide-in-from-bottom-4 duration-300 flex flex-col items-end gap-1">
                                <div className="bg-amber-500 text-white text-lg font-bold px-3 py-1 rounded-full shadow-lg border-2 border-slate-900 flex items-center gap-1">
                                    <Zap size={14} className="fill-current" />
                                    <span>+{comboCount - 1}</span>
                                </div>
                                <span className="text-xs text-white/60">5分钟内连续胎动已合并</span>
                            </div>
                        )}
                        <div className="absolute -right-8 top-8 text-white/20">
                            <Baby size={48} strokeWidth={1} />
                        </div>
                     </div>
                     
                     <span className="text-xl font-medium text-white/50 tracking-[0.2em] uppercase mt-4 mb-16 border-t border-white/10 pt-4 w-32 text-center">
                        {mode === 'timer' ? '有效胎动' : '/ 10 次'}
                     </span>

                     <div className="absolute bottom-[-150px] left-0 right-0 flex flex-col items-center opacity-40">
                        <div className="w-24 h-24 rounded-full border border-white/20 flex items-center justify-center animate-pulse">
                            <div className="w-2 h-2 rounded-full bg-white/50"></div>
                        </div>
                        <span className="text-xs text-white/40 mt-4 tracking-widest">任意位置轻触记录</span>
                     </div>
                </div>
            </div>
        )}

        {/* Big Button - Adjusted size */}
        <div className="relative w-72 h-72 flex flex-col items-center justify-center mb-4 shrink-0">
          {isMonitoring && (
            <>
              <div className="absolute inset-0 bg-secondary rounded-full animate-ping opacity-75 duration-[3000ms] pointer-events-none"></div>
              <div className="absolute inset-4 bg-primary/20 rounded-full animate-pulse duration-[4000ms] pointer-events-none"></div>
            </>
          )}
          <button
            onClick={handleKick}
            className={`
                relative w-56 h-56 rounded-full 
                shadow-[0_20px_40px_rgba(255,158,170,0.3)] hover:shadow-[0_20px_50px_rgba(255,158,170,0.5)] 
                active:scale-95 transition-all duration-300 flex flex-col items-center justify-center group z-10 
                border-4 ${showRipple ? 'animate-ripple' : ''}
                ${nightMode 
                    ? 'bg-stone-900 border-stone-800 shadow-none' 
                    : 'bg-gradient-to-br from-primary to-primary-dark border-white'
                }
            `}
          >
            {isMonitoring ? (
                showMergedWarning ? (
                    <div className="flex flex-col items-center animate-pulse">
                        <span className={`text-2xl font-bold font-display text-center leading-tight ${nightMode ? 'text-rose-300' : 'text-white'}`}>5 分钟内仅统计一次</span>
                        <span className={`font-medium text-sm tracking-wide mt-1 ${nightMode ? 'text-stone-400' : 'text-white/90'}`}>连续胎动已自动合并</span>
                    </div>
                ) : (
                    <div className="flex flex-col items-center animate-grow">
                        <span className={`text-6xl font-bold font-display drop-shadow-md ${nightMode ? 'text-rose-300' : 'text-white'}`}>{kickCount}</span>
                        <span className={`font-medium text-lg tracking-wide mt-1 ${nightMode ? 'text-stone-400' : 'text-white/90'}`}>
                            {mode === 'count_to_ten' ? '/ 10 次' : '次有效胎动'}
                        </span>
                    </div>
                )
            ) : (
                <>
                    <Baby size={52} className={`mb-2 group-hover:scale-110 transition-transform ${nightMode ? 'text-rose-300' : 'text-white'}`} />
                    <span className={`font-bold text-xl tracking-tight ${nightMode ? 'text-stone-200' : 'text-white'}`}>
                        {mode === 'count_to_ten' ? '开始数10次' : '记一次胎动'}
                    </span>
                </>
            )}
          </button>
        </div>

        {/* Timer and Stop Button Group */}
        <div className="w-full flex justify-center items-stretch gap-3 mb-4 px-2 relative z-20 shrink-0">
          {/* Timer Card */}
          <div className={`flex-[1.2] border rounded-3xl p-4 flex flex-col items-center justify-center text-center shadow-sm h-24
            ${nightMode ? 'bg-stone-900/50 border-stone-800' : 'bg-background-light border-secondary'}
          `}>
            <span className={`text-[10px] uppercase font-bold tracking-wider mb-0.5 ${nightMode ? 'text-stone-500' : 'text-text-sub'}`}>
                {mode === 'timer' ? '剩余时间' : '已用时间'}
            </span>
            <div className={`flex items-center gap-1.5 my-0.5 ${nightMode ? 'text-stone-200' : 'text-text-main'}`}>
              <Hourglass size={18} className={`${nightMode ? 'text-rose-300' : 'text-primary'}`} />
              <span className="text-2xl font-bold font-display">
                {formatTime(mode === 'timer' ? timeLeft : elapsedTime)}
              </span>
            </div>
            <span className={`text-[10px] ${nightMode ? 'text-stone-500' : 'text-text-sub'}`}>
                {mode === 'timer' ? '1小时倒计时' : '记录数满10次耗时'}
            </span>
          </div>
          
          {/* Stop Button (conditionally rendered) */}
          {isMonitoring && (
            <button
                onClick={() => handleFinishMonitoring()}
                className={`flex-1 border rounded-3xl p-4 flex flex-col items-center justify-center text-center shadow-sm transition-all group h-24
                    ${nightMode 
                        ? 'bg-stone-900 border-stone-800 hover:bg-stone-800' 
                        : 'bg-white border-primary/30 hover:bg-secondary/50 active:bg-secondary'
                    }
                `}
            >
                <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-1 transition-colors
                    ${nightMode ? 'bg-stone-800 text-rose-300 group-hover:bg-stone-700' : 'bg-secondary/50 text-primary-dark group-hover:bg-primary group-hover:text-white'}
                `}>
                    <StopCircle size={20} />
                </div>
                <div className="flex flex-col">
                     <span className={`text-xs font-bold ${nightMode ? 'text-stone-200' : 'text-primary-dark'}`}>结束监测</span>
                     <span className={`text-[10px] mt-0.5 ${nightMode ? 'text-stone-500' : 'text-text-sub/70'}`}>保存本次记录</span>
                </div>
            </button>
          )}
        </div>

        {/* List Section - Fixed height to avoid overflow */}
        <div className="w-full flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="flex justify-between items-center mb-3 px-2">
            <h3 className={`font-semibold text-lg ${nightMode ? 'text-stone-200' : 'text-text-main'}`}>今日记录</h3>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setCreating(true)}
                className={`text-xs font-semibold hover:underline flex items-center gap-1 ${nightMode ? 'text-rose-300' : 'text-primary-dark'}`}
              >
                <Plus size={14} /> 新增
              </button>
              <button
                onClick={() => setShowAllRecords(true)}
                className={`text-xs font-medium hover:underline ${nightMode ? 'text-rose-300' : 'text-primary-dark'}`}
              >
                查看全部
              </button>
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto pr-1 space-y-3 custom-scrollbar max-h-[180px]">
            {displayRecords.map((record) => (
               <div 
                key={record.id}
                className={`flex items-center justify-between p-3 rounded-xl border transition-colors group
                    ${record.status === 'ongoing' 
                        ? (nightMode ? 'bg-stone-900/50 border-stone-800' : 'bg-background-light border-secondary hover:border-primary/30')
                        : (nightMode ? 'bg-stone-950 border-stone-800 opacity-60' : 'bg-white border-secondary hover:border-primary/30 opacity-60')
                    }
                `}
               >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors
                     ${record.status === 'ongoing' 
                        ? (nightMode ? 'bg-stone-800 text-rose-300' : 'bg-secondary text-primary-dark group-hover:bg-primary group-hover:text-white')
                        : (nightMode ? 'bg-stone-900 text-stone-600' : 'bg-slate-100 text-slate-400')
                     }
                  `}>
                     <Baby size={20} />
                  </div>
                  <div className="flex flex-col">
                    <span className={`font-medium ${nightMode ? 'text-stone-200' : 'text-text-main'}`}>{record.label}</span>
                    <span className={`text-xs ${nightMode ? 'text-stone-500' : 'text-text-sub'}`}>{record.duration}</span>
                  </div>
                </div>
                <span className={`text-sm font-semibold font-display ${nightMode ? 'text-stone-400' : 'text-text-sub'}`}>
                    {formatHM(record.timestamp)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="px-2 mb-1">
        <p className={`text-[11px] max-w-[340px] text-pretty ${nightMode ? 'text-stone-600' : 'text-text-sub'}`}>
          {todayRecords.filter((r) => r.status === 'completed').length === 0
            ? '今天还没有记录，建议找一个你比较放松、能安静 1 小时的时间来数一次胎动。'
            : todayRecords.filter((r) => r.status === 'completed').length === 1
            ? '今天已经有 1 次记录，如有精力，可以在晚上或宝宝平时更爱动的时段再记录一次。'
            : '今天已经有多次记录啦，辛苦了。后续可以根据自己的精力和医生建议灵活调整频率。'}
        </p>
      </div>

      {/* Collapsible 小贴士与建议 - default collapsed so first screen stays action-focused */}
      <div className="px-6 pb-6">
        <button
          type="button"
          onClick={() => setShowTipsOpen((v) => !v)}
          className={`w-full border rounded-2xl px-4 py-3 flex items-center justify-between gap-2 text-left transition-colors
            ${nightMode ? 'bg-stone-900/50 border-stone-800 hover:bg-stone-900' : 'bg-white border-secondary hover:bg-secondary/20'}
          `}
        >
          <span className={`font-medium flex items-center gap-2 ${nightMode ? 'text-stone-200' : 'text-text-main'}`}>
            <HelpCircle size={18} className={nightMode ? 'text-rose-300' : 'text-primary'} />
            小贴士与建议
          </span>
          {showTipsOpen ? <ChevronUp size={20} className={nightMode ? 'text-stone-400' : 'text-text-sub'} /> : <ChevronDown size={20} className={nightMode ? 'text-stone-400' : 'text-text-sub'} />}
        </button>
        {showTipsOpen && (
          <div className={`mt-2 border rounded-2xl overflow-hidden ${nightMode ? 'bg-stone-900/50 border-stone-800' : 'bg-white border-secondary'}`}>
            {/* 第一次用？ - updated copy, dismissible */}
            {showIntro && (
              <div className="px-4 py-3 flex items-start gap-3 border-b border-secondary/50 relative">
                <Info size={18} className={`mt-0.5 shrink-0 ${nightMode ? 'text-rose-300' : 'text-primary'}`} />
                <div className="pr-8">
                  <div className={`font-semibold text-sm mb-1 ${nightMode ? 'text-stone-200' : 'text-text-main'}`}>第一次用？</div>
                  <p className={`text-xs leading-relaxed ${nightMode ? 'text-stone-400' : 'text-text-sub'}`}>
                    点下方大按钮开始记录；感觉宝宝动一下就点一下。建议每天固定时间数 1 小时。
                  </p>
                </div>
                <button
                  type="button"
                  className={`absolute top-2 right-2 p-1.5 rounded-full transition-colors ${nightMode ? 'text-rose-300 hover:bg-stone-800' : 'hover:bg-secondary text-text-sub'}`}
                  onClick={() => {
                    setShowIntro(false);
                    try { window.localStorage.setItem('fkc:introDismissed', '1'); } catch {}
                  }}
                >
                  <X size={16} />
                </button>
              </div>
            )}
            {/* 如何数胎动？ - help tips carousel */}
            <div className="p-4">
              <div className={`font-medium mb-2 ${nightMode ? 'text-stone-200' : 'text-text-main'}`}>{HELP_TIPS[helpIndex]?.title}</div>
              <div className={`text-sm leading-relaxed ${nightMode ? 'text-stone-400' : 'text-text-sub'}`}>{HELP_TIPS[helpIndex]?.body}</div>
              <div className="flex items-center justify-between mt-3">
                <div className="flex items-center gap-1">
                  {HELP_TIPS.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setHelpIndex(idx)}
                      className={`h-1.5 rounded-full transition-all ${idx === helpIndex ? (nightMode ? 'w-6 bg-rose-300' : 'w-6 bg-primary/70') : (nightMode ? 'w-2 bg-stone-800' : 'w-2 bg-secondary')}`}
                      aria-label={`第${idx + 1}条`}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-1" onMouseEnter={() => setHelpPaused(true)} onMouseLeave={() => setHelpPaused(false)}>
                  <button type="button" onClick={() => setHelpIndex((i) => (i - 1 + HELP_TIPS.length) % HELP_TIPS.length)} className={`p-2 rounded-full ${nightMode ? 'hover:bg-stone-800 text-stone-500' : 'hover:bg-secondary/60 text-text-sub'}`} aria-label="上一条"><ChevronLeft size={20} /></button>
                  <button type="button" onClick={() => setHelpIndex((i) => (i + 1) % HELP_TIPS.length)} className={`p-2 rounded-full ${nightMode ? 'hover:bg-stone-800 text-stone-500' : 'hover:bg-secondary/60 text-text-sub'}`} aria-label="下一条"><ChevronRight size={20} /></button>
                </div>
              </div>
            </div>
            {/* 建议从今天开始… / 近 7 天统计 */}
            <div className={`px-4 py-3 flex items-start gap-3 text-xs leading-relaxed border-t border-secondary/50
              ${nightMode ? 'text-stone-400' : 'text-text-sub'}
            `}>
              <Hourglass size={16} className={`mt-0.5 shrink-0 ${nightMode ? 'text-rose-300' : 'text-primary'}`} />
              <div>
                {weekSessions === 0 ? (
                  <p>建议从今天开始，选择每天相对固定的 1 小时来数胎动，连续记录几天后，这里会帮你对比自己宝宝的平时节奏变化。</p>
                ) : (
                  <>
                    <p className="mb-1">
                      近 7 天内共完成 <span className={`font-semibold ${nightMode ? 'text-stone-200' : 'text-text-main'}`}>{weekSessions}</span> 次监测，每次平均约{' '}
                      <span className={`font-semibold ${nightMode ? 'text-stone-200' : 'text-text-main'}`}>{Number.isFinite(weekAvgPerSession) ? weekAvgPerSession.toFixed(1) : '0.0'}</span> 次胎动。
                      {lastSessionCount != null && <> 最近一条记录为 <span className={`font-semibold ${nightMode ? 'text-stone-200' : 'text-text-main'}`}>{lastSessionCount}</span> 次。</>}
                    </p>
                    <p>这些数字仅帮助你观察自己宝宝的日常规律，不代表医学诊断，如有不适请及时就医。</p>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
