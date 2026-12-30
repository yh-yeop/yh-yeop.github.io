import { GH, PAGES, CATS, PROJECTS, HIDE, applyCatColors } from './data.js';

applyCatColors();
import { userRepos, releasesOf, latestRelease, releaseIndex, fromIndex, releaseNotes, platformLabel, readmeHTML, cleanHTML, wireAnchors, formatMB, versionLabel, portfolioOf, rawUrl, pageEmbed } from './github.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// 버튼에는 아이콘을 넣지 않는다 (글자만). 펼치기 화살표만 남김
const ICON = {
  open: '', code: '', down: '', doc: '',
  chev: '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
};

// extras: release.extra 로 같은 카드에 붙인 다른 앱(예: YTDL 카드의 YTDL-Android)의 최신 릴리스 목록
const state = { cat: 'all', stage: 'all', q: '', sort: 'pick', repos: {}, releases: {}, extras: {}, open: new Set(), docs: {} };
const byId = id => PROJECTS.find(p => p.id === id);

function ago(iso) {
  if (!iso) return '';
  const d = Math.floor((Date.now() - new Date(iso)) / 86400000);
  if (d < 1) return '오늘';
  if (d < 30) return `${d}일 전`;
  if (d < 365) return `${Math.floor(d / 30)}개월 전`;
  return `${Math.floor(d / 365)}년 전`;
}

function updatedAt(p) {
  const times = p.repos.map(r => state.repos[r]?.pushed_at).filter(Boolean);
  const rel = state.releases[p.id];
  if (rel?.date) times.push(rel.date);
  for (const x of state.extras[p.id] || []) if (x.date) times.push(x.date);
  return times.sort().pop() || '';
}

// 아이콘 파일이 있으면 그림, 없으면 회색 대체 아이콘(상자 모양) — 색은 테마를 따른다
const FALLBACK_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 4 7.5v9L12 21l8-4.5v-9z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/></svg>';
function icon(p, size) {
  return p.icon
    ? `<img class="ico" src="${esc(p.icon)}" alt="" width="${size}" height="${size}" loading="lazy">`
    : `<span class="ico none" aria-hidden="true">${FALLBACK_ICON}</span>`;
}

// 펼쳐 읽을 문서: 소스가 공개면 README, 비공개 앱이면 최신 릴리스 노트
function docKind(p) {
  if (p.page) return 'page';
  if (p.closed) return p.release ? 'notes' : null;
  return p.repos.length ? 'readme' : null;
}

function downloads(p) {
  const rel = state.releases[p.id];
  const fallback = p.release.prefix
    ? `${GH}/releases/releases?q=${encodeURIComponent(p.release.prefix)}`
    : `${GH}/${p.release.repo}/releases/latest`;
  if (!rel || !rel.assets.length) return [`<a class="btn primary" href="${fallback}">다운로드</a>`];
  const btn = (r, a) =>
    `<a class="btn primary" href="${esc(a.url)}" aria-label="${esc(p.title)} ${esc(a.label)}용 ${esc(versionLabel(r.version))} 받기">${esc(a.label)}</a>`;
  const out = rel.assets.map(a => btn(rel, a));
  // 같은 카드에 붙인 다른 판(안드로이드 등) — 본판에 같은 플랫폼 파일이 있으면 겹치지 않게 건너뛴다
  const seen = new Set(rel.assets.map(a => a.label));
  for (const x of state.extras[p.id] || []) for (const a of x.assets) if (!seen.has(a.label)) { seen.add(a.label); out.push(btn(x, a)); }
  if (!p.closed) out.push(`<a class="btn" href="${esc(rel.page)}">릴리스 노트</a>`);
  return out;
}

