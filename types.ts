export type Tab = 'monitor' | 'stats' | 'wiki';

export interface KickRecord {
  id: string;
  timestamp: string; // ISO string
  duration: string; // e.g. "59:24"
  count: number;
  status: 'completed' | 'ongoing';
  label: string; // "First Set", "Lunch Record"
  targetMet: boolean;
  mode?: 'timer' | 'count_to_ten'; // New field
  elapsedSeconds?: number;
  notes?: string;
}

export interface Article {
  id: string;
  title: string;
  excerpt: string;
  views: number;
  likes: number;
  imageUrl: string;
  category: '数胎动方法' | '孕期饮食' | '产检助手' | '异常预警' | '其他';
  tags: string[];
  content: string;
  /** 参考来源名称，如「胎动管理专家共识（2025）」 */
  sourceName?: string;
  /** 官方页面链接，便于用户跳转阅读 */
  sourceUrl?: string;
}

export interface DailyStat {
  day: string; // "Mon", "Tue"
  count: number;
  isToday: boolean;
  date: string;
}

export interface ReminderSettings {
  enabled: boolean;
  times: string[];
}

export interface DoctorContact {
  name: string;
  phone: string;
}

export interface ProfileSettings {
  nickname: string;
  dueDateISO: string;
  currentWeek: number;
  doctor: DoctorContact;
}

export interface ArticleState {
  liked: boolean;
  views: number;
  likes: number;
}

export interface AppPersistedStateV1 {
  version: 1;
  profile: ProfileSettings;
  reminders: ReminderSettings;
  kickRecords: KickRecord[];
  articleStateById: Record<string, ArticleState>;
  nightMode?: boolean;
}
