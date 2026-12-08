import { initSiteShell, resolveSitePath } from './site-shell.js';
import { exportCroppedAvatarPng, OUTPUT_HEIGHT, OUTPUT_WIDTH, renderTooconPromo } from './toocon-canvas.js';

initSiteShell();

const canvas = document.getElementById('gdg-promo-canvas');
const canvasFrame = document.getElementById('gdg-canvas-frame');
const form = document.getElementById('gdg-apply-form');
const submitBtn = document.getElementById('gdg-submit-btn');
const downloadBtn = document.getElementById('gdg-download-png');
const statusBanner = document.getElementById('gdg-submit-status');

const slotSelect = document.getElementById('field-slot');
const photoInput = document.getElementById('field-photo');
const zoomRange = document.getElementById('field-zoom');
const resetCropBtn = document.getElementById('gdg-reset-crop');
const photoHint = document.getElementById('photo-hint');

const inputs = {
  speakerName: document.getElementById('field-speaker-name'),
  speakerBio: document.getElementById('field-speaker-bio'),
  talkTitle: document.getElementById('field-talk-title'),
  talkDesc: document.getElementById('field-talk-desc'),
};

const counters = {
  speakerName: document.getElementById('counter-speaker-name'),
  speakerBio: document.getElementById('counter-speaker-bio'),
  talkTitle: document.getElementById('counter-talk-title'),
  talkDesc: document.getElementById('counter-talk-desc'),
};

let slotsConfig = { gasEndpointUrl: '', slots: [] };
let activeSlot = null;
let loadedImage = null;
let zoom = 1;
let panX = 0;
let panY = 0;
let fontsReady = false;

function getCheckedValue(name) {
  const checked = form.querySelector(`input[name="${name}"]:checked`);
  return checked ? checked.value : '';
}

function getPreviewState() {
  return {
    date: activeSlot ? activeSlot.date : '2027.01.12',
    timeSlot: activeSlot ? activeSlot.timeSlot : '19:10 - 19:50',
    venueName: activeSlot ? activeSlot.venueName : '大港創艦 MEGABAY - 飛行甲板',
    venueAddress: activeSlot ? activeSlot.venueAddress : '高雄市苓雅區自強三路 3 號（高雄 85 大樓 19 樓）',
    speakerName: inputs.speakerName.value,
    speakerBio: inputs.speakerBio.value,
    talkTitle: inputs.talkTitle.value,
    talkDesc: inputs.talkDesc.value,
    image: loadedImage,
    zoom,
    panX,
    panY,
  };
}

function updateValidationUi(result) {
  const modeLabel = document.getElementById('gdg-layout-mode');
  if (modeLabel) {
    modeLabel.textContent =
      result.titleMode === 'double' ? '雙行標題版型（議程簡介上限 5 行）' : '單行標題版型（議程簡介上限 6 行）';
  }

  const { speakerName, speakerBio, talkTitle, talkDesc } = result.fields;

  counters.speakerName.textContent = speakerName.overflow
    ? `超出單行寬度（目前 ${speakerName.widthRatio}%）`
    : `1 / 1 行 · 寬度 ${speakerName.widthRatio}%`;
  counters.speakerName.classList.toggle('is-overflow', speakerName.overflow);
  inputs.speakerName.classList.toggle('is-overflow', speakerName.overflow);

  counters.speakerBio.textContent = speakerBio.overflow
    ? `已超出上限（${speakerBio.lines} / ${speakerBio.max} 行）`
    : `${speakerBio.lines} / ${speakerBio.max} 行`;
  counters.speakerBio.classList.toggle('is-overflow', speakerBio.overflow);
  inputs.speakerBio.classList.toggle('is-overflow', speakerBio.overflow);

  counters.talkTitle.textContent = talkTitle.overflow
    ? `已超出上限（${talkTitle.lines} / ${talkTitle.max} 行）`
    : `${talkTitle.lines} / ${talkTitle.max} 行`;
  counters.talkTitle.classList.toggle('is-overflow', talkTitle.overflow);
  inputs.talkTitle.classList.toggle('is-overflow', talkTitle.overflow);

  counters.talkDesc.textContent = talkDesc.overflow
    ? `已超出上限（${talkDesc.lines} / ${talkDesc.max} 行）`
    : `${talkDesc.lines} / ${talkDesc.max} 行`;
  counters.talkDesc.classList.toggle('is-overflow', talkDesc.overflow);
  inputs.talkDesc.classList.toggle('is-overflow', talkDesc.overflow);

  const hasOpenSlot = Boolean(activeSlot);
  const canSubmit = result.isValid && hasOpenSlot && Boolean(loadedImage);
  if (submitBtn) {
    submitBtn.disabled = !canSubmit;
  }
}

function redraw(showGuides = true) {
  if (!canvas) {
    return null;
  }
  const result = renderTooconPromo(canvas, getPreviewState(), { showGuides });
  if (showGuides) {
    updateValidationUi(result);
  }
  return result;
}

