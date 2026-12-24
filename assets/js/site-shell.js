/**
 * GDG Kaohsiung 共用導覽列與頁尾殼層。
 */

const SITE_BASE_URL = new URL('../../', import.meta.url);

/**
 * 以模組所在專案根目錄為基準，將相對路徑解析為相容子目錄部署（例如 WebStorm /GdgkhCc/）的網址路徑。
 * 若傳入外部 http/https 連結則原樣回傳。
 * @param {string} relPath
 * @returns {string}
 */
export function resolveSitePath(relPath) {
  const raw = String(relPath || '');
  if (/^https?:\/\//i.test(raw)) {
    return raw;
  }
  if (SITE_BASE_URL.pathname !== '/' && raw.startsWith(SITE_BASE_URL.pathname)) {
    return raw;
  }
  const clean = raw.replace(/^\/+/, '');
  const resolved = new URL(clean, SITE_BASE_URL);
  return resolved.pathname + resolved.search;
}

const NAV_ITEMS = [
  { key: 'toocon', label: 'TOOCON', href: 'toocon/' },
  { key: 'build-with-ai', label: 'Build with AI', href: 'build-with-ai/' },
  { key: 'devfest', label: 'DevFest', href: 'devfest/' },
  { key: 'wtm', label: 'WTM IWD', href: 'wtm/' },
  { key: 'io-extended', label: 'I/O Extended', href: 'io-extended/' },
  { key: 'special', label: '特殊活動', href: 'special/' },
  { key: 'code-of-conduct', label: '行為準則', href: 'code_of_conduct/' },
];

const FOOTER_LINKS = [
  { label: 'GDG Community', url: 'https://gdg.community.dev/gdg-kaohsiung/' },
  { label: 'Facebook 社團', url: 'https://www.facebook.com/groups/GDGKaohsiung' },
  { label: 'Facebook 粉專', url: 'https://www.facebook.com/GDGKaohsiung' },
  { label: 'LinkedIn', url: 'https://www.linkedin.com/company/gdg-kaohsiung/' },
  { label: 'YouTube', url: 'https://www.youtube.com/@gdg-tw' },
  { label: '行為準則', url: 'code_of_conduct/' },
];

function createBrandMark() {
  return `
    <svg class="gdg-brand-mark" viewBox="0 0 68 44" aria-hidden="true">
      <rect x="3" y="18" width="24" height="10" rx="5" transform="rotate(-35 15 23)" fill="#EA4335" stroke="#1E1E1E" stroke-width="2" />
      <rect x="3" y="16" width="24" height="10" rx="5" transform="rotate(35 15 21)" fill="#4285F4" stroke="#1E1E1E" stroke-width="2" />
      <rect x="41" y="16" width="24" height="10" rx="5" transform="rotate(-35 53 21)" fill="#34A853" stroke="#1E1E1E" stroke-width="2" />
      <rect x="41" y="18" width="24" height="10" rx="5" transform="rotate(35 53 23)" fill="#F9AB00" stroke="#1E1E1E" stroke-width="2" />
    </svg>
  `;
}

export function initSiteShell() {
  const header = document.getElementById('gdg-site-header');
  const footer = document.getElementById('gdg-site-footer');
  const activeKey = document.body.dataset.navActive || '';
  const isBleed = document.body.dataset.navBleed === 'true';

  if (header) {
    header.className = isBleed ? 'gdg-header gdg-header-bleed' : 'gdg-header';
    const desktopLinks = NAV_ITEMS.map((item) => {
      const isCurrent = item.key === activeKey || (activeKey === 'toocon-apply' && item.key === 'toocon');
      const current = isCurrent ? ' aria-current="page"' : '';
      return `<a class="gdg-nav-link" href="${resolveSitePath(item.href)}"${current}>${item.label}</a>`;
    }).join('');

    const mobileLinks = [
      { key: 'home', label: '首頁', href: '' },
      ...NAV_ITEMS,
      { key: 'toocon-apply', label: 'TOOCON 講者報名', href: 'toocon/apply/' },
    ]
      .map((item) => {
        const current = item.key === activeKey ? ' aria-current="page"' : '';
        return `<a class="gdg-nav-link" href="${resolveSitePath(item.href)}"${current}>${item.label}</a>`;
      })
      .join('');

    header.innerHTML = `
      <div class="gdg-container gdg-nav-inner">
        <a class="gdg-brand" href="${resolveSitePath('')}"${activeKey === 'home' ? ' aria-current="page"' : ''}>
          ${createBrandMark()}
          <span>GDG Kaohsiung</span>
        </a>
        <nav class="gdg-nav-links" aria-label="主要導覽">
          ${desktopLinks}
        </nav>
        <button
          type="button"
          class="gdg-nav-toggle"
          id="gdg-nav-toggle"
          aria-expanded="false"
          aria-controls="gdg-mobile-drawer"
          aria-label="開啟導覽選單"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" />
          </svg>
        </button>
      </div>
      <div class="gdg-mobile-drawer" id="gdg-mobile-drawer">
        <nav class="gdg-mobile-nav-list" aria-label="行動版導覽">
          ${mobileLinks}
        </nav>
      </div>
    `;

    const toggleBtn = document.getElementById('gdg-nav-toggle');
    const drawer = document.getElementById('gdg-mobile-drawer');
    if (toggleBtn && drawer) {
      const setOpen = (open) => {
        drawer.classList.toggle('is-open', open);
        toggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
        toggleBtn.setAttribute('aria-label', open ? '關閉導覽選單' : '開啟導覽選單');
      };

      toggleBtn.addEventListener('click', () => {
        setOpen(!drawer.classList.contains('is-open'));
      });

      document.addEventListener('keydown', (evt) => {
        if (evt.key === 'Escape' && drawer.classList.contains('is-open')) {
          setOpen(false);
          toggleBtn.focus();
        }
      });

      document.addEventListener('click', (evt) => {
        if (drawer.classList.contains('is-open') && !header.contains(evt.target)) {
          setOpen(false);
        }
      });

      drawer.addEventListener('click', (evt) => {
        if (evt.target.closest('a')) {
          setOpen(false);
        }
      });

      if (typeof window.matchMedia === 'function') {
        const desktopQuery = window.matchMedia('(min-width: 1021px)');
        const onViewportChange = (evt) => {
          if (evt.matches && drawer.classList.contains('is-open')) {
            setOpen(false);
          }
        };
        if (typeof desktopQuery.addEventListener === 'function') {
          desktopQuery.addEventListener('change', onViewportChange);
        }
      }
    }

    if (isBleed) {
      const syncScroll = () => {
        header.classList.toggle('gdg-header-scrolled', window.scrollY > 8);
      };
      syncScroll();
      window.addEventListener('scroll', syncScroll, { passive: true });
    }
  }

  if (footer) {
    footer.className = 'gdg-footer';
    const linksHtml = FOOTER_LINKS.map((item) => {
      const external = item.url.startsWith('http') ? ' target="_blank" rel="noopener noreferrer"' : '';
      return `<a class="gdg-footer-link" href="${resolveSitePath(item.url)}"${external}>${item.label}</a>`;
    }).join('');

    footer.innerHTML = `
      <div class="gdg-container gdg-footer-inner">
        <div>
          <div class="gdg-brand">${createBrandMark()}<span>GDG Kaohsiung</span></div>
          <p class="gdg-footer-note">Google Developer Group Kaohsiung · 官方社群入口與歷年活動紀錄</p>
        </div>
        <nav class="gdg-footer-links" aria-label="社群與規範連結">
          ${linksHtml}
        </nav>
      </div>
    `;
  }
}
