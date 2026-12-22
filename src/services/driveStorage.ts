import { DRIVE_ROOT_FOLDER_ID } from '../config/driveFolders';
import type { ActivityType, Player } from '../types/odisea';

export interface DriveUploadResult {
  imageUrl: string;
  driveFileId: string | null;
  driveViewUrl: string | null;
  uploadedToDrive: boolean;
  folderName: string;
}

/**
 * Comprime la imagen en el navegador a JPEG ligero (máx. 1080px)
 * para subirla rápido desde datos móviles y renderizarla fluida en el Feed.
 */
export function compressImageFile(file: File, maxDimension = 1080, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer el archivo de imagen.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('El archivo seleccionado no es una imagen válida.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo procesar la imagen.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      if (typeof reader.result === 'string') {
        img.src = reader.result;
      } else {
        reject(new Error('Formato de lectura no soportado.'));
      }
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Recorta al centro y comprime una imagen de perfil a un cuadrado ligero (256x256 JPEG)
 * para guardarla en players.avatar_url y sincronizarla al instante en todos los celulares.
 */
export function compressAvatarImage(file: File, size = 256, quality = 0.8): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('El archivo no es una imagen válida.'));
      img.onload = () => {
        const minSide = Math.min(img.width, img.height);
        const sx = Math.round((img.width - minSide) / 2);
        const sy = Math.round((img.height - minSide) / 2);
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo procesar la foto de perfil.'));
          return;
        }
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      if (typeof reader.result === 'string') {
        img.src = reader.result;
      } else {
        reject(new Error('Formato de lectura no soportado.'));
      }
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Recorta y comprime un banner horizontal de Clan (900x320 JPEG ligero)
 * para guardarlo en teams.banner_url y mostrarlo en Clanes y Perfil del Clan.
 */
export function compressBannerImage(
  file: File,
  targetW = 900,
  targetH = 320,
  quality = 0.8
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen del banner.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('El archivo no es una imagen válida.'));
      img.onload = () => {
        const targetRatio = targetW / targetH;
        const imgRatio = img.width / img.height;
        let sx = 0;
        let sy = 0;
        let sw = img.width;
        let sh = img.height;

        if (imgRatio > targetRatio) {
          sw = Math.round(img.height * targetRatio);
          sx = Math.round((img.width - sw) / 2);
        } else {
          sh = Math.round(img.width / targetRatio);
          sy = Math.round((img.height - sh) / 2);
        }

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo procesar el banner.'));
          return;
        }
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      if (typeof reader.result === 'string') {
        img.src = reader.result;
      } else {
        reject(new Error('Formato de lectura no soportado.'));
      }
    };
    reader.readAsDataURL(file);
  });
}

export function resolveDriveUploadEndpoint(configUrl?: string | null): string | null {
  const fromConfig = configUrl?.trim();
  if (fromConfig) return fromConfig;
  const fromEnv = (import.meta.env.VITE_DRIVE_UPLOAD_URL as string | undefined)?.trim();
  return fromEnv && fromEnv.length > 0 ? fromEnv : null;
}

/**
 * Sube una foto comprobante a la subcarpeta personal del jugador dentro de
 * Google Drive ("La Odisea") usando el Web App de Google Apps Script.
 * Si el endpoint aún no está configurado, guarda la versión comprimida localmente
 * para que el Feed estilo Instagram funcione de inmediato en modo preview.
 */
export async function uploadActivityPhotoToDrive(params: {
  dataUrl: string;
  player: Player;
  activityType: ActivityType;
  date: string;
  distanceKm?: number | null;
  rootFolderId?: string;
  uploadEndpoint?: string | null;
}): Promise<DriveUploadResult> {
  const { dataUrl, player, activityType, date, distanceKm, rootFolderId, uploadEndpoint } = params;
  const endpoint = resolveDriveUploadEndpoint(uploadEndpoint);
  const safePlayerSlug = player.nickname
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_');
  const distPart = distanceKm ? `_${distanceKm}km` : '';
  const fileName = `${date}_${safePlayerSlug}_${activityType}${distPart}_${Date.now().toString().slice(-4)}.jpg`;

  if (!endpoint) {
    return {
      imageUrl: dataUrl,
      driveFileId: null,
      driveViewUrl: null,
      uploadedToDrive: false,
      folderName: player.nickname,
    };
  }

  const base64Data = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;

  // Usamos text/plain para evitar preflight CORS con Google Apps Script Web Apps
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      rootFolderId: rootFolderId || DRIVE_ROOT_FOLDER_ID,
      folderId: player.drive_folder_id || null,
      playerName: player.nickname,
      fileName,
      mimeType: 'image/jpeg',
      base64Data,
    }),
  });

  if (!response.ok) {
    throw new Error(`Error al subir foto a Google Drive (HTTP ${response.status}).`);
  }

  const payload = (await response.json()) as {
    ok?: boolean;
    error?: string;
    fileId?: string;
    imageUrl?: string;
    viewUrl?: string;
    folderName?: string;
  };

  if (!payload.ok || !payload.fileId) {
    throw new Error(payload.error || 'Google Drive no devolvió un ID de archivo válido.');
  }

  return {
    imageUrl: payload.imageUrl || `https://lh3.googleusercontent.com/d/${payload.fileId}=w1200`,
    driveFileId: payload.fileId,
    driveViewUrl:
      payload.viewUrl || `https://drive.google.com/file/d/${payload.fileId}/view`,
    uploadedToDrive: true,
    folderName: payload.folderName || player.nickname,
  };
}

/**
 * Verifica que el Web App de Apps Script responda correctamente.
 */
export async function testDriveUploadEndpoint(endpoint: string): Promise<{
  ok: boolean;
  message: string;
}> {
  try {
    const url = endpoint.includes('?') ? `${endpoint}&ping=1` : `${endpoint}?ping=1`;
    const res = await fetch(url);
    if (!res.ok) {
      return { ok: false, message: `El servidor respondió HTTP ${res.status}.` };
    }
    const data = (await res.json()) as { ok?: boolean; rootFolderName?: string; error?: string };
    if (data.ok) {
      return {
        ok: true,
        message: `Conectado correctamente a la carpeta "${data.rootFolderName || 'La Odisea'}".`,
      };
    }
    return { ok: false, message: data.error || 'Respuesta inválida del script.' };
  } catch {
    return {
      ok: false,
      message: 'No se pudo conectar. Verificá que el Web App esté publicado para "Cualquier persona".',
    };
  }
}