function triggerDownload(dataUrl, filename) {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function showBanner(kind, message) {
  if (!statusBanner) {
    return;
  }
  statusBanner.hidden = false;
  statusBanner.className = `gdg-status-banner ${kind}`;
  statusBanner.textContent = message;
}

async function initFontsAndSlots() {
  try {
    await document.fonts.ready;
    await Promise.all([
      document.fonts.load('400 20px "GenKiGothic2TW"'),
      document.fonts.load('700 40px "GenKiGothic2TW"'),
      document.fonts.load('500 41px "JetBrains Mono"'),
    ]);
    fontsReady = true;
  } catch (err) {
    console.warn('字體預載未完整完成，使用系統字體備援：', err);
  }

  try {
    const res = await fetch(resolveSitePath('toocon/data/open-slots.json'));
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    slotsConfig = await res.json();
    const openSlots = Array.isArray(slotsConfig.slots) ? slotsConfig.slots.filter((s) => s.open) : [];

    if (openSlots.length === 0) {
      slotSelect.innerHTML = '<option value="">目前暫無開放報名的未來場次</option>';
      activeSlot = null;
    } else {
      slotSelect.innerHTML = openSlots
        .map((slot) => `<option value="${slot.id}">${slot.formOptionLabel} · ${slot.timeSlot}</option>`)
        .join('');

      const urlSlot = new URLSearchParams(window.location.search).get('slot');
      const matched = openSlots.find((s) => s.id === urlSlot) || openSlots[0];
      slotSelect.value = matched.id;
      activeSlot = matched;
    }

    if (!slotsConfig.gasEndpointUrl) {
      showBanner(
        '',
        '提醒：目前尚未設定 Google Apps Script 收件網址（toocon/data/open-slots.json 的 gasEndpointUrl）。您仍可完整測試排版預覽與下載 3600 x 1800 PNG 宣傳圖。'
      );
    }
  } catch (err) {
    console.error('載入開放場次設定失敗：', err);
  }

  redraw(true);
}

// 監聽表單輸入即時重繪
for (const el of Object.values(inputs)) {
  if (el) {
    el.addEventListener('input', () => redraw(true));
  }
}

if (slotSelect) {
  slotSelect.addEventListener('change', () => {
    const openSlots = Array.isArray(slotsConfig.slots) ? slotsConfig.slots : [];
    activeSlot = openSlots.find((s) => s.id === slotSelect.value) || null;
    redraw(true);
  });
}

// 圖片上傳與尺寸檢核
if (photoInput) {
  photoInput.addEventListener('change', () => {
    const file = photoInput.files && photoInput.files[0];
    if (!file) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        loadedImage = img;
        zoom = 1;
        panX = 0;
        panY = 0;
        if (zoomRange) {
          zoomRange.value = '1';
          zoomRange.disabled = false;
        }
        if (resetCropBtn) {
          resetCropBtn.disabled = false;
        }
        if (canvasFrame) {
          canvasFrame.classList.add('has-photo');
        }
        if (photoHint) {
          const small = img.naturalWidth < 600 || img.naturalHeight < 600;
          photoHint.textContent = small
            ? `已載入（${img.naturalWidth} x ${img.naturalHeight} px），建議至少 600 x 600 px 以上較清晰。可在右側拖曳調整位置。`
            : `已載入（${img.naturalWidth} x ${img.naturalHeight} px），可在右側預覽圓圈內拖曳並縮放調整位置。`;
          photoHint.classList.toggle('is-error', small);
        }
        redraw(true);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

if (zoomRange) {
  zoomRange.addEventListener('input', () => {
    zoom = Number(zoomRange.value) || 1;
    redraw(true);
  });
}

if (resetCropBtn) {
  resetCropBtn.addEventListener('click', () => {
    zoom = 1;
    panX = 0;
    panY = 0;
    if (zoomRange) {
      zoomRange.value = '1';
    }
    redraw(true);
  });
}

// 在預覽畫布圓框上直接拖曳調整頭像位置
if (canvasFrame && canvas) {
  let dragging = false;
  let lastX = 0;
  let lastY = 0;

  canvasFrame.addEventListener('pointerdown', (evt) => {
    if (!loadedImage) {
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const logicalX = ((evt.clientX - rect.left) / rect.width) * 1200;
    const logicalY = ((evt.clientY - rect.top) / rect.height) * 600;
    const dist = Math.hypot(logicalX - 200, logicalY - 200);
    if (dist <= 165) {
      dragging = true;
      lastX = evt.clientX;
      lastY = evt.clientY;
      canvasFrame.setPointerCapture(evt.pointerId);
    }
  });

  canvasFrame.addEventListener('pointermove', (evt) => {
    if (!dragging) {
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const dx = ((evt.clientX - lastX) / rect.width) * 1200;
    const dy = ((evt.clientY - lastY) / rect.height) * 600;
    lastX = evt.clientX;
    lastY = evt.clientY;
    panX += dx;
    panY += dy;
    redraw(true);
  });

  const endDrag = () => {
    dragging = false;
  };
  canvasFrame.addEventListener('pointerup', endDrag);
  canvasFrame.addEventListener('pointercancel', endDrag);
}

// 手動下載 3600 x 1800 PNG 宣傳圖
if (downloadBtn) {
  downloadBtn.addEventListener('click', () => {
    const cleanResult = redraw(false);
    const dataUrl = canvas.toDataURL('image/png');
    redraw(true);
    const issueTag = activeSlot ? activeSlot.issue.replace(/\s+/g, '_') : 'TOOCON';
    const speakerTag = (inputs.speakerName.value || 'speaker').trim().replace(/[^\w\u4e00-\u9fa5-]+/g, '_');
    triggerDownload(dataUrl, `${issueTag}_${speakerTag}_${OUTPUT_WIDTH}x${OUTPUT_HEIGHT}.png`);
    if (cleanResult && !cleanResult.isValid) {
      showBanner('is-error', '已下載目前預覽圖，但部分文字仍超出框線，送出前請先精簡文字。');
    }
  });
}

// 表單送出（寫入 Google Apps Script）
if (form) {
  form.addEventListener('submit', async (evt) => {
    evt.preventDefault();
    if (!fontsReady) {
      await document.fonts.ready;
    }
    const check = redraw(false);
    if (!check || !check.isValid) {
      redraw(true);
      showBanner('is-error', '仍有文字超出宣傳圖框線上限，請依紅色提示修正後再送出。');
      return;
    }
    if (!loadedImage) {
      redraw(true);
      showBanner('is-error', '請先上傳講者照片。');
      return;
    }
    if (!activeSlot) {
      redraw(true);
      showBanner('is-error', '請選擇開放報名的場次與時段。');
      return;
    }

    const promoPngBase64 = canvas.toDataURL('image/png');
    const avatarPngBase64 = exportCroppedAvatarPng(getPreviewState());
    redraw(true);

    const payload = {
      submittedAt: new Date().toLocaleString('zh-TW', { hour12: false }),
      email: document.getElementById('field-email').value.trim(),
      contact: document.getElementById('field-contact').value.trim(),
      speakerName: inputs.speakerName.value.trim(),
      speakerBio: inputs.speakerBio.value.trim(),
      talkTitle: inputs.talkTitle.value.trim(),
      talkDesc: inputs.talkDesc.value.trim(),
      sessionOption: activeSlot.formOptionLabel,
      timeOption: activeSlot.formTimeLabel,
      sessionNote: document.getElementById('field-session-note').value.trim(),
      language: getCheckedValue('language'),
      slidesConsent: getCheckedValue('slidesConsent'),
      socialTag: document.getElementById('field-social-tag').value.trim(),
      mediaConsent: getCheckedValue('mediaConsent'),
      promoLink: document.getElementById('field-promo-link').value.trim(),
      org: document.getElementById('field-org').value.trim(),
      jobTitle: document.getElementById('field-job-title').value.trim(),
      youtubeConsent: getCheckedValue('youtubeConsent'),
      drinkName: document.getElementById('field-drink-name').value.trim(),
      drinkSugar: document.getElementById('field-drink-sugar').value,
      drinkIce: document.getElementById('field-drink-ice').value,
      drinkTopping: document.getElementById('field-drink-topping').value.trim(),
      slotMeta: {
        issue: activeSlot.issue,
        date: activeSlot.date,
        timeSlot: activeSlot.timeSlot,
      },
      promoPngBase64,
      avatarPngBase64,
    };

    if (!slotsConfig.gasEndpointUrl) {
      showBanner(
        '',
        '目前為離線預覽模式（尚未綁定 Google Apps Script 網址）。已為您保留預覽結果，您可以點擊下方「下載 3600 x 1800 PNG」留存圖檔，或聯絡主辦人設定 gasEndpointUrl。'
      );
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = '正在上傳宣傳圖與報名資料...';

    try {
      const response = await fetch(slotsConfig.gasEndpointUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        },
        body: JSON.stringify(payload),
      });
      const resJson = await response.json();
      if (!response.ok || !resJson.ok) {
        throw new Error(resJson.error || `HTTP ${response.status}`);
      }
      showBanner(
        'is-success',
        `報名已送出！系統已將您的 3600 x 1800 宣傳圖與報名資料寫入 TOOCON 試算表。歡迎下載留存宣傳圖。`
      );
      submitBtn.textContent = '已送出報名';
    } catch (err) {
      console.error('送出失敗：', err);
      showBanner(
        'is-error',
        `送出失敗（${err.message}）。請先下載 3600 x 1800 宣傳圖備份，並聯絡主辦人確認 Apps Script 部署權限。`
      );
      submitBtn.disabled = false;
      submitBtn.textContent = '重新送出講者報名';
    }
  });
}

initFontsAndSlots();
