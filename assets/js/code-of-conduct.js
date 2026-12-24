import { initSiteShell } from './site-shell.js';

initSiteShell();

const STORAGE_KEY = 'gk_lang';
const SUPPORTED = ['zh-Hant', 'en', 'ja'];

const TRANSLATIONS = {
  'zh-Hant': {
    pageTitle: '行為準則（Code of Conduct） | GDG Kaohsiung',
    title: '行為準則',
    subtitle:
      '適用於所有 GDG Kaohsiung 舉辦之活動（包含 DevFest 高雄場、TOOCON 天黑黑月會、Build with AI、工作坊及線上線下社群空間）。',
    intro:
      'GDG Kaohsiung 致力於為所有人提供一個沒有騷擾且包容的活動體驗，不論性別認同與表現、性傾向、身心障礙、外貌、體型、種族、國籍、年齡、宗教或其他受保護的類別。我們不容忍對參加者任何形式的騷擾。',
    policyTitle: '所有 GDG Kaohsiung 活動參與者必須遵守以下政策：',
    policy1:
      '所有參與者應彼此尊重。我們希望每場活動對所有人都是一個友善且安心的體驗，不論性別認同與表現、性傾向、身心障礙、外貌、體型、種族、國籍、年齡、宗教或其他受保護的類別。參與活動時請尊重每個人的在場權利，讓所有人都能在無須擔心騷擾、歧視或貶低（無論明顯或隱微的侵害）的情況下享受交流。玩笑不應貶低他人；發言前請設身處地思考對方可能的感受。',
    policy2:
      '如果你看到或聽到了什麼，請說出來。當自己或他人遭遇不尊重的對待時，你有權禮貌地介入提醒；使他人感到不適者可能並未察覺自己的言行。若參與者涉及騷擾或不受歡迎的行為，活動主辦團隊得採取任何認為適當的處置，包括警告或不予退費請離活動。如果你正遭受騷擾、感到不適、注意到他人遭受騷擾或有任何疑問，請立即聯繫現場活動工作人員。',
    policy3:
      '不容忍任何形式的騷擾。騷擾包括但不限於：針對性別認同與表現、性傾向、身心障礙、外貌、體型、種族、國籍、年齡、宗教或其他受保護群體的冒犯性言論；於公共空間展示性化圖像；蓄意恐嚇；跟蹤；騷擾性的攝影或錄音；持續干擾演講或其他活動進行；無禮的口頭語言；不適當的身體接觸；以及不受歡迎的性關注。經要求停止任何騷擾行為的參與者應立即遵守。',
    policy4:
      '實踐對彼此說「Yes（你的想法）……，and（我的想法）……」。這是源自即興劇的合作技巧，協助我們在彼此的想法之上共同堆疊與交流，讓整個社群一同受益。',
    content1:
      '這項政策適用於演講、論壇、工作坊、程式實作工作坊（Codelab）、社群媒體、派對、走廊交流，以及所有參與者、合作夥伴、贊助商、講者、志工與活動工作人員。GDG Kaohsiung 保留依其獨立判斷，拒絕任何人參加任何由 GDG Kaohsiung 舉辦之當前或未來活動的權利，包括但不限於行為不端或未遵守本政策與相關規範者。',
    content2:
      '我們的活動工作人員通常可透過特殊識別證或服裝辨識。我們的零容忍政策代表團隊將認真審視與調查每一項違反社群指南與反騷擾政策的通報，並做出適當回應。請注意，團隊會依實際情況判斷何時及如何跟進通報事件，亦可能視需要引導參與者尋求其他合適的協助資源。',
    content3:
      '活動工作人員樂意協助參與者聯繫飯店／場地保全或當地執法單位、提供陪同，或以其他方式協助感到不適或遭遇騷擾的人在活動期間維持安全。我們重視每一位的參與。',
    contactList: {
      title: '如果你或他人的即時人身安全受到威脅，請立即撥打 110。',
      item1: '行為準則團隊：GDG Kaohsiung（現場活動工作人員／主辦團隊）',
      item2: '主辦單位：GDG Kaohsiung',
      item3: '衛生福利部 24 小時保護專線：113',
    },
    partners: {
      title: '合作夥伴與贊助商',
      description:
        '合作夥伴、贊助商及供應商攤位與相關展示活動亦受本政策約束。展商不應使用性化的圖像、活動或其他宣傳材料；攤位人員（包含志工）不應穿著性化服裝或制服，亦不應營造性化環境。違反本政策的參與者、合作夥伴或贊助商將接獲通知，並須立即停止相關行為。',
    },
    importance: {
      title: '為什麼這項政策很重要',
      description:
        '活動與線上社群中的騷擾事件仍時有發生。透過明定正式的行為準則，我們明確表態不接受基於任何原因騷擾他人，並藉此清楚定義行為期望、預防騷擾，也鼓勵曾在其他場合遭遇不佳經驗的開發者安心參與 GDG Kaohsiung 社群。',
    },
    license: {
      title: '授權與發布',
      description:
        '本政策採用創用 CC 0 授權條款（Creative Commons Zero）釋出。內容參考並受到多個社群準則啟發，包括：Ohio LinuxFest 反騷擾政策、Con Anti-Harassment Project、Geek Feminism Wiki（由 Ada Initiative 建立）、ConfCodeofConduct.com、JSConf、Rust、Python 多樣性聲明與 Write / Speak / Code。',
    },
    footer: {
      disclaimer: '免責聲明',
      disclaimerText:
        'GDG Kaohsiung 是一個獨立的開發者社群團體，我們的活動和意見表達與 Google 公司無任何關聯。欲了解更多資訊，請參閱',
    },
  },
  en: {
    pageTitle: 'Code of Conduct | GDG Kaohsiung',
    title: 'Code of Conduct',
    subtitle:
      'Applies to all GDG Kaohsiung events, including DevFest Kaohsiung, TOOCON, Build with AI, workshops, and online or in-person community spaces.',
    intro:
      'GDG Kaohsiung is dedicated to providing a harassment-free and inclusive event experience for everyone, regardless of gender identity and expression, sexual orientation, disability, physical appearance, body size, race, nationality, age, religion, or other protected category. We do not tolerate harassment of participants in any form.',
    policyTitle: 'All participants of GDG Kaohsiung events must adhere to the following policies:',
    policy1:
      'Be respectful to one another. We want every event to be a welcoming and safe experience for everyone, regardless of gender identity and expression, sexual orientation, disability, physical appearance, body size, race, nationality, age, religion, or other protected category. Acknowledge that everyone has the right to be here and to enjoy our community without worrying about harassment, discrimination, or belittlement, whether overt or subtle. Jokes should not demean others; consider how your words might feel if directed at you.',
    policy2:
      'If you see or hear something, speak up. You have the right to politely intervene when you or someone else is being treated disrespectfully. Someone causing discomfort may not realize the impact of their actions. If a participant engages in harassment or unwelcome behavior, the organizers may take any action they deem appropriate, including issuing a warning or expelling the offender from the event without a refund. If you are being harassed, feel uncomfortable, notice someone else being harassed, or have any concerns, please contact event staff immediately.',
    policy3:
      'Harassment is not tolerated. Harassment includes, but is not limited to: offensive verbal comments related to gender identity and expression, sexual orientation, disability, physical appearance, body size, race, nationality, age, religion, or other protected groups; sexual imagery in public spaces; deliberate intimidation; stalking; harassing photography or recording; sustained disruption of talks or other events; rude language; inappropriate physical contact; and unwelcome sexual attention. Participants asked to stop any harassing behavior are expected to comply immediately.',
    policy4:
      'Practice saying “Yes (your idea)…, and (my idea)…”. This improvisational theater technique helps us build constructively on each other’s ideas so the whole community benefits.',
    content1:
      'This policy applies to talks, forums, workshops, codelabs, social media, parties, hallway conversations, and all participants, partners, sponsors, speakers, volunteers, and event staff. GDG Kaohsiung reserves the right, at its sole discretion, to deny anyone entry to any current or future GDG Kaohsiung event, including but not limited to cases of misconduct or failure to comply with this policy and related terms.',
    content2:
      'Event staff can typically be identified by special badges or attire. Our zero-tolerance policy means we will review and investigate every report of a violation of our community guidelines and anti-harassment policy and respond appropriately. While we take every report seriously, the organizing team will determine when and how to follow up based on the situation, and may direct participants to additional resources where appropriate.',
    content3:
      'Event staff are happy to help participants contact hotel/venue security or local law enforcement, provide escorts, or otherwise assist those who feel unsafe or harassed during the event. We value your attendance.',
    contactList: {
      title: 'If your personal safety or the safety of others is immediately threatened, please call 110 right away.',
      item1: 'Code of Conduct Team: GDG Kaohsiung (on-site staff / organizing team)',
      item2: 'Organizer: GDG Kaohsiung',
      item3: 'Ministry of Health and Welfare 24-hour Protection Hotline (Taiwan): 113',
    },
    partners: {
      title: 'Partners and Sponsors',
      description:
        'Partners, sponsors, vendor booths, and similar activities are also subject to this policy. Exhibitors must not use sexualized images, activities, or other materials. Booth staff (including volunteers) must not wear sexualized clothing, uniforms, or costumes, or otherwise create a sexualized environment. Participants, partners, or sponsors who violate this policy will be notified and expected to stop immediately.',
    },
    importance: {
      title: 'Why this policy is important',
      description:
        'Harassment unfortunately remains common at events and in online communities. Publishing a formal policy helps improve this situation by stating clearly that harassment for any reason is unacceptable, defining expected behavior, and reassuring people who may have had negative experiences elsewhere that they are welcome at GDG Kaohsiung.',
    },
    license: {
      title: 'License and Release',
      description:
        'This policy is licensed under the Creative Commons Zero (CC0) license. It is informed by and builds upon multiple community policies, including the Ohio LinuxFest anti-harassment policy, the Con Anti-Harassment Project, the Geek Feminism Wiki (created by the Ada Initiative), ConfCodeofConduct.com, JSConf, Rust, Diversity in Python, and Write / Speak / Code.',
    },
    footer: {
      disclaimer: 'Disclaimer',
      disclaimerText:
        'GDG Kaohsiung is an independent developer group; our activities and opinions are not affiliated with Google. For more information, please visit',
    },
  },
  ja: {
    pageTitle: '行動規範（Code of Conduct） | GDG Kaohsiung',
    title: '行動規範',
    subtitle:
      'DevFest 高雄、TOOCON、Build with AI、ワークショップ、およびオンライン／オフラインのコミュニティ空間を含む、すべての GDG Kaohsiung 主催イベントに適用されます。',
    intro:
      'GDG Kaohsiung は、性自認および表現、性的指向、障がい、外見、体型、人種、国籍、年齢、宗教、その他の保護される属性にかかわらず、すべての人に対してハラスメントのない包摂的なイベント体験を提供することに尽力しています。参加者へのいかなる形のハラスメントも容認しません。',
    policyTitle: 'GDG Kaohsiung のイベント参加者は、以下のポリシーを遵守する必要があります：',
    policy1:
      'すべての参加者は互いに敬意を払ってください。性自認および表現、性的指向、障がい、外見、体型、人種、国籍、年齢、宗教、その他の保護される属性にかかわらず、すべての人にとって安心できる体験を目指しています。誰もが参加する権利を持ち、露骨か暗黙かにかかわらずハラスメントや差別、軽視を心配せず楽しめることを認識しましょう。冗談であっても他人を貶めてはいけません。自分の発言が相手に向けられた場合どう感じるかを考えてください。',
    policy2:
      '何かを見聞きしたら、声を上げてください。自分や他人が不敬な扱いを受けたとき、礼儀正しく介入する権利があります。不快にさせている人は、自分の言動の影響に気づいていないかもしれません。参加者がハラスメントや不適切な行為を行った場合、主催者は警告や返金なしでの退場など、適切と判断するあらゆる措置を取ることができます。ハラスメントを受けた、不快に感じた、他者が受けているのを見かけた、または懸念がある場合は、すぐにイベントスタッフへ連絡してください。',
    policy3:
      'いかなるハラスメントも容認しません。ハラスメントには、性自認および表現、性的指向、障がい、外見、体型、人種、国籍、年齢、宗教、その他の保護される属性に関する攻撃的な言動、公共の場での性的な画像掲示、故意の脅迫、ストーキング、嫌がらせ目的の写真撮影・録音、講演やイベントの継続的な妨害、無礼な発言、不適切な身体的接触、望まれない性的関心などが含まれますが、これらに限りません。ハラスメント行為の中止を求められた参加者は、直ちに従う必要があります。',
    policy4:
      '互いに「Yes（あなたの考え）……、and（私の考え）……」と言い合うことを実践しましょう。これは即興劇に由来する手法で、互いのアイデアを積み上げ、コミュニティ全体で学び合う助けになります。',
    content1:
      'このポリシーは、講演、フォーラム、ワークショップ、コードラボ、SNS、パーティー、廊下での会話、およびすべての参加者、パートナー、スポンサー、登壇者、ボランティア、イベントスタッフに適用されます。GDG Kaohsiung は、不適切な行為や本ポリシー・関連規約への不遵守があった場合など、独自の判断により現在および今後の GDG Kaohsiung 主催イベントへの参加を拒否する権利を留保します。',
    content2:
      'イベントスタッフは通常、特別なバッジや服装で識別できます。ゼロトレランスポリシーのもと、コミュニティガイドラインおよび反ハラスメントポリシー違反の報告はすべて確認・調査し、適切に対応します。すべての報告を真摯に受け止めたうえで、対応の時期や方法は状況に応じて主催チームが判断し、必要に応じて他の適切な支援リソースを案内する場合があります。',
    content3:
      'イベントスタッフは、会場やホテルの警備、警察への連絡、エスコートの手配など、イベント期間中に不安を感じた方やハラスメントを受けた方が安全に過ごせるよう支援します。皆様のご参加を大切にしています。',
    contactList: {
      title: 'ご自身や他者の身の安全に差し迫った危険がある場合は、直ちに 110 へ通報してください。',
      item1: '行動規範チーム：GDG Kaohsiung（会場スタッフ／主催チーム）',
      item2: '主催：GDG Kaohsiung',
      item3: '台湾衛生福利部 24時間保護相談ホットライン：113',
    },
    partners: {
      title: 'パートナーおよびスポンサー',
      description:
        'パートナー、スポンサー、ブース出展者および関連活動も本ポリシーの対象です。出展者は性的な画像、企画、その他の宣伝資料を使用してはなりません。ブーススタッフ（ボランティアを含む）は性的な服装や制服を着用したり、性的な環境を作り出したりしてはなりません。本ポリシーに違反した参加者、パートナー、スポンサーには通知が行われ、直ちに中止することが求められます。',
    },
    importance: {
      title: 'なぜこのポリシーが重要なのか',
      description:
        'イベントやオンラインコミュニティにおけるハラスメントは残念ながら今も起こり得ます。正式なポリシーを明文化することで、いかなる理由でもハラスメントを許容しない姿勢と行動基準を明確に示し、過去に他イベントで嫌な経験をした方も安心して参加できる環境づくりを目指しています。',
    },
    license: {
      title: 'ライセンスと公開',
      description:
        '本ポリシーはクリエイティブ・コモンズ・ゼロ（Creative Commons Zero / CC0）ライセンスで提供されています。Ohio LinuxFest 反ハラスメントポリシー、Con Anti-Harassment Project、Geek Feminism Wiki（Ada Initiative 作成）、ConfCodeofConduct.com、JSConf、Rust、Python の多様性声明、Write / Speak / Code など複数のコミュニティポリシーを参考にしています。',
    },
    footer: {
      disclaimer: '免責事項',
      disclaimerText:
        'GDG Kaohsiung は独立した開発者コミュニティであり、私たちの活動や意見は Google 社とは無関係です。詳細は以下をご参照ください。',
    },
  },
};

