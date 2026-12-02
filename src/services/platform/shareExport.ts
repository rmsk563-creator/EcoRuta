import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

export async function shareExport(blob: Blob, filename: string) {
  if (!Capacitor.isNativePlatform()) {
    const href = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = href;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(href), 10_000);
    return;
  }
  const encoded = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
  const path = `ecoruta-${crypto.randomUUID()}-${filename}`;
  try {
    const { uri } = await Filesystem.writeFile({ path, directory: Directory.Cache, data: encoded });
    await Share.share({ title: 'EcoRuta', files: [uri] });
  } catch (error) {
    const message = error instanceof Error ? error.message : String((error as { message?: string })?.message ?? '');
    if (!/cancel|dismiss/i.test(message)) throw error;
  } finally {
    await Filesystem.deleteFile({ path, directory: Directory.Cache }).catch(() => undefined);
  }
}
