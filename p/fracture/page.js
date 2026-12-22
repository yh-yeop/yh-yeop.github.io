// Fracture 소개 페이지. 이전 베타(스크린샷 · 받기 · 릴리스 노트)는 beta/ 에 따로 있다.

// 트레일러 보기: 영상으로 내려가서 바로 재생한다(누른 것이 곧 재생 허락).
document.getElementById('play-trailer')?.addEventListener('click', e => {
  const v = document.getElementById('trailer-video');
  if (!v) return;
  e.preventDefault();
  v.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
  v.play().catch(() => {});
});
