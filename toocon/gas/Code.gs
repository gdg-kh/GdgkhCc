/**
 * GDG Kaohsiung TOOCON 講者報名與 3600 x 1800 宣傳圖自動收件端點（Google Apps Script）
 *
 * 使用方式請參閱同目錄下的 README.md。
 * 請在「專案設定 > 指令碼屬性」新增 SPREADSHEET_ID（選填 DRIVE_FOLDER_ID），避免將正式 ID 硬編碼於公開程式碼庫。
 */

const SPREADSHEET_ID = '';
const SHEET_NAME = '講者報名';
const DRIVE_FOLDER_ID = '';
const MAX_PNG_BYTES = 10 * 1024 * 1024;
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

const STANDARD_HEADERS = [
  '時間戳記',
  '電子郵件地址',
  '請問我要怎麼聯絡您？',
  '講者名稱（會用來聯絡和宣傳）',
  '講者照片（圓形裁切 900 x 900 PNG）',
  '講者簡介，用 \\n 表示換行（會用來宣傳）',
  '議程名稱（會用來宣傳）',
  '議程簡介，用 \\n 表示換行（會用來宣傳）',
  '請問您想要講那一場呢？',
  '議程有 40 分鐘給您發揮，如果提早結束就是會眾交流時間，不需要有壓力',
  '議程主要語言',
  '請問您願意公開簡報在 GDG 高雄臉書社團嗎',
  '我們會在 Facebook 或 LinkedIn 發講者介紹，想被 Tag 的話請留帳號讓我加你好友',
  '請問活動中同意被主辦單位或會眾影像記錄嗎？',
  '有想要宣傳的資料嗎',
  '講者組織（顯示在 GDG Community）',
  '講者職稱（顯示在 GDG Community）',
  '如果有機會錄影存檔，上傳到 YouTube 您會想要嗎？',
  '飲料品名（預設 L 杯）',
  '甜度',
  '冰塊',
  '加料',
  '自動產出宣傳圖（3600x1800）',
];

function getConfigId(propKey, fallback) {
  const props = PropertiesService.getScriptProperties();
  return String((props && props.getProperty(propKey)) || fallback || '').trim();
}

function getSpreadsheetId() {
  const id = getConfigId('SPREADSHEET_ID', SPREADSHEET_ID);
  if (!id) {
    throw new Error('尚未設定指令碼屬性 SPREADSHEET_ID，請於 Apps Script 專案設定中補上目標試算表 ID。');
  }
  return id;
}

function isValidPngBytes(bytes) {
  if (!bytes || bytes.length < PNG_SIGNATURE.length) {
    return false;
  }
  for (let i = 0; i < PNG_SIGNATURE.length; i += 1) {
    const unsignedByte = bytes[i] < 0 ? bytes[i] + 256 : bytes[i];
    if (unsignedByte !== PNG_SIGNATURE[i]) {
      return false;
    }
  }
  return true;
}

function sanitizeCellValue(value) {
  if (typeof value !== 'string') {
    return value === null || value === undefined ? '' : value;
  }
  if (/^[=+\-@\t\r]/.test(value)) {
    return "'" + value;
  }
  return value;
}

function saveBase64Png(folder, base64DataUrl, filename) {
  if (!base64DataUrl || typeof base64DataUrl !== 'string') {
    return '';
  }
  const commaIdx = base64DataUrl.indexOf(',');
  const rawBase64 = commaIdx >= 0 ? base64DataUrl.slice(commaIdx + 1) : base64DataUrl;
  const bytes = Utilities.base64Decode(rawBase64);
  if (bytes.length > MAX_PNG_BYTES) {
    throw new Error('圖片大小超過 10 MB 上限：' + filename);
  }
  if (!isValidPngBytes(bytes)) {
    throw new Error('圖片格式驗證失敗（非合法 PNG 檔頭）：' + filename);
  }
  const blob = Utilities.newBlob(bytes, 'image/png', filename);
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return file.getUrl();
}

function getTargetFolder(spreadsheetId) {
  const folderId = getConfigId('DRIVE_FOLDER_ID', DRIVE_FOLDER_ID);
  if (folderId) {
    return DriveApp.getFolderById(folderId);
  }
  const ssFile = DriveApp.getFileById(spreadsheetId);
  const parents = ssFile.getParents();
  if (parents.hasNext()) {
    return parents.next();
  }
  return DriveApp.getRootFolder();
}

function ensureSheetWithHeaders(spreadsheetId) {
  const ss = SpreadsheetApp.openById(spreadsheetId);
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(STANDARD_HEADERS);
    return { sheet, headers: STANDARD_HEADERS.slice() };
  }
  const lastCol = Math.max(sheet.getLastColumn(), 1);
  const headers = sheet
    .getRange(1, 1, 1, lastCol)
    .getValues()[0]
    .map((v) => String(v || '').trim());
  if (!headers.some((h) => h.indexOf('自動產出宣傳圖') >= 0)) {
    headers.push('自動產出宣傳圖（3600x1800）');
    sheet.getRange(1, headers.length).setValue('自動產出宣傳圖（3600x1800）');
  }
  return { sheet, headers };
}

