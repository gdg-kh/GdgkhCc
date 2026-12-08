import { initSiteShell, resolveSitePath } from './site-shell.js';

initSiteShell();

function escapeHtml(str) {
  return String(str || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

async function loadPortalSummary() {
  const spotlightGrid = document.getElementById('gdg-spotlight-grid');
  const spotlightTitle = document.getElementById('gdg-spotlight-title');
  if (!spotlightGrid) {
    return;
  }

  try {
    const [portalRes, slotsRes] = await Promise.all([
      fetch(resolveSitePath('data/portal.json')),
      fetch(resolveSitePath('toocon/data/open-slots.json')),
    ]);
    if (!portalRes.ok) {
      throw new Error(`HTTP ${portalRes.status}`);
    }
    const portal = await portalRes.json();
    const openSlotsData = slotsRes.ok ? await slotsRes.json() : { slots: [] };

    const nowIso = new Date().toISOString();
    const recentEvents = Array.isArray(portal.recentEvents) ? portal.recentEvents : [];
    const upcomingBevy = recentEvents.filter((ev) => String(ev.startDate || '') >= nowIso);

    const openSlots = Array.isArray(openSlotsData.slots) ? openSlotsData.slots.filter((s) => s.open) : [];
    const openCards = openSlots.slice(0, 1).map((slot) => ({
      dateLabel: `${slot.date} · ${slot.timeSlot}`,
      title: `${slot.issue} 徵求講者投稿`,
      venueName: slot.venueName,
      seriesPath: `toocon/apply/?slot=${encodeURIComponent(slot.id)}`,
    }));

    let displayItems = [];
    if (upcomingBevy.length > 0) {
      if (spotlightTitle) {
        spotlightTitle.textContent = '即將登場場次與講者徵求';
      }
      displayItems = [...upcomingBevy, ...openCards].slice(0, 3);
    } else {
      if (openCards.length > 0 && spotlightTitle) {
        spotlightTitle.textContent = '近期紀錄與開放講者投稿場次';
      }
      displayItems = [...openCards, ...recentEvents].slice(0, 3);
    }

    if (displayItems.length === 0) {
      spotlightGrid.innerHTML =
        '<div class="gdg-spotlight-item"><p class="gdg-spotlight-title">目前尚無場次資料</p></div>';
      return;
    }

    spotlightGrid.innerHTML = displayItems
      .map((item) => {
        const href = resolveSitePath(item.seriesPath || item.url || 'toocon/');
        const venue = item.venueName || '高雄市';
        return `
          <a class="gdg-spotlight-item" href="${escapeHtml(href)}">
            <span class="gdg-spotlight-date gdg-mono">${escapeHtml(item.dateLabel)}</span>
            <span class="gdg-spotlight-title">${escapeHtml(item.title)}</span>
            <span class="gdg-spotlight-venue">${escapeHtml(venue)}</span>
          </a>
        `;
      })
      .join('');

    // 同步更新各系列真實場次數
    const seriesList = Array.isArray(portal.series) ? portal.series : [];
    for (const s of seriesList) {
      const el = document.querySelector(`[data-series-meta="${s.id}"]`);
      if (el) {
        el.textContent = `${s.yearSpan} · 已收錄 ${s.count} 場活動`;
      }
    }
  } catch (err) {
    console.error('載入首頁資料失敗：', err);
    spotlightGrid.innerHTML =
      '<div class="gdg-spotlight-item"><p class="gdg-spotlight-title">無法讀取活動摘要，請確認透過網頁伺服器開啟頁面。</p></div>';
  }
}

loadPortalSummary();
