import { describe, expect, it } from 'vitest';
import {
  isNotificationType,
  NOTIFICATION_TYPES,
} from './notifications';

describe('notification types', () => {
  it('accepts every supported notification type', () => {
    for (const type of NOTIFICATION_TYPES) {
      expect(isNotificationType(type)).toBe(true);
    }
  });

  it('rejects unknown notification types', () => {
    expect(isNotificationType('unknown')).toBe(false);
    expect(isNotificationType(null)).toBe(false);
  });
});
