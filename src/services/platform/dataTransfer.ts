import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import type { EcoRutaDataExport } from '../../data/types';

function exportFileName(date = new Date()) {
  return `ecoruta-datos-${date.toISOString().slice(0, 10)}.json`;
}

function downloadOnWeb(contents: string, fileName: string) {
  const blob = new Blob([contents], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

export async function exportEcoRutaData(data: EcoRutaDataExport, date = new Date()) {
  await shareJson(data, exportFileName(date), 'Copia de datos de EcoRuta');
}

export async function exportPersonalAccountData(data: object, date = new Date()) {
  await shareJson(data, `ecoruta-personal-${date.toISOString().slice(0, 10)}.json`, 'Datos personales de EcoRuta');
}

async function shareJson(data: object, fileName: string, title: string) {
  const contents = JSON.stringify(data, null, 2);

  if (!Capacitor.isNativePlatform()) {
    downloadOnWeb(contents, fileName);
    return;
  }

  const canShare = await Share.canShare();
  if (!canShare.value) throw new Error('Este dispositivo no permite compartir la copia JSON.');

  const file = await Filesystem.writeFile({
    path: fileName,
    data: contents,
    directory: Directory.Cache,
    encoding: Encoding.UTF8,
  });

  try {
    await Share.share({
      title,
      files: [file.uri],
      dialogTitle: 'Guardar o compartir copia JSON',
    });
  } finally {
    await Filesystem.deleteFile({ path: fileName, directory: Directory.Cache }).catch(() => undefined);
  }
}
