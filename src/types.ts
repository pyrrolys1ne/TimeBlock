/**
 * 领域类型定义 —— 所有 store / 组件 / 页面共享的契约。
 */

export type Priority = 0 | 1 | 2 | 3; // 0 无 / 1 低 / 2 中 / 3 高

export interface RepeatRule {
  type: 'daily' | 'weekly' | 'monthly' | 'yearly';
  /** 间隔：每 N 天/周/月/年 */
  interval: number;
  /** 仅 weekly：重复的星期几，0=周日 … 6=周六；空数组 = 同一工作日 */
  weekdays?: number[];
}

export interface Task {
  id: string;
  title: string;
  notes: string;
  listId: string;
  completed: boolean;
  completedAt: number | null;
  /** 'yyyy-MM-dd' 本地日期 */
  dueDate: string | null;
  /** 'HH:mm' 24 小时制 */
  dueTime: string | null;
  priority: Priority;
  repeat: RepeatRule | null;
  createdAt: number;
  updatedAt: number;
  sortOrder: number;
}

export interface TaskList {
  id: string;
  name: string;
  color: string;
  sortOrder: number;
  isInbox: boolean;
  /** 所属分组文件夹，null 表示未分组 */
  folderId: string | null;
}

/** 清单分组文件夹 */
export interface ListFolder {
  id: string;
  name: string;
  sortOrder: number;
}

/** 标签 */
export interface Tag {
  id: string;
  name: string;
  color: string;
  sortOrder: number;
}

/** 任务 - 标签 关联 */
export interface TaskTag {
  taskId: string;
  tagId: string;
}

/** 子任务 / 清单项 */
export interface Subtask {
  id: string;
  taskId: string;
  title: string;
  completed: boolean;
  sortOrder: number;
}

export interface TaskCompletion {
  id: string;
  taskId: string;
  dueDate: string | null;
  completedAt: number;
}

export interface Habit {
  id: string;
  name: string;
  color: string;
  /** 表情符号 icon */
  icon: string;
  frequency: 'daily' | 'weekly';
  /** weekly 时的星期几，0=周日 … 6=周六 */
  days: number[];
  /** 每日目标次数（MVP 固定 1，保留字段便于扩展） */
  targetPerDay: number;
  archived: boolean;
  createdAt: number;
}

export interface HabitCheckin {
  id: string;
  habitId: string;
  /** 'yyyy-MM-dd' */
  date: string;
  createdAt: number;
}

export type PomodoroPhase = 'focus' | 'break';

export interface PomodoroSession {
  id: string;
  taskId: string | null;
  phase: PomodoroPhase;
  /** 计划时长（秒） */
  durationSec: number;
  startedAt: number;
  endedAt: number;
  completed: boolean;
}

export interface PomodoroSettings {
  focusMin: number;
  breakMin: number;
  longBreakMin: number;
  longBreakEvery: number;
}

export type ThemeMode = 'system' | 'light' | 'dark';

export interface AppSettings extends PomodoroSettings {
  theme: ThemeMode;
  habitReminderEnabled: boolean;
  /** 'HH:mm' */
  habitReminderTime: string;
}
