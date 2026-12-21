/**
 * ============================================================================
 * LA ODISEA — Google Apps Script Bridge para subir fotos a Google Drive
 * ============================================================================
 * Carpeta raíz preconfigurada: "La Odisea"
 * https://drive.google.com/drive/folders/1-EqoCkB91BdqaVhMlF2mC1PdNVH3r6I7
 *
 * CÓMO ACTIVARLO EN 1 MINUTO (solo lo hace el dueño de la carpeta):
 * 1. Entrá a https://script.google.com y hacé clic en "Nuevo proyecto".
 * 2. Pegá TODO este archivo y guardá (Ctrl+S).
 * 3. Arriba a la derecha: "Implementar" -> "Nueva implementación".
 * 4. Tipo: "Aplicación web".
 *    - Ejecutar como: "Yo" (tu cuenta dueña de la carpeta La Odisea)
 *    - Quién tiene acceso: "Cualquier persona"
 * 5. Aceptá los permisos de Google Drive y copiá la URL terminada en `/exec`.
 * 6. Pegá esa URL en el Panel Admin de LA ODISEA (o en `.env` como VITE_DRIVE_UPLOAD_URL).
 */

var DEFAULT_ROOT_FOLDER_ID = '1-EqoCkB91BdqaVhMlF2mC1PdNVH3r6I7';

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function getOrCreatePlayerFolder(rootFolder, folderId, playerName) {
  // 1) Si viene el ID exacto de la subcarpeta del jugador, usarlo directo
  if (folderId) {
    try {
      return DriveApp.getFolderById(folderId);
    } catch (err) {
      // Si el ID no existe o fue movido, buscamos por nombre
    }
  }

  // 2) Buscar subcarpeta existente con el nombre del jugador dentro de La Odisea
  var cleanName = (playerName || 'Sin_Nombre').toString().trim();
  var iter = rootFolder.getFoldersByName(cleanName);
  if (iter.hasNext()) {
    return iter.next();
  }

  // 3) Si todavía no existe, crear la subcarpeta automáticamente
  return rootFolder.createFolder(cleanName);
}

function doGet(e) {
  try {
    var root = DriveApp.getFolderById(DEFAULT_ROOT_FOLDER_ID);
    var folders = [];
    var it = root.getFolders();
    while (it.hasNext()) {
      var f = it.next();
      folders.push({ id: f.getId(), name: f.getName() });
    }
    return jsonResponse({
      ok: true,
      service: 'la-odisea-drive-bridge',
      rootFolderId: DEFAULT_ROOT_FOLDER_ID,
      rootFolderName: root.getName(),
      subfolders: folders,
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents);
    var rootId = body.rootFolderId || DEFAULT_ROOT_FOLDER_ID;
    var rootFolder = DriveApp.getFolderById(rootId);
    var targetFolder = getOrCreatePlayerFolder(rootFolder, body.folderId, body.playerName);

    var mimeType = body.mimeType || 'image/jpeg';
    var fileName = body.fileName || 'odisea_' + new Date().getTime() + '.jpg';
    var bytes = Utilities.base64Decode(body.base64Data);
    var blob = Utilities.newBlob(bytes, mimeType, fileName);

    var file = targetFolder.createFile(blob);

    // Habilita visualización por link para que el Feed estilo Instagram muestre la foto a los 8 amigos
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

    var fileId = file.getId();
    return jsonResponse({
      ok: true,
      fileId: fileId,
      folderId: targetFolder.getId(),
      folderName: targetFolder.getName(),
      imageUrl: 'https://lh3.googleusercontent.com/d/' + fileId + '=w1200',
      viewUrl: 'https://drive.google.com/file/d/' + fileId + '/view',
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}
