import { describe, expect, it } from 'vitest';
import { hasValidMinecraftApiKey } from './auth';

describe('Minecraft API key validation', () => {
  it('accepts an exact API key', () => {
    expect(
      hasValidMinecraftApiKey('server-secret', 'server-secret')
    ).toBe(true);
  });

  it('rejects missing or incorrect API keys', () => {
    expect(hasValidMinecraftApiKey('', 'server-secret')).toBe(false);
    expect(hasValidMinecraftApiKey('wrong', 'server-secret')).toBe(false);
    expect(hasValidMinecraftApiKey('server-secret', undefined)).toBe(false);
  });
});
