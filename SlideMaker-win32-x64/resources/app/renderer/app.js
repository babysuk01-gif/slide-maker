// 슬라이드 메이커 — 화면 코드
(async () => {
  document.getElementById('ver').textContent = `v${await window.api.appVersion()}`;
})();
