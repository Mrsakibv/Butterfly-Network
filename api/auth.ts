import { createHash, timingSafeEqual } from 'node:crypto';

export const hasValidMinecraftApiKey = (
  received: unknown,
  expected: string | undefined
): boolean => {
  if (
    typeof received !== 'string' ||
    received.length === 0 ||
    typeof expected !== 'string' ||
    expected.length === 0
  ) {
    return false;
  }

  const receivedHash = createHash('sha256').update(received).digest();
  const expectedHash = createHash('sha256').update(expected).digest();

  return timingSafeEqual(receivedHash, expectedHash);
};
