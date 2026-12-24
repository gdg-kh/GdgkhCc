#!/usr/bin/env node
/**
 * 從 GDG Community API (Chapter 739) 同步 2023 年起的活動詳情，
 * 依系列分類寫入各資料夾 data/events.json 與根目錄 data/portal.json。
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const CHAPTER_ID = 739;
const MIN_DATE = '2023-01-01';
const LIST_URL = `https://gdg.community.dev/api/event/?chapter=${CHAPTER_ID}&page_size=100`;

const DEVFEST_SIDE_EVENTS = new Set([107631, 131962]);

const HTML_ENTITIES = {
  '&nbsp;': ' ',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&ndash;': '–',
  '&mdash;': '—',
  '&hellip;': '…',
};

function safeFromCodePoint(num) {
  if (!Number.isInteger(num) || num < 0 || num > 0x10ffff) {
    return '';
  }
  return String.fromCodePoint(num);
}

/**
 * 將 HTML 片段清理為保留段落換行的純文字。
 * @param {string} raw
 * @returns {string}
 */
function stripHtml(raw) {
  if (!raw || typeof raw !== 'string') {
    return '';
  }
  let text = raw
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<[^>]+>/g, '');

  text = text.replace(/&#(\d+);/g, (_, dec) => safeFromCodePoint(Number(dec)));
  text = text.replace(/&#x([0-9a-f]+);/gi, (_, hex) => safeFromCodePoint(parseInt(hex, 16)));
  for (const [entity, ch] of Object.entries(HTML_ENTITIES)) {
    text = text.split(entity).join(ch);
  }
  // &amp; 放在最後解碼，避免造成二次解碼
  text = text.split('&amp;').join('&');

  return text
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * 格式化日期字串為 YYYY.MM.DD 與 HH:mm。
 * @param {string} startIso
 * @param {string} endIso
 * @returns {{ year: number, dateLabel: string, timeRange: string }}
 */
function formatDateMeta(startIso, endIso) {
  const startDate = typeof startIso === 'string' ? startIso.slice(0, 10) : '';
  const year = Number(startDate.slice(0, 4)) || 0;
  const dateLabel = startDate.replace(/-/g, '.');
  const startTime = typeof startIso === 'string' && startIso.length >= 16 ? startIso.slice(11, 16) : '';
  const endTime = typeof endIso === 'string' && endIso.length >= 16 ? endIso.slice(11, 16) : '';
  const timeRange = startTime && endTime ? `${startTime} - ${endTime}` : startTime || '';
  return { year, dateLabel, timeRange };
}

/**
 * 組合活動場地地址。
 * @param {Record<string, unknown>} detail
 * @returns {string}
 */
function buildVenueAddress(detail) {
  const city = String(detail.venue_city || '').trim();
  const addr = String(detail.venue_address || '').trim();
  if (!addr && !city) {
    return '';
  }
  if (city && addr && addr.includes(city)) {
    return addr;
  }
  return `${city}${addr}`.trim();
}

/**
 * 從 Bevy 活動詳情萃取講者清單。
 * TOOCON 系列只取真實講者（speakers），避免將主辦團隊（panelists / facilitators）混入；
 * 若 speakers 為空（例如 TOOCON #4），才回退取 facilitators 第一位。
 * @param {Record<string, unknown>} detail
 * @param {boolean} isToocon
 * @returns {Array<Record<string, string | number | null>>}
 */
function extractSpeakers(detail, isToocon) {
  const rawPeople = [];
  const primarySpeakers = Array.isArray(detail.speakers) ? detail.speakers : [];

  if (isToocon) {
    if (primarySpeakers.length > 0) {
      rawPeople.push(...primarySpeakers);
    } else if (Array.isArray(detail.facilitators) && detail.facilitators.length > 0) {
      rawPeople.push(detail.facilitators[0]);
    }
  } else if (primarySpeakers.length > 0) {
    rawPeople.push(...primarySpeakers);
  } else {
    for (const key of ['panelists', 'facilitators', 'mentors']) {
      if (Array.isArray(detail[key]) && detail[key].length > 0) {
        rawPeople.push(...detail[key]);
      }
    }
  }

  const seen = new Set();
  const result = [];
  for (const person of rawPeople) {
    if (!person || typeof person !== 'object') {
      continue;
    }
    const first = String(person.first_name || '').trim();
    const last = String(person.last_name || '').trim();
    const fullName = [first, last].filter(Boolean).join(' ').trim() || String(person.name || '').trim();
    const dedupKey = person.id ? `id:${person.id}` : `name:${fullName}`;
    if (!fullName || seen.has(dedupKey)) {
      continue;
    }
    seen.add(dedupKey);
    const pic = person.picture && typeof person.picture === 'object' ? person.picture : {};
    result.push({
      id: person.id !== undefined && person.id !== null ? person.id : null,
      name: fullName,
      company: String(person.company || '').trim(),
      title: String(person.title || '').trim(),
      bio: stripHtml(String(person.bio || '')),
      avatar: String(pic.thumbnail_url || pic.url || '').trim(),
    });
  }
  return result;
}

/**
 * 從 Bevy 活動 description 的「講者介紹」區段解析 TOOCON 議程（補齊 #33–#48）。
 * @param {Record<string, unknown>} detail
 * @returns {Array<Record<string, unknown>>}
 */
function extractSessionsFromDescription(detail) {
  const desc = String(detail.description || '');
  const sectionMatch = desc.match(/<h[234][^>]*>[\s\S]*?講者介紹[\s\S]*?<\/h[234]>([\s\S]*?)(?=<h[234]\b|$)/i);
  if (!sectionMatch) {
    return [];
  }
  const uls = sectionMatch[1].match(/<ul[\s\S]*?<\/ul>/gi) || [];
  const sessions = [];

  for (const ulHtml of uls) {
    const cleanText = stripHtml(ulHtml);
    const lines = cleanText
      .split('\n')
      .map((l) => l.replace(/^[•\s]+/, '').trim())
      .filter(Boolean);

    let time = '';
    let speakerName = '';
    let title = '';
    const descLines = [];
    let mode = '';

    for (const line of lines) {
      const timeMatch = line.match(/^時間\s*[：:]\s*(.*)$/);
      if (timeMatch) {
        time = timeMatch[1].trim();
        mode = '';
        continue;
      }
      const speakerMatch = line.match(/^講者\s*[：:]\s*(.*)$/);
      if (speakerMatch) {
        speakerName = speakerMatch[1].trim();
        mode = '';
        continue;
      }
      if (/^簡介\s*[：:]/.test(line)) {
        mode = 'bio';
        continue;
      }
      const titleMatch = line.match(/^議程\s*[：:]\s*(.*)$/);
      if (titleMatch) {
        title = titleMatch[1].trim();
        mode = 'title';
        continue;
      }
      const descMatch = line.match(/^議程簡介\s*[：:]\s*(.*)$/);
      if (descMatch) {
        if (descMatch[1].trim()) {
          descLines.push(descMatch[1].trim());
        }
        mode = 'desc';
        continue;
      }
      if (/^(?:拍照|錄影)\s*[：:]/.test(line)) {
        mode = '';
        continue;
      }
      if (mode === 'desc') {
        descLines.push(line);
      } else if (mode === 'title' && !title) {
        title = line;
      }
    }

    if (!title && (speakerName || time)) {
      title = speakerName ? `${speakerName} 技術分享` : '技術分享';
    }
    if (!title) {
      continue;
    }

    sessions.push({
      time,
      title,
      description: descLines.join('\n').trim(),
      speakerName,
      dayTitle: '',
      isIntro: false,
    });
  }

  return sessions;
}

/**
 * 從 Bevy agenda（或 TOOCON 簡介段落備援）萃取議程清單。
 * @param {Record<string, unknown>} detail
 * @param {boolean} isToocon
 * @returns {Array<Record<string, unknown>>}
 */
function extractSessions(detail, isToocon) {
  const agenda = detail.agenda;
  const sessions = [];
  if (agenda && typeof agenda === 'object' && Array.isArray(agenda.days)) {
    for (const day of agenda.days) {
      if (!day || !Array.isArray(day.agenda)) {
        continue;
      }
      for (const item of day.agenda) {
        if (!item || typeof item !== 'object') {
          continue;
        }
        const title = String(item.activity || '').trim();
        if (!title) {
          continue;
        }
        const description = stripHtml(String(item.description || ''));
        const time = String(item.time || '').trim();
        const isIntro = isToocon && /^開場(?:\s*[-－—]|$)/.test(title);
        sessions.push({
          time,
          title,
          description,
          dayTitle: String(day.title || '').trim(),
          isIntro,
        });
      }
    }
  }
  if (isToocon && sessions.length === 0) {
    return extractSessionsFromDescription(detail);
  }
  return sessions;
}

/**
 * 將 Bevy 單場詳情轉為統一站內資料格式。
 * @param {Record<string, unknown>} detail
 * @returns {Record<string, unknown>}
 */
function normalizeEvent(detail) {
  const title = String(detail.title || '').trim();
  const isToocon = /TOOCON\s*#\d+/i.test(title);
  const issueMatch = title.match(/TOOCON\s*#(\d+)/i);
  const { year, dateLabel, timeRange } = formatDateMeta(detail.start_date, detail.end_date);
  const shortText = stripHtml(String(detail.description_short || ''));
  const descText = stripHtml(String(detail.description || ''));
  const summary = shortText || (descText ? descText.split('\n')[0] : '');

  const normalized = {
    id: detail.id,
    title,
    year,
    startDate: String(detail.start_date || ''),
    endDate: String(detail.end_date || ''),
    dateLabel,
    timeRange,
    url: String(detail.url || ''),
    venueName: String(detail.venue_name || '').trim(),
    venueAddress: buildVenueAddress(detail),
    summary,
    speakers: extractSpeakers(detail, isToocon),
    sessions: extractSessions(detail, isToocon),
  };

  if (issueMatch) {
    normalized.issueNumber = Number(issueMatch[1]);
  }
  return normalized;
}

/**
 * 依據使用者核可規則將活動歸類至各系列資料夾。
 * @param {Record<string, unknown>} event
 * @returns {string[]}
 */
function classifyEvent(event) {
  const id = Number(event.id);
  const title = String(event.title || '');

  if (DEVFEST_SIDE_EVENTS.has(id)) {
    return [];
  }
  if (/TOOCON\s*#/i.test(title)) {
    return ['toocon'];
  }
  if (/DevFest/i.test(title)) {
    return ['devfest'];
  }
  if (/WTM\s*IWD/i.test(title)) {
    return ['wtm'];
  }
  const categories = [];
  if (/Build with AI/i.test(title)) {
    categories.push('build-with-ai');
  }
  if (/I\/O\s*(Extended|Watching Party)/i.test(title)) {
    categories.push('io-extended');
  }
  if (categories.length > 0) {
    return categories;
  }
  return ['special'];
}

/**
 * 發出 JSON GET 請求，含逾時與重試機制（4xx 除 429 外不重試）。
 * @param {string} url
 * @returns {Promise<unknown>}
 */
async function fetchJson(url) {
  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const res = await fetch(url, {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'gdgkh-portal-sync/1.0',
        },
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) {
        const httpErr = new Error(`HTTP ${res.status} for ${url}`);
        if (res.status >= 400 && res.status < 500 && res.status !== 429) {
          httpErr.noRetry = true;
        }
        throw httpErr;
      }
      return await res.json();
    } catch (err) {
      lastErr = err;
      if (err && err.noRetry) {
        throw err;
      }
      if (attempt < 3) {
        await new Promise((r) => setTimeout(r, 400 * attempt));
      }
    }
  }
  throw lastErr;
}

/**
 * 依據活動陣列動態計算年份範圍標籤。
 * @param {Array<Record<string, unknown>>} list
 * @param {boolean} isOngoingToFuture
 * @param {string} fallback
 * @returns {string}
 */
function computeYearSpan(list, isOngoingToFuture = false, fallback = '') {
  const years = list.map((ev) => Number(ev.year)).filter((y) => Number.isFinite(y) && y > 0);
  if (years.length === 0) {
    return fallback;
  }
  const minYear = Math.min(...years);
  const maxYear = Math.max(...years);
  if (isOngoingToFuture) {
    return `${minYear} – 未來`;
  }
  return minYear === maxYear ? `${minYear}` : `${minYear} – ${maxYear}`;
}

async function fetchAllEventSummaries() {
  const allResults = [];
  let nextUrl = LIST_URL;
  const MAX_PAGES = 50;
  for (let page = 1; nextUrl && page <= MAX_PAGES; page += 1) {
    const listData = await fetchJson(nextUrl);
    const results = Array.isArray(listData && listData.results) ? listData.results : [];
    for (const item of results) {
      allResults.push(item);
    }
    const rawNext = (listData && listData.links && listData.links.next) || (listData && listData.next) || '';
    if (rawNext && rawNext !== nextUrl) {
      nextUrl = new URL(rawNext, LIST_URL).toString();
    } else {
      nextUrl = '';
    }
  }
  return allResults;
}

/**
 * 將物件美化輸出為 JSON 檔案。
 * @param {string} relPath
 * @param {unknown} data
 */
async function writeJson(relPath, data) {
  const fullPath = path.join(ROOT, relPath);
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

function extractAlbumUrl(entry) {
  if (typeof entry === 'string') {
    return entry.trim();
  }
  if (entry && typeof entry === 'object' && typeof entry.url === 'string') {
    return entry.url.trim();
  }
  return '';
}

async function loadSeriesAlbums(seriesKey) {
  try {
    const rawAlbums = await fs.readFile(path.join(ROOT, `${seriesKey}/data/albums.json`), 'utf8');
    const parsedAlbums = JSON.parse(rawAlbums);
    if (parsedAlbums && typeof parsedAlbums.albums === 'object' && parsedAlbums.albums !== null) {
      return parsedAlbums.albums;
    }
  } catch {
    console.warn(`未偵測到 ${seriesKey}/data/albums.json，建立空對應表。`);
  }
  return {};
}

async function main() {
  console.log('正在讀取 GDG Kaohsiung Bevy 活動清單...');
  const results = await fetchAllEventSummaries();

  const targetSummaries = results.filter((item) => {
    const sd = String(item.start_date || '').slice(0, 10);
    return sd >= MIN_DATE && item.status === 'Published';
  });

  console.log(`共篩選出 ${targetSummaries.length} 場 2023 年以後的活動，開始抓取各場詳情...`);

  const details = [];
  const batchSize = 6;
  for (let i = 0; i < targetSummaries.length; i += batchSize) {
    const slice = targetSummaries.slice(i, i + batchSize);
    const batch = await Promise.all(slice.map((item) => fetchJson(`https://gdg.community.dev/api/event/${item.id}/`)));
    for (const d of batch) {
      details.push(d);
    }
    console.log(`已讀取 ${Math.min(i + batchSize, targetSummaries.length)} / ${targetSummaries.length}`);
  }

  const buckets = {
    toocon: [],
    'build-with-ai': [],
    devfest: [],
    wtm: [],
    'io-extended': [],
    special: [],
  };
  const sideEventsByYear = {};

  for (const raw of details) {
    const normalized = normalizeEvent(raw);
    if (DEVFEST_SIDE_EVENTS.has(Number(normalized.id))) {
      sideEventsByYear[normalized.year] = {
        id: normalized.id,
        title: normalized.title,
        dateLabel: normalized.dateLabel,
        timeRange: normalized.timeRange,
        venueName: normalized.venueName,
        url: normalized.url,
      };
      continue;
    }

    const cats = classifyEvent(normalized);
    for (const cat of cats) {
      const cloned = { ...normalized };
      if (cat === 'devfest') {
        if (cloned.year === 2026) {
          cloned.dedicatedSiteUrl = '2026/';
        } else if (cloned.year === 2025) {
          cloned.dedicatedSiteUrl = '2025/';
        }
      }
      buckets[cat].push(cloned);
    }
  }

  // 為 DevFest 2025/2026 附加同年度周邊場次備註
  for (const df of buckets.devfest) {
    if (sideEventsByYear[df.year]) {
      df.sideEvent = sideEventsByYear[df.year];
    }
  }

  // 依 startDate 由新到舊排序
  for (const list of Object.values(buckets)) {
    list.sort((a, b) => String(b.startDate).localeCompare(String(a.startDate)));
  }

  // 讀取並合併全六大系列 Google 相簿設定檔（保留既有連結，非 TOOCON 系列自動補齊新場次空白欄位）
  const allSeriesKeys = ['toocon', 'build-with-ai', 'devfest', 'wtm', 'io-extended', 'special'];
  for (const seriesKey of allSeriesKeys) {
    const albumsMap = await loadSeriesAlbums(seriesKey);
    let albumsUpdated = false;

    for (const ev of buckets[seriesKey]) {
      const idKey = String(ev.id);
      let resolvedUrl = extractAlbumUrl(albumsMap[idKey]);
      if (!resolvedUrl && seriesKey === 'toocon' && ev.issueNumber !== undefined && ev.issueNumber !== null) {
        resolvedUrl = extractAlbumUrl(albumsMap[String(ev.issueNumber)]);
      }
      ev.photoAlbumUrl = resolvedUrl || '';

      if (seriesKey !== 'toocon' && !Object.prototype.hasOwnProperty.call(albumsMap, idKey)) {
        albumsMap[idKey] = {
          dateLabel: ev.dateLabel || '',
          title: ev.title || '',
          url: '',
        };
        albumsUpdated = true;
      }
    }

    if (seriesKey !== 'toocon' && albumsUpdated) {
      await writeJson(`${seriesKey}/data/albums.json`, { albums: albumsMap });
    }
  }

  const generatedAt = new Date().toISOString();

  await writeJson('toocon/data/events.json', {
    series: 'toocon',
    title: 'TOOCON 天黑黑月會',
    subtitle: '堅持大順路以南的每月夜間軟體技術聚會，自 2023 年起持續交流不間斷。',
    generatedAt,
    events: buckets.toocon,
  });

  await writeJson('build-with-ai/data/events.json', {
    series: 'build-with-ai',
    title: 'Build with AI 高雄場',
    subtitle: '聚焦生成式人工智慧、模型應用與開發者工作坊的年度系列活動。',
    generatedAt,
    events: buckets['build-with-ai'],
  });

  await writeJson('devfest/data/events.json', {
    series: 'devfest',
    title: 'DevFest 高雄場',
    subtitle: 'GDG Kaohsiung 年度旗艦技術年會，彙整 2023 至 2026 歷屆議程與專屬網站入口。',
    generatedAt,
    events: buckets.devfest,
  });

  await writeJson('wtm/data/events.json', {
    series: 'wtm',
    title: 'WTM IWD 高雄場',
    subtitle: '本系列於 2023 至 2024 年舉辦，典藏 Women Techmakers International Women’s Day 高雄場講者與議程紀錄。',
    archived: true,
    yearRange: '2023–2024',
    generatedAt,
    events: buckets.wtm,
  });

  await writeJson('io-extended/data/events.json', {
    series: 'io-extended',
    title: 'Google I/O Extended 高雄場',
    subtitle: '本系列於 2023 至 2026 年舉辦，典藏 Google I/O 年度技術延伸場與開發者交流紀錄。',
    archived: true,
    yearRange: '2023–2026',
    generatedAt,
    events: buckets['io-extended'],
  });

  await writeJson('special/data/events.json', {
    series: 'special',
    title: '特殊活動',
    subtitle: '跨社群聯名、節慶交換程式碼與主題工作坊等特別企劃場次紀錄。',
    generatedAt,
    events: buckets.special,
  });

  // 讀取或初始化 open-slots.json（若不存在才建立預設範本，避免覆蓋主辦人手動設定的 gasEndpointUrl）
  const openSlotsPath = path.join(ROOT, 'toocon/data/open-slots.json');
  try {
    await fs.access(openSlotsPath);
    console.log('已偵測到既有的 toocon/data/open-slots.json，保留主辦人設定。');
  } catch {
    await writeJson('toocon/data/open-slots.json', {
      gasEndpointUrl: '',
      defaultVenue: {
        name: '大港創艦 MEGABAY - 飛行甲板',
        address: '高雄市苓雅區自強三路 3 號（高雄 85 大樓 19 樓）',
      },
      slots: [
        {
          id: 'toocon-49-s1',
          issue: 'TOOCON #49',
          date: '2027.01.12',
          weekday: '星期二',
          formOptionLabel: 'TOOCON #49（2027.01.12 星期二）',
          timeSlot: '19:10 - 19:50',
          formTimeLabel: '我想要講 19:10~19:50 的場',
          venueName: '大港創艦 MEGABAY - 飛行甲板',
          venueAddress: '高雄市苓雅區自強三路 3 號（高雄 85 大樓 19 樓）',
          open: true,
        },
        {
          id: 'toocon-49-s2',
          issue: 'TOOCON #49',
          date: '2027.01.12',
          weekday: '星期二',
          formOptionLabel: 'TOOCON #49（2027.01.12 星期二）',
          timeSlot: '20:10 - 20:50',
          formTimeLabel: '我想要講 20:10~20:50 的場',
          venueName: '大港創艦 MEGABAY - 飛行甲板',
          venueAddress: '高雄市苓雅區自強三路 3 號（高雄 85 大樓 19 樓）',
          open: true,
        },
        {
          id: 'toocon-50-s1',
          issue: 'TOOCON #50',
          date: '2027.02.02',
          weekday: '星期二',
          formOptionLabel: 'TOOCON #50（2027.02.02 星期二）',
          timeSlot: '19:10 - 19:50',
          formTimeLabel: '我想要講 19:10~19:50 的場',
          venueName: '大港創艦 MEGABAY - 飛行甲板',
          venueAddress: '高雄市苓雅區自強三路 3 號（高雄 85 大樓 19 樓）',
          open: true,
        },
        {
          id: 'toocon-50-s2',
          issue: 'TOOCON #50',
          date: '2027.02.02',
          weekday: '星期二',
          formOptionLabel: 'TOOCON #50（2027.02.02 星期二）',
          timeSlot: '20:10 - 20:50',
          formTimeLabel: '我想要講 20:10~20:50 的場',
          venueName: '大港創艦 MEGABAY - 飛行甲板',
          venueAddress: '高雄市苓雅區自強三路 3 號（高雄 85 大樓 19 樓）',
          open: true,
        },
      ],
    });
  }

  // 建立首頁彙整資料 data/portal.json
  const allEventsForSpotlight = [
    ...buckets.toocon.map((e) => ({ ...e, seriesKey: 'toocon', seriesName: 'TOOCON', seriesPath: 'toocon/' })),
    ...buckets['build-with-ai'].map((e) => ({
      ...e,
      seriesKey: 'build-with-ai',
      seriesName: 'Build with AI',
      seriesPath: 'build-with-ai/',
    })),
    ...buckets.devfest.map((e) => ({
      ...e,
      seriesKey: 'devfest',
      seriesName: 'DevFest 高雄場',
      seriesPath: e.dedicatedSiteUrl || 'devfest/',
    })),
    ...buckets.special.map((e) => ({ ...e, seriesKey: 'special', seriesName: '特殊活動', seriesPath: 'special/' })),
  ];

  // 去重（避免同活動佔兩格）並取最新 6 場供首頁近期舞台動態排序使用
  const seenSpotlight = new Set();
  const spotlightPool = [];
  for (const item of allEventsForSpotlight.sort((a, b) => String(b.startDate).localeCompare(String(a.startDate)))) {
    if (seenSpotlight.has(item.id)) {
      continue;
    }
    seenSpotlight.add(item.id);
    spotlightPool.push({
      id: item.id,
      title: item.title,
      dateLabel: item.dateLabel,
      timeRange: item.timeRange,
      startDate: item.startDate,
      venueName: item.venueName,
      seriesName: item.seriesName,
      seriesPath: item.seriesPath,
      url: item.url,
    });
    if (spotlightPool.length >= 6) {
      break;
    }
  }

  await writeJson('data/portal.json', {
    generatedAt,
    communityLinks: [
      { label: 'GDG Community', url: 'https://gdg.community.dev/gdg-kaohsiung/' },
      { label: 'Facebook 社團', url: 'https://www.facebook.com/groups/GDGKaohsiung' },
      { label: 'Facebook 粉專', url: 'https://www.facebook.com/GDGKaohsiung' },
      { label: 'LinkedIn', url: 'https://www.linkedin.com/company/gdg-kaohsiung/' },
      { label: 'YouTube', url: 'https://www.youtube.com/@gdg-tw' },
    ],
    series: [
      {
        id: 'toocon',
        name: 'TOOCON 天黑黑月會',
        path: 'toocon/',
        applyPath: 'toocon/apply/',
        yearSpan: computeYearSpan(buckets.toocon, true, '2023 – 未來'),
        count: buckets.toocon.length,
        accent: 'blue',
        description: '大順路以南的每月夜間技術交流，開放講者投稿並即時產出宣傳圖。',
      },
      {
        id: 'build-with-ai',
        name: 'Build with AI 高雄場',
        path: 'build-with-ai/',
        yearSpan: computeYearSpan(buckets['build-with-ai'], false, '2024 – 2026'),
        count: buckets['build-with-ai'].length,
        accent: 'green',
        description: '年度人工智慧開發實戰工作坊與系列講座，收錄各場講者與議程。',
      },
      {
        id: 'devfest',
        name: 'DevFest 高雄場',
        path: 'devfest/',
        yearSpan: computeYearSpan(buckets.devfest, false, '2023 – 2026'),
        count: buckets.devfest.length,
        accent: 'red',
        description: '年度旗艦開發者大會，收錄 2023 至 2024 議程並直達 2025 與 2026 年會專站。',
      },
      {
        id: 'wtm',
        name: 'WTM IWD 高雄場',
        path: 'wtm/',
        yearSpan: computeYearSpan(buckets.wtm, false, '2023 – 2024'),
        count: buckets.wtm.length,
        accent: 'yellow',
        archived: true,
        description: '2023 至 2024 年國際婦女節技術年會典藏紀錄。',
      },
      {
        id: 'io-extended',
        name: 'I/O Extended 高雄場',
        path: 'io-extended/',
        yearSpan: computeYearSpan(buckets['io-extended'], false, '2023 – 2026'),
        count: buckets['io-extended'].length,
        accent: 'blue',
        archived: true,
        description: '2023 至 2026 年 Google I/O 高雄延伸場與觀影聚會典藏。',
      },
      {
        id: 'special',
        name: '特殊活動',
        path: 'special/',
        yearSpan: computeYearSpan(buckets.special, false, '2023 – 2026'),
        count: buckets.special.length,
        accent: 'green',
        description: '跨社群聯辦、雲端小聚、鍵帽工作坊與聖誕交換程式碼紀錄。',
      },
    ],
    recentEvents: spotlightPool,
  });

  console.log('同步完成，各系列場次統計：');
  for (const [k, list] of Object.entries(buckets)) {
    console.log(`  - ${k}: ${list.length} 場`);
  }
}

main().catch((err) => {
  console.error('同步失敗：', err);
  process.exit(1);
});
