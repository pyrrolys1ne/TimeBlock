import * as Haptics from 'expo-haptics';

/** 轻触感（勾选等） */
export function lightImpact(): void {
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
}

/** 中等触感（保存等） */
export function mediumImpact(): void {
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
}
