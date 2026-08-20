import * as SQLite from 'expo-sqlite';

import { uid } from '@/lib/id';
import { todayStr } from '@/lib/date';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = open();
  }
  return dbPromise;
}

async function open(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync('timeblock.db');
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS list_folders (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS lists (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      color TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_inbox INTEGER NOT NULL DEFAULT 0,
      folder_id TEXT REFERENCES list_folders(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      list_id TEXT NOT NULL REFERENCES lists(id) ON DELETE CASCADE,
      completed INTEGER NOT NULL DEFAULT 0,
      completed_at INTEGER,
      due_date TEXT,
      due_time TEXT,
      priority INTEGER NOT NULL DEFAULT 0,
      repeat_rule TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS idx_tasks_due_date ON tasks(due_date);
    CREATE INDEX IF NOT EXISTS idx_tasks_list ON tasks(list_id);

    CREATE TABLE IF NOT EXISTS tags (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      color TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS task_tags (
      task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
      tag_id TEXT NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
      PRIMARY KEY (task_id, tag_id)
    );
    CREATE INDEX IF NOT EXISTS idx_task_tags_tag ON task_tags(tag_id);

    CREATE TABLE IF NOT EXISTS subtasks (
      id TEXT PRIMARY KEY NOT NULL,
      task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS idx_subtasks_task ON subtasks(task_id);

    CREATE TABLE IF NOT EXISTS task_completions (
      id TEXT PRIMARY KEY NOT NULL,
      task_id TEXT NOT NULL,
      due_date TEXT,
      completed_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_completions_time ON task_completions(completed_at);

    CREATE TABLE IF NOT EXISTS habits (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      color TEXT NOT NULL,
      icon TEXT NOT NULL,
      frequency TEXT NOT NULL DEFAULT 'daily',
      days TEXT NOT NULL DEFAULT '[]',
      target_per_day INTEGER NOT NULL DEFAULT 1,
      archived INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS habit_checkins (
      id TEXT PRIMARY KEY NOT NULL,
      habit_id TEXT NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
      date TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_checkins_habit ON habit_checkins(habit_id, date);

    CREATE TABLE IF NOT EXISTS pomodoro_sessions (
      id TEXT PRIMARY KEY NOT NULL,
      task_id TEXT,
      phase TEXT NOT NULL,
      duration_sec INTEGER NOT NULL,
      started_at INTEGER NOT NULL,
      ended_at INTEGER NOT NULL,
      completed INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
  `);

  // 迁移：为旧版本数据库补充 folder_id 列（新建表已包含，此处仅兼容老数据）
  try {
    await db.execAsync('ALTER TABLE lists ADD COLUMN folder_id TEXT REFERENCES list_folders(id) ON DELETE SET NULL');
  } catch {
    // 列已存在，忽略
  }

  // 首次启动：播种默认清单
  const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM lists');
  if ((row?.n ?? 0) === 0) {
    const now = Date.now();
    await db.runAsync(
      'INSERT INTO lists (id, name, color, sort_order, is_inbox) VALUES (?, ?, ?, ?, ?)',
      [uid(), '收集箱', '#4772FA', 0, 1]
    );
    await db.runAsync(
      'INSERT INTO lists (id, name, color, sort_order, is_inbox) VALUES (?, ?, ?, ?, ?)',
      [uid(), '工作', '#F4793E', 1, 0]
    );
    await db.runAsync(
      'INSERT INTO lists (id, name, color, sort_order, is_inbox) VALUES (?, ?, ?, ?, ?)',
      [uid(), '生活', '#5CB85C', 2, 0]
    );
  }

  return db;
}

/** 仅供开发调试：重置数据库 */
export async function resetDatabase(): Promise<void> {
  const db = await getDb();
  await db.execAsync(`
    DELETE FROM task_completions;
    DELETE FROM subtasks;
    DELETE FROM task_tags;
    DELETE FROM tags;
    DELETE FROM tasks;
    DELETE FROM list_folders;
    DELETE FROM habits;
    DELETE FROM habit_checkins;
    DELETE FROM pomodoro_sessions;
    DELETE FROM settings;
  `);
}
