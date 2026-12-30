// 사이트 전체가 같이 쓰는 프로젝트 정보. 나중에 서브페이지(p/<id>/)도 이 파일을 불러 쓴다.
export const USER = 'yh-yeop';
export const GH = `https://github.com/${USER}`;
export const PAGES = `https://${USER}.github.io`;

// 분류(필터). 새 분류는 여기에 한 줄만 더하면 된다 — 필터 칩 · 주소(#<key>) · 카드 색 · portfolio.json /
// releases apps.json 의 category 검사가 모두 이 목록을 따른다. 색은 밝은 테마 · 어두운 테마 두 값이고,
// applyCatColors() 가 CSS 변수(--c-<key>)로 만든다 (site.css 를 고칠 필요 없음). 순서 = 필터 칩 순서.
export const CATS = {
  maple:     { label: '메이플스토리', light: '#d9682b', dark: '#f0905a' },
  minecraft: { label: '마인크래프트', light: '#3f8a2e', dark: '#7cc46a' },
  web:       { label: '웹 도구',     light: '#2f5bd3', dark: '#7d9cf5' },
  app:       { label: '설치형 앱',   light: '#2d8a5f', dark: '#5cc492' },
  game:      { label: '게임',        light: '#8b4fc7', dark: '#b98af0' },
  etc:       { label: '기타',        light: '#6b6d75', dark: '#9a9ca6' },
};
for (const [k, c] of Object.entries(CATS)) c.color = `var(--c-${k})`;

/** CATS 의 색을 CSS 변수로 (site.css 의 테마 선택자와 같은 규칙). 첫 화면 · 서브페이지가 시작할 때 한 번 부른다. */
export function applyCatColors(doc = document) {
  if (doc.getElementById('cat-colors')) return;
  const vars = mode => Object.entries(CATS).map(([k, c]) => `--c-${k}:${c[mode]};`).join('');
  const st = doc.createElement('style');
  st.id = 'cat-colors';
  st.textContent = `:root{${vars('light')}}`
    + `@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){${vars('dark')}}}`
    + `:root[data-theme="dark"]{${vars('dark')}}`;
  doc.head.append(st);
}

