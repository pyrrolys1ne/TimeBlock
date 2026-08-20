import type { SQLiteDatabase } from 'expo-sqlite';

import { getDb } from '@/db/database';
import { uid } from '@/lib/id';
import type {
  AppSettings,
  Habit,
  HabitCheckin,
  ListFolder,
  PomodoroSession,
  Priority,
  RepeatRule,
  Subtask,
  Tag,
  Task,
  TaskCompletion,
  TaskList,
} from '@/types';

/* ---------- 行类型（数据库 snake_case） ---------- */

interface ListRow {
  id: string;
  name: string;
  color: string;
  sort_order: number;
  is_inbox: number;
  folder_id: string | null;
}

interface FolderRow {
  id: string;
  name: string;
  sort_order: number;
}

interface TagRow {
  id: string;
  name: string;
  color: string;
  sort_order: number;
}

interface TaskTagRow {
  task_id: string;
  tag_id: string;
}

interface SubtaskRow {
  id: string;
  task_id: string;
  title: string;
  completed: number;
  sort_order: number;
}

interface TaskRow {
  id: string;
  title: string;
  notes: string;
  list_id: string;
  completed: number;
  completed_at: number | null;
  due_date: string | null;
  due_time: string | null;
  priority: number;
  repeat_rule: string | null;
  created_at: number;
  updated_at: number;
  sort_order: number;
}

interface CompletionRow {
  id: string;
  task_id: string;
  due_date: string | null;
  completed_at: number;
}

interface HabitRow {
  id: string;
  name: string;
  color: string;
  icon: string;
  frequency: string;
  days: string;
  target_per_day: number;
  archived: number;
  created_at: number;
}

interface CheckinRow {
  id: string;
  habit_id: string;
  date: string;
  created_at: number;
}

interface SessionRow {
  id: string;
  task_id: string | null;
  phase: string;
  duration_sec: number;
  started_at: number;
  ended_at: number;
  completed: number;
}

interface SettingRow {
  key: string;
  value: string;
}

/* ---------- 映射 ---------- */

function toList(r: ListRow): TaskList {
  return {
    id: r.id,
    name: r.name,
    color: r.color,
    sortOrder: r.sort_order,
    isInbox: r.is_inbox === 1,
    folderId: r.folder_id,
  };
}

function toFolder(r: FolderRow): ListFolder {
  return { id: r.id, name: r.name, sortOrder: r.sort_order };
}

function toTag(r: TagRow): Tag {
  return { id: r.id, name: r.name, color: r.color, sortOrder: r.sort_order };
}

function toSubtask(r: SubtaskRow): Subtask {
  return {
    id: r.id,
    taskId: r.task_id,
    title: r.title,
    completed: r.completed === 1,
    sortOrder: r.sort_order,
  };
}

function toTask(r: TaskRow): Task {
  return {
    id: r.id,
    title: r.title,
    notes: r.notes,
    listId: r.list_id,
    completed: r.completed === 1,
    completedAt: r.completed_at,
    dueDate: r.due_date,
    dueTime: r.due_time,
    priority: r.priority as Priority,
    repeat: r.repeat_rule ? (JSON.parse(r.repeat_rule) as RepeatRule) : null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    sortOrder: r.sort_order,
  };
}

function toCompletion(r: CompletionRow): TaskCompletion {
  return {
    id: r.id,
    taskId: r.task_id,
    dueDate: r.due_date,
    completedAt: r.completed_at,
  };
}

function toHabit(r: HabitRow): Habit {
  return {
    id: r.id,
    name: r.name,
    color: r.color,
    icon: r.icon,
    frequency: r.frequency === 'daily' ? 'daily' : 'weekly',
    days: JSON.parse(r.days) as number[],
    targetPerDay: r.target_per_day,
    archived: r.archived === 1,
    createdAt: r.created_at,
  };
}

function toCheckin(r: CheckinRow): HabitCheckin {
  return {
    id: r.id,
    habitId: r.habit_id,
    date: r.date,
    createdAt: r.created_at,
  };
}

function toSession(r: SessionRow): PomodoroSession {
  return {
    id: r.id,
    taskId: r.task_id,
    phase: r.phase === 'focus' ? 'focus' : 'break',
    durationSec: r.duration_sec,
    startedAt: r.started_at,
    endedAt: r.ended_at,
    completed: r.completed === 1,
  };
}

/* ---------- 清单 ---------- */

