import { cleanDeletedAccount, pendingAccountCleanup, readAccountAvatar, retryDeletedAccountCleanup, writeAccountAvatar } from './accountLocal';

it('keeps avatar images and account cleanup scoped to the exact UID', async () => {
  const accountA = 'a-' + crypto.randomUUID();
  const accountB = 'b-' + crypto.randomUUID();
  const avatarA = 'data:image/jpeg;base64,YQ==';
  const avatarB = 'data:image/jpeg;base64,Yg==';
  await writeAccountAvatar(accountA, avatarA);
  await writeAccountAvatar(accountB, avatarB);
  expect(await readAccountAvatar(accountA)).toBe(avatarA);
  expect(await readAccountAvatar(accountB)).toBe(avatarB);
  const data = { writeChats: vi.fn(async () => undefined), writeMobility: vi.fn(async () => undefined) };
  await cleanDeletedAccount(data, accountA);
  expect(await readAccountAvatar(accountA)).toBeNull();
  expect(await readAccountAvatar(accountB)).toBe(avatarB);
  expect(data.writeChats.mock.calls).toEqual([[accountA]]);
  expect(data.writeMobility.mock.calls).toEqual([[accountA]]);
  expect(await pendingAccountCleanup()).not.toContain(accountA);
  await writeAccountAvatar(accountB, null);
});

it('records partial cleanup failures and retries for the correct account', async () => {
  const uid = 'retry-' + crypto.randomUUID();
  const data = { writeChats: vi.fn(async () => undefined).mockRejectedValueOnce(new Error('storage')), writeMobility: vi.fn(async () => undefined) };
  await expect(cleanDeletedAccount(data, uid)).rejects.toThrow('storage');
  expect(await pendingAccountCleanup()).toContain(uid);
  await retryDeletedAccountCleanup(data);
  expect(await pendingAccountCleanup()).not.toContain(uid);
  expect(data.writeChats.mock.calls).toEqual([[uid], [uid]]);
});