// id: 주소(#p/<id>)와 아이콘 파일 이름에 쓰는 고정 값. 바꾸면 공유된 링크가 깨진다.
// repos: 이 카드가 소개하는 저장소들(첫 번째가 대표, README도 여기서 읽는다).
// release: { repo, prefix } 로 최신 설치 파일을 찾는다. closed: 소스 비공개(README 대신 릴리스 노트).
// icon: 없으면 회색 대체 아이콘을 쓴다. page: 서브페이지가 생기면 그 경로('p/meso/')를 적는다.
// image: 카드 위쪽 대표 이미지 — 소개 페이지 og 그림을 640px webp 로 줄인 assets/<id>/card.webp.
// stage: 'planning'(개발 기획 중) · 'dev'(개발 중, 아직 받을 판 없음) · 'alpha'(알파) · 'beta'(베타) 이면 '개발 중' 묶음에 들어간다. 없으면 '개발 완료'.
//   beta: true 나 release.pre(프리릴리스를 최신으로 보는 앱)도 베타로 친다.
export const PROJECTS = [
  {
    // 옛 이름 '메소 계산기'. 설치판(Windows · Android)은 releases 저장소의 MesoCalc-v 릴리스 (apps.json 의 site: 'meso')
    id: 'meso', cat: 'maple', title: '메소노믹스', icon: 'assets/icons/meso.svg',
    repos: ['mesonomics'], live: `${PAGES}/mesonomics/`, page: 'p/meso/', image: 'assets/meso/card.webp',
    release: { repo: 'releases', prefix: 'MesoCalc' },
    desc: '메이플스토리 메소를 어디서 벌고 어디에 썼는지 적는 장부와, 캐릭터별 보스 수익으로 목표 메소 도달일을 계산하는 웹앱.',
    points: ['수입 · 지출 장부와 통계 · 예산, 이번 주 보스 체크', '캐릭터별 주간 · 월간 보스 결정석 수익, 추천 구성 · 주 90개 판매 제한 경고', '요일까지 따지는 목표 도달일 계산, Open API로 캐릭터 불러오기'],
    tags: ['JavaScript', 'PWA', 'Tauri', 'Windows · Android'],
  },
  {
    id: 'aut', cat: 'maple', title: '어센틱심볼 강화 계산기', icon: 'assets/icons/aut.svg',
    repos: ['AUTCalcul'], live: `${PAGES}/AUTCalcul/`,
    desc: '보유 심볼 현황을 넣으면 가장 적은 메소로 강화하는 지역·레벨 조합을 알려 줍니다.',
    points: ['N회 강화 최소 비용 조합', '예산 안에서 가능한 최대 강화 횟수', '목표 레벨 비용과 일퀘 기준 소요 일수'],
    tags: ['JavaScript'],
  },
  {
    id: 'boss', cat: 'maple', title: '배율 페이스 계산기', icon: 'assets/icons/boss.svg',
    repos: ['BossPaceCalcul'], live: `${PAGES}/BossPaceCalcul/`,
    desc: '보스 배율 대비 내 컨트롤이 몇 %인지, 그 컨트롤로 어느 배율까지 20분 컷이 되는지 계산합니다.',
    points: ['클리어 타임 또는 남은 HP로 컨트롤 % 계산', '파티 합산 배율과 각자의 기여 비율', '기록 히스토리와 컨트롤 추이 그래프'],
    tags: ['JavaScript'],
  },
  {
    id: 'latex', cat: 'web', title: '수식 빌더 · PBPK 투여 모델링', icon: 'assets/icons/latex.svg',
    repos: ['LaTeXBuilder'], live: `${PAGES}/LaTeXBuilder/`,
    desc: '미분방정식을 편집하면서 LaTeX 수식, 시뮬레이션 그래프, 비교 지표를 바로 확인하는 도구.',
    points: ['GS-441524 PBPK 모델 단계별 예시 (0~6단계)', 'Python · R · Julia 코드와 SBML 내보내기', '실측 데이터에 상수 맞추기 (Nelder–Mead)'],
    tags: ['HTML', 'ODE', 'LaTeX'],
  },
  {
    id: 'cal', cat: 'web', title: 'Simple Calendar', icon: 'assets/icons/cal.png',
    repos: ['calendar-app', 'SimpleCalendar'], live: `${PAGES}/calendar-app/`,
    desc: '개인 일정과 업무 일정을 나눠 쓰는 가벼운 달력. 안드로이드 앱(TWA)으로도 제공합니다.',
    points: ['공공데이터포털 API로 공휴일 표시', '날짜별 짧은 메모와 배경색'],
    tags: ['JavaScript', 'Kotlin (TWA)'],
    sources: [['웹 소스', 'calendar-app'], ['안드로이드 소스', 'SimpleCalendar']],
  },
  {
    // 웹앱(Pages) + Windows 설치 파일(같은 저장소 Releases 의 AutoCroper-Setup-<버전>.exe, main 에 버전이 오르면 Actions 가 만듦)
    id: 'autocroper', cat: 'web', title: 'AutoCroper', icon: 'assets/icons/autocroper.png',
    repos: ['AutoCroper'], live: `${PAGES}/AutoCroper/`, page: 'p/autocroper/', image: 'assets/autocroper/card.webp',
    release: { repo: 'AutoCroper' },
    desc: '스캔본 · 흰 배경 사진의 흰 여백을 자동으로 잘라 내는 도구. 이미지는 서버로 전송되지 않고 이 기기 안에서만 처리합니다.',
    points: ['비스듬한 사진 자동 기울기 보정, 가장자리 흰 틈까지 다듬기', '한 번에 여러 장 스캔한 파일을 사진별로 나누기', '고른 폴더에 바로 저장(ZIP 필요 없음), 여러 장 병렬 처리'],
    tags: ['JavaScript', 'Canvas · Web Worker', 'PWA', 'Electron', 'Windows'],
  },
  {
    id: 'listup', cat: 'app', title: 'ListUp', icon: 'assets/icons/listup.png',
    repos: ['ListUp'], release: { repo: 'ListUp', package: 'com.listup.app' }, live: `${PAGES}/ListUp/`, page: 'p/listup/', image: 'assets/listup/card.webp',
    desc: '내 PC를 서버 삼아 초대한 사람끼리 파일을 나누는 작은 공용 클라우드. 고치고 싶은 파일은 변경 제안으로 올리고, 확인한 뒤에만 반영됩니다.',
    points: ['초대 링크 · QR로 참여, 열람 · 편집 권한과 변경 제안 · 검토', '끌어다 놓기 · 2GB 이어 올리기, 지우고 옮긴 뒤 바로 되돌리기', 'PC 앱에서 서버 켜기 한 번 — 구독 없이 파일은 내 PC에'],
    tags: ['TypeScript', 'Expo', 'Electron', 'Windows · Android · 웹'],
  },
  {
    id: 'ytdl', cat: 'app', title: 'YTDL', icon: 'assets/icons/ytdl.png',
    repos: [], release: { repo: 'releases', prefix: 'YTDL', extra: ['YTDL-Android'] }, closed: true, page: 'p/ytdl/', image: 'assets/ytdl/card.webp',
    desc: '유튜브 영상을 커버 이미지 · 싱크 가사(LRC)가 들어간 MP3로 추출하는 앱. Windows와 Android(유튜브 앱 [공유] 한 번으로)에서 쓴다.',
    points: ['링크만 넣으면 아티스트 · 앨범 · 커버 자동 채움', '검색어 · 재생목록 일괄 다운로드, MP4도 지원', 'ffmpeg 내장 단일 실행 파일, 자동 업데이트'],
    tags: ['Python', 'pywebview', 'yt-dlp', 'Windows · Android'],
  },
  {
    id: 'mp3', cat: 'app', title: 'MP3 Checker', icon: 'assets/icons/mp3.png',
    repos: [], release: { repo: 'releases', prefix: 'MP3Checker', extra: ['MP3Checker-Android'] }, closed: true, page: 'p/mp3/', image: 'assets/mp3/card.webp',
    desc: '폴더 안 MP3의 가사(LRC) · 커버 · 태그 상태를 한눈에 보고 고치는 점검 도구. Android 판으로 폰의 음악 폴더도 그 자리에서 고친다.',
    points: ['곡별 상태 대시보드와 아티스트 → 앨범 브라우저', '태그 편집 · 커버 일괄 지정 · 원본 링크 자동 검색', 'YTDL 스타일 규칙 기준으로 라이브러리 정리'],
    tags: ['Python', 'pywebview', 'Windows · Android'],
  },
  {
    id: 'scribddl', cat: 'app', title: 'ScribdDL', icon: 'assets/icons/scribddl.png',
    repos: [], release: { repo: 'releases', prefix: 'ScribdDL', extra: ['ScribdDL-Android'], pre: true }, closed: true,
    desc: 'Scribd 문서를 화면에 보이는 그대로 PDF로 저장하는 도구. Windows와 Android에서 쓴다.',
    points: ['문서 주소를 붙여 넣고 한 번에 PDF로 저장', '표시되는 페이지만 저장 — 잠긴 페이지는 건너뜀', '로그인은 창에서 직접, 세션만 기억'],
    tags: ['Python', 'Kotlin', 'Windows · Android', '베타'],
  },
  {
    id: 'tododoo', cat: 'app', title: 'Tododoo', icon: 'assets/icons/tododoo.svg',
    repos: [], release: { repo: 'releases', prefix: 'Tododoo' }, closed: true,
    desc: '로컬 우선 할 일 정리 앱. 데이터는 기기에 저장되고, 로그인하면 기기 간 동기화됩니다.',
    points: ['"보고서 쓰기 #업무 !3 @내일" 같은 빠른 입력', '리스트 / 칸반 보드, 프로젝트 · 태그별 보기', '오프라인에서도 그대로 쓰고 다시 연결되면 동기화'],
    tags: ['React', 'TypeScript', 'Tauri', 'Windows · Android'],
  },
  {
    // releases apps.json 의 site: 'mcserver'. 소개는 플레이어용 '모드팩 업데이트'와 한 페이지(p/mcserver/)에 같이 둔다
    id: 'mcserver', cat: 'minecraft', title: '마인크래프트 서버 관리', icon: 'assets/icons/mcserver.png',
    repos: [], release: { repo: 'releases', prefix: 'MCServerManager' }, closed: true, page: 'p/mcserver/', image: 'assets/mcserver/card.webp',
    desc: '한 PC에서 도는 마인크래프트 Fabric 서버 여러 개와 도메인 중계(mc-router)를 한 창에서 관리하는 Windows 프로그램.',
    points: ['서버별 · 전체 켜기 · 끄기, 실시간 상태 카드 · 로그 · RCON 콘솔', '백업과 한 번에 복원, 플레이어 · 서버 설정 · DDNS · 자동 시작', '새 버전은 버튼 한 번: 백업 → 게임 안 공지 → 서버 모드 교체 → 다시 켜기'],
    tags: ['Python', 'pywebview', 'Windows'],
  },
  {
    // releases apps.json 의 site: 'modpackupdater'. 소개 페이지의 #updater 부분으로 바로 간다
    id: 'modpackupdater', cat: 'minecraft', title: '모드팩 업데이트', icon: 'assets/icons/modpackupdater.png',
    repos: [], release: { repo: 'releases', prefix: 'ModpackUpdater' }, closed: true, page: 'p/mcserver/#updater',
    desc: 'Modrinth App으로 탈리 · 산업 · 피싱크래프트를 하는 사람이 쓰던 인스턴스 그대로 모드만 최신 버전으로 바꾸는 프로그램.',
    points: ['인스턴스 · 설정 · 월드는 그대로, 옛 모드는 .mod-backup에 보관', 'Modrinth App 실행 전 훅에 명령을 붙여 두면 플레이할 때마다 자동으로', '마인크래프트 버전이 바뀌는 릴리스는 새 .mrpack으로 새로 설치'],
    tags: ['Python', 'Modrinth App', 'Windows'],
  },
  {
    id: 'fracture', cat: 'game', title: 'Fracture', icon: 'assets/icons/fracture.png',
    repos: [], release: { repo: 'releases', prefix: 'Fracture', pre: true }, closed: true, page: 'p/fracture/', image: 'assets/fracture/card-cut.webp',
    featured: {
      kicker: '개발 중 · 트레일러 공개',
      tagline: '적을 베어서 묶고, 2초 안에 대시로 뚫는 2D 액션 플랫포머입니다.',
      image: 'assets/fracture/hero-cut.webp',
    },
    desc: '연구소에서 도망친 실험체 001이 세상을 전쟁 전으로 되돌리려고 기계도시의 연구소로 돌아가는 이야기.',
    points: ['한 번에 세 마리까지 묶고, 모두 뚫으면 한꺼번에 쓰러짐', '트레일러 공개, 2027년 완성 목표', '받을 수 있는 베타는 새 전투가 들어가기 전 버전'],
    tags: ['Unity 6', '2D 액션 플랫포머', 'Windows', '개발 중'],
  },
  // 웹게임 3종 — 소개는 한 페이지(p/webgames/)에 묶고 카드는 각자의 절(#lantern · #orbit · #munch)로 잇는다.
  // desc · points · tags 는 각 저장소 portfolio.json 을 옮긴 것(그쪽을 고치면 여기도). data.js 에 있으면 portfolio.json 자동 카드는 생기지 않는다
  {
    id: 'lantern', cat: 'game', title: '등불 심연', icon: 'assets/icons/lantern.svg',
    repos: ['LanternDeep'], live: `${PAGES}/LanternDeep/`, page: 'p/webgames/#lantern', image: 'assets/lantern/card.webp',
    desc: '기름을 탄약과 불빛으로 함께 쓰는 실시간 던전 슈팅 로그라이트.',
    points: ['쏠수록 기름이 줄고, 기름이 줄면 시야와 자동 조준 범위도 좁아짐', '방 단위 전투, 무기 7종 파밍 · 교체, 층마다 특성 선택', '키보드 · 터치 지원, 홈 화면에 추가하면 오프라인 실행'],
    tags: ['JavaScript', '로그라이트', '실시간 액션'],
  },
  {
    id: 'orbit', cat: 'game', title: '궤도 점프', icon: 'assets/icons/orbit.svg',
    repos: ['OrbitHop'], live: `${PAGES}/OrbitHop/`, page: 'p/webgames/#orbit', image: 'assets/orbit/card.webp',
    desc: '탭 한 번으로 행성에서 행성으로 뛰어오르는 한 손 웹게임.',
    points: ['궤도를 돌다 탭하면 점선 방향으로 점프', '정중앙 착지 시 PERFECT, 진행할수록 속도가 빨라지고 행성이 작아짐', '설치 없이 브라우저에서 실행, 홈 화면에 추가하면 오프라인 실행'],
    tags: ['HTML', '캔버스', '모바일'],
  },
  {
    id: 'munch', cat: 'game', title: '냠냠 원정대', icon: 'assets/icons/munch.svg', stage: 'beta',
    repos: [], closed: true, live: 'https://munchquest.hoyaj.workers.dev/', page: 'p/webgames/#munch', image: 'assets/munch/card.webp',
    desc: '브라우저에서 여럿이 함께 사냥하는 도트 MMORPG. 짧게 접속해도 성장할 수 있는 구조.',
    points: ['포털로 이어진 공유 필드, 피해를 준 플레이어 모두에게 개인 드롭', '실시간 멀티플레이 (서버 판정)', '도트 그래픽, WebAudio 효과음'],
    tags: ['JavaScript', 'Cloudflare Workers', '멀티플레이', '도트'],
  },
  // 개발 기획 중 — 설명 없이 이름과 표시만 둔다
  { id: 'danbi', cat: 'game', title: 'Danbi', repos: [], stage: 'planning' },
  {
    // 2026-11-26 구현 착수. 저장소는 비공개(코드 · 저장소 이름은 Soliquid 그대로, id 도 그대로 둔다).
    // 2026-11-27 세계관을 한국 수묵 먹 세계로, 2026-11-30 표시 이름 확정 '먹: 미완의 두루마리 / Meok: The Unfinished Scroll'.
    // 2026-12-02: M3 기믹 확장 진행 중 — 방 30개, 53방 계획. 정본은 Soliquid 저장소 docs/WORLD.md (1 · 4 · 8.3절)
    id: 'soliquid', cat: 'game', title: '먹: 미완의 두루마리', icon: 'assets/icons/soliquid.svg', repos: [], stage: 'dev',
    desc: '반쯤 갈린 먹 한 덩이가 빗물에 지워져 가는 미완의 산수 두루마리를 건너는 2D 퍼즐 플랫포머. (Meok: The Unfinished Scroll)',
    points: ['굳으면 먹 — 뛰어오르고, 풀리면 먹물 — 틈 · 대나무 관으로 스밈. 먹물은 물에 닿으면 번져 사라짐', '벼루 위 0장과 사군자(매 · 난 · 국 · 죽) · 산수 장, 장마다 대표 기믹 — 획 비탈 · 물 · 대나무 관 · 북 가죽 · 물레방아 · 흙담', '기믹 확장(M3) 진행 중, 지금 방 30개 · 전체 53방 계획, Steam 출시 목표'],
    tags: ['Unity 6', '퍼즐 플랫포머', '수묵', 'Windows'],
  },
  {
    id: 'sanupcraft', cat: 'minecraft', title: '산업크래프트', icon: 'assets/icons/sanupcraft.svg',
    // 2026-11-09부터 소스 비공개: 받을 파일은 releases 저장소의 Sanupcraft-v 릴리스
    repos: [], release: { repo: 'releases', prefix: 'Sanupcraft', pre: true }, closed: true, page: 'p/sanupcraft/', image: 'assets/sanupcraft/card.webp', stage: 'beta',
    desc: '보스를 잡아 공장을 열고, 공장으로 모험대를 무장시키는 마인크래프트 모드팩. 최대 10명이 함께 합니다.',
    points: ['보스 전리품이 다음 기계를 여는 공장 · 모험 순환', '증기 동력 · 광맥 채광 · 장비 모듈, 네더 · 엔드와 이어진 진행', '인원수만큼 강해지고 2페이즈가 있는 보스, 쓰러지면 동료가 일으키는 협동'],
    tags: ['Java', 'Fabric', 'Minecraft 26.3', '멀티플레이'],
  },
  {
    // 소스 비공개: 받을 파일은 releases 저장소의 Fishingcraft-v 릴리스 (0.1.0 베타 1부터)
    id: 'fishingcraft', cat: 'minecraft', title: '피싱크래프트', icon: 'assets/icons/fishingcraft.svg',
    repos: [], release: { repo: 'releases', prefix: 'Fishingcraft', pre: true }, closed: true, page: 'p/fishingcraft/', image: 'assets/fishingcraft/card.webp', stage: 'beta',
    desc: '바닐라 야생 위에 얹는 낚시 모드팩. 낚시로 더 좋은 낚싯대를 낚고, 물마다 다른 보물을 모으며 낚시꾼 명인이 됩니다.',
    points: ['기본 → 인챈트 → 수선 → 종결 낚싯대 사다리를 용암 · 공허 · 심연까지 7단계로', '낚시꾼 등급 1~6과 명인의 별, 낚싯대 부품 · 미끼 · 낚시 전용 인챈트', '물마다 다른 표와 물때 · 물고기 떼, 주민 낚시 의뢰 · 낚시 대회 · 생선 요리'],
    tags: ['Java', 'Fabric', 'Minecraft 26.3', '싱글 · 멀티'],
  },
  {
    id: 'opencraft', cat: 'minecraft', title: '오픈크래프트', icon: 'assets/icons/opencraft.svg',
    repos: [], release: { repo: 'releases', prefix: 'Opencraft', pre: true }, closed: true, page: 'p/opencraft/', image: 'assets/opencraft/card.webp', stage: 'beta',
    desc: '바닐라 월드에 지역을 덧씌우는 오픈월드 모험 모드팩. 지역마다 마을 · 필드몹 · 보스가 있고, 어느 보스부터 갈지는 플레이어가 고릅니다.',
    points: ['보스 첫 처치로 지역 해방, 해방 뒤에도 보스 재도전', '최초 보상(증표 · 고유 아이템)과 반복 보상(강화 재료)을 나눔', '장비 등급 · 부가 옵션, 지역마다 다른 드랍 표'],
    tags: ['Java', 'Fabric', 'Minecraft 26.3', '싱글 · 멀티'],
  },
  {
    // 서버 전용: 소스 · 릴리스 비공개라 저장소 없이 소개 페이지만 둔다 (GitHub API 호출 없음)
    id: 'talicraft', cat: 'minecraft', title: '탈리크래프트', icon: 'assets/icons/talicraft.svg',
    repos: [], release: { repo: 'releases', prefix: 'Talicraft', pre: true }, closed: true, page: 'p/talicraft/', image: 'assets/talicraft/card.webp', stage: 'beta',
    desc: '부적을 모으고 합치는 마인크래프트 야생 모드. 바닐라 재료를 크게 모으면 죽어도 잃지 않는 편의를 줍니다.',
    points: ['재료 → 조각 → 부적, 세트 효과와 만물의 부적 합성', 'II단 생존 부적과 전투 부적, 무한 겉날개 · 도구, 보스 장비 6종', '겉날개 칸(갑옷과 날개 같이), /inf 메뉴, 사망 보험'],
    tags: ['Java', 'Fabric', 'Minecraft 26.3', '멀티플레이'],
  },
  {
    id: 'duet', cat: 'game', title: 'Duet 모작', icon: 'assets/icons/duet.jpg',
    repos: ['Duet_copy'],
    desc: 'Kumobius의 게임 Duet을 Pygame으로 다시 만든 모작. 원작에 없는 커스텀 레벨 제작 · 공유를 목표로 했습니다.',
    points: ['run.bat 또는 main.py로 실행', 'pygame, numpy 필요'],
    tags: ['Python', 'Pygame'],
  },
];

// 목록에 카드로 띄우지 않는 공개 저장소. 버린 저장소는 여기 넣지 말고 보관(archive) + 비공개로 돌린다.
export const HIDE = new Set([`${USER}.github.io`, 'releases', 'MunchQuest']);
