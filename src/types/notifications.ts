export const NOTIFICATION_TYPES = [
  'post_like',
  'post_comment',
  'comment_like',
  'follow',
  'admin_message',
  'system',
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const isNotificationType = (
  value: unknown
): value is NotificationType =>
  typeof value === 'string' &&
  NOTIFICATION_TYPES.includes(value as NotificationType);
