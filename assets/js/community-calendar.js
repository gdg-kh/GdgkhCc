/**
 * 高雄社群月曆（CommunityCardOrg）近期活動整合模組。
 * 主來源為 community-card.org，失敗時自動切換至 GitHub Raw 備援。
 */

const PRIMARY_BASE_URL = 'https://community-card.org';
const FALLBACK_BASE_URL = 'https://raw.githubusercontent.com/gdg-kh/CommunityCardOrg/main';
const FULL_CALENDAR_URL = 'https://community-card.org/';
const FETCH_TIMEOUT_MS = 10000;
const INITIAL_UPCOMING_LIMIT = 12;
const DEFAULT_ACCENT_COLOR = '#4285F4';
const VALID_MODES = new Set(['onsite', 'online', 'hybrid']);
const WEEKDAY_LABELS = ['日', '一', '二', '三', '四', '五', '六'];

function escapeHtml(str) {
  return String(str || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function stripHtmlTags(raw) {
  return String(raw || '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizeColor(raw) {
  const value = String(raw || '').trim();
  return /^#[0-9a-f]{3,8}$/i.test(value) ? value : DEFAULT_ACCENT_COLOR;
}

function sanitizeHttpUrl(raw) {
  const value = String(raw || '').trim();
  if (!value || value === '#') {
    return '';
  }
  return /^https?:\/\//i.test(value) ? value : '';
}

function normalizeMode(raw) {
  const value = String(raw || '')
    .trim()
    .toLowerCase();
  return VALID_MODES.has(value) ? value : 'onsite';
}

/**
 * 將 CommunityCardOrg v1（扁平陣列）與 v2（社群分組陣列）統一正規化為單一活動陣列。
 * @param {unknown} rawData
 * @returns {Array<{ date: string, community: string, title: string, description: string, link: string, color: string, mode: string }>}
 */
export function normalizeCommunityCardEvents(rawData) {
  if (!Array.isArray(rawData)) {
    return [];
  }
  const normalized = [];

  for (const entry of rawData) {
    if (!entry || typeof entry !== 'object') {
      continue;
    }
    if (Array.isArray(entry.events)) {
      const groupCommunity = String(entry.community || '').trim();
      const groupColor = sanitizeColor(entry.color);
      const groupMode = normalizeMode(entry.mode);

      for (const ev of entry.events) {
        if (!ev || typeof ev !== 'object') {
          continue;
        }
        const date = String(ev.date || '').trim();
        const title = String(ev.title || '').trim();
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !title) {
          continue;
        }
        normalized.push({
          date,
          community: groupCommunity || String(ev.community || '').trim() || '高雄社群',
          title,
          description: stripHtmlTags(ev.description),
          link: sanitizeHttpUrl(ev.link),
          color: ev.color ? sanitizeColor(ev.color) : groupColor,
          mode: ev.mode ? normalizeMode(ev.mode) : groupMode,
        });
      }
      continue;
    }

    const date = String(entry.date || '').trim();
    const title = String(entry.title || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !title) {
      continue;
    }
    normalized.push({
      date,
      community: String(entry.community || '').trim() || '高雄社群',
      title,
      description: stripHtmlTags(entry.description),
      link: sanitizeHttpUrl(entry.link),
      color: sanitizeColor(entry.color),
      mode: normalizeMode(entry.mode),
    });
  }

  return normalized;
}

/**
 * 依時間範圍（即將登場／本月活動）與社群名稱篩選並排序活動清單。
 * @param {Array<Record<string, string>>} events
 * @param {{ scope?: 'upcoming' | 'month', community?: string, todayStr: string }} options
 * @returns {Array<Record<string, string>>}
 */
export function filterCalendarEvents(events, { scope = 'upcoming', community = 'all', todayStr }) {
  const list = Array.isArray(events) ? events : [];
  const monthPrefix = String(todayStr || '').slice(0, 7);

  const byScope = list.filter((ev) => {
    if (scope === 'month') {
      return Boolean(monthPrefix) && String(ev.date || '').startsWith(monthPrefix);
    }
    return String(ev.date || '') >= todayStr;
  });

  const byCommunity = community && community !== 'all' ? byScope.filter((ev) => ev.community === community) : byScope;

  return byCommunity.slice().sort((a, b) => {
    const dateCmp = String(a.date || '').localeCompare(String(b.date || ''));
    if (dateCmp !== 0) {
      return dateCmp;
    }
    const aIsGdg = a.community === 'GDG Kaohsiung' ? 0 : 1;
    const bIsGdg = b.community === 'GDG Kaohsiung' ? 0 : 1;
    if (aIsGdg !== bIsGdg) {
      return aIsGdg - bIsGdg;
    }
    return String(a.title || '').localeCompare(String(b.title || ''), 'zh-Hant');
  });
}

function getTaipeiTodayStr() {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Taipei',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    return formatter.format(new Date());
  } catch {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}

function formatDateWithWeekday(dateStr) {
  const parts = String(dateStr || '').split('-');
  if (parts.length !== 3) {
    return dateStr;
  }
  const y = Number(parts[0]);
  const m = Number(parts[1]);
  const d = Number(parts[2]);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const label = WEEKDAY_LABELS[weekday] || '';
  return `${parts[0]}.${parts[1]}.${parts[2]}（${label}）`;
}

async function fetchJsonWithTimeout(url) {
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timeoutId = controller ? setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS) : null;
  try {
    const res = await fetch(url, {
      cache: 'no-cache',
      signal: controller ? controller.signal : undefined,
    });
    if (!res.ok) {
      const err = new Error(`HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return await res.json();
  } finally {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
  }
}

async function fetchYearEvents(year) {
  const urls = [`${PRIMARY_BASE_URL}/${year}/events.json`, `${FALLBACK_BASE_URL}/${year}/events.json`];
  let allNotFound = true;
  let lastError = null;

  for (const url of urls) {
    try {
      const data = await fetchJsonWithTimeout(url);
      return { ok: true, events: normalizeCommunityCardEvents(data) };
    } catch (err) {
      lastError = err;
      if (!err || err.status !== 404) {
        allNotFound = false;
      }
    }
  }

  if (allNotFound) {
    return { ok: true, events: [] };
  }
  return { ok: false, events: [], error: lastError };
}

function buildCommunitySummary(scopeEvents) {
  const map = new Map();
  for (const ev of scopeEvents) {
    const name = ev.community;
    const prev = map.get(name);
    if (prev) {
      prev.count += 1;
    } else {
      map.set(name, { name, color: ev.color, count: 1 });
    }
  }
  return Array.from(map.values()).sort((a, b) => {
    if (a.name === 'GDG Kaohsiung') {
      return -1;
    }
    if (b.name === 'GDG Kaohsiung') {
      return 1;
    }
    if (b.count !== a.count) {
      return b.count - a.count;
    }
    return a.name.localeCompare(b.name, 'zh-Hant');
  });
}

function renderEventRow(ev, todayStr) {
  const isUpcoming = ev.date >= todayStr;
  const statusBadge = isUpcoming
    ? '<span class="gdg-cal-badge is-upcoming">即將登場</span>'
    : '<span class="gdg-cal-badge is-past">本月已結束</span>';

  let modeBadge = '';
  if (ev.mode === 'online') {
    modeBadge = '<span class="gdg-cal-badge is-mode">線上</span>';
  } else if (ev.mode === 'hybrid') {
    modeBadge = '<span class="gdg-cal-badge is-mode">實體＋線上</span>';
  }

  const linkHtml = ev.link
    ? `<a class="gdg-text-link gdg-cal-action" href="${escapeHtml(ev.link)}" target="_blank" rel="noopener noreferrer">查看活動</a>`
    : '<span class="gdg-cal-no-link">詳情待公布</span>';

  return `
    <article class="gdg-cal-row" style="--gdg-cal-accent: ${escapeHtml(ev.color)}">
      <div class="gdg-cal-date-col">
        <div class="gdg-cal-date gdg-mono">${escapeHtml(formatDateWithWeekday(ev.date))}</div>
        <div class="gdg-cal-badges">
          ${statusBadge}
          ${modeBadge}
        </div>
      </div>
      <div class="gdg-cal-body">
        <div class="gdg-cal-community">
          <span class="gdg-filter-dot" style="background-color: ${escapeHtml(ev.color)}" aria-hidden="true"></span>
          <span>${escapeHtml(ev.community)}</span>
        </div>
        <h3 class="gdg-cal-title">${escapeHtml(ev.title)}</h3>
        ${ev.description ? `<p class="gdg-cal-desc">${escapeHtml(ev.description)}</p>` : ''}
      </div>
      <div class="gdg-cal-action-col">
        ${linkHtml}
      </div>
    </article>
  `;
}

export async function initCommunityCalendar() {
  const scopeEl = document.getElementById('gdg-cal-scope');
  const summaryEl = document.getElementById('gdg-cal-summary');
  const communitiesEl = document.getElementById('gdg-cal-communities');
  const listEl = document.getElementById('gdg-cal-list');
  const moreEl = document.getElementById('gdg-cal-more');

  if (!scopeEl || !communitiesEl || !listEl) {
    return;
  }

  const todayStr = getTaipeiTodayStr();
  const currentYear = Number(todayStr.slice(0, 4));
  const currentMonth = Number(todayStr.slice(5, 7));

  const scopeButtons = [
    { id: 'upcoming', label: '即將登場' },
    { id: 'month', label: `本月活動（${currentYear} 年 ${currentMonth} 月）` },
  ];

  let activeScope = 'upcoming';
  let activeCommunity = 'all';
  let showAll = false;
  let allEvents = [];

  scopeEl.innerHTML = scopeButtons
    .map(
      (btn) =>
        `<button type="button" class="gdg-tab" role="tab" aria-selected="${btn.id === activeScope ? 'true' : 'false'}" data-cal-scope="${btn.id}">${escapeHtml(btn.label)}</button>`
    )
    .join('');

  const scopeBtnNodes = Array.from(scopeEl.querySelectorAll('[data-cal-scope]'));

  const renderView = () => {
    for (const node of scopeBtnNodes) {
      node.setAttribute('aria-selected', node.dataset.calScope === activeScope ? 'true' : 'false');
    }

    const scopeEvents = filterCalendarEvents(allEvents, {
      scope: activeScope,
      community: 'all',
      todayStr,
    });
    const communities = buildCommunitySummary(scopeEvents);

    if (activeCommunity !== 'all' && !communities.some((c) => c.name === activeCommunity)) {
      activeCommunity = 'all';
    }

    const chips = [
      `<button type="button" class="gdg-filter-chip" aria-pressed="${activeCommunity === 'all' ? 'true' : 'false'}" data-cal-community="all">全部社群（${scopeEvents.length}）</button>`,
      ...communities.map((c) => {
        const pressed = activeCommunity === c.name ? 'true' : 'false';
        return `<button type="button" class="gdg-filter-chip" aria-pressed="${pressed}" data-cal-community="${escapeHtml(c.name)}"><span class="gdg-filter-dot" style="background-color: ${escapeHtml(c.color)}" aria-hidden="true"></span><span>${escapeHtml(c.name)}（${c.count}）</span></button>`;
      }),
    ];
    communitiesEl.innerHTML = chips.join('');

    const filtered = filterCalendarEvents(allEvents, {
      scope: activeScope,
      community: activeCommunity,
      todayStr,
    });

    if (summaryEl) {
      const scopeLabel = activeScope === 'month' ? `${currentYear} 年 ${currentMonth} 月` : '即將登場';
      const commLabel = activeCommunity === 'all' ? '全部社群' : activeCommunity;
      summaryEl.textContent = `${scopeLabel} · ${commLabel} · 共 ${filtered.length} 場`;
    }

    if (filtered.length === 0) {
      listEl.innerHTML =
        '<div class="gdg-cal-empty"><p class="gdg-prose">目前此篩選條件下尚無活動紀錄，歡迎前往完整高雄社群月曆檢視其他月份。</p></div>';
      if (moreEl) {
        moreEl.innerHTML = '';
      }
      return;
    }

    const shouldTruncate = activeScope === 'upcoming' && !showAll && filtered.length > INITIAL_UPCOMING_LIMIT;
    const visible = shouldTruncate ? filtered.slice(0, INITIAL_UPCOMING_LIMIT) : filtered;
    listEl.innerHTML = visible.map((ev) => renderEventRow(ev, todayStr)).join('');

    if (moreEl) {
      if (shouldTruncate) {
        moreEl.innerHTML = `<button type="button" class="gdg-text-link" id="gdg-cal-expand">展開全部 ${filtered.length} 場即將登場活動</button>`;
      } else if (activeScope === 'upcoming' && showAll && filtered.length > INITIAL_UPCOMING_LIMIT) {
        moreEl.innerHTML =
          '<button type="button" class="gdg-text-link" id="gdg-cal-collapse">收合至前 12 場活動</button>';
      } else {
        moreEl.innerHTML = '';
      }
    }
  };

  scopeEl.addEventListener('click', (evt) => {
    const btn = evt.target.closest('[data-cal-scope]');
    if (!btn) {
      return;
    }
    const nextScope = btn.dataset.calScope;
    if (nextScope === activeScope) {
      return;
    }
    activeScope = nextScope;
    showAll = false;
    renderView();
  });

  communitiesEl.addEventListener('click', (evt) => {
    const chip = evt.target.closest('[data-cal-community]');
    if (!chip) {
      return;
    }
    const nextComm = chip.dataset.calCommunity;
    if (nextComm === activeCommunity) {
      return;
    }
    activeCommunity = nextComm;
    showAll = false;
    renderView();
  });

  if (moreEl) {
    moreEl.addEventListener('click', (evt) => {
      if (evt.target.closest('#gdg-cal-expand')) {
        showAll = true;
        renderView();
      } else if (evt.target.closest('#gdg-cal-collapse')) {
        showAll = false;
        renderView();
      }
    });
  }

  try {
    const [curRes, nextRes] = await Promise.all([fetchYearEvents(currentYear), fetchYearEvents(currentYear + 1)]);

    if (!curRes.ok && !nextRes.ok) {
      throw curRes.error || nextRes.error || new Error('無法取得高雄社群月曆資料');
    }

    const dedupMap = new Map();
    for (const ev of [...curRes.events, ...nextRes.events]) {
      const key = `${ev.date}|${ev.community}|${ev.title}`;
      if (!dedupMap.has(key)) {
        dedupMap.set(key, ev);
      }
    }
    allEvents = Array.from(dedupMap.values());
    renderView();
  } catch (err) {
    console.error('載入高雄社群月曆失敗：', err);
    if (summaryEl) {
      summaryEl.textContent = '目前無法連線至社群月曆資料來源';
    }
    communitiesEl.innerHTML = '';
    listEl.innerHTML = `
      <div class="gdg-cal-empty">
        <p class="gdg-prose">暫時無法即時讀取高雄社群月曆活動資料，請直接前往完整月曆檢視。</p>
        <a class="gdg-cta" href="${FULL_CALENDAR_URL}" target="_blank" rel="noopener noreferrer" style="margin-top: 16px">前往 community-card.org</a>
      </div>
    `;
  }
}
