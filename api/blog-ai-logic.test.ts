import { describe, expect, it } from 'vitest';
import {
  getDateInTimeZone,
  hasIntervalElapsed,
  isScheduledHour,
  normalizeBlogAiSettings,
  toBlogSlug,
} from './blog-ai-logic';

describe('Blog AI scheduling settings', () => {
  it('defaults to preview mode and normalizes schedule values', () => {
    expect(
      normalizeBlogAiSettings({
        enabled: true,
        publishTime: '25:30',
        intervalDays: 99,
      })
    ).toMatchObject({
      enabled: true,
      previewMode: true,
      publishTime: '14:00',
      intervalDays: 30,
      language: 'both',
    });
  });

  it('keeps older auto-publish settings compatible', () => {
    expect(normalizeBlogAiSettings({ autoPublish: true }).previewMode).toBe(false);
    expect(normalizeBlogAiSettings({ autoPublish: false }).previewMode).toBe(true);
  });

  it('uses the selected hour in Bangladesh time and enforces the date gap', () => {
    const now = new Date('2026-12-17T08:22:00.000Z');

    expect(getDateInTimeZone(now)).toBe('2026-12-17');
    expect(isScheduledHour(now, '14:00')).toBe(true);
    expect(isScheduledHour(now, '15:00')).toBe(false);
    expect(
      hasIntervalElapsed('2026-12-15T08:20:00.000Z', 2, now)
    ).toBe(true);
    expect(
      hasIntervalElapsed('2026-12-16T08:20:00.000Z', 2, now)
    ).toBe(false);
  });

  it('creates stable, URL-safe slugs from article titles', () => {
    expect(toBlogSlug('Minecraft: New Game Modes!')).toBe('minecraft-new-game-modes');
  });
});
