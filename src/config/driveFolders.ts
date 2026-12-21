/**
 * Carpeta raíz y subcarpetas detectadas en Google Drive "La Odisea".
 * URL raíz: https://drive.google.com/drive/folders/1-EqoCkB91BdqaVhMlF2mC1PdNVH3r6I7
 */
export const DRIVE_ROOT_FOLDER_ID = '1-EqoCkB91BdqaVhMlF2mC1PdNVH3r6I7';
export const DRIVE_ROOT_FOLDER_URL = `https://drive.google.com/drive/folders/${DRIVE_ROOT_FOLDER_ID}`;

export interface DriveSubfolderOption {
  name: string;
  id: string;
}

export const KNOWN_DRIVE_SUBFOLDERS: DriveSubfolderOption[] = [
  { name: 'Arre', id: '1PgOpa-iq2yCzg1UuYQD5QYRFI5Nur9J-' },
  { name: 'Bruno', id: '1B8FN0t2kZJupGp1OXDIdokVYy73ObIus' },
  { name: 'Dalessio', id: '1-WtmcmKU7xuRq34_d5JTVkyvUbK0D1V-' },
  { name: 'Fede', id: '1nzKzZAfV-qXiPFKZn0_BYSeNY-7GaB1h' },
  { name: 'Greppi', id: '1pabmzUBgiFAAUeg3Z2FkLG9PXYLsfUBs' },
  { name: 'Juan', id: '1GlGVuuFk71oqznSiKVfgjwFWvlBMeHf4' },
  { name: 'Nahmias', id: '1pNsrmakiWCarcsuEXkV9NB5NcSUHLmp2' },
  { name: 'Ranieri', id: '1NPFb8fLjkgebsEBsaZQ0CMiTtcclHkCy' },
  { name: 'Tolosa', id: '10VNVEiaVhz50SHvHRKJcuZPPcvC51mH1' },
];

export function getDriveFolderUrl(folderId: string | null | undefined): string {
  return `https://drive.google.com/drive/folders/${folderId || DRIVE_ROOT_FOLDER_ID}`;
}

export function getDriveFolderNameById(folderId: string | null | undefined): string | null {
  if (!folderId) return null;
  return KNOWN_DRIVE_SUBFOLDERS.find((f) => f.id === folderId)?.name ?? null;
}