function resolvePath(obj, keyPath) {
  return keyPath.split('.').reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : ''), obj);
}

function detectInitialLang() {
  try {
    const params = new URLSearchParams(window.location.search);
    const qLang = params.get('lang');
    if (qLang && SUPPORTED.includes(qLang)) {
      return qLang;
    }
  } catch {
    // ignore
  }
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && SUPPORTED.includes(stored)) {
      return stored;
    }
  } catch {
    // ignore
  }
  const nav = String((typeof navigator !== 'undefined' && navigator.language) || '').toLowerCase();
  if (nav.startsWith('ja')) {
    return 'ja';
  }
  if (nav.startsWith('en')) {
    return 'en';
  }
  return 'zh-Hant';
}

function applyLang(lang, persist) {
  const code = SUPPORTED.includes(lang) ? lang : 'zh-Hant';
  const dict = TRANSLATIONS[code] || TRANSLATIONS['zh-Hant'];
  document.documentElement.lang = code;
  document.title = dict.pageTitle;

  const nodes = document.querySelectorAll('[data-coc]');
  for (const node of nodes) {
    const key = node.getAttribute('data-coc');
    if (key) {
      node.textContent = resolvePath(dict, key);
    }
  }

  const buttons = document.querySelectorAll('.gdg-coc-lang-btn');
  for (const btn of buttons) {
    const isCurrent = btn.getAttribute('data-lang') === code;
    btn.setAttribute('aria-pressed', isCurrent ? 'true' : 'false');
  }

  if (persist) {
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch {
      // ignore
    }
  }
}

const buttons = document.querySelectorAll('.gdg-coc-lang-btn');
for (const btn of buttons) {
  btn.addEventListener('click', () => {
    const targetLang = btn.getAttribute('data-lang');
    applyLang(targetLang, true);
  });
}

applyLang(detectInitialLang(), false);