export const listRepo = {
  async all(): Promise<TaskList[]> {
    const db = await getDb();
    const rows = await db.getAllAsync<ListRow>(
      'SELECT * FROM lists ORDER BY sort_order ASC, name ASC'
    );
    return rows.map(toList);
  },
  async add(name: string, color: string): Promise<TaskList> {
    const db = await getDb();
    const id = uid();
    const sortOrder = (await db.getFirstAsync<{ m: number }>(
      'SELECT COALESCE(MAX(sort_order), 0) + 1 AS m FROM lists'
    ))!.m;
    await db.runAsync(
      'INSERT INTO lists (id, name, color, sort_order, is_inbox, folder_id) VALUES (?, ?, ?, ?, 0, NULL)',
      [id, name, color, sortOrder]
    );
    return { id, name, color, sortOrder, isInbox: false, folderId: null };
  },
  async update(list: TaskList): Promise<void> {
    const db = await getDb();
    await db.runAsync('UPDATE lists SET name = ?, color = ?, folder_id = ? WHERE id = ?', [
      list.name,
      list.color,
      list.folderId,
      list.id,
    ]);
  },
  async remove(id: string): Promise<void> {
    const db = await getDb();
    await db.runAsync('DELETE FROM lists WHERE id = ? AND is_inbox = 0', [id]);
    // 任务移入收集箱
    const inbox = await db.getFirstAsync<ListRow>('SELECT * FROM lists WHERE is_inbox = 1');
    if (inbox) {
      await db.runAsync('UPDATE tasks SET list_id = ? WHERE list_id = ?', [inbox.id, id]);
    }
  },
};

/* ---------- 清单分组文件夹 ---------- */

export const folderRepo = {
  async all(): Promise<ListFolder[]> {
    const db = await getDb();
    const rows = await db.getAllAsync<FolderRow>(
      'SELECT * FROM list_folders ORDER BY sort_order ASC, name ASC'
    );
    return rows.map(toFolder);
  },
  async add(name: string): Promise<ListFolder> {
    const db = await getDb();
    const id = uid();
    const sortOrder = (await db.getFirstAsync<{ m: number }>(
      'SELECT COALESCE(MAX(sort_order), 0) + 1 AS m FROM list_folders'
    ))!.m;
    await db.runAsync('INSERT INTO list_folders (id, name, sort_order) VALUES (?, ?, ?)', [
      id,
      name,
      sortOrder,
    ]);
    return { id, name, sortOrder };
  },
  async rename(id: string, name: string): Promise<void> {
    const db = await getDb();
    await db.runAsync('UPDATE list_folders SET name = ? WHERE id = ?', [name, id]);
  },
  async remove(id: string): Promise<void> {
    const db = await getDb();
    // 文件夹内的清单解除分组归属，而非删除
    await db.runAsync('UPDATE lists SET folder_id = NULL WHERE folder_id = ?', [id]);
    await db.runAsync('DELETE FROM list_folders WHERE id = ?', [id]);
  },
};

/* ---------- 标签 ---------- */

export const tagRepo = {
  async all(): Promise<Tag[]> {
    const db = await getDb();
    const rows = await db.getAllAsync<TagRow>(
      'SELECT * FROM tags ORDER BY sort_order ASC, name ASC'
    );
    return rows.map(toTag);
  },
  async add(name: string, color: string): Promise<Tag> {
    const db = await getDb();
    const id = uid();
    const sortOrder = (await db.getFirstAsync<{ m: number }>(
      'SELECT COALESCE(MAX(sort_order), 0) + 1 AS m FROM tags'
    ))!.m;
    await db.runAsync('INSERT INTO tags (id, name, color, sort_order) VALUES (?, ?, ?, ?)', [
      id,
      name,
      color,
      sortOrder,
    ]);
    return { id, name, color, sortOrder };
  },
  async update(tag: Tag): Promise<void> {
    const db = await getDb();
    await db.runAsync('UPDATE tags SET name = ?, color = ? WHERE id = ?', [
      tag.name,
      tag.color,
      tag.id,
    ]);
  },
  async remove(id: string): Promise<void> {
    const db = await getDb();
    await db.runAsync('DELETE FROM tags WHERE id = ?', [id]);
  },
};

/* ---------- 任务 - 标签 关联 ---------- */

export const taskTagRepo = {
  async all(): Promise<{ taskId: string; tagId: string }[]> {
    const db = await getDb();
    const rows = await db.getAllAsync<TaskTagRow>('SELECT * FROM task_tags');
    return rows.map((r) => ({ taskId: r.task_id, tagId: r.tag_id }));
  },
  /** 覆盖式设置某任务的标签集合 */
  async setForTask(taskId: string, tagIds: string[]): Promise<void> {
    const db = await getDb();
    await db.runAsync('DELETE FROM task_tags WHERE task_id = ?', [taskId]);
    for (const tagId of tagIds) {
      await db.runAsync('INSERT OR IGNORE INTO task_tags (task_id, tag_id) VALUES (?, ?)', [
        taskId,
        tagId,
      ]);
    }
  },
};

/* ---------- 子任务 / 清单项 ---------- */

