import { beforeEach, expect, it, vi } from 'vitest';
import { shareExport } from './shareExport';

const calls = vi.hoisted(() => ({ write: vi.fn(), share: vi.fn(), remove: vi.fn() }));
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => true } }));
vi.mock('@capacitor/filesystem', () => ({ Directory: { Cache: 'CACHE' },
  Filesystem: { writeFile: calls.write, deleteFile: calls.remove } }));
vi.mock('@capacitor/share', () => ({ Share: { share: calls.share } }));

beforeEach(() => {
  vi.clearAllMocks();
  calls.write.mockResolvedValue({ uri: 'file:///cache/report.pdf' });
  calls.remove.mockResolvedValue(undefined);
});

it('shares the original preview bytes and cleans up after the sheet closes', async () => {
  calls.share.mockResolvedValue({});
  await shareExport(new Blob(['%PDF']), 'report.pdf');
  expect(calls.write.mock.calls[0][0]).toMatchObject({ data: 'JVBERg==', directory: 'CACHE' });
  expect(calls.share).toHaveBeenCalledWith({ title: 'EcoRuta', files: ['file:///cache/report.pdf'] });
  expect(calls.remove.mock.calls[0][0].path).toBe(calls.write.mock.calls[0][0].path);
});

it('cleans up after cancellation or errors and propagates failures other than cancellation', async () => {
  calls.share.mockRejectedValueOnce(new Error('Share canceled'));
  await expect(shareExport(new Blob(['png']), 'card.png')).resolves.toBeUndefined();
  calls.share.mockRejectedValueOnce(new Error('Share failed'));
  await expect(shareExport(new Blob(['png']), 'card.png')).rejects.toThrow('Share failed');
  expect(calls.remove).toHaveBeenCalledTimes(2);
});
