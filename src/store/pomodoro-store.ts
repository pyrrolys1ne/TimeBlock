import { create } from 'zustand';

import { sessionRepo, settingsRepo } from '@/db/repositories';
import { useSettingsStore } from '@/store/settings-store';
import { notifyNow } from '@/services/notifications';
import type { PomodoroPhase, PomodoroSession } from '@/types';

export interface ActiveTimer {
  phase: PomodoroPhase;
  state: 'idle' | 'running' | 'paused';
  taskId: string | null;
  /** 当前段计划时长（秒） */
  durationSec: number;
  startedAt: number | null;
  /** running 状态下的绝对结束时间戳 */
  deadline: number | null;
  /** paused/idle 状态下的剩余毫秒 */
  remainingMs: number;
  /** 自上次长休息以来完成的专注段数 */
  focusCount: number;
}

const ACTIVE_KEY = 'pomodoro_active';

function freshActive(): ActiveTimer {
  return {
    phase: 'focus',
    state: 'idle',
    taskId: null,
    durationSec: 25 * 60,
    startedAt: null,
    deadline: null,
    remainingMs: 25 * 60 * 1000,
    focusCount: 0,
  };
}

/** 根据设置计算某阶段的时长（秒） */
function phaseDuration(phase: PomodoroPhase, focusCount: number): number {
  const s = useSettingsStore.getState().settings;
  if (phase === 'focus') return s.focusMin * 60;
  const isLong = focusCount > 0 && focusCount % s.longBreakEvery === 0;
  return (isLong ? s.longBreakMin : s.breakMin) * 60;
}

function persist(active: ActiveTimer): Promise<void> {
  return settingsRepo.saveJson(ACTIVE_KEY, active);
}

interface PomodoroState {
  active: ActiveTimer;
  sessions: PomodoroSession[];
  hydrated: boolean;
  hydrate: () => Promise<void>;
  /** 开始/恢复当前段计时 */
  start: () => Promise<void>;
  pause: () => Promise<void>;
  /** 停止并重置当前段（不记录） */
  reset: () => Promise<void>;
  /** 跳过当前段（不记录，直接切换） */
  skip: () => Promise<void>;
  /** 到期自动完成（记录会话并切换阶段） */
  finishAuto: () => Promise<void>;
  setTaskId: (taskId: string | null) => Promise<void>;
  /** 计算当前剩余毫秒（running 时基于 deadline） */
  remainingMsNow: () => number;
}

export const usePomodoroStore = create<PomodoroState>((set, get) => ({
  active: freshActive(),
  sessions: [],
  hydrated: false,

  hydrate: async () => {
    const [saved, sessions] = await Promise.all([
      settingsRepo.loadJson<ActiveTimer>(ACTIVE_KEY),
      sessionRepo.all(),
    ]);
    // 先挂载会话列表，再结算（finishAuto 会基于当前列表追加新会话）
    set({ sessions, hydrated: true });
    let active = saved ?? freshActive();
    // 兜底：恢复的 running 段若已到期，则自动完成
    if (active.state === 'running' && active.deadline && Date.now() >= active.deadline) {
      await get().finishAuto();
      active = get().active;
    }
    set({ active });
  },

  start: async () => {
    const a = get().active;
    if (a.state === 'running') return;
    const now = Date.now();
    const remainingMs =
      a.state === 'paused' ? a.remainingMs : phaseDuration(a.phase, a.focusCount) * 1000;
    const next: ActiveTimer = {
      ...a,
      state: 'running',
      durationSec: Math.round(remainingMs / 1000),
      remainingMs,
      startedAt: a.state === 'paused' ? a.startedAt : now,
      deadline: now + remainingMs,
    };
    set({ active: next });
    await persist(next);
  },

  pause: async () => {
    const a = get().active;
    if (a.state !== 'running') return;
    const remainingMs = Math.max(0, (a.deadline ?? Date.now()) - Date.now());
    const next: ActiveTimer = { ...a, state: 'paused', remainingMs, deadline: null };
    set({ active: next });
    await persist(next);
  },

  reset: async () => {
    const a = get().active;
    const next: ActiveTimer = {
      ...a,
      state: 'idle',
      startedAt: null,
      deadline: null,
      durationSec: phaseDuration(a.phase, a.focusCount),
      remainingMs: phaseDuration(a.phase, a.focusCount) * 1000,
    };
    set({ active: next });
    await persist(next);
  },

  skip: async () => {
    const a = get().active;
    const nextPhase: PomodoroPhase = a.phase === 'focus' ? 'break' : 'focus';
    const dur = phaseDuration(nextPhase, a.focusCount);
    const next: ActiveTimer = {
      phase: nextPhase,
      state: 'idle',
      taskId: a.taskId,
      durationSec: dur,
      startedAt: null,
      deadline: null,
      remainingMs: dur * 1000,
      focusCount: a.focusCount,
    };
    set({ active: next });
    await persist(next);
  },

  finishAuto: async () => {
    const a = get().active;
    const endedAt = a.deadline ?? Date.now();
    // 记录会话
    const session: PomodoroSession = {
      id: `${endedAt}-${a.phase}`,
      taskId: a.phase === 'focus' ? a.taskId : null,
      phase: a.phase,
      durationSec: a.durationSec,
      startedAt: a.startedAt ?? endedAt - a.durationSec * 1000,
      endedAt,
      completed: true,
    };
    await sessionRepo.add(session);
    set({ sessions: [session, ...get().sessions] });

    const focusCount = a.phase === 'focus' ? a.focusCount + 1 : a.focusCount;
    const nextPhase: PomodoroPhase = a.phase === 'focus' ? 'break' : 'focus';
    const dur = phaseDuration(nextPhase, focusCount);
    const next: ActiveTimer = {
      phase: nextPhase,
      state: 'idle',
      taskId: a.taskId,
      durationSec: dur,
      startedAt: null,
      deadline: null,
      remainingMs: dur * 1000,
      focusCount,
    };
    set({ active: next });
    await persist(next);

    if (a.phase === 'focus') {
      await notifyNow('专注完成 🎉', '干得漂亮，休息一下吧');
    } else {
      await notifyNow('休息结束', '准备好开始下一段专注了吗？');
    }
  },

  setTaskId: async (taskId) => {
    const a = get().active;
    const next: ActiveTimer = { ...a, taskId };
    set({ active: next });
    await persist(next);
  },

  remainingMsNow: () => {
    const a = get().active;
    if (a.state === 'running' && a.deadline) {
      return Math.max(0, a.deadline - Date.now());
    }
    return a.remainingMs;
  },
}));

/* ---------- 派生 ---------- */

/** 今日专注统计 */
export function todayFocusStats(sessions: PomodoroSession[]): { count: number; minutes: number } {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const today = sessions.filter(
    (s) => s.phase === 'focus' && s.completed && s.startedAt >= start.getTime()
  );
  return {
    count: today.length,
    minutes: Math.round(today.reduce((sum, s) => sum + s.durationSec, 0) / 60),
  };
}