export const subtaskRepo = {
  async all(): Promise<Subtask[]> {
    const db = await getDb();
    const rows = await db.getAllAsync<SubtaskRow>(
      'SELECT * FROM subtasks ORDER BY sort_order ASC'
    );
    return rows.map(toSubtask);
  },
  async add(taskId: string, title: string): Promise<Subtask> {
    const db = await getDb();
    const id = uid();
    const sortOrder = (await db.getFirstAsync<{ m: number }>(
      'SELECT COALESCE(MAX(sort_order), 0) + 1 AS m FROM subtasks WHERE task_id = ?',
      [taskId]
    ))!.m;
    await db.runAsync(
      'INSERT INTO subtasks (id, task_id, title, completed, sort_order) VALUES (?, ?, ?, 0, ?)',
      [id, taskId, title, sortOrder]
    );
    return { id, taskId, title, completed: false, sortOrder };
  },
  async update(subtask: Subtask): Promise<void> {
    const db = await getDb();
    await db.runAsync('UPDATE subtasks SET title = ?, completed = ? WHERE id = ?', [
      subtask.title,
      subtask.completed ? 1 : 0,
      subtask.id,
    ]);
  },
  async remove(id: string): Promise<void> {
    const db = await getDb();
    await db.runAsync('DELETE FROM subtasks WHERE id = ?', [id]);
  },
};

/* ---------- 任务 ---------- */

export const taskRepo = {
  async all(): Promise<Task[]> {
    const db = await getDb();
    const rows = await db.getAllAsync<TaskRow>('SELECT * FROM tasks');
    return rows.map(toTask);
  },
  async add(input: {
    title: string;
    notes?: string;
    listId: string;
    dueDate?: string | null;
    dueTime?: string | null;
    priority?: Priority;
    repeat?: RepeatRule | null;
    sortOrder?: number;
  }): Promise<Task> {
    const db = await getDb();
    const now = Date.now();
    const id = uid();
    const sortOrder =
      input.sortOrder ??
      (await db.getFirstAsync<{ m: number }>(
        'SELECT COALESCE(MAX(sort_order), 0) + 1 AS m FROM tasks'
      ))!.m;
    await db.runAsync(
      `INSERT INTO tasks
        (id, title, notes, list_id, completed, completed_at, due_date, due_time, priority, repeat_rule, created_at, updated_at, sort_order)
       VALUES (?, ?, ?, ?, 0, NULL, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        input.title,
        input.notes ?? '',
        input.listId,
        input.dueDate ?? null,
        input.dueTime ?? null,
        input.priority ?? 0,
        input.repeat ? JSON.stringify(input.repeat) : null,
        now,
        now,
        sortOrder,
      ]
    );
    return {
      id,
      title: input.title,
      notes: input.notes ?? '',
      listId: input.listId,
      completed: false,
      completedAt: null,
      dueDate: input.dueDate ?? null,
      dueTime: input.dueTime ?? null,
      priority: input.priority ?? 0,
      repeat: input.repeat ?? null,
      createdAt: now,
      updatedAt: now,
      sortOrder,
    };
  },
  async update(task: Task): Promise<void> {
    const db = await getDb();
    await db.runAsync(
      `UPDATE tasks SET
        title = ?, notes = ?, list_id = ?, completed = ?, completed_at = ?,
        due_date = ?, due_time = ?, priority = ?, repeat_rule = ?, updated_at = ?
       WHERE id = ?`,
      [
        task.title,
        task.notes,
        task.listId,
        task.completed ? 1 : 0,
        task.completedAt,
        task.dueDate,
        task.dueTime,
        task.priority,
        task.repeat ? JSON.stringify(task.repeat) : null,
        Date.now(),
        task.id,
      ]
    );
  },
  async remove(id: string): Promise<void> {
    const db = await getDb();
    await db.runAsync('DELETE FROM tasks WHERE id = ?', [id]);
  },
};

/* ---------- 任务完成记录 ---------- */

export const completionRepo = {
  async all(): Promise<TaskCompletion[]> {
    const db = await getDb();
    const rows = await db.getAllAsync<CompletionRow>('SELECT * FROM task_completions');
    return rows.map(toCompletion);
  },
  async add(taskId: string, dueDate: string | null): Promise<void> {
    const db = await getDb();
    await db.runAsync(
      'INSERT INTO task_completions (id, task_id, due_date, completed_at) VALUES (?, ?, ?, ?)',
      [uid(), taskId, dueDate, Date.now()]
    );
  },
  async since(startOfDay: number): Promise<TaskCompletion[]> {
    const db = await getDb();
    const rows = await db.getAllAsync<CompletionRow>(
      'SELECT * FROM task_completions WHERE completed_at >= ? ORDER BY completed_at DESC',
      [startOfDay]
    );
    return rows.map(toCompletion);
  },
};

/* ---------- 习惯 ---------- */

export const habitRepo = {
  async all(): Promise<Habit[]> {
    const db = await getDb();
    const rows = await db.getAllAsync<HabitRow>('SELECT * FROM habits ORDER BY created_at ASC');
    return rows.map(toHabit);
  },
  async add(input: {
    name: string;
    color: string;
    icon: string;
    frequency: 'daily' | 'weekly';
    days: number[];
  }): Promise<Habit> {
    const db = await getDb();
    const id = uid();
    await db.runAsync(
      `INSERT INTO habits (id, name, color, icon, frequency, days, target_per_day, archived, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 1, 0, ?)`,
      [id, input.name, input.color, input.icon, input.frequency, JSON.stringify(input.days), Date.now()]
    );
    return {
      id,
      name: input.name,
      color: input.color,
      icon: input.icon,
      frequency: input.frequency,
      days: input.days,
      targetPerDay: 1,
      archived: false,
      createdAt: Date.now(),
    };
  },
  async update(habit: Habit): Promise<void> {
    const db = await getDb();
    await db.runAsync(
      `UPDATE habits SET name = ?, color = ?, icon = ?, frequency = ?, days = ?, target_per_day = ?, archived = ? WHERE id = ?`,
      [
        habit.name,
        habit.color,
        habit.icon,
        habit.frequency,
        JSON.stringify(habit.days),
        habit.targetPerDay,
        habit.archived ? 1 : 0,
        habit.id,
      ]
    );
  },
  async remove(id: string): Promise<void> {
    const db = await getDb();
    await db.runAsync('DELETE FROM habits WHERE id = ?', [id]);
  },
};

export const checkinRepo = {
  async all(): Promise<HabitCheckin[]> {
    const db = await getDb();
    const rows = await db.getAllAsync<CheckinRow>('SELECT * FROM habit_checkins');
    return rows.map(toCheckin);
  },
  async add(habitId: string, date: string): Promise<void> {
    const db = await getDb();
    await db.runAsync(
      'INSERT INTO habit_checkins (id, habit_id, date, created_at) VALUES (?, ?, ?, ?)',
      [uid(), habitId, date, Date.now()]
    );
  },
  async remove(habitId: string, date: string): Promise<void> {
    const db = await getDb();
    await db.runAsync('DELETE FROM habit_checkins WHERE habit_id = ? AND date = ?', [
      habitId,
      date,
    ]);
  },
};

/* ---------- 番茄钟 ---------- */

export const sessionRepo = {
  async all(): Promise<PomodoroSession[]> {
    const db = await getDb();
    const rows = await db.getAllAsync<SessionRow>(
      'SELECT * FROM pomodoro_sessions ORDER BY started_at DESC'
    );
    return rows.map(toSession);
  },
  async add(input: {
    taskId: string | null;
    phase: 'focus' | 'break';
    durationSec: number;
    startedAt: number;
    endedAt: number;
    completed: boolean;
  }): Promise<void> {
    const db = await getDb();
    await db.runAsync(
      `INSERT INTO pomodoro_sessions (id, task_id, phase, duration_sec, started_at, ended_at, completed)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        uid(),
        input.taskId,
        input.phase,
        input.durationSec,
        input.startedAt,
        input.endedAt,
        input.completed ? 1 : 0,
      ]
    );
  },
};