// 이 사이트(yh-yeop.github.io) 아래 웹 프로젝트는 manifest 와 /install.js 를 갖춰 앱으로 설치할 수 있다.
// ?install 을 붙여 열면 그 페이지가 설치 버튼을 바로 띄운다. 설치를 지원하지 않는 프로젝트는 pwa: false.
// 베타: data.js · portfolio.json 의 beta: true, 또는 프리릴리스를 최신으로 보는 앱
const isBeta = p => Boolean(p.beta || p.release?.pre);
// 개발 단계: stage 가 있으면 그것, 없으면 베타 여부로. null 이면 개발 완료
const STAGES = { planning: '개발 기획 중', dev: '개발 중', alpha: '알파', beta: '베타' };
const stageOf = p => (STAGES[p.stage] ? p.stage : isBeta(p) ? 'beta' : null);
// 단계 걸러 보기: 전체 / 개발 완료 / 개발 중 (주소: #done · #dev, 분류와 함께면 #game+dev)
const STAGE_FILTERS = { all: '모든 단계', done: '개발 완료', dev: '개발 중' };
const stageMatch = (p, f) => f === 'all' || (f === 'dev') === Boolean(stageOf(p));
const stageBadge = p => { const s = stageOf(p); return s ? ` <span class="beta stage-${s}">${STAGES[s]}</span>` : ''; };
const installable = p => p.live && p.pwa !== false && (p.live.startsWith(PAGES + '/') || p.live.endsWith('.workers.dev/'));
function installUrl(live) {
  const u = new URL(live);
  u.search += (u.search ? '&' : '?') + 'install';
  return u.href;
}

