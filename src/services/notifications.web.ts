import type { Task } from '@/types';

export const TASK_NOTIF_PREFIX = 'task-';

/**
 * Web 端没有本地通知能力，此文件为 expo-notifications 的 Web 空实现。
 * 与 notifications.ts 导出完全一致的签名，Metro 在 Web 平台自动优先解析本文件。
 */

export function configureNotifications(): void {}

export async function ensureNotificationPermission(): Promise<boolean> {
  return false;
}

export async function getPermissionStatus(): Promise<'granted' | 'denied' | 'undetermined'> {
  return 'denied';
}

export async function scheduleTaskReminder(_task: Task): Promise<void> {}

export async function cancelTaskReminder(_taskId: string): Promise<void> {}

export async function reconcileTaskReminders(_tasks: Task[]): Promise<void> {}

export async function applyHabitReminder(_time: string): Promise<void> {}

export async function cancelHabitReminder(): Promise<void> {}

export async function notifyNow(_title: string, _body: string): Promise<void> {}