/* ---------- 设置 ---------- */

const SETTINGS_KEY = 'app_settings';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'system',
  focusMin: 25,
  breakMin: 5,
  longBreakMin: 15,
  longBreakEvery: 4,
  habitReminderEnabled: false,
  habitReminderTime: '20:00',
};

export const settingsRepo = {
  async load(): Promise<AppSettings> {
    const db = await getDb();
    const row = await db.getFirstAsync<SettingRow>('SELECT * FROM settings WHERE key = ?', [
      SETTINGS_KEY,
    ]);
    if (!row) return { ...DEFAULT_SETTINGS };
    try {
      return { ...DEFAULT_SETTINGS, ...(JSON.parse(row.value) as Partial<AppSettings>) };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  },
  async save(settings: AppSettings): Promise<void> {
    const db = await getDb();
    await db.runAsync(
      'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
      [SETTINGS_KEY, JSON.stringify(settings)]
    );
  },
  /** 番茄钟活动状态（跨重启恢复） */
  async loadJson<T>(key: string): Promise<T | null> {
    const db = await getDb();
    const row = await db.getFirstAsync<SettingRow>('SELECT * FROM settings WHERE key = ?', [key]);
    if (!row) return null;
    try {
      return JSON.parse(row.value) as T;
    } catch {
      return null;
    }
  },
  async saveJson(key: string, value: unknown): Promise<void> {
    const db = await getDb();
    await db.runAsync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [
      key,
      JSON.stringify(value),
    ]);
  },
};

export type { SQLiteDatabase };