function card(p) {
  const c = CATS[p.cat];
  const main = state.repos[p.repos[0]];
  const rel = state.releases[p.id];
  const open = state.open.has(p.id);
  const kind = docKind(p);

  const actions = [];
  if (p.page) actions.push(`<a class="btn primary" href="${esc(p.page)}" aria-label="${esc(p.title)} 소개 페이지">소개 페이지</a>`);
  if (p.live) actions.push(`<a class="btn primary" href="${p.live}" aria-label="${esc(p.title)} 열기">열기</a>`);
  if (installable(p)) actions.push(`<a class="btn" href="${installUrl(p.live)}" aria-label="${esc(p.title)} 앱으로 설치">앱으로 설치</a>`);
  if (p.release) actions.push(...downloads(p));
  const sources = p.sources || p.repos.map(r => ['소스', r]);
  for (const [label, r] of sources) actions.push(`<a class="btn" href="${GH}/${r}" aria-label="${esc(p.title)} ${label} (GitHub)">${label}</a>`);
  if (p.closed) actions.push('<span class="note">소스 비공개</span>');

  const meta = [];
  const up = updatedAt(p);
  if (up) meta.push(`<span>업데이트 ${ago(up)}</span>`);
  if (rel?.version) meta.push(`<span>최신 ${esc(versionLabel(rel.version))}</span>`);
  // 붙인 판은 버전이 따로 간다 (예: Android 0.1.0)
  for (const x of state.extras[p.id] || []) {
    const label = x.assets.map(a => a.label).join(' · ');
    if (x.version && label) meta.push(`<span>${esc(label)} ${esc(versionLabel(x.version))}</span>`);
  }
  if (main?.stargazers_count) meta.push(`<span>★ ${main.stargazers_count}</span>`);
  if (main?.license?.spdx_id && main.license.spdx_id !== 'NOASSERTION') meta.push(`<span>${esc(main.license.spdx_id)}</span>`);

  const docLabel = kind === 'page' ? '소개'
    : kind === 'notes' ? `릴리스 노트${rel?.version ? ` ${esc(versionLabel(rel.version))}` : ''}` : 'README';
  const doc = kind ? `<div class="doc">
      <button class="doc-toggle" type="button" aria-expanded="${open}" aria-controls="doc-${p.id}" data-doc="${p.id}">
        <span>${docLabel} ${open ? '접기' : '펼치기'}</span>${ICON.chev}
      </button>
      <div class="doc-body" id="doc-${p.id}" role="region" aria-label="${esc(p.title)} ${docLabel}"${open ? '' : ' hidden'}></div>
    </div>` : '';

  // 대표 이미지(소개 페이지의 og 그림을 줄인 것). 펼친 카드에서는 소개 본문이 같은 그림을 크게 보여 주므로 CSS 로 숨긴다
  const thumb = p.image
    ? `<a class="thumb" href="${esc(p.page || p.live || '#p/' + p.id)}" tabindex="-1" aria-hidden="true"><img src="${esc(p.image)}" alt="" loading="lazy" decoding="async"></a>`
    : '';

  return `<article class="card${open ? ' open' : ''}${stageOf(p) === 'planning' ? ' planning' : ''}${p.image ? ' has-thumb' : ''}" id="p-${p.id}" style="--cat:${c.color}" aria-labelledby="t-${p.id}">
    ${thumb}
    <div class="card-head">
      ${icon(p, 48)}
      <div class="head-text">
        <span class="cat">${c.label}</span>
        <h4 id="t-${p.id}">${esc(p.title)}${stageBadge(p)}</h4>
        ${p.repos.length ? `<span class="repo">${p.repos.map(esc).join(' · ')}</span>` : ''}
      </div>
    </div>
    ${p.desc ? `<p class="desc">${esc(p.desc)}</p>` : ''}
    ${p.points?.length ? `<ul>${p.points.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    ${p.tags?.length ? `<div class="tags">${p.tags.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>` : ''}
    ${meta.length ? `<div class="meta">${meta.join('')}</div>` : ''}
    <div class="actions">${actions.join('')}</div>
    ${doc}
  </article>`;
}

/* ---------- README / 릴리스 노트 펼치기 ---------- */

function docFooter(p) {
  const kind = docKind(p);
  const rel = state.releases[p.id];
  const src = kind === 'notes'
    ? (rel?.page || `${GH}/releases/releases?q=${encodeURIComponent(p.release.prefix)}`)
    : `${GH}/${p.repos[0]}#readme`;
  const more = kind === 'page'
    ? `<a class="btn primary" href="${esc(p.page)}">소개 페이지 전체 보기</a>`
    : `<a class="btn" href="${esc(src)}">GitHub에서 보기</a>`;
  return `<div class="doc-foot">
    ${more}
    <button class="btn" type="button" data-doc="${p.id}">접기</button>
  </div>`;
}

async function fillDoc(p) {
  const body = document.getElementById('doc-' + p.id);
  if (!body) return;
  if (state.docs[p.id]) { body.innerHTML = state.docs[p.id] + docFooter(p); return; }
  body.innerHTML = '<p class="doc-status" role="status">불러오는 중…</p>';
  try {
    const kind = docKind(p);
    if (kind === 'page') {
      const { image, html } = await pageEmbed(new URL(p.page, location.href).href);
      state.docs[p.id] = `<div class="embed">${image ? `<img class="embed-hero" src="${esc(image)}" alt="" loading="lazy">` : ''}${html}</div>`;
    } else if (kind === 'notes') {
      const rel = state.releases[p.id];
      if (!rel) throw new Error('no release');
      const notes = await releaseNotes(rel, p.release.repo);
      state.docs[p.id] = `<div class="markdown">${notes ? cleanHTML(notes, p.release.repo) : '<p>이 버전에는 릴리스 노트가 없습니다.</p>'}</div>`;
    } else {
      state.docs[p.id] = `<div class="markdown">${await readmeHTML(p.repos[0])}</div>`;
    }
    if (document.getElementById('doc-' + p.id) === body) body.innerHTML = state.docs[p.id] + docFooter(p);
  } catch {
    body.innerHTML = `<p class="doc-status">불러오지 못했습니다. 잠시 뒤 다시 펼치거나 GitHub에서 보세요.</p>${docFooter(p)}`;
  }
}

function setHash(h) { history.replaceState(null, '', h ? '#' + h : location.pathname + location.search); }
// 목록 걸러 보기 상태를 주소로: 분류 · 단계를 + 로 잇는다 (#game, #dev, #game+dev)
const listHash = () => [state.cat !== 'all' && state.cat, state.stage !== 'all' && state.stage].filter(Boolean).join('+');
function resetFilters() { state.cat = 'all'; state.stage = 'all'; state.q = ''; $('#q').value = ''; }

function toggleDoc(id, force) {
  const p = byId(id);
  const cardEl = document.getElementById('p-' + id);
  if (!p || !cardEl) return;
  const open = force ?? !state.open.has(id);
  open ? state.open.add(id) : state.open.delete(id);
  const btn = cardEl.querySelector('.doc-toggle');
  const body = document.getElementById('doc-' + id);
  cardEl.classList.toggle('open', open);
  btn.setAttribute('aria-expanded', open);
  btn.querySelector('span').textContent = btn.querySelector('span').textContent.replace(/(펼치기|접기)$/, open ? '접기' : '펼치기');
  body.hidden = !open;
  if (open) {
    fillDoc(p);
    setHash('p/' + id);
  } else {
    if (location.hash === '#p/' + id) setHash(listHash());
    cardEl.scrollIntoView({ block: 'nearest' });
    btn.focus({ preventScroll: true });
  }
}

/* ---------- 목록 ---------- */

function matches(p) {
  if (state.cat !== 'all' && p.cat !== state.cat) return false;
  if (!stageMatch(p, state.stage)) return false;
  if (!state.q) return true;
  const hay = [p.title, p.desc, ...(p.points || []), ...(p.tags || []), ...p.repos, CATS[p.cat].label].join(' ').toLowerCase();
  return state.q.toLowerCase().split(/\s+/).every(w => hay.includes(w));
}

function renderChips() {
  const counts = { all: PROJECTS.length };
  for (const p of PROJECTS) counts[p.cat] = (counts[p.cat] || 0) + 1;
  const keys = ['all', ...Object.keys(CATS).filter(k => counts[k])];
  $('#chips').innerHTML = keys.map(k =>
    `<button class="chip" type="button" data-cat="${k}" aria-pressed="${state.cat === k}">${k === 'all' ? '전체' : CATS[k].label}<span class="n">${counts[k]}</span></button>`
  ).join('');
}

// 개발 완료 / 개발 중 묶음 하나. 비어 있으면 묶음째 숨긴다
function group(id, title, note, list) {
  if (!list.length) return '';
  return `<div class="group" aria-labelledby="g-${id}">
    <h3 class="group-h" id="g-${id}">${title}${note ? ` <small>${note}</small>` : ''}<span class="n">${list.length}개</span></h3>
    <div class="grid">${list.map(card).join('')}</div>
  </div>`;
}

// 단계 칩의 개수는 지금 고른 분류 안에서 센다
function renderStages() {
  const inCat = PROJECTS.filter(p => state.cat === 'all' || p.cat === state.cat);
  $('#stages').innerHTML = Object.entries(STAGE_FILTERS).map(([k, label]) =>
    `<button class="chip" type="button" data-stage="${k}" aria-pressed="${state.stage === k}">${label}<span class="n">${inCat.filter(p => stageMatch(p, k)).length}</span></button>`
  ).join('');
}

function renderGrid() {
  let list = PROJECTS.filter(matches);
  if (state.sort === 'recent') list = [...list].sort((a, b) => updatedAt(b).localeCompare(updatedAt(a)));
  const done = list.filter(p => !stageOf(p)), dev = list.filter(p => stageOf(p));
  $('#grid').innerHTML = list.length
    ? group('done', '개발 완료', '', done) + group('dev', '개발 중', '', dev)
    : `<div class="empty">찾는 프로젝트가 없습니다. 검색어를 바꾸거나 <button class="btn" type="button" id="reset">전체 보기</button></div>`;
  $('#count').textContent = `프로젝트 ${list.length}개 표시 중`;
  for (const p of list) if (state.open.has(p.id)) fillDoc(p);
}

function renderQuick() {
  // 맨 위 배너(featured)로 이미 알린 프로젝트는 바로 쓰기 칸에 다시 두지 않는다
  const items = PROJECTS.filter(p => (p.live || p.release) && !p.featured);
  $('#quick').innerHTML = items.map(p => {
    const c = CATS[p.cat];
    const href = p.page || p.live || '#p/' + p.id;
    return `<a class="tile" style="--cat:${c.color}" href="${href}"${p.page || p.live ? '' : ` data-jump="${p.id}"`}>
      ${icon(p, 40)}
      <span class="tile-text"><b>${esc(p.title)}</b><span>${c.label}</span></span>
      <span class="kind">${p.live ? (stageOf(p) ? `웹 · ${STAGES[stageOf(p)]}` : '웹') : stageOf(p) ? STAGES[stageOf(p)] : '설치'}</span>
    </a>`;
  }).join('');
}

// featured 가 있는 프로젝트는 맨 위 배너로 알린다 (새 베타·출시 소식)
function renderFeatured() {
  const p = PROJECTS.find(x => x.featured);
  const box = $('#featured');
  if (!p) { box.hidden = true; return; }
  const f = p.featured;
  const rel = state.releases[p.id];
  const win = rel?.assets.find(a => a.label === 'Windows');
  box.hidden = false;
  // CSS 변수 안의 상대 경로는 site.css 기준으로 풀리므로 절대 주소로 넘긴다
  box.style.setProperty('--feat-img', `url("${new URL(f.image, location.href).href}")`);
  box.innerHTML = `<div class="feat-inner">
      <span class="feat-kicker">${esc(f.kicker)}${rel ? ` · ${esc(versionLabel(rel.version))}` : ''}</span>
      <h2 id="feat-h">${esc(p.title)}</h2>
      <p>${esc(f.tagline)}</p>
      <div class="feat-actions">
        <a class="btn primary" href="${esc(p.page)}">소개 페이지</a>
        ${win ? `<a class="btn feat-ghost" href="${esc(win.url)}" aria-label="${esc(p.title)} ${esc(versionLabel(rel.version))} Windows용 받기">받기 · ${formatMB(win.size)}</a>` : ''}
      </div>
    </div>`;
}

// 최근 소식: 프로젝트마다 최신 릴리스 한 줄(붙인 Android 판은 같은 줄에 '· Android v…'), 가장 최근 게시 순으로 5개.
// 릴리스 정보가 오기 전에는 숨긴다
function renderNews() {
  const items = [];
  for (const p of PROJECTS) {
    const rels = [state.releases[p.id], ...(state.extras[p.id] || [])].filter(r => r?.date);
    if (!rels.length) continue;
    const vers = rels.map((r, i) => (i ? `${r.assets.map(a => a.label).join(' · ')} ` : '') + versionLabel(r.version));
    items.push({ p, date: rels.map(r => r.date).sort().pop(), vers: vers.join(' · ') });
  }
  items.sort((a, b) => b.date.localeCompare(a.date));
  const box = $('#news');
  if (!items.length) { box.hidden = true; return; }
  box.hidden = false;
  $('#news-list').innerHTML = items.slice(0, 5).map(({ p, date, vers }) =>
    `<li><a href="${esc(p.page || '#p/' + p.id)}"${p.page ? '' : ` data-jump="${p.id}"`}><b>${esc(p.title)}</b> ${esc(vers)}</a>`
    + `<time datetime="${esc(date)}">${ago(date)}</time></li>`
  ).join('');
}

function render() { renderChips(); renderStages(); renderGrid(); }

// data.js 에 없는 공개 저장소는 그 저장소의 portfolio.json 으로 카드를 만든다 (없으면 GitHub 설명으로 '기타')
async function addUnknownRepos() {
  const known = new Set([...PROJECTS.flatMap(p => p.repos), ...HIDE]);
  const fresh = Object.values(state.repos).filter(r => !known.has(r.name) && !r.fork && !r.archived);
  const infos = await Promise.all(fresh.map(r => portfolioOf(r.name, r.pushed_at).catch(() => null)));
  fresh.forEach((r, i) => {
    const pf = infos[i] && typeof infos[i] === 'object' ? infos[i] : {};
    if (pf.hidden) return;
    const title = String(pf.title || r.name);
    let id = String(pf.id || r.name).toLowerCase().replace(/[^\w-]/g, '');
    if (byId(id)) id = 'x-' + id;
    const list = v => (Array.isArray(v) ? v.map(String) : null);
    PROJECTS.push({
      id, cat: CATS[pf.category] ? pf.category : 'etc', title,
      icon: typeof pf.icon === 'string' ? (/^https:\/\//.test(pf.icon) ? pf.icon : rawUrl(r.name, pf.icon)) : undefined,
      repos: [r.name],
      live: typeof pf.live === 'string' ? pf.live : (r.homepage || (r.has_pages ? `${PAGES}/${r.name}/` : '')),
      pwa: pf.pwa === false ? false : undefined,
      beta: pf.beta === true || undefined,
      stage: STAGES[pf.stage] ? pf.stage : undefined,
      desc: String(pf.desc || r.description || '설명이 아직 없습니다.'),
      points: list(pf.points) || undefined,
      tags: list(pf.tags) || (r.language ? [r.language] : []),
    });
  });
}

// releases 저장소의 apps.json 에만 있는 앱은 index.json 으로 카드를 만든다 (data.js 에 같은 앱이 있으면 그쪽이 우선)
function addIndexApps(index) {
  const known = new Set(PROJECTS.filter(p => p.release?.repo === 'releases').flatMap(p => [p.release.prefix, ...(p.release.extra || [])]));
  for (const a of index.apps) {
    if (known.has(a.id)) continue;
    let id = String(a.site || a.id).toLowerCase().replace(/[^\w-]/g, '');
    if (byId(id)) id = 'r-' + id;
    const list = v => (Array.isArray(v) ? v.map(String) : undefined);
    PROJECTS.push({
      id, cat: CATS[a.category] ? a.category : 'app', title: String(a.name),
      icon: typeof a.icon === 'string' ? a.icon : undefined,
      repos: [], release: { repo: 'releases', prefix: a.id, pre: Boolean(a.beta) }, closed: true,
      // 기본값(#p/<site>)이 아닌 소개 페이지 주소가 있으면 서브페이지로 다룬다
      ...(a.page && !a.page.includes('/#p/') ? { page: a.page } : {}),
      desc: String(a.desc || '설명이 아직 없습니다.'),
      points: list(a.points),
      tags: list(a.tags) || (a.platforms || []).map(platformLabel),
    });
  }
}

// 주소 끝 '#p/<id>' 로 들어오면 그 프로젝트를 펼쳐서 보여 준다. 서브페이지가 생긴 프로젝트는 그쪽으로 보낸다.
function openFromHash() {
  const m = location.hash.match(/^#p\/([\w-]+)$/);
  const p = m && byId(m[1]);
  if (!p) return false;
  if (p.page) { location.replace(p.page); return true; }
  resetFilters();
  if (docKind(p)) state.open.add(p.id);
  render();
  const el = document.getElementById('p-' + p.id);
  el.scrollIntoView({ block: 'start' });
  el.querySelector('h4').setAttribute('tabindex', '-1');
  el.querySelector('h4').focus({ preventScroll: true });
  return true;
}

// 소스 비공개 앱(releases 저장소)은 index.json 하나로, 자기 저장소에 릴리스가 있는 앱(ListUp)은 API 로 최신 릴리스를 고른다
async function loadLive() {
  const repoNames = [...new Set(PROJECTS.filter(p => p.release && p.release.repo !== 'releases').map(p => p.release.repo))];
  const [repos, index, ...rels] = await Promise.allSettled([userRepos(), releaseIndex(), ...repoNames.map(releasesOf)]);
  if (repos.status === 'fulfilled') {
    for (const r of repos.value) if (!r.private) state.repos[r.name] = r;
    await addUnknownRepos();
  }
  const relBy = Object.fromEntries(repoNames.map((n, i) => [n, rels[i].status === 'fulfilled' ? rels[i].value : null]));
  const apps = index.status === 'fulfilled' ? new Map(index.value.apps.map(a => [a.id, a])) : null;
  if (apps) addIndexApps(index.value);
  else relBy.releases = await releasesOf('releases').catch(() => null); // index.json 을 못 받으면 예전처럼 API 목록에서
  for (const p of PROJECTS) {
    if (!p.release) continue;
    const { repo, prefix, pre, extra = [] } = p.release;
    const latest = pfx => {
      const app = repo === 'releases' && apps?.get(pfx);
      return app ? fromIndex(app, { pre }) : relBy[repo] && latestRelease(relBy[repo], pfx, { pre });
    };
    const rel = latest(prefix);
    if (rel) state.releases[p.id] = rel;
    const more = extra.map(latest).filter(r => r?.assets?.length);
    if (more.length) state.extras[p.id] = more;
  }
  renderFeatured(); renderNews(); renderQuick(); render();
  // portfolio.json · apps.json 으로 늦게 생긴 카드(#p/sanupcraft 등)도 열리게, 다시 그린 뒤 주소의 프로젝트로 한 번 더 이동한다
  if (/^#p\//.test(location.hash)) openFromHash();
}

/* ---------- 이벤트 ---------- */

const root = document.documentElement;
try { const t = localStorage.getItem('theme'); if (t) root.dataset.theme = t; } catch {}
$('#theme').addEventListener('click', () => {
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  root.dataset.theme = dark ? 'light' : 'dark';
  try { localStorage.setItem('theme', root.dataset.theme); } catch {}
});

$('#chips').addEventListener('click', e => {
  const b = e.target.closest('.chip'); if (!b) return;
  state.cat = b.dataset.cat;
  setHash(listHash());
  render();
});
$('#stages').addEventListener('click', e => {
  const b = e.target.closest('.chip'); if (!b) return;
  state.stage = b.dataset.stage;
  setHash(listHash());
  render();
});
$('#q').addEventListener('input', e => { state.q = e.target.value.trim(); renderGrid(); });
$('#sort').addEventListener('change', e => { state.sort = e.target.value; renderGrid(); });
$('#grid').addEventListener('click', e => {
  const t = e.target.closest('[data-doc]');
  if (t) { toggleDoc(t.dataset.doc); return; }
  if (e.target.id === 'reset') { resetFilters(); setHash(''); render(); }
});
wireAnchors($('#grid'));
// 바로 쓰기 칸 · 최근 소식에서 소개 페이지가 없는 프로젝트를 누르면 목록의 그 카드로 간다
function jumpToCard(e) {
  const t = e.target.closest('[data-jump]'); if (!t) return;
  e.preventDefault();
  resetFilters(); render();
  const el = document.getElementById('p-' + t.dataset.jump);
  el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
  el.querySelector('.actions a')?.focus({ preventScroll: true });
}
$('#quick').addEventListener('click', jumpToCard);
$('#news').addEventListener('click', jumpToCard);
document.addEventListener('keydown', e => {
  if (e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) { e.preventDefault(); $('#q').focus(); }
  if (e.key === 'Escape' && document.activeElement === $('#q') && $('#q').value) { $('#q').value = ''; state.q = ''; renderGrid(); }
});
addEventListener('hashchange', openFromHash);

for (const part of location.hash.slice(1).split('+')) {
  if (CATS[part]) state.cat = part;
  else if (part !== 'all' && STAGE_FILTERS[part]) state.stage = part;
}
renderFeatured(); renderQuick(); render();
openFromHash();
loadLive().catch(() => {}).finally(() => {
  // 릴리스 정보가 늦게 오면 펼쳐 둔 릴리스 노트를 다시 채운다
  for (const id of state.open) if (docKind(byId(id)) === 'notes' && !state.docs[id]) fillDoc(byId(id));
});
