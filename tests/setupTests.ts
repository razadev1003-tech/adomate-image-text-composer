import '@testing-library/jest-dom';
import { vi } from 'vitest';

global.fetch = vi.fn(async () => ({
  ok: true,
  json: async () => ({ families: [] })
})) as any;
