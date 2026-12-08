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

function renderSpeakerRow(speaker) {
  const name = speaker.name || '';
  const initial = name ? name.slice(0, 1).toUpperCase() : '講';
  const roleParts = [speaker.title, speaker.company].filter(Boolean);
  const roleText = roleParts.join(' · ');

  const avatarHtml = speaker.avatar
    ? `<img class="gdg-speaker-avatar" src="${escapeHtml(speaker.avatar)}" alt="${escapeHtml(name)}" loading="lazy" />`
    : `<div class="gdg-speaker-avatar-fallback" aria-hidden="true">${escapeHtml(initial)}</div>`;

  return `
    <div class="gdg-speaker-row">
      ${avatarHtml}
      <div>
        <div class="gdg-speaker-name">${escapeHtml(name)}</div>
        ${roleText ? `<p class="gdg-speaker-role">${escapeHtml(roleText)}</p>` : ''}
        ${speaker.bio ? `<p class="gdg-speaker-bio">${escapeHtml(speaker.bio)}</p>` : ''}
      </div>
    </div>
  `;
}

function renderSessionRow(session) {
  return `
    <div class="gdg-session-row">
      <div class="gdg-session-time gdg-mono">${escapeHtml(session.time || '議程')}</div>
      <div>
        <div class="gdg-session-title">${escapeHtml(session.title)}</div>
        ${session.description ? `<p class="gdg-session-desc">${escapeHtml(session.description)}</p>` : ''}
      </div>
    </div>
  `;
}

function renderEventCard(ev) {
  const isToocon = typeof ev.issueNumber === 'number';
  const rawSessions = Array.isArray(ev.sessions) ? ev.sessions : [];
  const filteredSessions = isToocon ? rawSessions.filter((s) => !s.isIntro) : rawSessions;
  const sessionsToShow = filteredSessions.length > 0 ? filteredSessions : rawSessions;
  const speakers = Array.isArray(ev.speakers) ? ev.speakers : [];

  const speakersHtml =
    speakers.length > 0
      ? `
        <section aria-label="講者介紹">
          <h4 class="gdg-block-heading">講者陣容</h4>
          <div class="gdg-speakers-list">
            ${speakers.map(renderSpeakerRow).join('')}
          </div>
        </section>
      `
      : '';

  const sessionsHtml =
    sessionsToShow.length > 0
      ? `
        <section aria-label="議程介紹">
          <h4 class="gdg-block-heading">議程內容</h4>
          <div class="gdg-sessions-list">
            ${sessionsToShow.map(renderSessionRow).join('')}
          </div>
        </section>
      `
      : '';

  const sideEventHtml = ev.sideEvent
    ? `
      <p class="gdg-prose">
        同年度周邊場次：<a class="gdg-text-link" href="${escapeHtml(ev.sideEvent.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(ev.sideEvent.title)}（${escapeHtml(ev.sideEvent.dateLabel)}）</a>
      </p>
    `
    : '';

  const footerActions = [];
  if (ev.dedicatedSiteUrl) {
    footerActions.push(
      `<a class="gdg-cta" href="${escapeHtml(resolveSitePath(ev.dedicatedSiteUrl))}">前往 ${escapeHtml(String(ev.year))} 年度專屬活動網站</a>`
    );
  }
  if (ev.url) {
    footerActions.push(
      `<a class="gdg-text-link" href="${escapeHtml(ev.url)}" target="_blank" rel="noopener noreferrer">在 GDG Community 檢視活動頁</a>`
    );
  }

  return `
    <article class="gdg-event-card" id="event-${escapeHtml(String(ev.id))}">
      <div class="gdg-event-aside">
        <div class="gdg-event-date gdg-mono">${escapeHtml(ev.dateLabel)}</div>
        ${ev.timeRange ? `<p class="gdg-event-time gdg-mono">${escapeHtml(ev.timeRange)}</p>` : ''}
        ${ev.venueName ? `<p class="gdg-event-venue">${escapeHtml(ev.venueName)}</p>` : ''}
        ${ev.venueAddress ? `<p class="gdg-event-venue">${escapeHtml(ev.venueAddress)}</p>` : ''}
      </div>
      <div class="gdg-event-body">
        <div>
          <h3>${escapeHtml(ev.title)}</h3>
          ${ev.summary ? `<p class="gdg-event-summary" style="margin-top: 10px">${escapeHtml(ev.summary)}</p>` : ''}
        </div>
        ${speakersHtml}
        ${sessionsHtml}
        ${sideEventHtml}
        ${footerActions.length > 0 ? `<div class="gdg-event-footer">${footerActions.join('')}</div>` : ''}
      </div>
    </article>
  `;
}

