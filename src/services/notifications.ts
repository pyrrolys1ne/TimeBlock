import * as Notifications from 'expo-notifications';

import { parseDate, parseTime } from '@/lib/date';
import type { Task } from '@/types';

const HABIT_REMINDER_ID = 'habit-daily-reminder';
export const TASK_NOTIF_PREFIX = 'task-';

/** 应用启动时配置前台通知展示 */
export function configureNotifications(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

/** 请求通知权限（返回是否已授权） */
export async function ensureNotificationPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const req = await Notifications.requestPermissionsAsync();
  return req.granted;
}

export async function getPermissionStatus(): Promise<'granted' | 'denied' | 'undetermined'> {
  const p = await Notifications.getPermissionsAsync();
  return p.granted ? 'granted' : p.canAskAgain ? 'undetermined' : 'denied';
}

function taskTriggerDate(task: Task): Date | null {
  if (!task.dueDate || !task.dueTime || task.completed) return null;
  const d = parseDate(task.dueDate);
  const t = parseTime(task.dueTime);
  d.setHours(t.getHours(), t.getMinutes(), 0, 0);
  return d;
}

/** 为任务安排/更新到期提醒（内部先取消旧提醒） */
export async function scheduleTaskReminder(task: Task): Promise<void> {
  const identifier = TASK_NOTIF_PREFIX + task.id;
  await Notifications.cancelScheduledNotificationAsync(identifier).catch(() => {});
  const date = taskTriggerDate(task);
  if (!date || date.getTime() <= Date.now() + 1000) return;
  try {
    await Notifications.scheduleNotificationAsync({
      identifier,
      content: {
        title: '任务到期提醒',
        body: task.title,
        sound: 'default',
        data: { taskId: task.id },
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date },
    });
  } catch {
    // 未授权时 iOS 也允许入队，此 catch 仅防御异常环境
  }
}

export async function cancelTaskReminder(taskId: string): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(TASK_NOTIF_PREFIX + taskId).catch(
    () => {}
  );
}

/** 根据当前任务列表重建所有待办提醒（启动时调用） */
export async function reconcileTaskReminders(tasks: Task[]): Promise<void> {
  const pending = tasks.filter((t) => !t.completed && t.dueDate && t.dueTime);
  for (const task of pending) {
    try {
      await scheduleTaskReminder(task);
    } catch {
      // 权限未授予等场景：忽略单个失败，不阻塞启动
    }
  }
}

/** 每日习惯提醒 */
export async function applyHabitReminder(time: string): Promise<void> {
  await cancelHabitReminder();
  const [h, m] = time.split(':').map((n) => parseInt(n, 10));
  if (Number.isNaN(h) || Number.isNaN(m)) return;
  try {
    await Notifications.scheduleNotificationAsync({
      identifier: HABIT_REMINDER_ID,
      content: {
        title: '习惯打卡提醒',
        body: '今天的好习惯完成了吗？',
        sound: 'default',
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: h, minute: m },
    });
  } catch {
    // 忽略调度失败
  }
}

export async function cancelHabitReminder(): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(HABIT_REMINDER_ID).catch(() => {});
}

/** 立即弹出通知（番茄钟结束等） */
export async function notifyNow(title: string, body: string): Promise<void> {
  try {
    await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: 'default' },
      trigger: null,
    });
  } catch {
    // 忽略失败
  }
}
