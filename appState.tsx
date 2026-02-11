import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { ARTICLES } from './constants';
import { AppPersistedStateV1, ArticleState, KickRecord, ProfileSettings, ReminderSettings } from './types';
import { clamp, computeDueDateFromWeek, loadFromStorage, saveToStorage } from './utils';

const STORAGE_KEY = 'fkc:state:v1';

function makeDefaultProfile(): ProfileSettings {
  const today = new Date();
  const week = 30;
  return {
    nickname: '准妈妈',
    currentWeek: week,
    dueDateISO: computeDueDateFromWeek(today, week),
    doctor: {
      name: '',
      phone: '',
    },
  };
}

function makeDefaultReminders(): ReminderSettings {
  return {
    enabled: true,
    times: ['09:00', '14:00', '21:00'],
  };
}

function makeDefaultArticleState(): Record<string, ArticleState> {
  return Object.fromEntries(
    ARTICLES.map((a) => [a.id, { liked: false, likes: a.likes, views: a.views }])
  );
}

function normalizeState(raw: AppPersistedStateV1 | null): AppPersistedStateV1 {
  const defaults = {
    version: 1 as const,
    profile: makeDefaultProfile(),
    reminders: makeDefaultReminders(),
    kickRecords: [] as KickRecord[],
    articleStateById: makeDefaultArticleState(),
  };

  if (!raw || typeof raw !== 'object') {
    return defaults;
  }

  // Preserve kickRecords even when version mismatch or partial parse - avoid data loss
  const kickRecords = Array.isArray(raw.kickRecords) ? raw.kickRecords : defaults.kickRecords;

  if (raw.version !== 1) {
    return { ...defaults, kickRecords };
  }

  return {
    version: 1,
    profile: raw.profile ?? makeDefaultProfile(),
    reminders: raw.reminders ?? makeDefaultReminders(),
    kickRecords,
    articleStateById: raw.articleStateById ?? makeDefaultArticleState(),
  };
}

export interface AppStateContextValue {
  profile: ProfileSettings;
  reminders: ReminderSettings;
  kickRecords: KickRecord[];
  articles: typeof ARTICLES;
  articleStateById: Record<string, ArticleState>;
  nightMode: boolean;
  toggleNightMode: () => void;
  addKickRecord: (record: KickRecord) => void;
  updateKickRecord: (id: string, patch: Partial<KickRecord>) => void;
  deleteKickRecord: (id: string) => void;
  setCurrentWeek: (week: number) => void;
  updateReminders: (next: ReminderSettings) => void;
  viewArticle: (id: string) => void;
  toggleLikeArticle: (id: string) => void;
  importData: (data: AppPersistedStateV1) => void;
  getAllData: () => AppPersistedStateV1;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [persisted, setPersisted] = useState<AppPersistedStateV1>(() =>
    normalizeState(loadFromStorage<AppPersistedStateV1>(STORAGE_KEY))
  );

  useEffect(() => {
    saveToStorage(STORAGE_KEY, persisted);
  }, [persisted]);

  const value: AppStateContextValue = useMemo(() => {
    const importData = (data: AppPersistedStateV1) => {
        // Simple merge: 
        // 1. Profile/Reminders: Overwrite
        // 2. Records: Merge by ID (prefer incoming?) or just append missing?
        // Let's do: merge records by ID (prefer incoming for updates), keep local if not in incoming?
        // Actually for restore, usually we want "Union".
        // Let's simply concat and de-duplicate by ID.
        setPersisted(prev => {
            const incomingRecords = data.kickRecords || [];
            const existingIds = new Set(prev.kickRecords.map(r => r.id));
            const newRecords = incomingRecords.filter(r => !existingIds.has(r.id));
            const mergedRecords = [...prev.kickRecords, ...newRecords].sort((a, b) => 
                new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
            );

            return {
                ...prev,
                profile: data.profile || prev.profile,
                reminders: data.reminders || prev.reminders,
                kickRecords: mergedRecords,
                // Article states: merge
                articleStateById: { ...prev.articleStateById, ...data.articleStateById }
            };
        });
    };

    const getAllData = () => persisted;

    const addKickRecord = (record: KickRecord) => {
      setPersisted((s) => ({ ...s, kickRecords: [record, ...s.kickRecords] }));
    };

    const updateKickRecord = (id: string, patch: Partial<KickRecord>) => {
      setPersisted((s) => ({
        ...s,
        kickRecords: s.kickRecords.map((r) => (r.id === id ? { ...r, ...patch } : r)),
      }));
    };

    const deleteKickRecord = (id: string) => {
      setPersisted((s) => ({ ...s, kickRecords: s.kickRecords.filter((r) => r.id !== id) }));
    };

    const setCurrentWeek = (week: number) => {
      const w = clamp(Math.round(week), 1, 42);
      const dueDateISO = computeDueDateFromWeek(new Date(), w);
      setPersisted((s) => ({ ...s, profile: { ...s.profile, currentWeek: w, dueDateISO } }));
    };

    const updateReminders = (next: ReminderSettings) => {
      setPersisted((s) => ({
        ...s,
        reminders: {
          enabled: next.enabled,
          times: Array.isArray(next.times) && next.times.length > 0 ? next.times.slice(0, 5) : makeDefaultReminders().times,
        },
      }));
    };

    const viewArticle = (id: string) => {
      setPersisted((s) => ({
        ...s,
        articleStateById: {
          ...s.articleStateById,
          [id]: {
            liked: s.articleStateById[id]?.liked ?? false,
            likes: s.articleStateById[id]?.likes ?? 0,
            views: (s.articleStateById[id]?.views ?? 0) + 1,
          },
        },
      }));
    };

    const toggleLikeArticle = (id: string) => {
      setPersisted((s) => {
        const prev = s.articleStateById[id] ?? { liked: false, likes: 0, views: 0 };
        const liked = !prev.liked;
        return {
          ...s,
          articleStateById: {
            ...s.articleStateById,
            [id]: {
              ...prev,
              liked,
              likes: Math.max(0, prev.likes + (liked ? 1 : -1)),
            },
          },
        };
      });
    };

    const toggleNightMode = () => {
        setPersisted(s => ({ ...s, nightMode: !s.nightMode }));
    };

    return {
      profile: persisted.profile,
      reminders: persisted.reminders,
      kickRecords: persisted.kickRecords,
      articles: ARTICLES,
      articleStateById: persisted.articleStateById,
      nightMode: persisted.nightMode ?? false,
      toggleNightMode,
      addKickRecord,
      updateKickRecord,
      deleteKickRecord,
      setCurrentWeek,
      updateReminders,
      viewArticle,
      toggleLikeArticle,
      importData,
      getAllData,
    };
  }, [persisted]);

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) {
    throw new Error('useAppState must be used within AppStateProvider');
  }
  return ctx;
}
