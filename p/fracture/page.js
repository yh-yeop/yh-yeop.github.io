// Fracture 소개 페이지: 스크린샷 갤러리 + GitHub에서 최신 베타(프리릴리스) 정보와 릴리스 노트를 불러온다.
import { appRelease, releaseNotes, cleanHTML, formatMB, versionLabel } from '../../js/github.js';

const IMG = '../../assets/fracture/';
// 모두 16:9 (tools/site_shots.py — Fracture 저장소). 첫 장은 히어로 그림과 다른 장면으로
const SHOTS = [
  ['street_then', '외곽 폐허의 거리. 이음매 안쪽에서는 그때의 거리가 깨어 있다.'],
  ['street_now', '같은 자리의 지금. 조각을 재우면 붉은 황혼의 폐허로 돌아간다.'],
  ['gate_house', '성벽 관문. 무너진 자리에 불 켜진 그때의 집이 선다.'],
  ['hand_hold', '손으로 조각을 붙든다. 조각 안에 들어서면 몸의 빛이 그때의 색으로 물든다.'],
  ['cradle', '요람. 그때에는 누군가 살던 방이었다.'],
  ['upper', '상층. 그때의 서고와 아직 오지 않은 때의 금고가 한 방에 붙어 있다.'],
  ['throne', '의장의 요새. 깨운 조각의 선에서 빛의 막이 끊긴다.'],
  ['future', '아직 오지 않은 때의 도시. 사람은 보이지 않는다.'],
  ['core', '중앙 관리 코어. 계산된 화면을 뒤집어야 길이 난다.'],
];

const $ = s => document.querySelector(s);
let cur = 0;

function show(i, { focusThumb = false } = {}) {
  cur = (i + SHOTS.length) % SHOTS.length;
  const [name, caption] = SHOTS[cur];
  $('#shot-img').src = `${IMG}${name}.webp`;
  $('#shot-img').alt = caption;
  $('#shot-caption').textContent = `${cur + 1} / ${SHOTS.length} · ${caption}`;
  document.querySelectorAll('.thumb').forEach((t, k) => t.setAttribute('aria-current', k === cur));
  const t = document.querySelectorAll('.thumb')[cur];
  t.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  if (focusThumb) t.focus();
  if ($('#lightbox').open) {
    $('#lb-img').src = `${IMG}${name}.webp`;
    $('#lb-img').alt = caption;
    $('#lb-caption').textContent = `${cur + 1} / ${SHOTS.length} · ${caption}`;
  }
}

$('#thumbs').innerHTML = SHOTS.map(([name, caption], i) =>
  `<button class="thumb" type="button" data-i="${i}" aria-label="${i + 1}번째 스크린샷: ${caption}">
     <img src="${IMG}${name}-t.webp" alt="" width="400" height="225" loading="lazy" decoding="async">
   </button>`).join('');
$('#thumbs').addEventListener('click', e => { const b = e.target.closest('.thumb'); if (b) show(+b.dataset.i); });
$('#thumbs').addEventListener('keydown', e => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); show(cur + (e.key === 'ArrowRight' ? 1 : -1), { focusThumb: true }); }
});
$('#shot-prev').addEventListener('click', () => show(cur - 1));
$('#shot-next').addEventListener('click', () => show(cur + 1));
$('#lb-prev').addEventListener('click', () => show(cur - 1));
$('#lb-next').addEventListener('click', () => show(cur + 1));
$('#shot-open').addEventListener('click', () => { $('#lightbox').showModal(); show(cur); });
$('#lb-close').addEventListener('click', () => $('#lightbox').close());
$('#lightbox').addEventListener('click', e => { if (e.target === e.currentTarget) e.currentTarget.close(); });
$('#lightbox').addEventListener('keydown', e => {
  if (e.key === 'ArrowRight') show(cur + 1);
  if (e.key === 'ArrowLeft') show(cur - 1);
});
show(0);

// 두 번째 스크린샷부터는 미리 받아 두어 넘길 때 깜빡이지 않게
addEventListener('load', () => SHOTS.slice(1).forEach(([n]) => { new Image().src = `${IMG}${n}.webp`; }));

/* ---------- 최신 베타 ---------- */

const fmtDate = iso => new Date(iso).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });

async function loadRelease() {
  const rel = await appRelease('Fracture', { pre: true });
  if (!rel) throw new Error('no release');
  const win = rel.assets.find(a => a.label === 'Windows');
  const ver = versionLabel(rel.version);
  if (win) {
    const kind = /\.exe$/i.test(win.name) ? '설치 프로그램' : 'zip';
    for (const id of ['#dl-hero', '#dl-side']) {
      $(id).href = win.url;
      $(id).setAttribute('aria-label', `Fracture ${ver} Windows용 받기 (${kind}, ${formatMB(win.size)})`);
    }
    $('#dl-hero-meta').textContent = `Windows ${kind} · ${formatMB(win.size)}`;
    $('#dl-side-label').textContent = `Windows용 받기 · ${formatMB(win.size)}`;
    if (win.sha256) {
      $('#sha').hidden = false;
      $('#sha-val').textContent = win.sha256;
    }
  }
  $('#hero-meta').textContent = `${ver} · ${fmtDate(rel.date)} 공개 · Windows 10/11 64비트 · 무료`;
  $('#info-ver').textContent = ver;
  $('#info-date').textContent = fmtDate(rel.date);
  $('#rel-link').href = rel.page;
  $('#rel-zip').href = rel.page;
  $('#notes-ver').textContent = ver;
  const notes = await releaseNotes(rel, 'releases');
  $('#notes').innerHTML = notes ? cleanHTML(notes, 'releases') : '<p class="muted">이 버전에는 릴리스 노트가 없습니다.</p>';
  foldNotes();
}

// 긴 릴리스 노트는 접어 두고 "전체 보기"로 편다 (접힌 높이는 CSS .notes.folded)
function foldNotes() {
  const box = $('#notes'), more = $('#notes-more');
  box.classList.add('folded');
  if (box.scrollHeight <= box.clientHeight + 40) { box.classList.remove('folded'); return; }
  more.hidden = false;
  more.addEventListener('click', () => {
    const open = box.classList.toggle('folded') === false;
    more.setAttribute('aria-expanded', open);
    more.textContent = open ? '릴리스 노트 접기' : '릴리스 노트 전체 보기';
    if (!open) box.scrollIntoView({ block: 'nearest' });
  });
}

loadRelease().catch(() => {
  $('#notes').innerHTML = '<p class="muted">릴리스 정보를 불러오지 못했습니다. <a href="https://github.com/yh-yeop/releases/releases?q=Fracture">GitHub 릴리스 페이지</a>에서 확인하세요.</p>';
});

$('#sha-copy').addEventListener('click', async e => {
  try {
    await navigator.clipboard.writeText($('#sha-val').textContent);
    e.target.textContent = '복사됨';
  } catch {
    getSelection().selectAllChildren($('#sha-val'));
    e.target.textContent = '선택됨';
  }
  setTimeout(() => { e.target.textContent = '복사'; }, 1600);
});

// 트레일러 보기: 영상으로 내려가서 바로 재생한다(누른 것이 곧 재생 허락).
document.getElementById('play-trailer')?.addEventListener('click', e => {
  const v = document.getElementById('trailer-video');
  if (!v) return;
  e.preventDefault();
  v.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
  v.play().catch(() => {});
});