function resolveColumnValue(header, payload, submittedAt, avatarUrl, promoUrl) {
  if (header.indexOf('時間戳記') >= 0) return submittedAt;
  if (header.indexOf('電子郵件') >= 0) return sanitizeCellValue(payload.email || '');
  if (header.indexOf('怎麼聯絡') >= 0) return sanitizeCellValue(payload.contact || '');
  if (header.indexOf('講者名稱') >= 0) return sanitizeCellValue(payload.speakerName || '');
  if (header.indexOf('講者照片') >= 0) return sanitizeCellValue(avatarUrl || '');
  if (header.indexOf('講者簡介') >= 0) return sanitizeCellValue(payload.speakerBio || '');
  if (header.indexOf('議程名稱') >= 0) return sanitizeCellValue(payload.talkTitle || '');
  if (header.indexOf('議程簡介') >= 0) return sanitizeCellValue(payload.talkDesc || '');
  if (header.indexOf('想講') >= 0 || header.indexOf('想要講那一場') >= 0) {
    return sanitizeCellValue(payload.sessionOption || '');
  }
  if (header.indexOf('40 分鐘') >= 0 || header.indexOf('時段') >= 0) {
    const timeText = payload.timeOption || '';
    const note = payload.sessionNote || '';
    return sanitizeCellValue(note ? timeText + '（' + note + '）' : timeText);
  }
  if (header.indexOf('主要語言') >= 0) return sanitizeCellValue(payload.language || '');
  if (header.indexOf('公開簡報') >= 0) return sanitizeCellValue(payload.slidesConsent || '');
  if (header.indexOf('Tag') >= 0 || header.indexOf('Fackbook') >= 0 || header.indexOf('Facebook') >= 0) {
    return sanitizeCellValue(payload.socialTag || '');
  }
  if (header.indexOf('影像記錄') >= 0) return sanitizeCellValue(payload.mediaConsent || '');
  if (header.indexOf('宣傳的資料') >= 0) return sanitizeCellValue(payload.promoLink || '');
  if (header.indexOf('講者組織') >= 0) return sanitizeCellValue(payload.org || '');
  if (header.indexOf('講者職稱') >= 0) return sanitizeCellValue(payload.jobTitle || '');
  if (header.indexOf('youtube.com') >= 0 || header.indexOf('YouTube') >= 0) {
    return sanitizeCellValue(payload.youtubeConsent || '');
  }
  if (header.indexOf('飲料品名') >= 0) return sanitizeCellValue(payload.drinkName || '');
  if (header.indexOf('甜度') >= 0) return sanitizeCellValue(payload.drinkSugar || '');
  if (header.indexOf('冰塊') >= 0) return sanitizeCellValue(payload.drinkIce || '');
  if (header.indexOf('加料') >= 0) return sanitizeCellValue(payload.drinkTopping || '');
  if (header.indexOf('自動產出宣傳圖') >= 0) return sanitizeCellValue(promoUrl || '');
  return '';
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  let locked = false;
  try {
    if (!e || !e.postData || !e.postData.contents) {
      throw new Error('缺少請求內容（postData.contents）。');
    }
    const payload = JSON.parse(e.postData.contents);
    if (!payload || typeof payload !== 'object') {
      throw new Error('無效的 JSON 資料格式。');
    }
    const email = String(payload.email || '').trim();
    const speakerName = String(payload.speakerName || '').trim();
    const talkTitle = String(payload.talkTitle || '').trim();
    if (!email || !speakerName || !talkTitle) {
      throw new Error('缺少必填欄位（email、speakerName 或 talkTitle）。');
    }

    const spreadsheetId = getSpreadsheetId();
    const folder = getTargetFolder(spreadsheetId);

    const issueTag = (payload.slotMeta && payload.slotMeta.issue ? payload.slotMeta.issue : 'TOOCON').replace(
      /\s+/g,
      '_'
    );
    const safeName = speakerName.replace(/[^\w\u4e00-\u9fa5-]+/g, '_');

    const promoUrl = saveBase64Png(
      folder,
      payload.promoPngBase64,
      issueTag + '_' + safeName + '_宣傳圖_3600x1800.png'
    );
    const avatarUrl = saveBase64Png(
      folder,
      payload.avatarPngBase64,
      issueTag + '_' + safeName + '_講者照片_900x900.png'
    );

    const submittedAt = Utilities.formatDate(new Date(), 'Asia/Taipei', 'yyyy/MM/dd HH:mm:ss');

    lock.waitLock(15000);
    locked = true;
    const { sheet, headers } = ensureSheetWithHeaders(spreadsheetId);
    const row = headers.map((h) => resolveColumnValue(h, payload, submittedAt, avatarUrl, promoUrl));
    sheet.appendRow(row);

    return ContentService.createTextOutput(
      JSON.stringify({ ok: true, promoFileUrl: promoUrl, avatarFileUrl: avatarUrl })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: err && err.message ? err.message : String(err) })
    ).setMimeType(ContentService.MimeType.JSON);
  } finally {
    if (locked) {
      lock.releaseLock();
    }
  }
}
