// 코드 업데이트 자동 반영 (템플릿 기본 기능 — 앱 코드는 app.js에)
// 2026-12-13: 알림 버튼 없이 바로 반영. 새 코드가 오면 곧바로 저장 → 새로고침(또는 다시 시작).
//   한글 한 글자를 조합하는 그 순간만 글자가 끝날 때까지 기다림(글자가 깨지지 않게).
//   반영 뒤엔 스크롤 위치와 입력 칸의 커서를 되살리고 "새 버전으로 바뀌었어요"를 잠깐 띄움.
// 앱이 저장할 게 있으면 window.beforeAppUpdate = async () => { ...저장... } 를 정의 → 반영 직전에 호출됨.
// 앱이 되살릴 게 더 있으면 window.afterAppUpdate = () => { ... } 를 정의 → 반영 뒤 화면이 뜨면 호출됨.
const $ = (id) => document.getElementById(id);
const KEY = 'app-update-resume';
let kind = null;
let composing = false;
let applying = false;
addEventListener('compositionstart', () => (composing = true), true);
addEventListener('compositionend', () => (composing = false), true);

// 지금 보던 위치를 기억
function remember() {
  const scrolls = [];
  document.querySelectorAll('*').forEach((el, i) => { if (el.scrollTop > 0) scrolls.push([i, el.scrollTop]); });
  const a = document.activeElement;
  let focus = null;
  if (a && a.id) {
    focus = { id: a.id };
    try { if (typeof a.selectionStart === 'number') { focus.start = a.selectionStart; focus.end = a.selectionEnd; } } catch {}
  }
  localStorage.setItem(KEY, JSON.stringify({ x: scrollX, y: scrollY, scrolls, focus, at: Date.now() }));
}

async function apply() {
  if (applying || !kind) return;
  if (composing) return void setTimeout(apply, 100);   // 한글 조합이 끝나면 바로
  applying = true;
  $('updateText').textContent = '✨ 새 버전으로 바꾸는 중…';
  $('updateToast').classList.remove('hidden');
  try { if (window.beforeAppUpdate) await window.beforeAppUpdate(); } catch (e) { console.error(e); }
  remember();
  localStorage.setItem('app-just-updated', '1');
  if (kind === 'restart') window.api.relaunch();
  else location.reload();
}

window.api.onCodeChanged((k) => {
  if (kind !== 'restart') kind = k;
  apply();
});

// 반영 뒤: 보던 위치 되살리기
addEventListener('load', () => {
  const raw = localStorage.getItem(KEY);
  localStorage.removeItem(KEY);
  const r = raw ? JSON.parse(raw) : null;
  if (r && Date.now() - r.at < 2 * 60 * 1000) {
    setTimeout(() => {
      const all = document.querySelectorAll('*');
      for (const [i, top] of r.scrolls) if (all[i]) all[i].scrollTop = top;
      scrollTo(r.x, r.y);
      const el = r.focus && document.getElementById(r.focus.id);
      if (el) {
        el.focus({ preventScroll: true });
        if (r.focus.start != null) try { el.setSelectionRange(r.focus.start, r.focus.end); } catch {}
      }
      try { window.afterAppUpdate?.(); } catch (e) { console.error(e); }
    }, 300);   // 앱이 화면을 다 그린 뒤
  }
  if (localStorage.getItem('app-just-updated')) {
    localStorage.removeItem('app-just-updated');
    $('updateText').textContent = '✨ 새 버전으로 바뀌었어요';
    $('updateToast').classList.remove('hidden');
    setTimeout(() => $('updateToast').classList.add('hidden'), 3000);
  }
});
