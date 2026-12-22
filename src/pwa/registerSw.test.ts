import { describe, expect, it, vi } from 'vitest';
import { registerServiceWorker } from './registerSw';

describe('registerServiceWorker', () => {
  it('registers /sw.js when supported and in a secure context', async () => {
    const register = vi.fn().mockResolvedValue({});
    const result = await registerServiceWorker(
      { serviceWorker: { register } },
      true
    );

    expect(result).toBe(true);
    expect(register).toHaveBeenCalledWith('/sw.js');
  });

  it('skips registration when not in a secure context (e.g., plain HTTP LAN)', async () => {
    const register = vi.fn().mockResolvedValue({});
    const result = await registerServiceWorker(
      { serviceWorker: { register } },
      false
    );

    expect(result).toBe(false);
    expect(register).not.toHaveBeenCalled();
  });

  it('returns false without throwing when serviceWorker API is unavailable or fails', async () => {
    expect(await registerServiceWorker({}, true)).toBe(false);

    const register = vi.fn().mockRejectedValue(new Error('SW denied'));
    expect(await registerServiceWorker({ serviceWorker: { register } }, true)).toBe(false);
  });
});
