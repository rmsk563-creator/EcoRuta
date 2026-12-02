import { Preferences } from '@capacitor/preferences';

const avatarKey = (uid: string) => `account.avatar.v1:${uid}`;
const cleanupPrefix = 'account.deleted-local-cleanup.v1:';

export async function readAccountAvatar(uid: string) {
  const { value } = await Preferences.get({ key: avatarKey(uid) });
  return value?.startsWith('data:image/jpeg;base64,') ? value : null;
}

export async function writeAccountAvatar(uid: string, avatar: string | null) {
  const key = avatarKey(uid);
  if (avatar) await Preferences.set({ key, value: avatar });
  else await Preferences.remove({ key });
}

export async function resizeAccountPhoto(file: File) {
  if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type) || file.size > 10 * 1024 * 1024) {
    throw new Error('Elige una imagen JPEG, PNG, WebP o HEIC de hasta 10 MB.');
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const side = Math.min(image.naturalWidth, image.naturalHeight);
    if (!side) throw new Error('No se pudo leer la imagen.');
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('No se pudo preparar la imagen.');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, 256, 256);
    context.drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side, 0, 0, 256, 256);
    return canvas.toDataURL('image/jpeg', 0.82);
  } catch {
    throw new Error('No se pudo abrir esa imagen. Prueba con JPEG o PNG.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

interface AccountLocalData {
  writeChats(uid: string): Promise<void>;
  writeMobility(uid: string): Promise<void>;
}

async function removeAccountLocalData(data: AccountLocalData, uid: string) {
  await Promise.all([data.writeChats(uid), data.writeMobility(uid), writeAccountAvatar(uid, null)]);
  await Preferences.remove({ key: cleanupPrefix + uid });
}

export async function cleanDeletedAccount(data: AccountLocalData, uid: string) {
  await Preferences.set({ key: cleanupPrefix + uid, value: 'pending' }).catch(() => undefined);
  await removeAccountLocalData(data, uid);
}

export async function pendingAccountCleanup() {
  return (await Preferences.keys()).keys.filter((key) => key.startsWith(cleanupPrefix)).map((key) => key.slice(cleanupPrefix.length));
}

export async function retryDeletedAccountCleanup(data: AccountLocalData) {
  const pending = await pendingAccountCleanup();
  for (const uid of pending) await removeAccountLocalData(data, uid);
  return pending.length;
}
