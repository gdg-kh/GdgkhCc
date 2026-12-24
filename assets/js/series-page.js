import { initSiteShell, resolveSitePath } from './site-shell.js';

const ADMIN_SESSION_RE = /^(?:開場|活動結束|結束|徵求講者|會眾交流|自由交流)/;

function escapeHtml(str) {
  return String(str || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function sanitizeHttpUrl(raw) {
  const value = String(raw || '').trim();
  return /^https?:\/\//i.test(value) ? value : '';
}

function normalizeSpeakerKeyPart(name) {
  return String(name || '')
    .replace(/\s+/g, '')
    .toLowerCase();
}

function extractSpeakerTokens(rawName) {
  const base = String(rawName || '').trim();
  if (!base) {
    return [];
  }
  const parts = base
    .split(/[/／()（）]+/)
    .map((p) => p.trim())
    .filter((p) => p.length >= 2);
  const compact = base.replace(/\s+/g, '');
  const tokens = new Set([base, compact, ...parts]);
  for (const part of parts) {
    tokens.add(part.replace(/\s+/g, ''));
  }
  return Array.from(tokens)
    .filter((t) => t.length >= 2)
    .map((t) => t.toLowerCase());
}

function readAlbumEntryUrl(entry) {
  if (typeof entry === 'string') {
    return entry;
  }
  if (entry && typeof entry === 'object' && typeof entry.url === 'string') {
    return entry.url;
  }
  return '';
}

/**
 * 解析活動對應的 Google 相簿連結（相容活動 id、TOOCON issueNumber 與字串／物件格式）。
 * @param {Record<string, unknown>} ev
 * @param {Record<string, string | { url?: string }>} albumsMap
 * @returns {string}
 */
export function resolveAlbumUrl(ev, albumsMap) {
  if (albumsMap && typeof albumsMap === 'object') {
    if (ev.id !== undefined && ev.id !== null) {
      const byId = readAlbumEntryUrl(albumsMap[String(ev.id)]);
      if (byId) {
        return sanitizeHttpUrl(byId);
      }
    }
    if (ev.issueNumber !== undefined && ev.issueNumber !== null) {
      const byIssue = readAlbumEntryUrl(albumsMap[String(ev.issueNumber)]);
      if (byIssue) {
        return sanitizeHttpUrl(byIssue);
      }
    }
  }
  return sanitizeHttpUrl(ev.photoAlbumUrl || '');
}

function isRealTalkSession(session) {
  if (!session || session.isIntro) {
    return false;
  }
  const title = String(session.title || '').trim();
  if (!title) {
    return false;
  }
  return !ADMIN_SESSION_RE.test(title);
}

function matchSpeakerToSession(speaker, sessions, speakerIndex, totalSpeakers) {
  const talkSessions = sessions.filter(isRealTalkSession);
  if (talkSessions.length === 0) {
    return null;
  }
  const tokens = extractSpeakerTokens(speaker.name);

  // 1. 優先比對議程上的 speakerName 欄位
  for (const s of talkSessions) {
    const sName = String(s.speakerName || '')
      .trim()
      .toLowerCase();
    const sNameCompact = sName.replace(/\s+/g, '');
    if (sName && tokens.some((tk) => sName.includes(tk) || sNameCompact.includes(tk.replace(/\s+/g, '')))) {
      return s;
    }
  }

  // 2. 其次比對議程標題是否包含講者姓名關鍵字
  for (const s of talkSessions) {
    const titleLower = String(s.title || '').toLowerCase();
    const titleCompact = titleLower.replace(/\s+/g, '');
    if (tokens.some((tk) => titleLower.includes(tk) || titleCompact.includes(tk.replace(/\s+/g, '')))) {
      return s;
    }
  }

  // 3. 若真實講者數與真實議程數相符（例如 1 對 1 或 2 對 2），依序配對
  if (talkSessions.length === totalSpeakers && talkSessions[speakerIndex]) {
    return talkSessions[speakerIndex];
  }

  return null;
}

/**
 * 跨場次彙整歷屆講者清單，保留最新個人資料、登場次數、對應議程與相簿連結。
 * @param {Array<Record<string, unknown>>} events
 * @param {Record<string, string>} albumsMap
 * @returns {Array<Record<string, unknown>>}
 */
export function buildSpeakersDirectory(events, albumsMap = {}) {
  const list = Array.isArray(events) ? events : [];
  const sortedEvents = list.slice().sort((a, b) => String(b.startDate || '').localeCompare(String(a.startDate || '')));
  const directory = new Map();

  for (const ev of sortedEvents) {
    const speakers = Array.isArray(ev.speakers) ? ev.speakers : [];
    const sessions = Array.isArray(ev.sessions) ? ev.sessions : [];
    const albumUrl = resolveAlbumUrl(ev, albumsMap);
    const eventUrl = sanitizeHttpUrl(ev.url);

    speakers.forEach((speaker, idx) => {
      if (!speaker || !speaker.name) {
        return;
      }
      const key =
        speaker.id !== undefined && speaker.id !== null && String(speaker.id) !== ''
          ? `id:${speaker.id}`
          : `name:${normalizeSpeakerKeyPart(speaker.name)}`;

      if (!directory.has(key)) {
        directory.set(key, {
          key,
          id: speaker.id ?? null,
          name: String(speaker.name).trim(),
          company: String(speaker.company || '').trim(),
          title: String(speaker.title || '').trim(),
          bio: String(speaker.bio || '').trim(),
          avatar: sanitizeHttpUrl(speaker.avatar),
          latestDate: String(ev.startDate || ''),
          appearances: [],
        });
      }

      const entry = directory.get(key);
      if (!entry.avatar && speaker.avatar) {
        entry.avatar = sanitizeHttpUrl(speaker.avatar);
      }
      if (!entry.company && speaker.company) {
        entry.company = String(speaker.company).trim();
      }
      if (!entry.title && speaker.title) {
        entry.title = String(speaker.title).trim();
      }
      if (!entry.bio && speaker.bio) {
        entry.bio = String(speaker.bio).trim();
      }

      const matched = matchSpeakerToSession(speaker, sessions, idx, speakers.length);
      entry.appearances.push({
        eventId: ev.id,
        issueNumber: ev.issueNumber ?? null,
        eventTitle: String(ev.title || ''),
        year: Number(ev.year) || 0,
        dateLabel: String(ev.dateLabel || ''),
        startDate: String(ev.startDate || ''),
        talkTitle: matched ? String(matched.title || '') : '',
        eventUrl,
        photoAlbumUrl: albumUrl,
      });
    });
  }

  return Array.from(directory.values())
    .map((entry) => ({
      ...entry,
      appearanceCount: entry.appearances.length,
    }))
    .sort((a, b) => String(b.latestDate || '').localeCompare(String(a.latestDate || '')));
}

function renderSpeakerRow(speaker) {
  const name = speaker.name || '';
  const initial = name ? name.slice(0, 1).toUpperCase() : '講';
  const roleParts = [speaker.title, speaker.company].filter(Boolean);
  const roleText = roleParts.join(' · ');
  const avatarUrl = sanitizeHttpUrl(speaker.avatar);

  const avatarHtml = avatarUrl
    ? `<img class="gdg-speaker-avatar" src="${escapeHtml(avatarUrl)}" alt="${escapeHtml(name)}" loading="lazy" />`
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
        ${session.speakerName ? `<p class="gdg-session-speaker">講者：${escapeHtml(session.speakerName)}</p>` : ''}
        ${session.description ? `<p class="gdg-session-desc">${escapeHtml(session.description)}</p>` : ''}
      </div>
    </div>
  `;
}

function renderCameraIcon() {
  return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>`;
}

function renderEventCard(ev, albumsMap) {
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

  const sideEventUrl = ev.sideEvent ? sanitizeHttpUrl(ev.sideEvent.url) : '';
  const sideEventHtml =
    ev.sideEvent && sideEventUrl
      ? `
      <p class="gdg-prose">
        同年度周邊場次：<a class="gdg-text-link" href="${escapeHtml(sideEventUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(ev.sideEvent.title)}（${escapeHtml(ev.sideEvent.dateLabel)}）</a>
      </p>
    `
      : '';

  const footerActions = [];
  if (ev.dedicatedSiteUrl) {
    footerActions.push(
      `<a class="gdg-cta" href="${escapeHtml(resolveSitePath(ev.dedicatedSiteUrl))}">前往 ${escapeHtml(String(ev.year))} 年度專屬活動網站</a>`
    );
  }
  const albumUrl = resolveAlbumUrl(ev, albumsMap);
  if (albumUrl) {
    footerActions.push(
      `<a class="gdg-album-btn" href="${escapeHtml(albumUrl)}" target="_blank" rel="noopener noreferrer">${renderCameraIcon()}<span>查看活動 Google 相簿</span></a>`
    );
  }
  const eventUrl = sanitizeHttpUrl(ev.url);
  if (eventUrl) {
    footerActions.push(
      `<a class="gdg-text-link" href="${escapeHtml(eventUrl)}" target="_blank" rel="noopener noreferrer">在 GDG Community 檢視活動頁</a>`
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

function renderSpeakerDirectoryCard(speaker) {
  const initial = speaker.name ? speaker.name.slice(0, 1).toUpperCase() : '講';
  const roleText = [speaker.title, speaker.company].filter(Boolean).join(' · ');
  const avatarHtml = speaker.avatar
    ? `<img class="gdg-speaker-avatar" src="${escapeHtml(speaker.avatar)}" alt="${escapeHtml(speaker.name)}" loading="lazy" />`
    : `<div class="gdg-speaker-avatar-fallback" aria-hidden="true">${escapeHtml(initial)}</div>`;

  const talksHtml = speaker.appearances
    .map((app) => {
      const albumLink = app.photoAlbumUrl
        ? `<a class="gdg-text-link gdg-speaker-album-link" href="${escapeHtml(app.photoAlbumUrl)}" target="_blank" rel="noopener noreferrer">相簿</a>`
        : '';
      const talkText = app.talkTitle || '檢視該場完整議程';
      return `
        <li class="gdg-speaker-talk-item">
          <div class="gdg-speaker-talk-meta">
            <span class="gdg-mono">${escapeHtml(app.eventTitle)}（${escapeHtml(app.dateLabel)}）</span>
            ${albumLink}
          </div>
          <button
            type="button"
            class="gdg-speaker-jump-btn"
            data-jump-year="${escapeHtml(String(app.year))}"
            data-jump-event="event-${escapeHtml(String(app.eventId))}"
          >
            ${escapeHtml(talkText)}
          </button>
        </li>
      `;
    })
    .join('');

  return `
    <article class="gdg-speaker-dir-card">
      <div class="gdg-speaker-dir-head">
        ${avatarHtml}
        <div class="gdg-speaker-dir-meta">
          <div class="gdg-speaker-dir-name-row">
            <h3 class="gdg-speaker-dir-name">${escapeHtml(speaker.name)}</h3>
            <span class="gdg-speaker-count-badge gdg-mono">分享 ${speaker.appearanceCount} 次</span>
          </div>
          ${roleText ? `<p class="gdg-speaker-role">${escapeHtml(roleText)}</p>` : ''}
        </div>
      </div>
      ${speaker.bio ? `<p class="gdg-speaker-dir-bio">${escapeHtml(speaker.bio)}</p>` : ''}
      <div class="gdg-speaker-talks">
        <h4 class="gdg-block-heading">歷屆分享議程</h4>
        <ul class="gdg-speaker-talk-list">
          ${talksHtml}
        </ul>
      </div>
    </article>
  `;
}

async function initSeriesPage() {
  initSiteShell();

  const dataPath = resolveSitePath(document.body.dataset.seriesData || 'data/events.json');
  const rawSlotsPath = document.body.dataset.openSlots || '';
  const slotsPath = rawSlotsPath ? resolveSitePath(rawSlotsPath) : '';
  const rawAlbumsPath = document.body.dataset.albums || '';
  const albumsPath = rawAlbumsPath ? resolveSitePath(rawAlbumsPath) : '';
  const enableSpeakersTab = document.body.dataset.enableSpeakersTab === 'true';

  const tabsEl = document.getElementById('gdg-year-tabs');
  const listEl = document.getElementById('gdg-events-list');
  const openPanelEl = document.getElementById('gdg-open-slots-mount');
  const subtitleEl = document.getElementById('gdg-page-subtitle');

  if (!tabsEl || !listEl) {
    return;
  }

  listEl.setAttribute('role', 'tabpanel');

  try {
    const requests = [
      fetch(dataPath, { cache: 'no-cache' }),
      slotsPath ? fetch(slotsPath, { cache: 'no-cache' }) : Promise.resolve(null),
      albumsPath ? fetch(albumsPath, { cache: 'no-cache' }) : Promise.resolve(null),
    ];
    const [eventsRes, slotsRes, albumsRes] = await Promise.all(requests);
    if (!eventsRes.ok) {
      throw new Error(`HTTP ${eventsRes.status}`);
    }
    const payload = await eventsRes.json();
    const slotsData = slotsRes && slotsRes.ok ? await slotsRes.json() : null;
    const albumsPayload = albumsRes && albumsRes.ok ? await albumsRes.json() : null;
    const albumsMap =
      albumsPayload && typeof albumsPayload.albums === 'object' && albumsPayload.albums !== null
        ? albumsPayload.albums
        : {};

    if (subtitleEl && payload.subtitle) {
      subtitleEl.textContent = payload.subtitle;
    }

    const events = Array.isArray(payload.events) ? payload.events : [];
    const years = Array.from(new Set(events.map((e) => Number(e.year)).filter(Boolean))).sort((a, b) => b - a);
    const speakersDirectory = enableSpeakersTab ? buildSpeakersDirectory(events, albumsMap) : [];

    const tabs = [];
    if (slotsData) {
      tabs.push({ id: 'upcoming', label: '未來與徵稿' });
    }
    if (enableSpeakersTab && speakersDirectory.length > 0) {
      tabs.push({ id: 'speakers', label: `歷屆講者清單（${speakersDirectory.length} 位）` });
    }
    for (const y of years) {
      tabs.push({ id: String(y), label: `${y} 年` });
    }
    tabs.push({ id: 'all', label: `全部（${events.length} 場）` });

    const hashId = window.location.hash.replace(/^#/, '');
    const validIds = new Set(tabs.map((t) => t.id));
    let activeTab = validIds.has(hashId) ? hashId : years[0] ? String(years[0]) : 'all';
    let speakerQuery = '';
    let speakerSort = 'latest';

    // 分頁按鈕僅初始化渲染一次，切換時更新屬性以保留鍵盤焦點
    tabsEl.innerHTML = tabs
      .map((t) => {
        const selected = t.id === activeTab;
        const tabId = `gdg-tab-${escapeHtml(t.id)}`;
        return `<button type="button" class="gdg-tab" role="tab" id="${tabId}" aria-selected="${selected ? 'true' : 'false'}" tabindex="${selected ? '0' : '-1'}" data-tab="${escapeHtml(t.id)}">${escapeHtml(t.label)}</button>`;
      })
      .join('');

    const tabButtons = Array.from(tabsEl.querySelectorAll('[data-tab]'));

    const renderSpeakersView = () => {
      listEl.innerHTML = `
        <div class="gdg-speakers-toolbar">
          <input
            type="search"
            class="gdg-search-input"
            id="gdg-speaker-search"
            placeholder="搜尋講者姓名、公司職稱、簡介、議程名稱或場次（如 #48）"
            aria-label="搜尋歷屆講者"
            value="${escapeHtml(speakerQuery)}"
          />
          <div class="gdg-segmented" role="group" aria-label="排序方式" id="gdg-speaker-sort">
            <button type="button" class="gdg-tab" data-sort="latest" aria-pressed="${speakerSort === 'latest' ? 'true' : 'false'}">最新場次優先</button>
            <button type="button" class="gdg-tab" data-sort="count" aria-pressed="${speakerSort === 'count' ? 'true' : 'false'}">分享次數優先</button>
          </div>
          <span class="gdg-series-meta gdg-mono" id="gdg-speaker-count"></span>
        </div>
        <div class="gdg-speakers-directory-grid" id="gdg-speakers-grid"></div>
      `;

      const searchInput = document.getElementById('gdg-speaker-search');
      const sortGroup = document.getElementById('gdg-speaker-sort');
      const countEl = document.getElementById('gdg-speaker-count');
      const gridEl = document.getElementById('gdg-speakers-grid');

      const updateSpeakersGrid = () => {
        const q = speakerQuery.trim().toLowerCase();
        let filtered = speakersDirectory;
        if (q) {
          filtered = speakersDirectory.filter((sp) => {
            const baseText = [sp.name, sp.company, sp.title, sp.bio].join(' ').toLowerCase();
            const talkText = sp.appearances
              .map((a) => `${a.eventTitle} #${a.issueNumber || ''} ${a.dateLabel} ${a.talkTitle}`)
              .join(' ')
              .toLowerCase();
            return baseText.includes(q) || talkText.includes(q);
          });
        }
        filtered = filtered.slice().sort((a, b) => {
          if (speakerSort === 'count' && b.appearanceCount !== a.appearanceCount) {
            return b.appearanceCount - a.appearanceCount;
          }
          return String(b.latestDate || '').localeCompare(String(a.latestDate || ''));
        });

        if (countEl) {
          countEl.textContent = q
            ? `符合 ${filtered.length} / ${speakersDirectory.length} 位講者`
            : `共收錄 ${speakersDirectory.length} 位歷屆講者`;
        }
        if (gridEl) {
          gridEl.innerHTML =
            filtered.length > 0
              ? filtered.map(renderSpeakerDirectoryCard).join('')
              : '<p class="gdg-prose">找不到符合關鍵字的講者或議程，請嘗試其他搜尋詞。</p>';
        }
      };

      if (searchInput) {
        searchInput.addEventListener('input', () => {
          speakerQuery = searchInput.value;
          updateSpeakersGrid();
        });
      }

      if (sortGroup) {
        sortGroup.addEventListener('click', (evt) => {
          const btn = evt.target.closest('[data-sort]');
          if (!btn) {
            return;
          }
          speakerSort = btn.dataset.sort;
          for (const child of sortGroup.querySelectorAll('[data-sort]')) {
            child.setAttribute('aria-pressed', child.dataset.sort === speakerSort ? 'true' : 'false');
          }
          updateSpeakersGrid();
        });
      }

      updateSpeakersGrid();
    };

    const renderView = () => {
      for (const btn of tabButtons) {
        const selected = btn.dataset.tab === activeTab;
        btn.setAttribute('aria-selected', selected ? 'true' : 'false');
        btn.setAttribute('tabindex', selected ? '0' : '-1');
      }
      listEl.setAttribute('aria-labelledby', `gdg-tab-${activeTab}`);

      if (openPanelEl) {
        if (slotsData && (activeTab === 'upcoming' || activeTab === 'all')) {
          openPanelEl.innerHTML = renderOpenSlotsPanel(slotsData);
        } else {
          openPanelEl.innerHTML = '';
        }
      }

      if (activeTab === 'speakers' && enableSpeakersTab) {
        renderSpeakersView();
        return;
      }

      const nowMs = Date.now();
      let visibleEvents = events;
      if (activeTab === 'upcoming') {
        visibleEvents = events.filter((e) => {
          const ts = Date.parse(e.endDate || e.startDate || '');
          return Number.isFinite(ts) && ts >= nowMs;
        });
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

      listEl.innerHTML = visibleEvents.map((ev) => renderEventCard(ev, albumsMap)).join('');
    };

    const activateTab = (nextId, moveFocus) => {
      if (!validIds.has(nextId)) {
        return;
      }
      activeTab = nextId;
      if (history.replaceState) {
        history.replaceState(null, '', `#${activeTab}`);
      }
      renderView();
      if (moveFocus) {
        const targetBtn = tabButtons.find((b) => b.dataset.tab === activeTab);
        if (targetBtn) {
          targetBtn.focus();
        }
      }
    };

    listEl.addEventListener('click', (evt) => {
      const jumpBtn = evt.target.closest('[data-jump-event]');
      if (!jumpBtn) {
        return;
      }
      const targetYear = jumpBtn.dataset.jumpYear;
      const targetEventId = jumpBtn.dataset.jumpEvent;
      const nextTab = validIds.has(targetYear) ? targetYear : 'all';
      activateTab(nextTab, false);
      requestAnimationFrame(() => {
        const card = document.getElementById(targetEventId);
        if (card) {
          card.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });

    tabsEl.addEventListener('click', (evt) => {
      const btn = evt.target.closest('[data-tab]');
      if (!btn) {
        return;
      }
      activateTab(btn.dataset.tab, false);
    });

    tabsEl.addEventListener('keydown', (evt) => {
      const currentIdx = tabButtons.findIndex((b) => b.dataset.tab === activeTab);
      if (currentIdx === -1 || tabButtons.length === 0) {
        return;
      }
      let nextIdx = -1;
      if (evt.key === 'ArrowRight') {
        nextIdx = (currentIdx + 1) % tabButtons.length;
      } else if (evt.key === 'ArrowLeft') {
        nextIdx = (currentIdx - 1 + tabButtons.length) % tabButtons.length;
      } else if (evt.key === 'Home') {
        nextIdx = 0;
      } else if (evt.key === 'End') {
        nextIdx = tabButtons.length - 1;
      }
      if (nextIdx >= 0) {
        evt.preventDefault();
        activateTab(tabButtons[nextIdx].dataset.tab, true);
      }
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

if (typeof document !== 'undefined') {
  initSeriesPage();
}