function renderOpenSlotsPanel(slotsData) {
  const slots = Array.isArray(slotsData && slotsData.slots) ? slotsData.slots.filter((s) => s.open) : [];
  if (slots.length === 0) {
    return `
      <section class="gdg-open-slots-panel">
        <h3>未來場次與講者徵求</h3>
        <p class="gdg-prose" style="margin-top: 8px">目前尚未開放下一期預約場次，仍可先透過報名頁面預覽並試作 3600 x 1800 講者宣傳圖。</p>
      </section>
    `;
  }

  const rowsHtml = slots
    .map(
      (slot) => `
      <div class="gdg-open-slot-row">
        <div class="gdg-mono" style="font-weight: 700">${escapeHtml(slot.issue)}</div>
        <div class="gdg-mono">${escapeHtml(slot.date)} · ${escapeHtml(slot.timeSlot)}</div>
        <div>${escapeHtml(slot.venueName)}</div>
        <a class="gdg-text-link" href="${escapeHtml(resolveSitePath(`toocon/apply/?slot=${encodeURIComponent(slot.id)}`))}">報名此時段</a>
      </div>
    `
    )
    .join('');

  return `
    <section class="gdg-open-slots-panel" id="upcoming-slots">
      <h3>未來開放講者報名場次</h3>
      <p class="gdg-prose" style="margin-top: 8px">選擇想分享的月份與晚間時段，直接進入所見即所得編輯器產生宣傳圖並送出報名。</p>
      <div class="gdg-open-slots-list">
        ${rowsHtml}
      </div>
    </section>
  `;
}

async function initSeriesPage() {
  const dataPath = document.body.dataset.seriesData || 'data/events.json';
  const slotsPath = document.body.dataset.openSlots || '';
  const tabsEl = document.getElementById('gdg-year-tabs');
  const listEl = document.getElementById('gdg-events-list');
  const openPanelEl = document.getElementById('gdg-open-slots-mount');
  const subtitleEl = document.getElementById('gdg-page-subtitle');

  if (!tabsEl || !listEl) {
    return;
  }

  try {
    const requests = [fetch(dataPath)];
    if (slotsPath) {
      requests.push(fetch(slotsPath));
    }
    const [eventsRes, slotsRes] = await Promise.all(requests);
    if (!eventsRes.ok) {
      throw new Error(`HTTP ${eventsRes.status}`);
    }
    const payload = await eventsRes.json();
    const slotsData = slotsRes && slotsRes.ok ? await slotsRes.json() : null;

    if (subtitleEl && payload.subtitle) {
      subtitleEl.textContent = payload.subtitle;
    }

    const events = Array.isArray(payload.events) ? payload.events : [];
    const years = Array.from(new Set(events.map((e) => Number(e.year)).filter(Boolean))).sort((a, b) => b - a);

    const tabs = [];
    if (slotsData) {
      tabs.push({ id: 'upcoming', label: '未來與徵稿' });
    }
    for (const y of years) {
      tabs.push({ id: String(y), label: `${y} 年` });
    }
    tabs.push({ id: 'all', label: `全部（${events.length} 場）` });

    const hashId = window.location.hash.replace(/^#/, '');
    const validIds = new Set(tabs.map((t) => t.id));
    let activeTab = validIds.has(hashId) ? hashId : years[0] ? String(years[0]) : 'all';

    const renderView = () => {
      tabsEl.innerHTML = tabs
        .map((t) => {
          const selected = t.id === activeTab ? 'true' : 'false';
          return `<button type="button" class="gdg-tab" role="tab" aria-selected="${selected}" data-tab="${escapeHtml(t.id)}">${escapeHtml(t.label)}</button>`;
        })
        .join('');

      if (openPanelEl) {
        if (slotsData && (activeTab === 'upcoming' || activeTab === 'all')) {
          openPanelEl.innerHTML = renderOpenSlotsPanel(slotsData);
        } else {
          openPanelEl.innerHTML = '';
        }
      }

      const nowIso = new Date().toISOString();
      let visibleEvents = events;
      if (activeTab === 'upcoming') {
        visibleEvents = events.filter((e) => String(e.startDate || '') >= nowIso);
      } else if (activeTab !== 'all') {
        visibleEvents = events.filter((e) => String(e.year) === activeTab);
      }

      if (visibleEvents.length === 0 && activeTab === 'upcoming') {
        listEl.innerHTML =
          '<p class="gdg-prose">上方已列出未來開放報名的場次時段；過去已舉辦場次請切換至上方各年份分頁瀏覽。</p>';
        return;
      }

      if (visibleEvents.length === 0) {
        listEl.innerHTML = '<p class="gdg-prose">此年份目前尚無收錄場次。</p>';
        return;
      }

      listEl.innerHTML = visibleEvents.map(renderEventCard).join('');
    };

    tabsEl.addEventListener('click', (evt) => {
      const btn = evt.target.closest('[data-tab]');
      if (!btn) {
        return;
      }
      activeTab = btn.dataset.tab;
      if (history.replaceState) {
        history.replaceState(null, '', `#${activeTab}`);
      }
      renderView();
    });

    window.addEventListener('hashchange', () => {
      const next = window.location.hash.replace(/^#/, '');
      if (validIds.has(next) && next !== activeTab) {
        activeTab = next;
        renderView();
      }
    });

    renderView();
  } catch (err) {
    console.error('載入系列資料失敗：', err);
    listEl.innerHTML = '<p class="gdg-prose">無法載入活動資料，請確認透過網頁伺服器開啟網站。</p>';
  }
}

initSeriesPage();
