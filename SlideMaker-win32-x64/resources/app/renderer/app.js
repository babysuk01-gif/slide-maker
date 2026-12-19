// 슬라이드 메이커 — 편집기 화면 코드
import {
  THEMES, FONTS, SHAPES, theme, isLine, renderElement, renderSlide, applyElStyles, isEmptyHtml, shapePath, shade,
  fontOf, textColor, fillOf, strokeOf, slideBg, esc,
  flowEl, flowLayout, flowPageCount, layoutFlow, stripGaps, FLOW_MT, FLOW_MB, PAGE_GAP,
} from './render.js';
import { fillPrintArea, htmlToParagraphs } from './export.js';

const $ = (id) => document.getElementById(id);
const uid = () => Math.random().toString(36).slice(2, 10);
const clone = (o) => JSON.parse(JSON.stringify(o));
const round = (v) => Math.round(v * 10) / 10;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SIZES = [8, 9, 10, 10.5, 11, 12, 13, 14, 15, 16, 18, 20, 22, 24, 26, 28, 30, 32, 36, 40, 44, 48, 54, 60, 66, 72, 80, 88, 96, 120];
// 기본 글자 크기 (설정에서 바꿈)
const DEF_FALLBACK = { title: 30, body: 15 };
let DEF = (() => { try { return { ...DEF_FALLBACK, ...JSON.parse(localStorage.getItem('textDefaults') || '{}') }; } catch { return { ...DEF_FALLBACK }; } })();
const CLIP_MARK = 'SLIDEMAKER-CLIP:';

// ---------- 아이콘 ----------
const ICONS = {
  save: '<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v5h8V3"/><rect x="8" y="13" width="8" height="6"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
  redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>',
  play: '<rect x="3" y="4" width="18" height="13" rx="1"/><path d="M10 8v5l4-2.5z"/><path d="M12 17v4M8 21h8"/>',
  playcur: '<rect x="3" y="4" width="18" height="13" rx="1"/><path d="M10 8v5l4-2.5z"/><path d="M6 21h12"/>',
  paste: '<rect x="5" y="4" width="14" height="17" rx="1"/><path d="M9 4V2h6v2"/><path d="M9 10h6M9 14h6"/>',
  cut: '<circle cx="6" cy="18" r="3"/><circle cx="18" cy="18" r="3"/><path d="M8 16L18 3M16 16L6 3"/>',
  copy: '<rect x="8" y="8" width="12" height="13" rx="1"/><path d="M16 8V4H4v13h4"/>',
  dup: '<rect x="3" y="3" width="13" height="13" rx="1"/><rect x="8" y="8" width="13" height="13" rx="1"/>',
  newslide: '<rect x="2" y="4" width="15" height="11" rx="1"/><path d="M5 8h9M5 11h6"/><path d="M19 14v8M15 18h8"/>',
  layout: '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 9h18M12 9v11"/>',
  trash: '<path d="M4 6h16M9 6V4h6v2M6 6l1 15h10l1-15"/>',
  eraser: '<path d="M4 16l9-11 7 6-7 9H8z"/><path d="M9 21h11"/>',
  bullets: '<circle cx="5" cy="7" r="1.2"/><circle cx="5" cy="12" r="1.2"/><circle cx="5" cy="17" r="1.2"/><path d="M9 7h11M9 12h11M9 17h11"/>',
  numbers: '<path d="M4 5h1.5v4M4 9h3M4 13.5c0-1 2.5-1 2.5 0S4 15.5 4 17h3"/><path d="M10 7h10M10 12h10M10 17h10"/>',
  spacing: '<path d="M10 6h10M10 12h10M10 18h10"/><path d="M5 4v16M3 6l2-2 2 2M3 18l2 2 2-2"/>',
  vtop: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M8 7h8M8 10h8"/>',
  vmid: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M8 10.5h8M8 13.5h8"/>',
  vbot: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M8 14h8M8 17h8"/>',
  aleft: '<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>',
  acenter: '<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>',
  aright: '<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>',
  ajust: '<path d="M4 6h16M4 10h16M4 14h16M4 18h16"/>',
  arrange: '<rect x="3" y="3" width="11" height="11"/><rect x="10" y="10" width="11" height="11" fill="currentColor" fill-opacity=".25"/>',
  bucket: '<path d="M5 11l7-7 7 7-7 7z"/><path d="M19 15s2 2.2 2 3.5a2 2 0 0 1-4 0c0-1.3 2-3.5 2-3.5z"/>',
  pen: '<path d="M4 20l4-1L19 8l-3-3L5 16z"/>',
  weight: '<path d="M4 6h16" stroke-width="1"/><path d="M4 12h16" stroke-width="2.2"/><path d="M4 18h16" stroke-width="3.5"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 9h18M3 14h18M9 4v16M15 4v16"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="1"/><circle cx="9" cy="10" r="2"/><path d="M3 18l6-5 4 3 3-2 5 4"/>',
  textbox: '<rect x="3" y="4" width="18" height="16" rx="1" stroke-dasharray="2 2"/><path d="M8 8h8M12 8v9"/>',
  hash: '<path d="M9 4L7 20M17 4l-2 16M4 9h16M3 15h16"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="1"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  ratio: '<rect x="2" y="6" width="20" height="12" rx="1"/><rect x="7" y="4" width="10" height="16" rx="1" stroke-dasharray="2 2"/>',
  bg: '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 14l18-8M3 20l18-8"/>',
  all: '<rect x="3" y="3" width="8" height="8"/><rect x="13" y="3" width="8" height="8"/><rect x="3" y="13" width="8" height="8"/><rect x="13" y="13" width="8" height="8"/>',
  hide: '<rect x="3" y="5" width="18" height="13" rx="1"/><path d="M4 4l16 16"/>',
  normal: '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M8 4v16"/>',
  sorter: '<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="8" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/>',
  fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  marker: '<path d="M4 20h7"/><path d="M14.5 4.5l5 5L11 18H6v-5z"/>',
  minus: '<path d="M4 12h16"/>',
  shapes: '<rect x="3" y="11" width="9" height="9"/><circle cx="16" cy="8" r="5"/>',
  notes: '<path d="M5 3h10l4 4v14H5z"/><path d="M8 11h8M8 15h6"/>',
  split: '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M12 4v16"/>',
};
const ic = (n) => `<svg class="ic" viewBox="0 0 24 24">${ICONS[n] || ''}</svg>`;
function shapeIcon(kind) {
  if (kind === 'line') return '<svg viewBox="0 0 18 16"><path d="M1 15L17 1" stroke="currentColor" stroke-width="1.4"/></svg>';
  if (kind === 'arrow') return '<svg viewBox="0 0 18 16"><path d="M1 15L15 3" stroke="currentColor" stroke-width="1.4"/><path d="M17 1l-6 1.5 4.5 4z" fill="currentColor"/></svg>';
  return `<svg viewBox="0 0 18 16"><path d="${shapePath(kind, 18, 16)}" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>`;
}

// ---------- 슬라이드 템플릿 (새 슬라이드를 만들 때 쓰는 모양, 사용자가 고칠 수 있음) ----------
const BUILTIN = [['title', '제목 슬라이드'], ['titleContent', '제목 및 내용'], ['section', '구역 머리글'], ['twoContent', '콘텐츠 2개'], ['titleOnly', '제목만'], ['blank', '빈 화면'], ['manuscript', '원고 (글쓰기)']];
const LAYOUTS = [...BUILTIN];
function layoutEls(kind, W, H) {
  const T = (x, y, w, h, extra) => ({ id: uid(), type: 'text', x: round(x * W), y: round(y * H), w: round(w * W), h: round(h * H), rot: 0, html: '', ...extra });
  const title = T(0.07, 0.06, 0.86, 0.17, { role: 'title', ph: '제목을 입력하세요', size: DEF.title, valign: 'middle' });
  switch (kind) {
    case 'title': return [
      T(0.125, 0.2, 0.75, 0.32, { role: 'title', ph: '제목을 입력하세요', size: DEF.title, align: 'center', valign: 'bottom' }),
      T(0.125, 0.55, 0.75, 0.2, { ph: '부제목을 입력하세요', size: DEF.body, align: 'center' }),
    ];
    case 'titleContent': return [title, T(0.07, 0.26, 0.86, 0.66, { ph: '텍스트를 입력하세요', size: DEF.body, list: 'bullet' })];
    case 'section': return [
      T(0.07, 0.28, 0.86, 0.3, { role: 'title', ph: '구역 제목을 입력하세요', size: DEF.title, valign: 'bottom' }),
      T(0.07, 0.6, 0.86, 0.15, { ph: '텍스트를 입력하세요', size: DEF.body }),
    ];
    case 'twoContent': return [title,
      T(0.07, 0.26, 0.42, 0.66, { ph: '텍스트를 입력하세요', size: DEF.body, list: 'bullet' }),
      T(0.51, 0.26, 0.42, 0.66, { ph: '텍스트를 입력하세요', size: DEF.body, list: 'bullet' })];
    case 'titleOnly': return [title];
    // 원고: 작은 제목 줄 + 쪽 전체가 글 쓰는 곳(flow). 글상자 없이 아무 데나 눌러 바로 쓰고, 넘치면 아래로 다음 쪽 (2026-12-18 사용자)
    case 'manuscript': return [
      T(0.06, 0.05, 0.88, 0.1, { role: 'title', ph: '제목', size: Math.round(DEF.title * 0.7), valign: 'middle' }),
      T(0.06, 0.17, 0.88, 0.76, { ph: '여기에 바로 글을 쓰세요. 쪽이 넘치면 아래에 다음 쪽이 생겨요.', size: 14, flow: true }),
    ];   // 제목 자리는 ensureManuscript에서 위로 붙임
    default: return [];
  }
}
// 원고 제목 자리 (2026-12-19): 제목은 글자 높이만큼만 차지하고 본문이 바로 아래 붙음. fit = 글자 높이에 맞춰 늘고 줄어듦
const TITLE_TOP = 14, TITLE_GAP = 4;
const titleIn = (els) => (els || []).find((e) => e.role === 'title' && e.type === 'text');
const bodyIn = (els) => (els || []).find((e) => e.flow && e.type === 'text');
function titleHeight(t, d) {
  const one = round((t.size || 18) * 1.2 * (t.spacing || 1) + 7.2);
  if (!d || isEmptyHtml(t.html)) return one;
  const host = document.createElement('div');
  host.style.cssText = `position:fixed;left:-99999px;top:0;width:${d.w}px;visibility:hidden`;
  const n = renderElement(d, t, {});
  host.appendChild(n); document.body.appendChild(host);
  const inner = n.querySelector('.txt-inner'), h = Math.max(inner.offsetHeight, inner.scrollHeight);
  host.remove();
  return Math.max(one, round(h + 7.2));
}
function setTitleHeight(els, h) {   // 제목 높이를 바꾸고 본문 시작을 그 아래로
  const t = titleIn(els), b = bodyIn(els);
  if (!t || !b) return;
  t.h = h;
  const y = round(t.y + h + TITLE_GAP);
  b.h = Math.max(40, round(b.h - (y - b.y))); b.y = y;
}
function placeTitle(els, y, d) {
  const t = titleIn(els);
  if (!t || !bodyIn(els)) return false;
  t.y = round(y); t.fit = true;
  setTitleHeight(els, titleHeight(t, d));
  return true;
}
function defaultTemplates() {
  return { w: 960, h: 540, slides: BUILTIN.map(([id, name]) => ({ id, name, bg: null, elements: layoutEls(id, 960, 540) })) };
}
let templates = defaultTemplates();
// 사용자가 고친 템플릿(layouts.json)에 원고가 없으면 끝에 넣어 줌
function ensureManuscript() {
  if (!templates?.slides) return;
  if (!templates.slides.some((t) => t.id === 'manuscript')) templates.slides.push({ id: 'manuscript', name: '원고 (글쓰기)', bg: null, elements: layoutEls('manuscript', templates.w || 960, templates.h || 540) });
  // 예전 기본 자리 그대로면(사용자가 안 옮겼으면) 제목을 위로 붙임
  const els = templates.slides.find((t) => t.id === 'manuscript').elements, t = titleIn(els), H = templates.h || 540;
  if (t && !t.fit && Math.abs(t.y - H * 0.05) < 1 && Math.abs(t.h - H * 0.1) < 1) placeTitle(els, TITLE_TOP);
}
// 다른 크기 슬라이드에 맞게 같은 비율로 줄이고 가운데로
function fitEls(els, fw, fh, tw, th) {
  if (fw === tw && fh === th) return els;
  const f = Math.min(tw / fw, th / fh), ox = (tw - fw * f) / 2, oy = (th - fh * f) / 2;
  for (const el of els) {
    el.x = round(el.x * f + ox); el.y = round(el.y * f + oy); el.w = round(el.w * f); el.h = round(el.h * f);
    if (el.size) el.size = round(el.size * f);
    if (el.strokeW) el.strokeW = round(el.strokeW * f);
  }
  return els;
}
const tplById = (id) => templates.slides.find((t) => t.id === id);
// 템플릿의 개체 → 새 슬라이드용 (개체 틀이 아닌 꾸밈 개체는 tpl 표시 → 레이아웃을 바꿀 때 함께 바뀜)
function tplElements(t, d) {
  const els = clone(t.elements).map((e) => { const n = { ...e, id: uid() }; if (!n.ph) n.tpl = true; return n; });
  return fitEls(els, templates.w, templates.h, d.w, d.h);
}
function makeSlide(d, id) {
  const t = tplById(id) || templates.slides[0];
  return { id: uid(), layout: t.id, bg: t.bg || null, notes: '', hidden: false, transition: clone(t.transition || { type: 'none', dur: 0.7 }), elements: tplElements(t, d) };
}
function newDocObj(themeId = 'basic', w = 960, h = 540) {
  const d = { v: 1, w, h, theme: themeId, slides: [] };
  ensureManuscript();
  d.slides.push(makeSlide(d, 'manuscript'));   // 새 문서 첫 장도 원고 (2026-12-18)
  return d;
}

// ---------- 상태 ----------
let doc = newDocObj();
let changeNo = 0, savingNow = false, saveError = '';   // saveError: 파일 저장이 막혔을 때 이유 (다시 시도 중)
let cur = 0, sel = [], editing = null, editStart = null, filePath = null, dirty = false;
let undoStack = [], redoStack = [];
let zoomMode = 'fit', zoom = 1;
let insertMode = null, view = 'normal', focusArea = 'stage';
let showGrid = false, guidesOn = true, savedRange = null, show = null;
let focusMode = false;
let tplMode = null, showNotes = true, toolbarHidden = false, openMenuName = null;

const S = () => doc.slides[cur];
const findEl = (id) => S().elements.find((e) => e.id === id);
// 원고의 제목: 글상자로 잡히지 않고(테두리·손잡이·옮기기·지우기 없음) 눌러서 글만 씀 (2026-12-19)
const isPageTitle = (el) => !tplMode && el?.role === 'title' && el.type === 'text' && !!flowEl(S());
const pickable = (els) => els.filter((e) => !isPageTitle(e));
const dropTitleSel = () => { if (!editing) sel = sel.filter((id) => !isPageTitle(findEl(id))); };
const selEls = () => sel.map(findEl).filter(Boolean);
const nodeOf = (id) => $('elLayer').querySelector(`.el[data-id="${id}"]`);
const canEdit = (el) => !!el && !el.field && (el.type === 'text' || el.type === 'table' || (el.type === 'shape' && !isLine(el)));
const textTargets = () => selEls().filter((el) => canEdit(el) || el.field);

// ---------- 실행 취소 ----------
// 실행 취소 기록엔 그림(data: 긴 글자)을 통째로 넣지 않고 번호만 넣음 → 그림이 많은 파일도 기록이 가볍고 빠름 (2026-12-15 최적화)
// 그림 글자는 imgPool에 한 번만 보관 (같은 그림은 같은 번호)
const imgPool = new Map(), imgByKey = [];
const packImg = (_k, v) => {
  if (typeof v === 'string' && v.length > 2000 && v.startsWith('data:')) {
    let id = imgPool.get(v);
    if (id === undefined) { id = imgByKey.length; imgByKey.push(v); imgPool.set(v, id); }
    return '\u0001img:' + id;
  }
  return v;
};
const unpackImg = (_k, v) => (typeof v === 'string' && v.startsWith('\u0001img:') ? imgByKey[+v.slice(5)] : v);
const snapshot = () => JSON.stringify({ doc, cur }, packImg);
// 실행 취소 기록: 최대 80번, 그림이 많은 큰 파일이면 합계 약 150MB(글자 수)까지만 → 메모리가 넘치지 않게
const UNDO_MAX = 80, UNDO_BYTES = 150e6;
let undoBytes = 0;
function pushUndo() {
  const s = snapshot();
  undoStack.push(s); undoBytes += s.length; redoStack = [];
  while (undoStack.length > 1 && (undoStack.length > UNDO_MAX || undoBytes > UNDO_BYTES)) undoBytes -= undoStack.shift().length;
}
function restore(str) {
  const o = JSON.parse(str, unpackImg);
  doc = o.doc; cur = clamp(o.cur, 0, doc.slides.length - 1);
  editing = null; sel = sel.filter((id) => findEl(id));
  markDirty(); renderAll();
}
function undo() { if (editing) finishEdit(true); if (!undoStack.length) return; redoStack.push(snapshot()); const s = undoStack.pop(); undoBytes -= s.length; restore(s); }
function redo() { if (!redoStack.length) return; const n = snapshot(); undoStack.push(n); undoBytes += n.length; restore(redoStack.pop()); }
function change(fn) { if (editing) syncEdit(); pushUndo(); fn(); markDirty(); renderAll(); }
function markDirty() { dirty = true; changeNo++; updateTitle(); scheduleAutosave(); }

// ---------- 그리기 ----------
function renderAll() { renderStage(); renderThumbs(); renderAltBar(); renderSplit(); renderTrash(); updateRibbon(); updateStatus(); }

function renderStage() {
  const s = S();
  const sl = $('slide');
  sl.style.width = doc.w + 'px'; sl.style.height = doc.h + 'px';
  sl.style.background = slideBg(doc, s);
  applyZoom();
  const layer = $('elLayer');
  const en = editing && nodeOf(editing);
  if (en) applyElStyles(doc, findEl(editing), en);
  else {
    layer.replaceChildren(...s.elements.map((el) => {
      const n = renderElement(doc, el, { editor: true, index: cur });
      if (el.ph && isEmptyHtml(el.html) && !el.flow && !isPageTitle(el)) n.classList.add('ph-box');
      if (el.flow) n.classList.add('flow');
      if (isPageTitle(el)) n.classList.add('page-title');
      return n;
    }));
  }
  updateFlowEditor();
  $('gridLayer').classList.toggle('hidden', !showGrid);
  if (document.activeElement !== $('notes')) $('notes').value = s.notes || '';
  drawSelection();
}

// 원고 편집 화면: 쪽을 한글처럼 세로로 한 장씩 이어 붙임 (쪽 사이는 회색 틈). 글이 넘치면 그 줄부터 다음 쪽 위로
let stageH = 0, flowRaf = 0;
function updateFlowEditor() {
  const sl = $('slide');
  let pl = $('pageLayer');
  if (!pl) { pl = document.createElement('div'); pl.id = 'pageLayer'; pl.className = 'page-layer'; $('elLayer').before(pl); }
  pl.replaceChildren();
  let H = doc.h;
  const fe = !tplMode && flowEl(S());
  const n = fe && nodeOf(fe.id);
  if (n) {
    const stride = doc.h + PAGE_GAP;
    let pages = layoutFlow(doc, fe, n, zoom);
    for (const e of S().elements) if (!e.flow) pages = Math.max(pages, Math.floor((e.y + Math.min(e.h, 20)) / stride) + 1);
    H = pages * stride - PAGE_GAP;
    const bg = slideBg(doc, S());
    for (let k = 0; k < pages; k++) {
      const d = document.createElement('div');
      d.className = 'page-sheet'; d.style.top = k * stride + 'px'; d.style.height = doc.h + 'px'; d.style.background = bg;
      if (pages > 1) d.innerHTML = `<span class="page-no">${k + 1} / ${pages}</span>`;
      pl.appendChild(d);
    }
    sl.classList.add('paged'); sl.style.background = 'transparent';
    sl.dataset.pages = pages;
  } else { sl.classList.remove('paged'); delete sl.dataset.pages; }
  sl.style.height = H + 'px';
  if (H !== stageH) { stageH = H; applyZoom(); }
  $('stageWrap').classList.toggle('tall', H > doc.h);
}
// ---------- 원고 안 표 옮기기 (2026-12-18 사용자: 표를 넣으면 옮길 수 있게) ----------
// 표에 마우스를 올리면 왼쪽 위에 '⠿ 옮기기' 손잡이 → 끌어서 문단 사이에 놓음. ✕ = 표 지우기
const flowBlocks = (inner) => [...inner.children].filter((c) => !c.classList.contains('pg-gap'));
function moveFlowTable(from, to) {   // 원고 맨 위 덩어리 번호: from을 to 앞으로 (to = 개수면 맨 끝)
  const fe = flowEl(S());
  if (!fe || to === from || to === from + 1) return;
  if (editing) finishEdit(true);
  change(() => {
    const d = document.createElement('div'); d.innerHTML = fe.html;
    const kids = [...d.children], t = kids[from];
    if (!t) return;
    if (to >= kids.length) d.appendChild(t); else d.insertBefore(t, kids[to]);
    fe.html = d.innerHTML;
  });
  toast('표를 옮겼어요');
}
function deleteFlowBlock(i) {
  const fe = flowEl(S());
  if (!fe) return;
  if (editing) finishEdit(true);
  change(() => { const d = document.createElement('div'); d.innerHTML = fe.html; d.children[i]?.remove(); fe.html = d.innerHTML || '<div><br></div>'; });
}
// ---------- 원고 제목 위치 (2026-12-19): 제목에 마우스를 올리면 왼쪽에 손잡이 → 위아래로 끌기, ⤒ = 맨 위로. 모든 원고에 같이 적용 ----------
function setTitleTop(y) {
  if (tplMode) return;
  if (editing) finishEdit(true);
  y = clamp(round(y), 0, round(doc.h * 0.6));
  let n = 0;
  change(() => {
    for (const s of doc.slides) for (const els of [s.elements, ...(s.alts || []).map((a) => a.elements)]) if (placeTitle(els, y, doc)) n++;
  });
  const t = tplById('manuscript');   // 새로 만드는 슬라이드도 같은 자리에
  if (t) { placeTitle(t.elements, y * ((templates.h || 540) / doc.h)); saveTemplates(); }
  toast(n > 1 ? '모든 원고의 제목 위치를 바꿨어요 (Ctrl+Z로 되돌리기)' : '제목 위치를 바꿨어요 (Ctrl+Z로 되돌리기)');
}
// 평소엔 안 보이고, 제목 우클릭 → '제목 위치 조절하기'를 눌렀을 때만 나옴. 다른 곳을 누르거나 글쇠를 치면 사라짐
let showTitleGrip = () => {};
function setupTitleGrip() {
  const wrap = $('stageWrap'), grip = document.createElement('div');
  grip.id = 'titleGrip'; grip.className = 'tbl-grip title-grip hidden';
  grip.innerHTML = '<button class="tg-move" title="위아래로 끌어서 제목 위치 바꾸기 (모든 슬라이드)">↕</button><button class="tg-top" title="제목을 맨 위로 붙이기 (모든 슬라이드)">⤒</button>';
  wrap.append(grip);
  const node = () => $('elLayer').querySelector('.page-title');
  const hide = () => grip.classList.add('hidden');
  const place = () => {
    const n = node();
    if (!n) return hide();
    const wr = wrap.getBoundingClientRect(), r = n.getBoundingClientRect();
    grip.style.left = r.left - wr.left + wrap.scrollLeft - 30 + 'px';
    grip.style.top = r.top - wr.top + wrap.scrollTop + 'px';
    grip.classList.remove('hidden');
  };
  showTitleGrip = place;
  addEventListener('mousedown', (e) => { if (!e.target.closest?.('#titleGrip')) hide(); }, true);
  addEventListener('keydown', hide, true);
  addEventListener('resize', hide);
  wrap.addEventListener('wheel', (e) => { if (e.ctrlKey) hide(); }, { passive: true });
  grip.addEventListener('mousedown', (e) => {
    e.preventDefault(); e.stopPropagation();
    if (e.button !== 0 || !node()) return;
    if (e.target.closest('.tg-top')) { hide(); setTitleTop(TITLE_TOP); return; }
    if (editing) finishEdit();
    const s = S(), before = clone(s.elements), y0 = titleIn(s.elements).y, my = e.clientY;
    let y = y0, moved = false;
    const move = (ev) => {
      y = clamp(y0 + (ev.clientY - my) / zoom, 0, doc.h * 0.6);
      if (Math.abs(ev.clientY - my) > 2) moved = true;
      if (!moved) return;
      placeTitle(s.elements, y, doc); renderStage(); place();
    };
    const up = () => {
      removeEventListener('mousemove', move); removeEventListener('mouseup', up);
      s.elements = before;   // 되돌리기 한 번에 원래대로 가도록, 끌기 전으로 돌려놓고 한꺼번에 바꿈
      if (moved) setTitleTop(y); else renderStage();
      place();
    };
    addEventListener('mousemove', move); addEventListener('mouseup', up);
  });
}
function setupTableGrip() {
  const wrap = $('stageWrap');
  const grip = document.createElement('div');
  grip.id = 'tblGrip'; grip.className = 'tbl-grip hidden';
  grip.innerHTML = '<button class="tg-move" title="끌어서 표를 다른 문단 사이로 옮기기">⠿</button><button class="tg-del" title="이 표 지우기">✕</button>';
  const drop = document.createElement('div'); drop.className = 'tbl-drop hidden';
  wrap.append(grip, drop);
  let cur = null, hideT = 0, drag = null;
  const blockOf = (t) => { const inner = t.closest('.txt-inner'); let b = t; while (b.parentNode !== inner) b = b.parentNode; return { inner, b }; };
  const place = () => {
    const wr = wrap.getBoundingClientRect(), r = cur.getBoundingClientRect();
    grip.style.left = r.left - wr.left + wrap.scrollLeft - 30 + 'px';   // 표 왼쪽 여백에 (글을 가리지 않게)
    grip.style.top = r.top - wr.top + wrap.scrollTop + 'px';
    grip.classList.remove('hidden');
  };
  wrap.addEventListener('mousemove', (e) => {
    if (drag) return;
    const t = !tplMode && e.target.closest?.('.el.flow table');
    if (t) { clearTimeout(hideT); cur = t; place(); }
    else if (!e.target.closest?.('#tblGrip') && cur) hideSoon();
  });
  // 마우스가 표(또는 손잡이) 위에 있을 때만 보임 — 벗어나면 곧 숨김 (표→손잡이로 옮겨 갈 짧은 틈만 기다림)
  const hideSoon = () => { clearTimeout(hideT); hideT = setTimeout(() => { if (!drag) { grip.classList.add('hidden'); cur = null; } }, 150); };
  wrap.addEventListener('mouseleave', () => { if (cur) hideSoon(); });
  grip.addEventListener('mouseenter', () => clearTimeout(hideT));
  grip.addEventListener('mouseleave', (e) => { if (!e.relatedTarget?.closest?.('.el.flow table')) hideSoon(); });
  wrap.addEventListener('scroll', () => { if (cur && !drag) { if (cur.isConnected) place(); else { grip.classList.add('hidden'); cur = null; } } });
  grip.addEventListener('mousedown', (e) => {
    e.preventDefault(); e.stopPropagation();
    if (!cur) return;
    const { inner, b } = blockOf(cur);
    const from = flowBlocks(inner).indexOf(b);
    if (e.target.closest('.tg-del')) { grip.classList.add('hidden'); cur = null; deleteFlowBlock(from); return; }
    drag = { inner, from, to: from };
    cur.classList.add('tbl-dragging');
    const move = (ev) => {
      const bl = flowBlocks(inner);
      let to = bl.length;
      for (let i = 0; i < bl.length; i++) { const r = bl[i].getBoundingClientRect(); if (ev.clientY < r.top + r.height / 2) { to = i; break; } }
      drag.to = to;
      const wr = wrap.getBoundingClientRect(), ir = inner.getBoundingClientRect();
      const y = to < bl.length ? bl[to].getBoundingClientRect().top : bl[bl.length - 1].getBoundingClientRect().bottom;
      Object.assign(drop.style, { left: ir.left - wr.left + wrap.scrollLeft + 'px', width: ir.width + 'px', top: y - wr.top + wrap.scrollTop - 2 + 'px' });
      drop.classList.toggle('hidden', to === drag.from || to === drag.from + 1);
      const er = wrap.getBoundingClientRect();   // 끌다가 위·아래 끝이면 저절로 넘김
      if (ev.clientY > er.bottom - 30) wrap.scrollTop += 18; else if (ev.clientY < er.top + 30) wrap.scrollTop -= 18;
    };
    const up = () => {
      removeEventListener('mousemove', move); removeEventListener('mouseup', up);
      drop.classList.add('hidden'); grip.classList.add('hidden'); cur?.classList.remove('tbl-dragging'); cur = null;
      const { from: f, to } = drag; drag = null;
      moveFlowTable(f, to);
    };
    addEventListener('mousemove', move); addEventListener('mouseup', up);
  });
}
// 커서가 줄 안 쪽 넘김 칸 바로 앞에 있으면 칸 뒤로 (안 그러면 커서가 쪽 사이 틈만큼 길게 깜박임)
document.addEventListener('selectionchange', () => {
  if (!editing) return;
  const sl = getSelection();
  if (!sl.rangeCount || !sl.isCollapsed) return;
  const { startContainer: c, startOffset: o } = sl.getRangeAt(0);
  const next = c.nodeType === 3 ? (o >= c.length ? c.nextSibling : null) : c.childNodes[o];
  if (!next?.classList?.contains('pg-gap')) return;
  const r = document.createRange();
  if (next.nextSibling?.nodeType === 3) r.setStart(next.nextSibling, 0); else r.setStartAfter(next);
  r.collapse(true); sl.removeAllRanges(); sl.addRange(r);
});
// 끌어 고르기·세 번 클릭이 위·아래 빈 줄(문단 끝 줄바꿈)까지 잡히지 않게, 고른 범위를 글자가 있는 줄로 맞춤 (2026-12-19)
const BLK = /^(DIV|P|LI|H[1-6]|BLOCKQUOTE|TD|TH|TABLE|UL|OL)$/;
const blockOfNode = (n, inner) => { let b = n.nodeType === 1 ? n : n.parentElement; while (b && b !== inner && !BLK.test(b.tagName)) b = b.parentElement; return b; };
function trimSelectionToText() {
  if (!editing) return;
  const sl = getSelection();
  if (!sl.rangeCount || sl.isCollapsed) return;
  const inner = nodeOf(editing)?.querySelector('.txt-inner');
  const rg = sl.getRangeAt(0);
  if (!inner || !inner.contains(rg.commonAncestorContainer)) return;
  // 범위 안의 '보이는 것'(글자 있는 글 조각, 그림·구분선) 목록
  const vis = [];
  const tw = document.createTreeWalker(inner, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) {
    if (n.nodeType === 1) { if (/^(IMG|HR)$/.test(n.tagName) && rg.intersectsNode(n)) vis.push(n); continue; }
    if (!rg.intersectsNode(n)) continue;
    const from = n === rg.startContainer ? rg.startOffset : 0, to = n === rg.endContainer ? rg.endOffset : n.length;
    if (/[^\s\u200b]/.test(n.nodeValue.slice(from, to))) vis.push(n);
  }
  if (!vis.length) return;
  const first = vis[0], last = vis[vis.length - 1];
  const r = rg.cloneRange();
  let changed = false;
  const sBlk = blockOfNode(rg.startContainer.nodeType === 3 ? rg.startContainer : (rg.startContainer.childNodes[rg.startOffset] || rg.startContainer), inner);
  if (rg.startContainer.nodeType !== 3 || blockOfNode(first, inner) !== sBlk) {   // 칸(요소) 끝에 걸쳤거나 다른 줄에서 시작
    if (first.nodeType === 3) { const from = first === rg.startContainer ? rg.startOffset : 0; r.setStart(first, from + first.nodeValue.slice(from).search(/[^\s\u200b]/)); }
    else r.setStartBefore(first);
    changed = true;
  }
  const eNode = rg.endContainer.nodeType === 3 ? rg.endContainer : (rg.endContainer.childNodes[rg.endOffset - 1] || rg.endContainer);
  if (rg.endContainer.nodeType !== 3 || blockOfNode(last, inner) !== blockOfNode(eNode, inner)) {
    if (last.nodeType === 3) { const to = last === rg.endContainer ? rg.endOffset : last.length; const t = last.nodeValue.slice(0, to); r.setEnd(last, t.replace(/[\s\u200b]+$/, '').length); }
    else r.setEndAfter(last);
    changed = true;
  }
  if (!changed || r.collapsed) return;
  const back = sl.anchorNode === rg.endContainer && sl.anchorOffset === rg.endOffset && !(rg.startContainer === rg.endContainer && rg.startOffset === rg.endOffset);
  if (back) sl.setBaseAndExtent(r.endContainer, r.endOffset, r.startContainer, r.startOffset);
  else sl.setBaseAndExtent(r.startContainer, r.startOffset, r.endContainer, r.endOffset);
}
document.addEventListener('mouseup', (e) => { if (e.button === 0 && editing) setTimeout(trimSelectionToText, 0); });
const scheduleFlow = () => { cancelAnimationFrame(flowRaf); flowRaf = requestAnimationFrame(updateFlowEditor); };
function fitZoom() {
  const w = $('stageWrap');
  if (!w.clientWidth) return zoom;
  return Math.max(0.1, Math.min((w.clientWidth - 60) / doc.w, (w.clientHeight - 60) / doc.h));
}
function applyZoom() {
  if (zoomMode === 'fit') zoom = fitZoom();
  $('stage').style.width = doc.w * zoom + 'px';
  $('stage').style.height = (stageH || doc.h) * zoom + 'px';
  $('slide').style.transform = `scale(${zoom})`;
  // 슬라이드를 편집 칸 가운데가 아니라 창(모니터) 가운데에 오게 살짝 옮김 — 자리가 남을 때만
  const wrap = $('stageWrap'), st = $('stage');
  st.style.left = '0px';
  const wr = wrap.getBoundingClientRect();
  const free = wrap.clientWidth - doc.w * zoom - 60;
  const want = innerWidth / 2 - (wr.left + wrap.clientWidth / 2);
  st.style.left = (view === 'normal' && !splitOn && free > 0 ? clamp(want, -free / 2, free / 2) : 0) + 'px';
  $('ovLayer').style.setProperty('--z', zoom);
  $('zoomRange').value = Math.round(zoom * 100);
  $('zoomPct').textContent = Math.round(zoom * 100) + '%';
}
function setZoom(z) { zoomMode = 'manual'; zoom = clamp(z, 0.1, 4); applyZoom(); drawSelection(); }

function drawSelection(guides = []) {
  const ov = $('ovLayer');
  ov.querySelectorAll('.selbox,.guide').forEach((n) => n.remove());
  const els = selEls();
  const multi = els.length > 1;
  for (const el of els) {
    if (isPageTitle(el) || (el.flow && !tplMode && !multi)) continue;   // 원고는 글상자 테두리·손잡이 없이
    const b = document.createElement('div');
    b.className = 'selbox' + (multi ? ' multi' : '') + (editing === el.id ? ' editing' : '');
    const line = isLine(el);
    Object.assign(b.style, { left: el.x + 'px', top: el.y + 'px', width: el.w + 'px', height: (line ? 0 : el.h) + 'px', transform: el.rot ? `rotate(${el.rot}deg)` : '' });
    if (line) b.style.borderStyle = 'none';
    if (!multi) {
      const hs = line ? [['w', 0, 50], ['e', 100, 50]] : [['nw', 0, 0], ['n', 50, 0], ['ne', 100, 0], ['e', 100, 50], ['se', 100, 100], ['s', 50, 100], ['sw', 0, 100], ['w', 0, 50]];
      for (const [h, x, y] of hs) {
        const d = document.createElement('div');
        d.className = 'handle'; d.dataset.h = h;
        d.style.left = x + '%'; d.style.top = y + '%';
        b.appendChild(d);
      }
      if (!line) {
        const r = document.createElement('div');
        r.className = 'handle rot'; r.dataset.h = 'rot';
        r.style.left = '50%'; r.style.top = 'calc(-22px / var(--z))';
        b.appendChild(r);
      }
    }
    ov.appendChild(b);
  }
  for (const g of guides) {
    const d = document.createElement('div');
    d.className = 'guide';
    if (g.x != null) Object.assign(d.style, { left: g.x + 'px', top: '0', width: 'calc(1px / var(--z))', height: doc.h + 'px' });
    else Object.assign(d.style, { top: g.y + 'px', left: '0', height: 'calc(1px / var(--z))', width: doc.w + 'px' });
    ov.appendChild(d);
  }
}

// 미리 보기
let thumbTimer = null;
// ---------- 슬라이드 목록: 폭에 딱 맞게 + 크기 조절 (2026-12-18 사용자: 잘려서 보기 흉함, 확대·축소) ----------
// 기본 보기: 목록 폭(thumbsW, 끌기·Ctrl+휠)에 맞춰 미리 보기 크기를 계산 → 가로 스크롤·잘림 없음
// 여러 슬라이드 보기: 원하는 크기(sorterW)로 몇 줄 들어가는지 정하고 줄을 꽉 채우게 나눔
let thumbsW = clamp(+localStorage.getItem('thumbsW') || 220, 150, 520);
let sorterW = clamp(+localStorage.getItem('sorterW') || 250, 100, 900);
let lastTW = 0;
function thumbWidth() {
  const cw = $('thumbs').clientWidth;   // 세로 스크롤 막대는 빼고 잰 폭
  if (view === 'sorter') {
    const W = (cw || 900) - 48, gap = 18, item = sorterW + 4;   // 칸 하나 = 미리 보기 + 테두리 4
    const cols = Math.max(1, Math.floor((W + gap) / (item + gap)));
    return Math.max(80, Math.floor((W - gap * (cols - 1)) / cols) - 4 - 1);
  }
  return Math.max(60, (cw || thumbsW) - 52);   // 여백 14 + 번호 24 + 테두리 4 + 카드 겹침 자리 10
}
function applyThumbsW() { $('workspace').style.setProperty('--thumbsW', thumbsW + 'px'); }
function zoomThumbs(dir) {
  if (view === 'sorter') { sorterW = clamp(Math.round(sorterW * (dir > 0 ? 1.15 : 1 / 1.15)), 100, 900); localStorage.setItem('sorterW', sorterW); }
  else { thumbsW = clamp(thumbsW + dir * 30, 150, 520); localStorage.setItem('thumbsW', thumbsW); applyThumbsW(); }
  renderThumbs();
  requestAnimationFrame(() => { if (view === 'normal') { applyZoom(); drawSelection(); } });
}
// 목록을 "제목만"으로 보기 (2026-12-18 사용자: 왼쪽 목록에서 카드·슬라이드 제목을 전부 한눈에). 기본 보기에서만, 여러 슬라이드 보기는 그림 그대로
// 'both' = 그림 아래에 제목도 (2026-12-18 사용자: 제목과 미리 보기를 같이, 제목은 맨 처음 글, 한 문장 정도로 짧게)
const LIST_MODES = ['pic', 'both', 'title'];
let listMode = LIST_MODES.includes(localStorage.getItem('listMode')) ? localStorage.getItem('listMode') : 'pic';
const bothList = () => listMode === 'both' && view === 'normal' && !tplMode;
// 목록에 보일 제목: 첫 문장까지만, 그래도 길면 32자에서 자르고 …
const TITLE_MAX = 32;
function shortTitle(tx) {
  if (!tx) return '';
  if (tx.length <= TITLE_MAX) return tx;   // 짧으면 그대로 (물음표가 있어도)
  const m = tx.match(/^.+?[.?!。？！…](?=\s|$)/);
  let t = (m ? m[0] : tx).trim();
  if (t.length > TITLE_MAX) t = t.slice(0, TITLE_MAX).trim() + '…';
  else if (m && m[0].length < tx.length) t += ' …';
  return t;
}
const syncListBtns = () => { for (const m of LIST_MODES) $({ pic: 'listPic', both: 'listBoth', title: 'listTitle' }[m]).classList.toggle('on', listMode === m); };
const titleList = () => listMode === 'title' && view === 'normal' && !tplMode;
function setListMode(m) {
  listMode = m; localStorage.setItem('listMode', m);
  syncListBtns();
  renderThumbs();
}
function makeTitleRow(s, i) {
  const t = document.createElement('div');
  t.className = 'thumb trow' + (i === cur ? ' cur' : '') + (s.hidden ? ' hidden-slide' : '') + (splitOn && splitT?.id === s.id ? ' split-other' : '');
  t.dataset.i = i; t.draggable = true;
  const full = slideTitleText(s), tx = shortTitle(full);
  t.innerHTML = `<span class="tnum">${i + 1}</span><span class="ttl${tx ? '' : ' none'}">${esc(tx || '(제목 없음)')}</span>${s.alts?.length > 1 ? `<span class="tr-alt">${esc(s.alts[altCurOf(s)].name)}</span>` : ''}${s.hidden ? '<span class="tr-alt">숨김</span>' : ''}${!tplMode && flowEl(s) && flowPageCount(doc, s) > 1 ? `<span class="tr-pages" title="원고 쪽 수">${flowPageCount(doc, s)}쪽</span>` : ''}`;
  t.title = full || '(제목 없음)';
  return t;
}
function makeThumb(s, i) {
  if (titleList()) return makeTitleRow(s, i);
  const t = document.createElement('div');
  t.className = 'thumb' + (i === cur ? ' cur' : '') + (s.hidden ? ' hidden-slide' : '') + (splitOn && !tplMode && splitT?.id === s.id ? ' split-other' : '');
  t.dataset.i = i; t.draggable = true;
  t.innerHTML = tplMode ? `<div class="tnum tname">${esc(s.name || '템플릿')}</div>` : `<div class="tnum">${i + 1}${s.hidden ? '<span class="hid">숨김</span>' : ''}</div>`;
  const f = document.createElement('div');
  f.className = 'frame';
  const tw = thumbWidth(), sc = tw / doc.w;
  f.style.width = tw + 'px'; f.style.height = doc.h * sc + 'px';
  const r = renderSlide(doc, s, { index: i, showPlaceholders: !!tplMode });
  r.style.transform = `scale(${sc})`;
  f.appendChild(r);
  if (!tplMode && flowEl(s)) {   // 원고 쪽 수
    const np = flowPageCount(doc, s);
    if (np > 1) { const b = document.createElement('span'); b.className = 'page-badge'; b.textContent = `📝 ${np}쪽`; b.title = `원고가 ${np}쪽으로 이어져요`; f.appendChild(b); }
  }
  if (!tplMode && s.alts?.length > 1) {   // 안이 여러 개면 지금 보는 안 이름을 모서리에
    const b = document.createElement('span'); b.className = 'alt-badge';
    b.textContent = `${s.alts[altCurOf(s)].name} · ${s.alts.length}개`; b.title = `안 ${s.alts.length}개 중 지금 보는 안`;
    f.appendChild(b);
  }
  t.appendChild(f);
  if (bothList()) {
    const full = slideTitleText(s), tx = shortTitle(full);
    const c = document.createElement('div');
    c.className = 'ttl-cap' + (tx ? '' : ' none');
    c.textContent = tx || '(제목 없음)'; c.title = full || '';
    c.style.width = tw + 'px';
    t.appendChild(c);
  }
  return t;
}
// ---------- 카드 묶음 (2026-12-18 사용자: 색인카드처럼 여러 장을 한 카드에 묶기) ----------
// 슬라이드에 s.card = 카드 id. 이어진 슬라이드가 같은 id면 한 카드(2장 이상일 때만). 접으면 한 장처럼 겹쳐 보이고, 펼치면 묶음 안에 다 보임.
// 슬라이드 쇼·내보내기·순서는 그대로 (보여 주는 방식만). 펼침 상태는 이 컴퓨터에서만 기억(openCards).
const openCards = new Set(JSON.parse(localStorage.getItem('openCards') || '[]'));
const saveOpenCards = () => localStorage.setItem('openCards', JSON.stringify([...openCards].slice(-300)));
function cardRuns() {   // [{card, start, end}] — card가 없거나 1장이면 card:null
  const out = [];
  for (let i = 0; i < doc.slides.length; ) {
    const c = doc.slides[i].card;
    let j = i + 1;
    while (c && j < doc.slides.length && doc.slides[j].card === c) j++;
    out.push({ card: j - i > 1 ? c : null, start: i, end: j - 1 });
    i = j;
  }
  return out;
}
const runOf = (i) => cardRuns().find((r) => i >= r.start && i <= r.end);
// 카드 제목 (2026-12-18 사용자: 카드마다 제목이 보이게): 직접 지은 이름(doc.cards[id].name)이 있으면 그것, 없으면 첫 장의 제목 글
function slideTitleText(sl) {
  const t = (sl.elements || []).find((e) => e.role === 'title' && !isEmptyHtml(e.html)) || (sl.elements || []).find((e) => e.html && !isEmptyHtml(e.html));
  return t ? t.html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim() : '';
}
const cardName = (id) => doc.cards?.[id]?.name || '';
const cardTitle = (r) => cardName(r.card) || shortTitle(slideTitleText(doc.slides[r.start])) || '제목 없는 카드';
async function renameCard(id) {
  const r = cardRuns().find((x) => x.card === id);
  if (!r) return;
  const v = await askText('카드 제목 (비우면 첫 장 제목을 씀)', cardName(id) || slideTitleText(doc.slides[r.start]));
  if (v == null) return;
  const name = v.trim();
  change(() => {
    doc.cards = doc.cards || {};
    if (name && name !== slideTitleText(doc.slides[r.start])) doc.cards[id] = { ...(doc.cards[id] || {}), name };
    else delete doc.cards[id];
  });
}
function thumbEl(i) { return $('thumbs').querySelector(`.thumb[data-i="${i}"]`); }
function renderThumbs() {
  clearTimeout(thumbTimer);
  const box = $('thumbs');
  lastTW = thumbWidth();
  box.classList.toggle('titles', titleList());
  const out = [];
  for (const r of cardRuns()) {
    if (!r.card || tplMode) { for (let i = r.start; i <= r.end; i++) out.push(makeThumb(doc.slides[i], i)); continue; }
    const n = r.end - r.start + 1, open = openCards.has(r.card), inside = cur >= r.start && cur <= r.end;
    const st = document.createElement('div');
    st.className = 'card-stack' + (open ? ' open' : '') + (inside ? ' has-cur' : '');
    st.dataset.card = r.card;
    const head = document.createElement('div');
    head.className = 'card-head';
    const title = cardTitle(r);
    head.innerHTML = `<span class="ch-ic">🗂</span><span class="ch-txt"><b class="ch-name${cardName(r.card) ? '' : ' auto'}">${esc(title)}</b><small>${n}장 · ${r.start + 1}–${r.end + 1}</small></span><button class="ch-edit" title="카드 제목 바꾸기">✎</button><span class="ch-tog">${open ? '▴' : '▾'}</span>`;
    head.title = `${title}\n누르면 ${open ? '접기 (한 장처럼 겹쳐 보기)' : '펼치기 (안에 든 슬라이드 다 보기)'} · ✎ 제목 바꾸기`;
    st.appendChild(head);
    if (open) for (let i = r.start; i <= r.end; i++) st.appendChild(makeThumb(doc.slides[i], i));
    else if (titleList()) { /* 제목만 보기: 접힌 카드는 머리줄(카드 제목)만 */ }
    else {
      const top = inside ? cur : r.start;
      const t = makeThumb(doc.slides[top], top);
      t.classList.add('stack-top');
      t.querySelector('.tnum').innerHTML = `${r.start + 1}<span class="hid">~${r.end + 1}</span>`;
      const b = document.createElement('span'); b.className = 'card-badge';
      b.textContent = inside ? `${cur - r.start + 1}/${n}` : `${n}장`;
      t.querySelector('.frame').appendChild(b);
      st.appendChild(t);
    }
    out.push(st);
  }
  box.replaceChildren(...out);
  (thumbEl(cur) || box.querySelector('.card-stack.has-cur'))?.scrollIntoView({ block: 'nearest' });
}
function toggleCard(id, force) {
  const on = force ?? !openCards.has(id);
  on ? openCards.add(id) : openCards.delete(id);
  saveOpenCards(); renderThumbs();
}
// 지금 슬라이드를 다음 슬라이드(또는 그 카드)와 한 카드로
function cardJoinNext() {
  if (tplMode) return;
  const r = runOf(cur), nx = r.end + 1;
  if (nx >= doc.slides.length) { toast('아래에 묶을 슬라이드가 없어요'); return; }
  const nr = runOf(nx);
  change(() => {
    const id = S().card && r.card ? S().card : doc.slides[nx].card && nr.card ? doc.slides[nx].card : uid();
    for (let i = r.start; i <= nr.end; i++) doc.slides[i].card = id;
    openCards.add(id); saveOpenCards();
  });
  toast('한 카드로 묶었어요');
}
// 지금 슬라이드만 카드에서 빼기 (카드 바로 뒤로 옮김 → 카드가 둘로 갈라지지 않게)
function cardTakeOut() {
  const r = runOf(cur);
  if (!r.card) return;
  change(() => {
    const [s] = doc.slides.splice(cur, 1);
    s.card = null;
    doc.slides.splice(r.end, 0, s);
    cur = r.end; sel = [];
  });
}
function cardUngroup() {
  const r = runOf(cur);
  if (!r.card) return;
  change(() => { for (let i = r.start; i <= r.end; i++) doc.slides[i].card = null; });
  toast('카드를 풀었어요 (슬라이드는 그대로)');
}
function scheduleThumb() {
  clearTimeout(thumbTimer);
  thumbTimer = setTimeout(() => {
    const old = thumbEl(cur);
    if (old && !old.closest('.card-stack:not(.open)')) old.replaceWith(makeThumb(S(), cur)); else renderThumbs();
    renderSplit();
  }, 200);
}

function updateStatus() { $('focusInfo').textContent = `${cur + 1} / ${doc.slides.length}`; $('stSlide').textContent = tplMode ? `템플릿 ${cur + 1}/${doc.slides.length}` : `슬라이드 ${cur + 1}/${doc.slides.length}`; }
const docName = () => (filePath ? filePath.split(/[\\/]/).pop().replace(/\.slides$/i, '') : '프레젠테이션' + (tabs[tabNo]?.no || 1));
function updateTitle() {
  renderTabs();
  if (tplMode) {
    $('docName').textContent = '슬라이드 템플릿 편집';
    $('dirtyMark').textContent = '· 자동 저장됨';
    document.title = '슬라이드 템플릿 편집 - 슬라이드 메이커';
    return;
  }
  $('docName').textContent = docName();
  $('dirtyMark').textContent = saveError ? '· ⚠ 저장이 막혔어요 — 다시 시도 중' : !filePath ? '· 자동 보관됨 (파일로 남기려면 Ctrl+S)' : dirty || savingNow ? '· 저장 중…' : '· 저장됨';
  syncPresence();
  $('dirtyMark').classList.toggle('save-error', !!saveError);
  $('dirtyMark').title = saveError ? saveError + '\n작업 내용은 앱 안 자동 보관본에 따로 남아 있어요.' : '';
  document.title = `${docName()} - 슬라이드 메이커`;
}

// ---------- 도구 모음 상태 ----------
function updateRibbon() {
  const els = textTargets();
  const el = els[0];
  let face = el ? fontOf(doc, el) : theme(doc).bodyFont;
  let size = el ? el.size || 18 : '';
  let probe = null, bold = false;
  if (editing && savedRange) { const n = savedRange.startContainer; probe = n.nodeType === 1 ? n : n.parentElement; }
  else if (el) {
    const inner = nodeOf(el.id)?.querySelector('.txt-inner');
    const tn = inner && document.createTreeWalker(inner, NodeFilter.SHOW_TEXT).nextNode();
    probe = tn ? tn.parentElement : null;
  }
  if (probe && probe.isConnected) {
    const cs = getComputedStyle(probe);
    bold = cs.fontWeight === 'bold' || +cs.fontWeight >= 600;
    if (editing) { face = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim(); size = round(parseFloat(cs.fontSize)); }
  }
  const fs = $('fontSel');
  if (![...fs.options].some((o) => o.value === face)) fs.add(new Option(face, face));
  fs.value = face;
  if (document.activeElement !== $('sizeSel')) $('sizeSel').value = size;
  $('weightSel').value = bold ? 'bold' : 'normal';
  if (document.activeElement !== $('spacingInput')) $('spacingInput').value = el ? el.spacing || 1 : '';
  const tog = (cmd, arg, on) => document.querySelectorAll(`[data-cmd="${cmd}"]${arg ? `[data-arg="${arg}"]` : ''}`).forEach((b) => b.classList.toggle('on', !!on));
  for (const a of ['left', 'center', 'right', 'justify']) tog('align', a, el && (el.align || 'left') === a);
  for (const a of ['bullet', 'number']) tog('list', a, el && el.list === a);
  for (const c of ['bold', 'italic', 'underline', 'strikeThrough']) {
    let on = c === 'bold' ? bold && !!el : false;
    if (editing) try { on = document.queryCommandState(c); } catch {}
    tog(c, null, on);
  }
  $('fontColorBtn').querySelector('.bar').style.background = el ? textColor(doc, el) : '#C00000';
  tog('viewNormal', null, view === 'normal');
  tog('viewSorter', null, view === 'sorter');
  tog('toggleSplit', null, splitOn);
  tog('insertText', null, insertMode?.type === 'text');
  tog('insertLine', null, insertMode?.shape === 'line');
  tog('shapesMenu', null, insertMode?.type === 'shape' && insertMode.shape !== 'line');
}

// ---------- 글자 편집 ----------
function startEdit(id, cx, cy, selectAll) {
  const el = findEl(id);
  if (!canEdit(el)) return;
  if (editing && editing !== id) finishEdit();
  if (editing === id) return;
  sel = [id]; editing = id;
  pushUndo(); editStart = JSON.stringify(el);
  const node = nodeOf(id);
  node.classList.add('editing'); node.classList.remove('ph-box');
  let target;
  if (el.type === 'table') {
    node.querySelectorAll('td').forEach((td) => (td.contentEditable = 'true'));
    target = cx != null ? document.elementFromPoint(cx, cy)?.closest('td') : null;
    if (!target || !node.contains(target)) target = node.querySelector('td');
  } else {
    target = node.querySelector('.txt-inner');
    if (isEmptyHtml(target.innerHTML)) target.innerHTML = '<div><br></div>';
    target.classList.remove('is-empty');
    target.contentEditable = 'true';
  }
  target.focus({ preventScroll: true });
  const s = getSelection();
  let r = cx != null && !selectAll ? document.caretRangeFromPoint(cx, cy) : null;
  if (!r || !target.contains(r.startContainer)) {
    r = document.createRange();
    if (selectAll) r.selectNodeContents(target);
    else { r.selectNodeContents(target.lastElementChild || target); r.collapse(false); }
  }
  s.removeAllRanges(); s.addRange(r);
  savedRange = r.cloneRange();
  drawSelection(); updateRibbon();
}

// Ctrl+Enter: 커서 자리에서 문단을 나누고 그 뒤를 다음 쪽 맨 위로 (쪽 나눔 표시 .pb는 저장됨)
function insertPageBreak() {
  const fe = !tplMode && flowEl(S());
  if (!fe) return;
  if (editing !== fe.id) { if (editing) finishEdit(); startEdit(fe.id); caretToEnd(fe.id); }
  const inner = nodeOf(fe.id)?.querySelector('.txt-inner');
  if (!inner) return;
  const sel0 = getSelection();
  if (!sel0.rangeCount || !inner.contains(sel0.anchorNode)) caretToEnd(fe.id);
  // 커서가 줄 끝이면 빈 새 줄, 중간이면 문단을 둘로
  document.execCommand('insertParagraph');
  let line = getSelection().getRangeAt(0).startContainer;
  while (line && line.parentNode !== inner) line = line.parentNode;
  const pb = document.createElement('div');
  pb.className = 'pb'; pb.contentEditable = 'false';
  if (line && line !== inner) line.before(pb);
  else { const d = document.createElement('div'); d.innerHTML = '<br>'; inner.append(pb, d); line = d; }
  const r = document.createRange(); r.setStart(line, 0); r.collapse(true);
  const s = getSelection(); s.removeAllRanges(); s.addRange(r); savedRange = r.cloneRange();
  syncEdit(); markDirty(); scheduleThumb(); updateFlowEditor();
  line.scrollIntoView?.({ block: 'nearest' });
}
function caretToEnd(id) {
  const t = nodeOf(id)?.querySelector('.txt-inner');
  if (!t) return;
  t.focus({ preventScroll: true });
  const r = document.createRange(); r.selectNodeContents(t.lastElementChild || t); r.collapse(false);
  const s = getSelection(); s.removeAllRanges(); s.addRange(r); savedRange = r.cloneRange();
  (t.lastElementChild || t).scrollIntoView({ block: 'nearest' });
}
function syncEdit() {
  if (!editing) return;
  const el = findEl(editing), node = nodeOf(editing);
  if (!el || !node) return;
  if (el.type === 'table') {
    el.cells = [...node.querySelectorAll('tr')].map((tr) => [...tr.children].map((td) => td.innerText.replace(/\n$/, '')));
    const th = node.querySelector('table').offsetHeight;
    if (th > el.h + 0.5) { el.h = round(th); applyElStyles(doc, el, node); }
  } else {
    el.html = stripGaps(node.querySelector('.txt-inner').innerHTML);
    autoGrow(el, node);
  }
}
function autoGrow(el, node) {
  if (node && isPageTitle(el)) {   // 제목이 두 줄이 되면 본문을 그만큼 밀어냄
    const h = Math.max(titleHeight({ ...el, html: '' }), round(Math.max(node.querySelector('.txt-inner').offsetHeight, node.querySelector('.txt-inner').scrollHeight) + 7.2));
    if (el.fit ? Math.abs(h - el.h) > 0.5 : h > el.h + 0.5) {
      setTitleHeight(S().elements, h);
      applyElStyles(doc, el, node);
      const b = flowEl(S()), bn = nodeOf(b.id);
      if (bn) { applyElStyles(doc, b, bn); scheduleFlow(); }
    }
    return;
  }
  if (!node || el.type !== 'text' || (!el.flow && (el.ph || !el.autofit))) return;
  const inner = node.querySelector('.txt-inner');
  let need = round(Math.max(inner.offsetHeight, inner.scrollHeight) + 7.2);
  if (el.flow) need = Math.max(need, round(doc.h - FLOW_MB - el.y));   // 원고는 첫 쪽 바닥까지는 늘 차지 (넘치는 높이는 쪽 넘김 칸 포함)   // scrollHeight: 한꺼번에 많이 붙였을 때 상자에 눌려 작게 재지던 문제
  if (Math.abs(need - el.h) > 0.5) { el.h = need; applyElStyles(doc, el, node); }
}

function normalizeHtml(html) {
  const d = document.createElement('div');
  d.innerHTML = html || '';
  let wrap = null;
  for (const n of [...d.childNodes]) {
    if (n.nodeType === 1 && /^(DIV|P|UL|OL|TABLE|HR|BLOCKQUOTE|H[1-6])$/.test(n.tagName)) { wrap = null; continue; }
    if (!wrap) { wrap = document.createElement('div'); d.insertBefore(wrap, n); }
    wrap.appendChild(n);
    if (n.nodeName === 'BR') wrap = null;
  }
  return d.innerHTML;
}

function finishEdit(noRender) {
  if (!editing) return;
  syncEdit();
  const id = editing, el = findEl(id);
  editing = null; savedRange = null;
  if (el && el.type !== 'table') {
    el.html = normalizeHtml(el.html);
    if (isEmptyHtml(el.html)) el.html = '';
    if (el.type === 'text' && !el.ph && !el.flow && !el.html && !fillOf(doc, el)) {
      S().elements = S().elements.filter((e) => e !== el);
      sel = [];
    }
  }
  const stillSame = el && findEl(id) && JSON.stringify(el) === editStart;
  if (stillSame) undoStack.pop(); else markDirty();
  getSelection().removeAllRanges();
  if (document.activeElement?.isContentEditable) document.activeElement.blur();
  if (!noRender) { renderStage(); scheduleThumb(); updateRibbon(); }
}

function saveRange() {
  const s = getSelection();
  if (!editing || !s.rangeCount) return;
  const r = s.getRangeAt(0);
  if (nodeOf(editing)?.contains(r.startContainer)) savedRange = r.cloneRange();
}
function restoreRange() {
  if (!editing || !savedRange) return;
  const sc = savedRange.startContainer;
  const host = (sc.nodeType === 1 ? sc : sc.parentElement)?.closest('[contenteditable="true"]');
  host?.focus({ preventScroll: true });
  const s = getSelection();
  s.removeAllRanges(); s.addRange(savedRange);
}
const hasRangeSel = () => editing && savedRange && !savedRange.collapsed;
function exec(cmd, val) {
  document.execCommand('styleWithCSS', false, cmd !== 'fontSize');
  document.execCommand(cmd, false, val);
}
function afterInlineEdit() { saveRange(); syncEdit(); markDirty(); scheduleThumb(); drawSelection(); updateRibbon(); }

// 글 전체에 명령 적용 (편집 중이 아닐 때)
function wholeText(el, fn) {
  const inner = nodeOf(el.id)?.querySelector('.txt-inner');
  if (!inner || isEmptyHtml(el.html)) return;
  inner.classList.remove('is-empty');
  inner.contentEditable = 'true'; inner.focus({ preventScroll: true });
  const r = document.createRange(); r.selectNodeContents(inner);
  const s = getSelection(); s.removeAllRanges(); s.addRange(r);
  fn();
  el.html = inner.innerHTML;
  inner.contentEditable = 'false'; s.removeAllRanges(); inner.blur();
}
function stripInline(html, prop) {
  const d = document.createElement('div');
  d.innerHTML = html || '';
  d.querySelectorAll('[style]').forEach((n) => { n.style.removeProperty(prop); if (!n.getAttribute('style')) n.removeAttribute('style'); });
  const attr = { 'font-size': 'size', color: 'color', 'font-family': 'face' }[prop];
  if (attr) d.querySelectorAll(`font[${attr}]`).forEach((f) => f.removeAttribute(attr));
  return d.innerHTML;
}

function inlineCmd(cmd, force) {
  if (editing) { restoreRange(); if (force === undefined || document.queryCommandState(cmd) !== force) exec(cmd); afterInlineEdit(); return; }
  const els = textTargets().filter((e) => e.type !== 'table' && !e.field);
  if (!els.length) return;
  pushUndo();
  let state = null;
  for (const el of els) wholeText(el, () => {
    const now = document.queryCommandState(cmd);
    if (state === null) state = force ?? !now;
    if (now !== state) exec(cmd);
  });
  markDirty(); renderAll();
}
function setFont(face) {
  if (hasRangeSel()) { restoreRange(); exec('fontName', face); afterInlineEdit(); return; }
  const els = textTargets(); if (!els.length) return;
  change(() => els.forEach((el) => { el.font = face; if (!editing) el.html = stripInline(el.html, 'font-family'); }));
}
function setSize(n) {
  n = +n; if (!(n > 0)) return;
  n = clamp(n, 1, 400);
  if (hasRangeSel()) {
    restoreRange();
    exec('fontSize', '7');
    const node = nodeOf(editing);
    const made = [];
    node.querySelectorAll('font[size="7"]').forEach((f) => {
      const sp = document.createElement('span'); sp.style.fontSize = n + 'px';
      sp.append(...f.childNodes); f.replaceWith(sp); made.push(sp);
    });
    node.querySelectorAll('span').forEach((sp) => { if (/xxx-large/.test(sp.style.fontSize)) { sp.style.fontSize = n + 'px'; made.push(sp); } });
    if (made.length) {
      const r = document.createRange(); r.setStartBefore(made[0]); r.setEndAfter(made[made.length - 1]);
      const s = getSelection(); s.removeAllRanges(); s.addRange(r);
    }
    afterInlineEdit(); return;
  }
  const els = textTargets(); if (!els.length) return;
  change(() => els.forEach((el) => { el.size = n; if (!editing) el.html = stripInline(el.html, 'font-size'); }));
}
function stepSize(dir) {
  const curSize = +$('sizeSel').value || 18;
  const next = dir > 0 ? SIZES.find((s) => s > curSize) || curSize + 8 : [...SIZES].reverse().find((s) => s < curSize) || Math.max(1, curSize - 1);
  setSize(next);
}
function setTextColor(c) {
  if (hasRangeSel()) { restoreRange(); exec('foreColor', c || textColor(doc, findEl(editing))); afterInlineEdit(); return; }
  const els = textTargets(); if (!els.length) return;
  change(() => els.forEach((el) => { el.color = c; if (!editing) el.html = stripInline(el.html, 'color'); }));
}
function clearFormat() {
  if (hasRangeSel()) { restoreRange(); exec('removeFormat'); afterInlineEdit(); return; }
  const els = textTargets().filter((e) => e.type !== 'table' && !e.field); if (!els.length) return;
  if (editing) finishEdit();
  change(() => els.forEach((el) => {
    el.html = htmlToParagraphs(el.html).map((p) => `<div>${esc(p.runs.map((r) => r.text).join('')) || '<br>'}</div>`).join('');
    if (isEmptyHtml(el.html)) el.html = '';
    el.color = null; el.font = null;
  }));
}
const setBold = (on) => inlineCmd('bold', on);
function setHighlight(c) {
  const val = !c || c === 'none' ? 'transparent' : c;
  if (editing) { restoreRange(); exec('hiliteColor', val); afterInlineEdit(); return; }
  const els = textTargets().filter((e) => e.type !== 'table' && !e.field);
  if (!els.length) return;
  pushUndo();
  for (const el of els) wholeText(el, () => exec('hiliteColor', val));
  markDirty(); renderAll();
}
const TEXT_STYLES = [
  ['큰 제목', { size: 44, bold: true }], ['제목', { size: 'title', bold: true }], ['부제목', { size: 24, bold: false }],
  ['본문', { size: 'body', bold: false }], ['작은 글씨', { size: 14, bold: false }], ['강조', { size: 20, bold: true, accent: true }],
];
function applyTextStyle(i) {
  const st = TEXT_STYLES[i]?.[1]; if (!st) return;
  if (editing) finishEdit();
  const els = textTargets().filter((e) => e.type !== 'table' && !e.field);
  if (!els.length) { toast('먼저 글 상자를 선택하세요'); return; }
  pushUndo();
  for (const el of els) {
    wholeText(el, () => { if (document.queryCommandState('bold') !== st.bold) exec('bold'); });
    el.size = typeof st.size === 'string' ? DEF[st.size] : st.size;
    el.html = stripInline(stripInline(el.html, 'font-size'), 'color');
    el.color = st.accent ? theme(doc).accent : null;
  }
  markDirty(); renderAll();
}
function sizeList(anchor) {
  if (openMenuName === 'size') return closePopup();
  const now = +$('sizeSel').value;
  openPopup(anchor, (p) => {
    p.classList.add('size-list');
    for (const v of SIZES) p.appendChild(mi(String(v) + (v === DEF.title ? '  (제목 기본)' : v === DEF.body ? '  (본문 기본)' : ''), () => setSize(v), { check: v === now }));
  });
  openMenuName = 'size';
  const on = $('popup').querySelector('.mi.on, .mi .ck:not(:empty)');
  on?.scrollIntoView({ block: 'center' });
}
const setProp = (prop, val) => { const els = textTargets(); if (els.length) change(() => els.forEach((el) => (el[prop] = val))); };

// ---------- 요소 만들기 ----------
function addElement(el, edit) {
  if (editing) finishEdit();
  change(() => { S().elements.push(el); sel = [el.id]; });
  if (edit) startEdit(el.id);
}
const newTextBox = (x, y, w, h) => ({ id: uid(), type: 'text', x: round(x), y: round(y), w: round(w), h: round(h), rot: 0, html: '', size: DEF.body, autofit: true });
const newShape = (kind, x, y, w, h) => ({ id: uid(), type: 'shape', shape: kind, x: round(x), y: round(y), w: round(w), h: round(h), rot: 0, html: '', size: DEF.body, align: 'center', valign: 'middle' });
function setInsertMode(m) {
  if (editing) finishEdit();
  insertMode = m;
  $('stageWrap').classList.toggle('inserting', !!m);
  updateRibbon();
}

async function insertImage(src, at) {
  const img = new Image();
  img.src = src;
  try { await img.decode(); } catch { toast('그림을 읽을 수 없어요'); return; }
  let nw = img.naturalWidth, nh = img.naturalHeight;
  // 너무 큰 그림은 줄여서 저장 (파일이 무거워지지 않게)
  const MAXPX = 2400;
  if (Math.max(nw, nh) > MAXPX) {
    const k = MAXPX / Math.max(nw, nh);
    const c = document.createElement('canvas');
    c.width = Math.round(nw * k); c.height = Math.round(nh * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    src = /^data:image\/(png|gif|webp)/.test(src) ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.9);
    nw = c.width; nh = c.height;
  }
  let w = nw * 0.75, h = nh * 0.75;
  const k = Math.min(1, (doc.w * 0.7) / w, (doc.h * 0.7) / h);
  w *= k; h *= k;
  const x = at ? at.x - w / 2 : (doc.w - w) / 2, y = at ? at.y - h / 2 : (doc.h - h) / 2;
  addElement({ id: uid(), type: 'image', src, x: round(x), y: round(y), w: round(w), h: round(h), rot: 0 });
}
const readFile = (f) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); });

function insertTable(rows, cols) {
  const fe = !tplMode && flowEl(S());
  if (fe) {   // 원고: 글 안 표 (손잡이로 옮김)
    const td = '<td style="border:1px solid #b8b2a7;padding:2px 6px;vertical-align:top"><br></td>';
    const html = `<table style="border-collapse:collapse;width:100%;margin:4px 0">${Array.from({ length: rows }, () => `<tr>${td.repeat(cols)}</tr>`).join('')}</table><div><br></div>`;
    if (editing !== fe.id) { if (editing) finishEdit(); startEdit(fe.id); caretToEnd(fe.id); }
    insertBlocksAtCaret(html); syncEdit(); markDirty(); scheduleThumb(); scheduleFlow();
    return;
  }
  const w = doc.w * 0.8, rh = 34;
  addElement({
    id: uid(), type: 'table', x: round((doc.w - w) / 2), y: round(Math.max(40, (doc.h - rows * rh) / 2)), w: round(w), h: rows * rh, rot: 0,
    cells: Array.from({ length: rows }, () => Array(cols).fill('')), colW: Array(cols).fill(1), size: 16, header: true,
  });
}
function tableOp(el, op, r, c) {
  change(() => {
    const rows = el.cells.length, cols = el.cells[0].length, rh = el.h / rows;
    if (op === 'rowAbove' || op === 'rowBelow') { el.cells.splice(op === 'rowAbove' ? r : r + 1, 0, Array(cols).fill('')); el.h = round(el.h + rh); }
    if (op === 'colLeft' || op === 'colRight') { const at = op === 'colLeft' ? c : c + 1; el.cells.forEach((row) => row.splice(at, 0, '')); el.colW.splice(at, 0, 1); }
    if (op === 'delRow' && rows > 1) { el.cells.splice(r, 1); el.h = round(el.h - rh); }
    if (op === 'delCol' && cols > 1) { el.cells.forEach((row) => row.splice(c, 1)); el.colW.splice(c, 1); }
    if (op === 'header') el.header = el.header === false;
  });
}

// ---------- 마우스: 선택·이동·크기·회전 ----------
function toSlide(e) {
  const r = $('slide').getBoundingClientRect();
  return { x: (e.clientX - r.left) / zoom, y: (e.clientY - r.top) / zoom };
}
function drag(onMove, onUp) {
  const mv = (ev) => onMove(ev);
  const up = (ev) => { removeEventListener('mousemove', mv); removeEventListener('mouseup', up); onUp && onUp(ev); };
  addEventListener('mousemove', mv); addEventListener('mouseup', up);
}
function bbox(els) {
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  for (const el of els) {
    const h = isLine(el) ? 0 : el.h;
    const rad = ((el.rot || 0) * Math.PI) / 180, c = Math.abs(Math.cos(rad)), s = Math.abs(Math.sin(rad));
    const bw = el.w * c + h * s, bh = el.w * s + h * c, cx = el.x + el.w / 2, cy = el.y + h / 2;
    x1 = Math.min(x1, cx - bw / 2); y1 = Math.min(y1, cy - bh / 2); x2 = Math.max(x2, cx + bw / 2); y2 = Math.max(y2, cy + bh / 2);
  }
  return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
}
function snapMove(b, dx, dy, exclude) {
  const T = 6 / zoom;
  const xs = [0, doc.w / 2, doc.w], ys = [0, doc.h / 2, doc.h];
  for (const el of S().elements) {
    if (exclude.includes(el.id)) continue;
    const o = bbox([el]);
    xs.push(o.x, o.x + o.w / 2, o.x + o.w); ys.push(o.y, o.y + o.h / 2, o.y + o.h);
  }
  const guides = [];
  const best = (cands, targets) => {
    let bd = T, adj = null, at = null;
    for (const c of cands) for (const t of targets) { const d = Math.abs(t - c); if (d < bd) { bd = d; adj = t - c; at = t; } }
    return [adj, at];
  };
  const [ax, gx] = best([b.x + dx, b.x + b.w / 2 + dx, b.x + b.w + dx], xs);
  if (ax != null) { dx += ax; guides.push({ x: gx }); }
  const [ay, gy] = best([b.y + dy, b.y + b.h / 2 + dy, b.y + b.h + dy], ys);
  if (ay != null) { dy += ay; guides.push({ y: gy }); }
  return { dx, dy, guides };
}

function beginMove(e, p0, clickToEdit) {
  const els = selEls();
  const start = els.map((el) => ({ el, x: el.x, y: el.y }));
  const box0 = bbox(els);
  let moved = false;
  drag((ev) => {
    const p = toSlide(ev);
    let dx = p.x - p0.x, dy = p.y - p0.y;
    if (!moved && Math.hypot(dx, dy) * zoom < 4) return;
    if (!moved) { pushUndo(); moved = true; }
    if (ev.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
    let guides = [];
    if (guidesOn && !ev.altKey) ({ dx, dy, guides } = snapMove(box0, dx, dy, sel));
    for (const s of start) { s.el.x = round(s.x + dx); s.el.y = round(s.y + dy); applyElStyles(doc, s.el, nodeOf(s.el.id)); }
    drawSelection(guides);
  }, () => {
    if (moved) { markDirty(); drawSelection(); scheduleThumb(); }
    else if (clickToEdit) startEdit(clickToEdit, e.clientX, e.clientY);
  });
}

function beginHandle(e, h, p0) {
  const el = selEls()[0];
  if (!el) return;
  pushUndo();
  const o = { ...el };
  const rad = ((o.rot || 0) * Math.PI) / 180, cos = Math.cos(rad), sin = Math.sin(rad);
  const oh = isLine(o) ? 0 : o.h;
  const cx = o.x + o.w / 2, cy = o.y + oh / 2;
  const node = nodeOf(el.id);
  const done = () => { markDirty(); if (editing !== el.id) renderStage(); else drawSelection(); scheduleThumb(); updateRibbon(); };
  if (h === 'rot') {
    drag((ev) => {
      const p = toSlide(ev);
      let a = (Math.atan2(p.y - cy, p.x - cx) * 180) / Math.PI + 90;
      a = ev.shiftKey ? Math.round(a / 15) * 15 : Math.round(a);
      el.rot = ((a % 360) + 360) % 360;
      applyElStyles(doc, el, node); drawSelection();
    }, done);
    return;
  }
  if (isLine(el)) {
    const half = o.w / 2;
    const tail = [cx - half * cos, cy - half * sin], head = [cx + half * cos, cy + half * sin];
    drag((ev) => {
      let p = toSlide(ev);
      const fixed = h === 'e' ? tail : head;
      if (ev.shiftKey) {
        const ang = Math.round(Math.atan2(p.y - fixed[1], p.x - fixed[0]) / (Math.PI / 12)) * (Math.PI / 12);
        const L = Math.hypot(p.x - fixed[0], p.y - fixed[1]);
        p = { x: fixed[0] + L * Math.cos(ang), y: fixed[1] + L * Math.sin(ang) };
      }
      const [a, b] = h === 'e' ? [fixed, [p.x, p.y]] : [[p.x, p.y], fixed];
      const L = Math.max(2, Math.hypot(b[0] - a[0], b[1] - a[1]));
      el.w = round(L);
      el.rot = round((Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI);
      el.x = round((a[0] + b[0]) / 2 - L / 2); el.y = round((a[1] + b[1]) / 2);
      applyElStyles(doc, el, node); drawSelection();
    }, done);
    return;
  }
  const hx = h.includes('e') ? 1 : h.includes('w') ? -1 : 0;
  const hy = h.includes('s') ? 1 : h.includes('n') ? -1 : 0;
  drag((ev) => {
    const p = toSlide(ev);
    const dxw = p.x - p0.x, dyw = p.y - p0.y;
    const lx = dxw * cos + dyw * sin, ly = -dxw * sin + dyw * cos;
    let w = o.w + hx * lx, hh = o.h + hy * ly;
    const keep = (el.type === 'image') !== ev.shiftKey;
    if (keep && hx && hy && o.w && o.h) { const k = Math.max(w / o.w, hh / o.h); w = o.w * k; hh = o.h * k; }
    w = Math.max(w, 6); hh = Math.max(hh, 6);
    const ax = (-hx * o.w) / 2, ay = (-hy * o.h) / 2;
    const awx = cx + ax * cos - ay * sin, awy = cy + ax * sin + ay * cos;
    const nax = (-hx * w) / 2, nay = (-hy * hh) / 2;
    const ncx = awx - (nax * cos - nay * sin), ncy = awy - (nax * sin + nay * cos);
    el.w = round(w); el.h = round(hh); el.x = round(ncx - w / 2); el.y = round(ncy - hh / 2);
    if (el.type === 'text' && hy) el.autofit = false;
    applyElStyles(doc, el, node); drawSelection();
  }, done);
}

function beginMarquee(e, p0) {
  const m = document.createElement('div');
  m.className = 'marquee';
  $('ovLayer').appendChild(m);
  drag((ev) => {
    const p = toSlide(ev);
    const x = Math.min(p.x, p0.x), y = Math.min(p.y, p0.y), w = Math.abs(p.x - p0.x), h = Math.abs(p.y - p0.y);
    Object.assign(m.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
    sel = pickable(S().elements).filter((el) => { const b = bbox([el]); return b.x >= x && b.y >= y && b.x + b.w <= x + w && b.y + b.h <= y + h; }).map((el) => el.id);
    drawSelection();
  }, () => { m.remove(); updateRibbon(); });
}

function beginDraw(e, p0) {
  const mode = insertMode;
  setInsertMode(null);
  const ghost = document.createElement('div');
  ghost.className = 'marquee';
  $('ovLayer').appendChild(ghost);
  const lineMode = mode.type === 'shape' && (mode.shape === 'line' || mode.shape === 'arrow');
  drag((ev) => {
    const p = toSlide(ev);
    let w = Math.abs(p.x - p0.x), h = Math.abs(p.y - p0.y);
    if (ev.shiftKey && !lineMode) w = h = Math.max(w, h);
    const x = p.x < p0.x ? p0.x - w : p0.x, y = p.y < p0.y ? p0.y - h : p0.y;
    Object.assign(ghost.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
  }, (ev) => {
    ghost.remove();
    const p = toSlide(ev);
    let w = Math.abs(p.x - p0.x), h = Math.abs(p.y - p0.y);
    const tiny = w * zoom < 5 && h * zoom < 5;
    if (lineMode) {
      const a = [p0.x, p0.y];
      let b = tiny ? [p0.x + 160, p0.y] : [p.x, p.y];
      if (ev.shiftKey && !tiny) {
        const ang = Math.round(Math.atan2(b[1] - a[1], b[0] - a[0]) / (Math.PI / 12)) * (Math.PI / 12), L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        b = [a[0] + L * Math.cos(ang), a[1] + L * Math.sin(ang)];
      }
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const el = newShape(mode.shape, (a[0] + b[0]) / 2 - L / 2, (a[1] + b[1]) / 2, L, 0);
      el.rot = round((Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI);
      delete el.html;
      addElement(el);
      return;
    }
    if (ev.shiftKey) w = h = Math.max(w, h);
    const x = p.x < p0.x ? p0.x - w : p0.x, y = p.y < p0.y ? p0.y - h : p0.y;
    if (mode.type === 'text') {
      const el = newTextBox(x, y, tiny ? 240 : Math.max(w, 30), 30);
      if (!tiny && h > 30) { el.h = round(h); el.autofit = false; }
      addElement(el, true);
      autoGrow(el, nodeOf(el.id)); drawSelection();
    } else {
      if (tiny) { w = h = 120; }
      addElement(newShape(mode.shape, x, y, w, h));
    }
  });
}

// ---------- 정렬·순서 ----------
function arrange(op) {
  const els = selEls(); if (!els.length) return;
  change(() => {
    const list = S().elements;
    if (op === 'front' || op === 'back') {
      const rest = list.filter((e) => !sel.includes(e.id));
      S().elements = op === 'front' ? [...rest, ...els] : [...els, ...rest];
    } else if (op === 'forward' || op === 'backward') {
      const idxs = els.map((e) => list.indexOf(e)).sort((a, b) => (op === 'forward' ? b - a : a - b));
      for (const i of idxs) { const j = op === 'forward' ? i + 1 : i - 1; if (j < 0 || j >= list.length || sel.includes(list[j].id)) continue; [list[i], list[j]] = [list[j], list[i]]; }
    } else if (op === 'rotR' || op === 'rotL') {
      els.forEach((el) => (el.rot = ((((el.rot || 0) + (op === 'rotR' ? 90 : -90)) % 360) + 360) % 360));
    } else {
      const ref = els.length > 1 ? bbox(els) : { x: 0, y: 0, w: doc.w, h: doc.h };
      if (op === 'distH' || op === 'distV') {
        if (els.length < 3) return;
        const k = op === 'distH' ? 'x' : 'y', sz = op === 'distH' ? 'w' : 'h';
        const bs = els.map((el) => ({ el, b: bbox([el]) })).sort((a, b) => a.b[k] - b.b[k]);
        const total = bs.reduce((s, o) => s + o.b[sz], 0);
        const gap = (ref[sz] - total) / (bs.length - 1);
        let pos = ref[k];
        for (const o of bs) { o.el[k] = round(o.el[k] + (pos - o.b[k])); pos += o.b[sz] + gap; }
        return;
      }
      for (const el of els) {
        const b = bbox([el]);
        if (op === 'left') el.x = round(el.x + ref.x - b.x);
        if (op === 'hcenter') el.x = round(el.x + ref.x + ref.w / 2 - (b.x + b.w / 2));
        if (op === 'right') el.x = round(el.x + ref.x + ref.w - (b.x + b.w));
        if (op === 'top') el.y = round(el.y + ref.y - b.y);
        if (op === 'vmiddle') el.y = round(el.y + ref.y + ref.h / 2 - (b.y + b.h / 2));
        if (op === 'bottom') el.y = round(el.y + ref.y + ref.h - (b.y + b.h));
      }
    }
  });
}

function deleteSel() {
  if (editing && isPageTitle(findEl(editing))) finishEdit();
  dropTitleSel();
  if (!sel.length) return;
  const els = selEls();
  // 빈 글 상자만 지울 땐 휴지통에 안 넣음 (쓸데없이 쌓이지 않게)
  const worth = els.some((e) => !(e.type === 'text' && isEmptyHtml(e.html)));
  let trashed = false;
  change(() => {
    if (worth) trashed = toTrash({ kind: 'els', slideId: S().id, slideNo: cur + 1, altName: altList(S()).length > 1 ? altList(S())[altCurOf(S())].name : '', bg: S().bg ?? null, els });
    S().elements = S().elements.filter((e) => !sel.includes(e.id)); sel = [];
  });
  if (trashed) trashToast();
}
function duplicateSel() {
  if (editing) finishEdit();
  dropTitleSel();
  const els = selEls();
  if (!els.length) { if (focusArea === 'thumbs') dupSlide(); return; }
  change(() => {
    const copies = els.map((e) => ({ ...clone(e), id: uid(), x: e.x + 12, y: e.y + 12 }));
    S().elements.push(...copies); sel = copies.map((c) => c.id);
  });
}
function nudge(dx, dy) {
  dropTitleSel();
  const els = selEls(); if (!els.length) return;
  change(() => els.forEach((el) => { el.x = round(el.x + dx); el.y = round(el.y + dy); }));
}

// ---------- 슬라이드 ----------
function goSlide(i) {
  if (editing) finishEdit(true);
  cur = clamp(i, 0, doc.slides.length - 1); sel = [];
  setInsertMode(null);
  renderAll();
}
function addSlide(kind) {
  if (editing) finishEdit(true);
  if (tplMode) {
    change(() => { doc.slides.splice(cur + 1, 0, { id: uid(), name: '새 템플릿 ' + (doc.slides.length + 1), bg: null, elements: [] }); cur++; sel = []; });
    return;
  }
  if (!kind) { ensureManuscript(); kind = 'manuscript'; }   // 2026-12-18 사용자: 새 슬라이드는 늘 원고 (글상자 안 씀)
  change(() => { const s = makeSlide(doc, kind), nt = titleIn(S().elements); if (nt?.fit && titleIn(s.elements)?.fit) placeTitle(s.elements, nt.y); if (S().card && runOf(cur).card) s.card = S().card; doc.slides.splice(cur + 1, 0, s); cur++; sel = []; });   // 카드 안에서 만들면 같은 카드로
}
function dupSlide() {
  if (editing) finishEdit(true);
  change(() => { const s = clone(S()); s.id = uid(); if (tplMode) s.name = (s.name || '템플릿') + ' 복사'; s.elements.forEach((e) => (e.id = uid())); doc.slides.splice(cur + 1, 0, s); cur++; sel = []; });
}
function deleteSlide() {
  if (editing) finishEdit(true);
  if (doc.slides.length === 1) { toast('슬라이드가 한 장일 때는 지울 수 없어요'); return; }
  let trashed = false;
  change(() => { trashed = toTrash({ kind: 'slide', index: cur, slide: S() }); doc.slides.splice(cur, 1); cur = Math.min(cur, doc.slides.length - 1); sel = []; });
  if (trashed) trashToast();
}
// ---------- 휴지통 (2026-12-15 사용자: Delete로 지운 것을 실수였을 때 되살리기) ----------
// 지운 개체·슬라이드·안을 doc.trash에 넣어 둠 → 파일 안에 같이 저장, 최근 TRASH_MAX개. Ctrl+Z와 따로 언제든 되살리기.
const TRASH_MAX = 40;
function toTrash(item) {   // change() 안에서 부름
  if (tplMode) return false;
  doc.trash = doc.trash || [];
  doc.trash.unshift({ id: uid(), when: Date.now(), ...clone(item) });
  if (doc.trash.length > TRASH_MAX) doc.trash.length = TRASH_MAX;
  // 그림이 많아 휴지통이 너무 커지면(약 30MB) 오래된 것부터 비움 → 파일이 무거워지지 않게
  let size = 0;
  for (let i = 0; i < doc.trash.length; i++) { size += JSON.stringify(doc.trash[i]).length; if (size > 30e6 && i > 0) { doc.trash.length = i; break; } }
  return true;
}
const trashToast = () => toast('휴지통에 넣었어요', '휴지통 열기', openTrash);
function trashLabel(t) {
  if (t.kind === 'slide') return `슬라이드 ${t.index + 1} (한 장 통째로)`;
  if (t.kind === 'alt') return `슬라이드 ${t.slideNo}의 "${t.alt.name}"`;
  const n = t.els.length, k = n === 1 ? ({ text: '글 상자', image: '그림', shape: '도형', table: '표' }[t.els[0].type] || '개체') : `개체 ${n}개`;
  return `슬라이드 ${t.slideNo}${t.altName ? ' · ' + t.altName : ''}의 ${k}`;
}
function trashWhen(ms) {
  const d = (Date.now() - ms) / 60000;
  if (d < 1) return '방금';
  if (d < 60) return Math.floor(d) + '분 전';
  const t = new Date(ms), now = new Date();
  const hm = `${t.getHours()}:${String(t.getMinutes()).padStart(2, '0')}`;
  return t.toDateString() === now.toDateString() ? '오늘 ' + hm : `${t.getMonth() + 1}월 ${t.getDate()}일 ${hm}`;
}
function trashPreview(t) {
  if (t.kind === 'slide') return t.slide;
  if (t.kind === 'alt') return { bg: null, ...t.alt, elements: t.alt.elements || [] };
  const s = doc.slides.find((x) => x.id === t.slideId);
  return { bg: t.bg ?? s?.bg ?? null, elements: t.els };
}
function restoreTrash(id) {
  const t = doc.trash?.find((x) => x.id === id); if (!t) return;
  if (editing) finishEdit(true);
  change(() => {
    doc.trash = doc.trash.filter((x) => x.id !== id);
    if (t.kind === 'slide') {
      const sl = t.slide; if (doc.slides.some((x) => x.id === sl.id)) sl.id = uid();
      const i = clamp(t.index, 0, doc.slides.length); doc.slides.splice(i, 0, sl); cur = i; sel = [];
    } else if (t.kind === 'els') {
      const i = doc.slides.findIndex((x) => x.id === t.slideId); if (i >= 0) cur = i;
      const ids = new Set(S().elements.map((e) => e.id));
      const els = t.els.map((e) => (ids.has(e.id) ? { ...e, id: uid() } : e));
      S().elements.push(...els); sel = els.map((e) => e.id);
    } else if (t.kind === 'alt') {
      const i = doc.slides.findIndex((x) => x.id === t.slideId);
      if (i < 0) {   // 그 슬라이드도 없어졌으면 새 슬라이드로
        const sl = makeSlide(doc, t.alt.layout || undefined);
        Object.assign(sl, { elements: t.alt.elements || [], bg: t.alt.bg ?? null, notes: t.alt.notes || '' });
        doc.slides.splice(cur + 1, 0, sl); cur++;
      } else {
        cur = i; const sl = S(); ensureAlts(sl); stashAlt(sl);
        const a = clone(t.alt); if (sl.alts.some((x) => x.name === a.name)) a.name += ' (되살림)';
        sl.alts.push(a); loadAlt(sl, sl.alts.length - 1);
      }
      sel = [];
    }
  });
  renderTrash();
  toast(`되살렸어요: ${trashLabel(t)}`);
}
function purgeTrash(id) {
  const t = doc.trash?.find((x) => x.id === id); if (!t) return;
  if (!confirm(`"${trashLabel(t)}"을(를) 영구히 지울까요?\n휴지통에서도 사라져요.`)) return;
  change(() => { doc.trash = doc.trash.filter((x) => x.id !== id); });
  renderTrash();
}
function emptyTrash() {
  if (!doc.trash?.length) return;
  if (!confirm(`휴지통의 ${doc.trash.length}개를 모두 영구히 지울까요?\n다시 되살릴 수 없어요.`)) return;
  change(() => { doc.trash = []; });
  renderTrash();
}
function openTrash() {
  if (tplMode) { toast('템플릿 편집 중에는 휴지통을 쓸 수 없어요'); return; }
  closePopup(); hideToast();
  let back = $('trashDlg');
  if (!back) {
    back = document.createElement('div'); back.id = 'trashDlg'; back.className = 'dlg-back';
    back.innerHTML = `<div class="dlg trash-dlg"><div class="trash-head"><b>🗑 휴지통</b><span class="muted">지운 개체·슬라이드·안이 여기 보관돼요 · 이 파일 안에 최근 ${TRASH_MAX}개까지</span></div>
      <div class="trash-list" id="trashList"></div>
      <div class="dlg-btns"><button id="trashEmpty" class="trash-empty">휴지통 비우기</button><span class="grow"></span><button id="trashClose" class="primary">닫기</button></div></div>`;
    document.body.appendChild(back);
    back.addEventListener('mousedown', (e) => { if (e.target === back) closeTrash(); });
    $('trashClose').onclick = closeTrash; $('trashEmpty').onclick = emptyTrash;
  }
  back.classList.remove('hidden');
  renderTrash();
}
function closeTrash() { $('trashDlg')?.classList.add('hidden'); }
const trashOpen = () => $('trashDlg') && !$('trashDlg').classList.contains('hidden');
function renderTrash() {
  if (!trashOpen()) return;
  const list = $('trashList'), T = doc.trash || [];
  $('trashEmpty').disabled = !T.length;
  if (!T.length) { list.innerHTML = '<div class="trash-none">휴지통이 비어 있어요</div>'; return; }
  list.replaceChildren(...T.map((t) => {
    const row = document.createElement('div'); row.className = 'trash-row';
    const f = document.createElement('div'); f.className = 'trash-thumb';
    const tw = 112, sc = tw / doc.w; f.style.width = tw + 'px'; f.style.height = doc.h * sc + 'px';
    try { const r = renderSlide(doc, trashPreview(t), { index: 0 }); r.style.transform = `scale(${sc})`; f.appendChild(r); } catch {}
    const tx = document.createElement('div'); tx.className = 'trash-tx';
    tx.innerHTML = `<b>${esc(trashLabel(t))}</b><small>${esc(trashWhen(t.when))} 지움</small>`;
    const ok = document.createElement('button'); ok.className = 'primary'; ok.textContent = '되살리기'; ok.onclick = () => restoreTrash(t.id);
    const del = document.createElement('button'); del.className = 'trash-del'; del.textContent = '영구 삭제'; del.onclick = () => purgeTrash(t.id);
    row.append(f, tx, ok, del);
    return row;
  }));
}
// ---------- 슬라이드 안(1안·2안·3안) ----------
// 한 장 안에 여러 안을 써 두고 바꿔 가며 다듬기 (스크리브너의 문서 안 문서 느낌).
// 지금 보는 안의 내용은 슬라이드 자체(elements·bg·layout·notes)에 있고, s.alts[s.altCur]엔 이름만 둠.
// 그래서 미리 보기·쇼·PPTX 내보내기·인쇄는 언제나 "지금 고른 안"을 씀.
const ALT_KEYS = ['elements', 'bg', 'layout', 'notes'];
const altList = (s) => s.alts || [{ name: '1안' }];
const altCurOf = (s) => (s.alts ? clamp(s.altCur || 0, 0, s.alts.length - 1) : 0);
function ensureAlts(s) { if (!s.alts) { s.alts = [{ name: '1안' }]; s.altCur = 0; } }
function stashAlt(s) { const a = s.alts[s.altCur]; for (const k of ALT_KEYS) a[k] = clone(s[k] ?? null); }
function loadAlt(s, i) {
  const a = s.alts[i];
  for (const k of ALT_KEYS) { s[k] = a[k] ?? (k === 'elements' ? [] : k === 'notes' ? '' : null); delete a[k]; }
  s.altCur = i;
}
function altName(s) {
  const used = new Set(altList(s).map((a) => a.name));
  for (let n = altList(s).length + 1; ; n++) if (!used.has(n + '안')) return n + '안';
}
function switchAlt(i) {
  if (editing) finishEdit(true);
  const s = S();
  if (!s.alts || i === altCurOf(s) || !s.alts[i]) return;
  change(() => { stashAlt(s); loadAlt(s, i); sel = []; });
}
function newAlt(copy) {
  if (editing) finishEdit(true);
  const s = S();
  change(() => {
    ensureAlts(s);
    const name = altName(s);
    stashAlt(s);
    let a;
    if (copy) { a = { name }; for (const k of ALT_KEYS) a[k] = clone(s[k] ?? null); a.elements.forEach((e) => (e.id = uid())); }
    else { const t = makeSlide(doc, s.layout || undefined); a = { name, elements: t.elements, bg: s.bg ?? null, layout: t.layout, notes: '' }; }
    s.alts.push(a);
    loadAlt(s, s.alts.length - 1); sel = [];
  });
  toast(`"${altList(S())[altCurOf(S())].name}"을 만들었어요` + (copy ? ' (지금 안을 복사)' : ''));
}
async function renameAlt(i = altCurOf(S())) {
  const s = S(), old = altList(s)[i].name;
  const v = await askText('안 이름', old);
  if (v == null || !v.trim() || v.trim() === old) return;
  change(() => { ensureAlts(s); s.alts[i].name = v.trim().slice(0, 30); });
}
async function deleteAlt(i = altCurOf(S())) {
  if (editing) finishEdit(true);
  const s = S();
  if (!s.alts || s.alts.length < 2) { toast('안이 하나뿐이라 지울 수 없어요'); return; }
  change(() => {
    const c = s.altCur;
    const gone = i === c ? { name: s.alts[i].name, ...Object.fromEntries(ALT_KEYS.map((k) => [k, s[k] ?? null])) } : s.alts[i];
    toTrash({ kind: 'alt', slideId: s.id, slideNo: cur + 1, alt: gone });
    if (i === c) { const to = i > 0 ? i - 1 : 1; loadAlt(s, to); }
    s.alts.splice(i, 1);
    s.altCur = s.alts.findIndex((a) => !a.elements);
    if (s.alts.length === 1) { delete s.alts; delete s.altCur; }
    sel = [];
  });
  trashToast();
}
function moveAlt(i, d) {
  const s = S(); if (!s.alts) return;
  const j = i + d; if (j < 0 || j >= s.alts.length) return;
  change(() => { const [a] = s.alts.splice(i, 1); s.alts.splice(j, 0, a); s.altCur = s.alts.findIndex((x) => !x.elements); });
}
function altMenu(x, y, i) {
  const s = S(), n = altList(s).length;
  openPopup(null, (p) => {
    if (i !== altCurOf(s)) p.appendChild(mi('이 안 보기', () => switchAlt(i)));
    p.appendChild(mi('다른 창에 띄우기 (분할 보기)', () => splitShow(s.id, i), { disabled: splitOn && splitT?.id === s.id && splitT?.alt === i }));
    p.appendChild(mi('이름 바꾸기…', () => renameAlt(i)));
    p.appendChild(mi('왼쪽으로 옮기기', () => moveAlt(i, -1), { disabled: i === 0 }));
    p.appendChild(mi('오른쪽으로 옮기기', () => moveAlt(i, 1), { disabled: i >= n - 1 }));
    p.appendChild(hr());
    p.appendChild(mi('새 안 (지금 안 복사)', () => newAlt(true)));
    p.appendChild(mi('새 안 (빈 슬라이드)', () => newAlt(false)));
    p.appendChild(hr());
    p.appendChild(mi('이 안 지우기 (휴지통으로)', () => deleteAlt(i), { disabled: n < 2 }));
  }, { x, y });
}
function altItems(p) {
  const s = S(), L = altList(s), c = altCurOf(s);
  L.forEach((a, i) => p.appendChild(mi(a.name, () => switchAlt(i), { check: i === c })));
  p.appendChild(hr());
  p.appendChild(mi('새 안 (지금 안 복사)', () => newAlt(true), { key: 'Ctrl+Alt+N' }));
  p.appendChild(mi('새 안 (빈 슬라이드)', () => newAlt(false)));
  p.appendChild(mi('이 안 이름 바꾸기…', () => renameAlt()));
  p.appendChild(mi('이 안 지우기 (휴지통으로)', () => deleteAlt(), { disabled: L.length < 2 }));
  p.appendChild(hr());
  p.appendChild(mi('이전 안', () => switchAlt(c - 1), { key: 'Alt+←', disabled: c === 0 }));
  p.appendChild(mi('다음 안', () => switchAlt(c + 1), { key: 'Alt+→', disabled: c >= L.length - 1 }));
}
function renderAltBar() {
  const bar = $('altBar'); if (!bar) return;
  const s = S();
  bar.classList.toggle('hidden', !!tplMode || !s);
  if (tplMode || !s) return;
  const L = altList(s), c = altCurOf(s);
  bar.replaceChildren();
  L.forEach((a, i) => {
    const b = document.createElement('button');
    b.className = 'alt-tab' + (i === c ? ' on' : '');
    b.textContent = a.name; b.title = i === c ? '지금 보는 안 (더블클릭: 이름 바꾸기 · 우클릭: 메뉴)' : '이 안으로 바꾸기 (우클릭: 메뉴)';
    b.onclick = () => switchAlt(i);
    b.ondblclick = () => renameAlt(i);
    b.oncontextmenu = (e) => { e.preventDefault(); e.stopPropagation(); altMenu(e.clientX, e.clientY, i); };
    bar.appendChild(b);
  });
  const add = document.createElement('button');
  add.className = 'alt-add';
  add.textContent = L.length > 1 ? '＋' : '＋ 다른 안';
  add.title = '새 안 만들기 — 지금 안을 복사해서 시작 (Ctrl+Alt+N) · 우클릭: 빈 슬라이드로';
  add.onclick = () => newAlt(true);
  add.oncontextmenu = (e) => { e.preventDefault(); e.stopPropagation(); altMenu(e.clientX, e.clientY, c); };
  bar.appendChild(add);
}
// ---------- 분할 보기 (두 창) ----------
// 두 창 모두 고칠 수 있음 (2026-12-15 사용자): 눌러 둔 창이 "고치는 창"이 되고, 왼쪽 슬라이드 목록에서 고른 슬라이드는 그 창에 들어감.
// 속: 편집기는 하나(.center)뿐이고, 다른 창(#splitPane)은 그 자리의 슬라이드를 그림으로 보여 줌.
// 다른 창을 누르면 편집기가 그쪽 자리로 옮겨 가고(왼/오 순서를 바꿈) 그 슬라이드를 엶 → 창마다 내용은 제자리에 그대로.
let splitOn = false, splitT = null, splitAct = 'L';   // splitT = 다른 창 { id: 슬라이드 id, alt: 안 번호 }, splitAct = 편집기가 왼쪽(L)/오른쪽(R)
function splitResolve() {
  if (!splitT) return null;
  let i = doc.slides.findIndex((x) => x.id === splitT.id);
  if (i < 0) { i = clamp(splitT.i ?? 0, 0, doc.slides.length - 1); splitT = { id: doc.slides[i].id, alt: altCurOf(doc.slides[i]) }; }
  const s = doc.slides[i], alt = clamp(splitT.alt || 0, 0, altList(s).length - 1);
  splitT.i = i; splitT.alt = alt;
  const view = alt === altCurOf(s) ? s : { ...s, ...Object.fromEntries(ALT_KEYS.map((k) => [k, s.alts[alt][k] ?? (k === 'elements' ? [] : k === 'notes' ? '' : null)])) };
  return { i, s, alt, view };
}
function splitDefault() {
  const s = S(), n = altList(s).length;
  if (n > 1) return { id: s.id, alt: altCurOf(s) === 0 ? 1 : 0 };   // 안이 여러 개면 다른 안과 나란히
  const o = doc.slides[cur > 0 ? cur - 1 : Math.min(cur + 1, doc.slides.length - 1)];
  return { id: o.id, alt: altCurOf(o) };
}
function applySplitLayout() {
  const ws = $('workspace');
  ws.classList.toggle('split', splitOn);
  ws.classList.toggle('split-r', splitOn && splitAct === 'R');
  const w = +localStorage.getItem('splitW');
  ws.style.setProperty('--splitW', w ? w + 'px' : '42%');
}
function setSplit(on, target) {
  if (tplMode && on) { toast('템플릿 편집 중에는 분할 보기를 쓸 수 없어요'); return; }
  splitOn = on;
  if (on) splitT = target || splitT || splitDefault();
  localStorage.setItem('splitOn', on ? '1' : '');
  $('splitPane').classList.toggle('hidden', !on);
  $('splitGrip').classList.toggle('hidden', !on);
  applySplitLayout();
  closePopup();
  if (on && view !== 'normal') setView('normal');
  renderThumbs(); renderSplit(); updateRibbon();
  requestAnimationFrame(() => { applyZoom(); drawSelection(); });
}
function splitShow(id, alt) { setSplit(true, { id, alt }); }   // 이 슬라이드(안)를 다른 창에 띄우기
// 다른 창을 눌렀을 때: 그 창이 고치는 창이 됨
function splitActivate() {
  const r = splitResolve(); if (!r) return;
  if (editing) finishEdit(true);
  closePopup();
  const back = { id: S().id, alt: altCurOf(S()) };
  cur = r.i; sel = []; setInsertMode(null);
  const s = S();
  if (s.alts && r.alt !== altCurOf(s)) { stashAlt(s); loadAlt(s, r.alt); markDirty(); }
  splitT = back; splitAct = splitAct === 'L' ? 'R' : 'L';
  focusArea = 'stage';
  applySplitLayout();
  renderAll();
  requestAnimationFrame(() => { applyZoom(); drawSelection(); });
}
const slideLabel = (s, i) => {
  const t = (s.elements || []).find((e) => e.role === 'title' && !isEmptyHtml(e.html)) || (s.elements || []).find((e) => e.html && !isEmptyHtml(e.html));
  const tx = t ? t.html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim() : '';
  return `${i + 1}. ${tx ? (tx.length > 22 ? tx.slice(0, 22) + '…' : tx) : '(제목 없음)'}`;
};
// 다른 창은 고치는 창(.center: 편집 칸 + 메모 칸)과 똑같은 틀·계산으로 그림 → 창을 오가도 슬라이드 자리·크기가 그대로 (2026-12-15 사용자: 조금씩 움직이는 게 싫어)
function renderSplit() {
  if (!splitOn || tplMode || !$('splitPane')) return;
  const r = splitResolve(); if (!r) return;
  const body = $('splitBody'), notes = $('splitNotes');
  const same = r.i === cur && r.alt === altCurOf(S());
  // 크기: 고치는 창의 fitZoom과 같은 식 (손으로 확대했으면 같은 배율)
  const z = zoomMode === 'fit' ? Math.max(0.1, Math.min((body.clientWidth - 60) / doc.w, (body.clientHeight - 60) / doc.h)) : zoom;
  const st = document.createElement('div'); st.className = 'sp-stage' + (same ? ' same' : '');
  st.style.width = doc.w * z + 'px'; st.style.height = doc.h * z + 'px';
  // 안 탭도 고치는 창과 같은 자리에 (모양만)
  const bar = document.createElement('div'); bar.className = 'alt-bar';
  const L = altList(r.s);
  L.forEach((a, i) => { const t = document.createElement('button'); t.className = 'alt-tab' + (i === r.alt ? ' on' : ''); t.textContent = a.name; t.tabIndex = -1; bar.appendChild(t); });
  const add = document.createElement('button'); add.className = 'alt-add'; add.textContent = L.length > 1 ? '＋' : '＋ 다른 안'; add.tabIndex = -1; bar.appendChild(add);
  const rd = renderSlide(doc, r.view, { index: r.i });
  rd.classList.add('sp-slide'); rd.style.transform = `scale(${z})`;
  st.append(bar, rd);
  body.replaceChildren(st);   // 2026-12-15 사용자: "누르면 여기서 고쳐요" 안내 문구는 안 보이게
  notes.textContent = r.view.notes || '';
  notes.classList.toggle('empty', !r.view.notes);
  notes.classList.toggle('hidden', !showNotes);
}
function setupSplit() {
  const grip = $('splitGrip'), pane = $('splitPane');
  grip.addEventListener('mousedown', (e) => {
    e.preventDefault();
    const ws = $('workspace').getBoundingClientRect(), th = $('thumbs').getBoundingClientRect();
    grip.classList.add('drag');
    drag((ev) => {   // 오른쪽 창 너비
      const w = Math.round(clamp(ws.right - ev.clientX, 280, ws.right - th.right - 340));
      localStorage.setItem('splitW', w); applySplitLayout();
      renderSplit(); applyZoom(); drawSelection();
    }, () => grip.classList.remove('drag'));
  });
  grip.addEventListener('dblclick', () => { localStorage.removeItem('splitW'); applySplitLayout(); renderSplit(); applyZoom(); drawSelection(); });
  pane.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || e.target.closest('.sp-x')) return;
    e.preventDefault(); splitActivate();
  });
  pane.addEventListener('contextmenu', (e) => e.preventDefault());
  $('splitClose').onclick = () => setSplit(false);
  new ResizeObserver(() => { if (splitOn) renderSplit(); }).observe($('splitBody'));
  applySplitLayout();
  if (localStorage.getItem('splitOn')) setSplit(true);
}
function moveSlide(from, to) {
  if (to > from) to--;
  if (to === from) return;
  change(() => {
    const [s] = doc.slides.splice(from, 1);
    doc.slides.splice(to, 0, s);
    // 옮긴 곳 앞뒤가 같은 카드면 그 카드에 들어감, 아니면 카드에서 빠짐
    const a = doc.slides[to - 1]?.card, b = doc.slides[to + 1]?.card;
    s.card = a && a === b ? a : s.card && (s.card === a || s.card === b) ? s.card : null;
    cur = to; sel = [];
  });
}
// 끌어서 다른 슬라이드 위(가운데)에 놓으면: 그 슬라이드의 카드 맨 끝에 넣음 (카드가 없으면 둘로 새 카드)
function dropIntoCard(from, target) {
  if (from === target || tplMode) return;
  change(() => {
    const t = doc.slides[target];
    const id = t.card && runOf(target).card ? t.card : uid();
    t.card = id;
    const [s] = doc.slides.splice(from, 1);
    s.card = id;
    let end = doc.slides.indexOf(t);
    while (end + 1 < doc.slides.length && doc.slides[end + 1].card === id) end++;
    doc.slides.splice(end + 1, 0, s);
    cur = end + 1; sel = [];
    openCards.add(id); saveOpenCards();
  });
  toast('카드에 넣었어요');
}
// 지금 슬라이드를 원고로: 제목 말고 글상자들(위→아래 순서)을 한 원고 글로 합침
function toManuscript() {
  if (editing) finishEdit(true);
  if (tplMode) return;
  ensureManuscript();
  const t = tplById('manuscript');
  change(() => {
    const s = S();
    if (flowEl(s)) return;
    const fresh = tplElements(t, doc);
    const body = fresh.find((e) => e.flow);
    const title = s.elements.find((e) => e.role === 'title' && e.type === 'text');
    const texts = s.elements.filter((e) => e.type === 'text' && e !== title && !isEmptyHtml(e.html)).sort((a, b) => a.y - b.y || a.x - b.x);
    body.html = texts.map((e) => e.html).join('');
    if (texts.length) { delete body.ph; body.size = texts[0].size || body.size; if (texts[0].font) body.font = texts[0].font; }
    const keep = s.elements.filter((e) => !(e.type === 'text' && (e === title || texts.includes(e) || (e.ph && isEmptyHtml(e.html)))));
    const newTitle = fresh.find((e) => e.role === 'title');
    if (title && !isEmptyHtml(title.html)) newTitle.html = title.html;
    s.elements = [newTitle, body, ...keep];
    if (newTitle.fit) placeTitle(s.elements, newTitle.y, doc);
    s.layout = 'manuscript';
    sel = [];
  });
  toast('원고 형식으로 바꿨어요 — 아무 데나 눌러 바로 쓰세요');
}
function applyLayout(kind) {
  if (editing) finishEdit(true);
  const t = tplById(kind);
  if (!t || tplMode) return;
  change(() => {
    const s = S();
    const old = s.elements.filter((e) => e.ph), others = s.elements.filter((e) => !e.ph && !e.tpl);
    const fresh = tplElements(t, doc);
    const oldT = old.find((e) => e.role === 'title'), oldB = old.filter((e) => e.role !== 'title');
    const newT = fresh.find((e) => e.ph && e.role === 'title'), newB = fresh.filter((e) => e.ph && e.role !== 'title');
    const used = new Set();
    if (oldT && newT) { newT.html = oldT.html; used.add(oldT); }
    newB.forEach((nb, i) => { if (oldB[i]) { nb.html = oldB[i].html; used.add(oldB[i]); } });
    const leftovers = old.filter((e) => !used.has(e) && !isEmptyHtml(e.html)).map((e) => { const c = { ...e }; delete c.ph; return c; });
    s.layout = kind;
    if (t.bg) s.bg = t.bg;
    s.elements = [...fresh, ...others, ...leftovers];
    sel = [];
  });
}
function setSlideSize(w, h) {
  if (doc.w === w && doc.h === h) return;
  if (editing) finishEdit(true);
  zoomMode = 'fit';
  change(() => {
    const f = Math.min(w / doc.w, h / doc.h), ox = (w - doc.w * f) / 2, oy = (h - doc.h * f) / 2;
    for (const s of doc.slides) for (const el of s.elements) {
      el.x = round(el.x * f + ox); el.y = round(el.y * f + oy); el.w = round(el.w * f); el.h = round(el.h * f);
      if (el.size) el.size = round(el.size * f);
      if (el.strokeW) el.strokeW = round(el.strokeW * f);
    }
    doc.w = w; doc.h = h;
  });
}

// ---------- 클립보드 ----------
async function copySel(cut) {
  if (editing) { restoreRange(); document.execCommand(cut ? 'cut' : 'copy'); return; }
  let data;
  if (!sel.length && focusArea === 'thumbs') data = { slides: [clone(S())] };
  else if (sel.length) data = { elements: clone(selEls()) };
  else return;
  await window.api.clipboardWrite(CLIP_MARK + JSON.stringify(data));
  if (cut) { if (data.slides) deleteSlide(); else deleteSel(); }
}
// 복사해 둔 그림(화면 캡처·웹 그림·탐색기에서 복사한 그림 파일)을 슬라이드에 붙이기. 붙였으면 true
async function pasteImages(c) {
  const imgs = c.files?.length ? c.files : c.image ? [c.image] : [];
  if (!imgs.length) return false;
  if (editing) finishEdit();
  const n0 = S().elements.length;
  for (let i = 0; i < imgs.length; i++) {
    await insertImage(imgs[i], imgs.length > 1 ? { x: doc.w / 2 + (i - (imgs.length - 1) / 2) * 30, y: doc.h / 2 + (i - (imgs.length - 1) / 2) * 30 } : null);
  }
  const added = S().elements.slice(n0).map((e) => e.id);
  if (added.length > 1) { sel = added; drawSelection(); updateRibbon(); }
  return true;
}
// ---------- 다른 곳(웹·워드·한글 등)에서 복사한 표·번호 목록을 서식 살려 붙이기 (2026-12-18 사용자) ----------
// 표 → 표 개체(칸은 글자만). 번호·글머리 목록 → "1. ", "• "를 앞에 붙이고 내어쓰기한 줄, 굵게·기울임·밑줄·취소선 유지. 색·글꼴·배경은 버림(웹 화면 색이 딸려 오지 않게).
const parseHtml = (h) => new DOMParser().parseFromString(h || '', 'text/html');
const cellText = (td) => (td.innerText ?? td.textContent ?? '').replace(/\u00a0/g, ' ').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
function htmlTables(h) {
  if (!h || !/<table/i.test(h)) return [];
  const d = parseHtml(h);
  return [...d.querySelectorAll('table')].filter((t) => !t.parentElement.closest('table')).map((t) => {
    const rows = [...t.rows].map((tr) => {
      const out = [];
      for (const td of tr.cells) { out.push(cellText(td)); for (let k = 1; k < Math.min(td.colSpan || 1, 20); k++) out.push(''); }
      return out;
    }).filter((r) => r.length);
    const cols = Math.max(0, ...rows.map((r) => r.length));
    rows.forEach((r) => { while (r.length < cols) r.push(''); });
    return { rows, header: !!t.querySelector('th, thead') || true };
  }).filter((t) => t.rows.length && t.rows[0].length);
}
function cleanPastedHtml(h, noTables, keepTables) {
  const d = parseHtml(h);
  const body = d.body;
  body.querySelectorAll('script,style,meta,link,title,template,svg,img,button,input,noscript').forEach((n) => n.remove());
  if (noTables) body.querySelectorAll('table').forEach((n) => n.remove());
  const BLOCKS = new Set(['P', 'DIV', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'BLOCKQUOTE', 'PRE', 'SECTION', 'ARTICLE', 'HEADER', 'FOOTER', 'TR', 'DT', 'DD', 'FIGCAPTION']);
  const lines = [];   // {html, indent, mark}
  let line = null;
  const startLine = (indent = 0, mark = '', big = 0) => { line = { html: '', indent, mark, big }; lines.push(line); };
  const onlyMark = () => line && line.mark && !line.html.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim();
  const endLine = () => { line = null; };
  const inline = (s) => { if (!line) startLine(); line.html += s; };
  const walk = (node, st, depth) => {
    for (const ch of node.childNodes) {
      if (ch.nodeType === 3) {
        const t = ch.nodeValue.replace(/[\r\n\t]+/g, ' ');
        if (!t.trim() && !line) continue;
        let x = esc(t);
        if (st.s) x = `<s>${x}</s>`; if (st.u) x = `<u>${x}</u>`; if (st.i) x = `<i>${x}</i>`; if (st.b) x = `<b>${x}</b>`;
        inline(x); continue;
      }
      if (ch.nodeType !== 1) continue;
      const tag = ch.tagName, s = { ...st }, cs = ch.style;
      if (tag === 'B' || tag === 'STRONG' || /^H\d$/.test(tag) || tag === 'TH') s.b = true;
      if (tag === 'I' || tag === 'EM') s.i = true;
      if (tag === 'U' || tag === 'INS') s.u = true;
      if (tag === 'S' || tag === 'STRIKE' || tag === 'DEL') s.s = true;
      if (cs) {
        if (cs.fontWeight === 'bold' || +cs.fontWeight >= 600) s.b = true;
        if (cs.fontWeight === 'normal' || (+cs.fontWeight && +cs.fontWeight < 600)) s.b = false;
        if (cs.fontStyle === 'italic') s.i = true;
        const td = cs.textDecorationLine || cs.textDecoration || '';
        if (td.includes('underline')) s.u = true;
        if (td.includes('line-through')) s.s = true;
      }
      if (tag === 'BR') { if (!line) startLine(depth); endLine(); continue; }
      if (tag === 'OL' || tag === 'UL') {
        endLine();
        let n = tag === 'OL' ? (parseInt(ch.getAttribute('start'), 10) || 1) : 0;
        for (const li of ch.children) {
          if (li.tagName !== 'LI') { walk({ childNodes: [li] }, s, depth + 1); continue; }
          const v = parseInt(li.getAttribute('value'), 10); if (tag === 'OL' && v) n = v;
          startLine(depth + 1, tag === 'OL' ? `${n++}. ` : '• ');
          walk(li, s, depth + 1);
          endLine();
        }
        continue;
      }
      if (tag === 'TABLE' && keepTables) {   // 원고 글 안에 그대로 넣는 간단한 표 (칸은 글자만)
        endLine();
        const rows = [...ch.rows].map((tr, r) => `<tr>${[...tr.cells].map((td) => `<td style="border:1px solid #b8b2a7;padding:2px 6px;vertical-align:top${r === 0 && (td.tagName === 'TH' || ch.querySelector('thead')) ? ';font-weight:700;background:#f1ede6' : ''}"${td.colSpan > 1 ? ` colspan="${td.colSpan}"` : ''}>${esc(cellText(td)).replace(/\n/g, '<br>')}</td>`).join('')}</tr>`).join('');
        lines.push({ raw: `<table style="border-collapse:collapse;width:100%;margin:4px 0">${rows}</table>`, indent: 0, mark: '', html: 'x' });
        continue;
      }
      if (tag === 'TD' || tag === 'TH') { walk(ch, s, depth); inline(' '); continue; }
      if (tag === 'HR') { endLine(); startLine(depth, '', 0); line.html = '<span style="color:#999">────────────</span>'; endLine(); continue; }
      if (tag === 'BLOCKQUOTE') { endLine(); walk(ch, s, depth + 1); endLine(); continue; }   // 인용은 한 단계 들여쓰기
      if (BLOCKS.has(tag) || tag === 'LI') {
        // 목록 한 칸 안의 첫 문단(<li><p>…</p></li>)은 번호·• 와 같은 줄에 (2026-12-18: •가 따로 한 줄을 차지하던 문제)
        if (onlyMark()) { walk(ch, s, depth); endLine(); continue; }
        endLine();
        const hm = /^H([1-3])$/.exec(tag);
        startLine(depth, '', hm ? 4 - +hm[1] : 0);   // 목록 안 둘째 문단은 같은 들여쓰기(번호 없이), 큰 제목은 글자를 조금 크게
        walk(ch, s, depth); endLine(); continue;
      }
      walk(ch, s, depth);
    }
  };
  walk(body, {}, 0);
  // 줄 앞뒤 빈칸 정리, 빈 줄은 연속 하나만
  const out = [];
  for (const l of lines) {
    if (l.raw) { out.push(l); continue; }
    const html = l.html.replace(/^(\s|&nbsp;)+|(\s|&nbsp;)+$/g, '');
    const empty = !html.replace(/<[^>]+>/g, '').trim();
    if (empty && !l.mark && (!out.length || out[out.length - 1].empty)) continue;
    if (empty && !l.mark && l.indent) continue;   // 목록 안 빈 문단은 버림
    out.push({ ...l, html, empty: empty && !l.mark });
  }
  while (out.length && out[out.length - 1].empty) out.pop();
  if (!out.length) return '';
  return out.map((l) => {
    if (l.empty) return '<div><br></div>';
    if (l.raw) return l.raw;
    const html = l.big ? `<span style="font-size:${[1, 1.12, 1.25, 1.4][l.big]}em">${l.html}</span>` : l.html;
    if (!l.indent) return `<div>${html}</div>`;
    const pad = 1.5 * l.indent;   // 목록은 내어쓰기: 둘째 줄부터 글이 번호 뒤에 맞춰짐
    if (!l.mark) return `<div style="padding-left:${pad}em">${html}</div>`;
    return `<div style="padding-left:${pad}em;text-indent:-1.5em">${esc(l.mark)}${html}</div>`;
  }).join('');
}
// 글 상자를 고치는 중에 여러 줄 서식을 붙일 때: 지금 줄이 비었으면 그 자리, 아니면 지금 줄 다음에 줄 단위로 넣음
// (execCommand로 넣으면 첫 줄이 앞줄에 붙고 앞줄 서식이 딸려 옴)
function insertBlocksAtCaret(html) {
  const s = getSelection();
  let inner = s.rangeCount ? (s.anchorNode?.nodeType === 1 ? s.anchorNode : s.anchorNode?.parentElement)?.closest('.txt-inner[contenteditable="true"], td[contenteditable="true"]') : null;
  if (!inner) { restoreRange(); inner = document.querySelector('.txt-inner[contenteditable="true"], td[contenteditable="true"]'); }
  if (!inner) return;
  if (inner.tagName === 'TD') { document.execCommand('insertText', false, parseHtml(html).body.innerText); return; }   // 표 칸은 글자만
  const tmp = document.createElement('div'); tmp.innerHTML = html;
  const blocks = [...tmp.childNodes];
  let line = s.rangeCount ? s.getRangeAt(0).endContainer : null;
  while (line && line.parentNode !== inner) line = line.parentNode;
  const lineEmpty = line && !(line.textContent || '').trim() && !line.querySelector?.('img');
  if (line && lineEmpty) line.replaceWith(...blocks);
  else if (line) line.after(...blocks);
  else inner.append(...blocks);
  const last = blocks[blocks.length - 1];
  if (last) { const r = document.createRange(); r.selectNodeContents(last); r.collapse(false); s.removeAllRanges(); s.addRange(r); }
}
// 붙일 HTML에 살릴 만한 서식(목록·굵게 등·여러 줄 블록)이 있는지
const richHtml = (h) => !!h && /<(ol|ul|li|b|strong|em|i|u|s|del|h\d|blockquote|hr)[\s>/]|font-weight\s*:\s*(bold|[6-9]00)|font-style\s*:\s*italic|text-decoration[^;"]*(underline|line-through)/i.test(h);
// 비어 있는 본문 개체 틀(텍스트를 입력하세요)이 있으면 그 자리에 붙임 — 틀은 치우고 같은 자리·폭으로
const emptyBodyPh = () => S().elements.find((e) => e.type === 'text' && e.ph && e.role !== 'title' && isEmptyHtml(e.html));
function addInPlace(el, ph) {
  if (editing) finishEdit();
  change(() => {
    if (ph) { const i = S().elements.findIndex((e) => e.id === ph.id); if (i >= 0) S().elements.splice(i, 1); }
    S().elements.push(el); sel = [el.id];
  });
}
function insertPastedTable(t, ph, area) {   // area = {x,y,w} 글 아래에 붙일 자리 (없으면 틀 자리나 가운데)
  const rows = t.rows, cols = rows[0].length;
  const len = Array(cols).fill(2);
  rows.forEach((r) => r.forEach((c, i) => { len[i] = Math.max(len[i], Math.min(40, Math.max(...c.split('\n').map((x) => x.length)))); }));
  const colW = len.map((n) => Math.max(1, Math.round(Math.sqrt(n) * 10) / 10));
  const box = area || ph;
  const w = box ? box.w : round(doc.w * 0.86);
  const el = { id: uid(), type: 'table', x: box ? box.x : round((doc.w - w) / 2), y: 30, w, h: rows.length * 20, rot: 0, cells: rows.map((r) => [...r]), colW, size: 16, header: t.header };
  // 실제로 그려 보고 높이를 맞춤. 슬라이드보다 크면 글자를 줄임 (최소 9)
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:-99999px;top:0;visibility:hidden';
  document.body.appendChild(host);
  for (const size of [16, 14, 12, 11, 10, 9]) {
    el.size = size; el.h = rows.length * 10;
    host.replaceChildren(renderSlide(doc, { ...S(), elements: [el] }, {}));
    const tb = host.querySelector('table');
    el.h = round(Math.max(rows.length * size * 1.6, tb ? tb.offsetHeight : 0));
    if (el.h <= (box ? doc.h - box.y - 20 : doc.h - 60)) break;
  }
  host.remove();
  if (area && el.h > doc.h - area.y - 10) return null;   // 글 아래에 안 들어감 → 부르는 쪽이 새 슬라이드에
  el.y = box && el.h <= doc.h - box.y - 20 ? box.y : round(Math.max(20, (doc.h - el.h) / 2));
  addInPlace(el, ph);
  return el;
}
// 다른 곳에서 복사한 HTML 붙이기. 붙였으면 true
function pasteRichHtml(h) {
  const tables = htmlTables(h);
  // 원고 슬라이드: 글상자를 따로 만들지 않고 원고 글 안에 (표도 글 안 표로)
  const fe = !tplMode && flowEl(S());
  if (fe && (!editing || editing === fe.id) && (tables.length || richHtml(h))) {
    const html = cleanPastedHtml(h, false, true);
    if (!html) return false;
    if (!editing) { startEdit(fe.id); caretToEnd(fe.id); }
    insertBlocksAtCaret(html); syncEdit(); markDirty(); scheduleThumb(); scheduleFlow();
    return true;
  }
  const html = tables.length || richHtml(h) ? cleanPastedHtml(h, true) : '';
  const hasText = !!html && !!html.replace(/<[^>]+>/g, '').replace(/&nbsp;|[─\s]/g, '');
  if (!tables.length && !hasText) return false;
  let textEl = null;
  if (hasText) {
    if (editing) {
      insertBlocksAtCaret(html);
      if (!tables.length) return true;
      textEl = findEl(editing); syncEdit(); finishEdit();
      const n = nodeOf(textEl.id); if (n) autoGrow(textEl, n);
    } else textEl = pasteTextBox(html);
  } else if (editing) finishEdit();
  // 표: 글이 있으면 글 바로 아래, 안 들어가면 다음 새 슬라이드에
  const ids = [];
  for (const t of tables) {
    let el = null;
    if (textEl) {
      const below = { x: textEl.x, y: round(textEl.y + textEl.h + 12), w: textEl.w };
      el = below.y < doc.h - 60 ? insertPastedTable(t, null, below) : null;
      if (!el) { addSlide(); el = insertPastedTable(t, emptyBodyPh()); }
    } else el = insertPastedTable(t, ids.length === 0 && tables.length === 1 ? emptyBodyPh() : null);
    if (el) { ids.push(el.id); textEl = findEl(el.id); }
  }
  if (ids.length) { sel = [ids[ids.length - 1]]; drawSelection(); updateRibbon(); }
  if (tables.length) toast(hasText ? `글과 표 ${tables.length}개를 붙였어요` : tables.length > 1 ? `표 ${tables.length}개를 붙였어요` : '표를 붙였어요');
  return true;
}
// 서식 있는 글을 새 글 상자로 (비어 있는 본문 틀이 있으면 그 자리)
function pasteTextBox(html) {
  const ph = emptyBodyPh();
  const el = ph ? newTextBox(ph.x, ph.y, ph.w, 40) : newTextBox(doc.w * 0.08, doc.h * 0.12, doc.w * 0.84, 40);
  el.html = html;
  if (ph) { el.size = ph.size; for (const k of ['font', 'color']) if (ph[k] != null) el[k] = ph[k]; }
  addInPlace(el, ph);
  const n = nodeOf(el.id), real = findEl(el.id);
  if (n && real) {
    autoGrow(real, n);
    // 슬라이드 밖으로 넘치면 글자를 조금씩 줄임 (최소 11)
    while (real.y + real.h > doc.h - 8 && real.size > 11) { real.size--; applyElStyles(doc, real, n); autoGrow(real, n); }
    markDirty(); drawSelection(); scheduleThumb();
  }
  return real || el;
}
async function paste() {
  const c = await window.api.clipboardRead();
  if (c.html && !(c.text || '').startsWith(CLIP_MARK) && pasteRichHtml(c.html)) return;
  if (editing) {
    // 글 상자 안에서도 글자가 없고 그림만 있으면 그림을 슬라이드에 붙임
    if (!c.text && await pasteImages(c)) return;
    restoreRange(); if (c.text && !c.text.startsWith(CLIP_MARK)) document.execCommand('insertText', false, c.text); return;
  }
  if (c.text && c.text.startsWith(CLIP_MARK)) {
    let data; try { data = JSON.parse(c.text.slice(CLIP_MARK.length)); } catch { return; }
    if (data.slides) {
      change(() => { for (const s of data.slides) { s.id = uid(); s.elements.forEach((e) => (e.id = uid())); doc.slides.splice(cur + 1, 0, s); cur++; } sel = []; });
      return;
    }
    change(() => {
      const added = data.elements.map((e) => {
        const n = { ...e, id: uid() };
        while (S().elements.some((o) => Math.abs(o.x - n.x) < 1 && Math.abs(o.y - n.y) < 1 && o.type === n.type)) { n.x += 12; n.y += 12; }
        return n;
      });
      S().elements.push(...added); sel = added.map((a) => a.id);
    });
    return;
  }
  if (await pasteImages(c)) return;
  if (!c.text) { toast('붙여넣을 내용이 없어요 (그림·글자를 먼저 복사해 주세요)'); return; }
  const fe = !tplMode && flowEl(S());
  if (fe) {   // 원고: 글상자 없이 원고 끝에 이어서
    startEdit(fe.id); caretToEnd(fe.id);
    insertBlocksAtCaret(c.text.split(/\r?\n/).map((l) => `<div>${esc(l) || '<br>'}</div>`).join(''));
    syncEdit(); markDirty(); scheduleThumb(); scheduleFlow();
    return;
  }
  if (c.text) {
    const el = newTextBox(doc.w * 0.2, doc.h * 0.4, doc.w * 0.6, 40);
    el.html = c.text.split(/\r?\n/).map((l) => `<div>${esc(l) || '<br>'}</div>`).join('');
    addElement(el);
    const n = nodeOf(el.id), real = findEl(el.id); if (n && real) { autoGrow(real, n); drawSelection(); scheduleThumb(); }
  }
}

// ---------- 팝업 메뉴 ----------
function openPopup(anchor, build, at, id = 'popup') {
  const p = $(id);
  if (id === 'popup') closePopup2();
  p.innerHTML = ''; p.className = 'popup';
  build(p);
  p.classList.remove('hidden');
  let x, y, top;
  if (at) { ({ x, y } = at); top = y; }
  else { const r = anchor.getBoundingClientRect(); x = r.left; y = r.bottom + 2; top = r.top; }
  const pw = p.offsetWidth, ph = p.offsetHeight;
  if (at?.flipX != null && x + pw > innerWidth - 4) x = at.flipX - pw + 2;
  p.style.left = clamp(x, 4, innerWidth - pw - 4) + 'px';
  p.style.top = (y + ph > innerHeight - 4 ? Math.max(4, at?.flipX != null ? innerHeight - ph - 4 : top - ph - 2) : y) + 'px';
}
function closePopup() {
  $('popup').classList.add('hidden'); closePopup2();
  openMenuName = null;
  document.querySelectorAll('.mb-item.open').forEach((x) => x.classList.remove('open'));
}
function closePopup2() { $('popup2').classList.add('hidden'); document.querySelectorAll('#popup .mi.sub.open').forEach((x) => x.classList.remove('open')); }
function mi(label, fn, o = {}) {
  const b = document.createElement('button');
  b.className = 'mi' + (o.on ? ' on' : '');
  b.innerHTML = `<span class="ck">${o.check ? '✓' : ''}</span><span>${label}</span>` + (o.key ? `<span class="key">${o.key}</span>` : '');
  if (o.disabled) b.disabled = true;
  b.onclick = () => { closePopup(); fn(); };
  b.onmouseenter = () => { if (!b.closest('#popup2')) closePopup2(); };
  return b;
}
// 하위 메뉴: 마우스를 올리면 옆에 열림
function sub(label, build) {
  const b = document.createElement('button');
  b.className = 'mi sub';
  b.innerHTML = `<span class="ck"></span><span>${label}</span><span class="key">▸</span>`;
  const open = () => {
    if (b.classList.contains('open') && !$('popup2').classList.contains('hidden')) return;
    const r = b.getBoundingClientRect();
    openPopup(null, build, { x: r.right - 2, y: r.top - 5, flipX: r.left }, 'popup2');
    b.parentElement.querySelectorAll('.mi.sub.open').forEach((x) => x.classList.remove('open'));
    b.classList.add('open');
  };
  b.onmouseenter = open; b.onclick = open;
  return b;
}
const hr = () => document.createElement('hr');
const ptitle = (t) => { const d = document.createElement('div'); d.className = 'ptitle'; d.textContent = t; return d; };

const BASE = ['#000000', '#FFFFFF', '#44546A', '#E7E6E6', '#4472C4', '#ED7D31', '#A5A5A5', '#FFC000', '#5B9BD5', '#70AD47'];
const STD = ['#C00000', '#FF0000', '#FFC000', '#FFFF00', '#92D050', '#00B050', '#00B0F0', '#0070C0', '#002060', '#7030A0'];
let colorInput = null;
function colorMenu(anchor, onPick, o = {}) { openPopup(anchor, (p) => colorItems(p, onPick, o)); }
function colorItems(p, onPick, o = {}) {
  const sw = (colors) => {
    const g = document.createElement('div'); g.className = 'swatches';
    for (const c of colors) {
      const b = document.createElement('button'); b.className = 'swatch'; b.style.background = c; b.title = c;
      b.onclick = () => { closePopup(); onPick(c); };
      g.appendChild(b);
    }
    p.appendChild(g);
  };
  const t = theme(doc);
  p.appendChild(ptitle('테마 색'));
  sw([t.bg, t.title, t.text, t.accent, shade(t.accent, 0.5), shade(t.accent, -0.4), BASE[4], BASE[5], BASE[7], BASE[9]]);
  sw(BASE);
  for (const a of [0.8, 0.6, 0.4, -0.25, -0.5]) sw(BASE.map((c) => (c === '#000000' && a > 0 ? shade(c, a * 0.6) : c === '#FFFFFF' && a > 0 ? shade(c, -a * 0.3) : shade(c, a))));
  p.appendChild(ptitle('표준 색'));
  sw(STD);
  p.appendChild(hr());
  if (o.none) p.appendChild(mi(o.none, () => onPick('none')));
  if (o.auto) p.appendChild(mi(o.auto, () => onPick(null)));
  p.appendChild(mi('다른 색…', () => {
    if (!colorInput) { colorInput = document.createElement('input'); colorInput.type = 'color'; colorInput.style.cssText = 'position:fixed;left:-100px;top:0'; document.body.appendChild(colorInput); }
    colorInput.onchange = () => onPick(colorInput.value.toUpperCase());
    colorInput.click();
  }));
  if (o.bottom) o.bottom(p);
}

// 템플릿 목록 (실제 모양 미리 보기)
function layoutGrid(p, fn) {
  p.appendChild(ptitle('슬라이드 템플릿'));
  const g = document.createElement('div'); g.className = 'layout-grid';
  const d = { w: templates.w, h: templates.h, theme: doc.theme };
  const sc = 104 / d.w;
  for (const t of templates.slides) {
    const b = document.createElement('button');
    b.className = 'layout-card';
    const f = document.createElement('div'); f.className = 'lc-frame';
    f.style.height = d.h * sc + 'px';
    const r = renderSlide(d, t, { showPlaceholders: true });
    Object.assign(r.style, { transform: `scale(${sc})`, transformOrigin: '0 0', position: 'absolute', left: '0', top: '0' });
    f.appendChild(r);
    b.appendChild(f);
    b.insertAdjacentHTML('beforeend', `<span>${esc(t.name || '')}</span>`);
    b.onclick = () => { closePopup(); fn(t.id); };
    b.onmouseenter = () => { if (!b.closest('#popup2')) closePopup2(); };
    g.appendChild(b);
  }
  p.appendChild(g);
  if (!tplMode) { p.appendChild(hr()); p.appendChild(mi('슬라이드 템플릿 편집…', enterTemplateMode)); }
}
function tableGrid(p) {
  const t = ptitle('표 삽입'); p.appendChild(t);
  const g = document.createElement('div'); g.className = 'table-grid';
  for (let r = 0; r < 8; r++) for (let c = 0; c < 10; c++) {
    const s = document.createElement('span'); s.dataset.r = r; s.dataset.c = c;
    s.onmouseenter = () => { g.querySelectorAll('span').forEach((x) => x.classList.toggle('on', +x.dataset.r <= r && +x.dataset.c <= c)); t.textContent = `표 ${c + 1}×${r + 1}`; };
    s.onclick = () => { closePopup(); insertTable(r + 1, c + 1); };
    g.appendChild(s);
  }
  p.appendChild(g);
}
function shapeGrid(p) {
  p.appendChild(ptitle('도형 (고른 뒤 슬라이드에 끌어서 그리기)'));
  const g = document.createElement('div'); g.className = 'shape-grid';
  for (const [k, l] of SHAPES) {
    const b = document.createElement('button');
    b.innerHTML = shapeIcon(k); b.title = l;
    b.onclick = () => { closePopup(); setInsertMode({ type: 'shape', shape: k }); };
    g.appendChild(b);
  }
  p.appendChild(g);
}
function arrangeItems(p) {
  const none = !sel.length;
  p.appendChild(ptitle('개체 순서'));
  p.appendChild(mi('맨 앞으로 가져오기', () => arrange('front'), { disabled: none }));
  p.appendChild(mi('앞으로 가져오기', () => arrange('forward'), { disabled: none }));
  p.appendChild(mi('뒤로 보내기', () => arrange('backward'), { disabled: none }));
  p.appendChild(mi('맨 뒤로 보내기', () => arrange('back'), { disabled: none }));
  p.appendChild(ptitle(sel.length > 1 ? '맞춤 (선택한 개체끼리)' : '맞춤 (슬라이드에)'));
  for (const [op, l] of [['left', '왼쪽 맞춤'], ['hcenter', '가운데 맞춤'], ['right', '오른쪽 맞춤'], ['top', '위쪽 맞춤'], ['vmiddle', '중간 맞춤'], ['bottom', '아래쪽 맞춤']]) p.appendChild(mi(l, () => arrange(op), { disabled: none }));
  p.appendChild(mi('가로 간격 동일하게', () => arrange('distH'), { disabled: sel.length < 3 }));
  p.appendChild(mi('세로 간격 동일하게', () => arrange('distV'), { disabled: sel.length < 3 }));
  p.appendChild(ptitle('회전'));
  p.appendChild(mi('오른쪽으로 90° 회전', () => arrange('rotR'), { disabled: none }));
  p.appendChild(mi('왼쪽으로 90° 회전', () => arrange('rotL'), { disabled: none }));
}
function strokeWItems(p) {
  const cw = selEls()[0]?.strokeW;
  p.appendChild(ptitle('두께'));
  for (const v of [0.25, 0.5, 0.75, 1, 1.5, 2.25, 3, 4.5, 6]) {
    p.appendChild(mi(`<span style="display:inline-block;width:60px;border-top:${Math.max(v, 0.5) * 1.3}px solid #333;vertical-align:middle"></span> ${v}pt`,
      () => { if (sel.length) change(() => selEls().forEach((el) => { el.strokeW = v; if (el.stroke === 'none') el.stroke = null; })); }, { check: v === cw }));
  }
  p.appendChild(hr());
  const dashed = selEls()[0]?.dash;
  p.appendChild(mi(dashed ? '실선으로' : '점선으로', () => { if (sel.length) change(() => selEls().forEach((el) => (el.dash = !dashed))); }));
}
function valignItems(p) {
  const v0 = textTargets()[0]?.valign || 'top';
  for (const [v, l] of [['top', '위쪽 맞춤'], ['middle', '가운데 맞춤'], ['bottom', '아래쪽 맞춤']]) p.appendChild(mi(l, () => setProp('valign', v), { check: v === v0 }));
}
function spacingItems(p) {
  const v0 = textTargets()[0]?.spacing || 1;
  for (const v of [1, 1.15, 1.5, 2, 2.5, 3]) p.appendChild(mi(String(v), () => setProp('spacing', v), { check: v === v0 }));
}
function transItems(p) {
  const t0 = S().transition || { type: 'none', dur: 0.7 };
  for (const [k, l] of TRANSITIONS) p.appendChild(mi(l, () => { change(() => (S().transition = { type: k, dur: t0.dur ?? 0.7 })); if (k !== 'none') previewTransition(); }, { check: t0.type === k }));
  p.appendChild(hr());
  p.appendChild(mi(`기간: ${t0.dur ?? 0.7}초…`, async () => {
    const v = await askText('화면 전환 기간 (초)', String(t0.dur ?? 0.7));
    if (v != null && +v > 0) change(() => (S().transition = { ...(S().transition || { type: 'none' }), dur: clamp(+v, 0.1, 10) }));
  }));
  p.appendChild(mi('미리 보기', previewTransition));
  p.appendChild(mi('모든 슬라이드에 적용', CMD.transAll));
}
function phItems(p) {
  p.appendChild(mi('제목 개체 틀', () => addPlaceholder('title')));
  p.appendChild(mi('본문 개체 틀 (글머리 기호)', () => addPlaceholder('body')));
  p.appendChild(mi('텍스트 개체 틀', () => addPlaceholder('text')));
}
function layoutMenu(anchor, fn, at) { openPopup(anchor, (p) => layoutGrid(p, fn), at); }

function elementMenu(x, y, td) {
  const el = selEls()[0], at = toSlide({ clientX: x, clientY: y });
  openPopup(null, (p) => {
    p.appendChild(mi('잘라내기', () => copySel(true), { key: 'Ctrl+X' }));
    p.appendChild(mi('복사', () => copySel(false), { key: 'Ctrl+C' }));
    p.appendChild(mi('붙여넣기', paste, { key: 'Ctrl+V' }));
    p.appendChild(mi('복제', duplicateSel, { key: 'Ctrl+D' }));
    p.appendChild(mi('삭제', deleteSel, { key: 'Delete' }));
    p.appendChild(hr());
    if (el && canEdit(el) && sel.length === 1) p.appendChild(mi('텍스트 편집', () => startEdit(el.id, null, null, true), { key: 'F2' }));
    if (el && el.type === 'table' && td) {
      const r = +td.dataset.r, c = +td.dataset.c;
      p.appendChild(mi('위에 행 삽입', () => tableOp(el, 'rowAbove', r, c)));
      p.appendChild(mi('아래에 행 삽입', () => tableOp(el, 'rowBelow', r, c)));
      p.appendChild(mi('왼쪽에 열 삽입', () => tableOp(el, 'colLeft', r, c)));
      p.appendChild(mi('오른쪽에 열 삽입', () => tableOp(el, 'colRight', r, c)));
      p.appendChild(mi('행 삭제', () => tableOp(el, 'delRow', r, c)));
      p.appendChild(mi('열 삭제', () => tableOp(el, 'delCol', r, c)));
      p.appendChild(mi(el.header === false ? '머리글 행 켜기' : '머리글 행 끄기', () => tableOp(el, 'header', r, c)));
      p.appendChild(hr());
    }
    if (el && el.type === 'image') {
      p.appendChild(mi('원래 비율로', () => change(() => {
        const img = nodeOf(el.id)?.querySelector('img'); if (!img) return;
        el.h = round(el.w * (img.naturalHeight / img.naturalWidth));
      })));
      p.appendChild(mi('투명도…', async () => {
        const v = await askText('투명도 (0 = 불투명, 100 = 완전히 투명)', String(Math.round((1 - (el.opacity ?? 1)) * 100)));
        if (v != null && !isNaN(+v)) change(() => (el.opacity = clamp(1 - +v / 100, 0, 1)));
      }));
      p.appendChild(hr());
    }
    if (tplMode && el && el.type === 'text' && sel.length === 1) {
      p.appendChild(mi(el.ph ? '개체 틀 해제 (그냥 글 상자로)' : '개체 틀로 지정', () => togglePlaceholder(el)));
      if (el.ph) p.appendChild(mi('안내 문구 바꾸기…', () => editPlaceholderHint(el)));
      if (el.ph) p.appendChild(mi('제목 개체 틀', () => change(() => { if (el.role === 'title') delete el.role; else el.role = 'title'; }), { check: el.role === 'title' }));
      p.appendChild(hr());
    }
    p.appendChild(mi('맨 앞으로 가져오기', () => arrange('front')));
    p.appendChild(mi('맨 뒤로 보내기', () => arrange('back')));
    if (!flowEl(S())) { p.appendChild(hr()); p.appendChild(mi('여기에 새 텍스트 상자', () => textBoxAt(at))); }
  }, { x, y });
}
function slideMenu(x, y) {
  openPopup(null, (p) => {
    if (tplMode) {
      p.appendChild(mi('새 템플릿', () => addSlide(), { key: 'Ctrl+N' }));
      p.appendChild(mi('템플릿 복제', dupSlide));
      p.appendChild(mi('템플릿 삭제', deleteSlide));
      p.appendChild(mi('이름 바꾸기…', renameTemplate));
      return;
    }
    p.appendChild(mi('새 슬라이드', () => addSlide(), { key: 'Ctrl+N' }));
    if (!flowEl(S())) p.appendChild(mi('이 슬라이드를 원고 형식으로 바꾸기', toManuscript));
    p.appendChild(mi('슬라이드 복제', dupSlide));
    p.appendChild(mi('슬라이드 삭제', deleteSlide));
    p.appendChild(hr());
    p.appendChild(mi('잘라내기', () => { focusArea = 'thumbs'; sel = []; copySel(true); }));
    p.appendChild(mi('복사', () => { focusArea = 'thumbs'; sel = []; copySel(false); }));
    p.appendChild(mi('붙여넣기', paste));
    p.appendChild(hr());
    const rc = runOf(cur);
    p.appendChild(sub('🗂 카드 (여러 장 묶기)', (q) => {
      q.appendChild(mi(rc.card ? '아래 슬라이드도 이 카드에 넣기' : '아래 슬라이드와 한 카드로 묶기', cardJoinNext));
      if (rc.card) {
        q.appendChild(mi('카드 제목 바꾸기…', () => renameCard(rc.card)));
        q.appendChild(mi(openCards.has(rc.card) ? '카드 접기' : '카드 펼치기', () => toggleCard(rc.card)));
        q.appendChild(mi('이 슬라이드만 카드에서 빼기', cardTakeOut));
        q.appendChild(mi('카드 풀기 (묶음만 없앰)', cardUngroup));
      }
      q.appendChild(ptitle('슬라이드를 끌어 다른 슬라이드 가운데에 놓아도 묶여요'));
    }));
    p.appendChild(hr());
    p.appendChild(mi(S().hidden ? '슬라이드 숨기기 취소' : '슬라이드 숨기기', toggleHidden));
    p.appendChild(mi(`휴지통…${doc.trash?.length ? ` (${doc.trash.length})` : ''}`, openTrash));
    p.appendChild(mi('다른 창에 띄우기 (분할 보기)', () => splitShow(S().id, altCurOf(S()))));
    p.appendChild(sub('레이아웃 바꾸기', (q) => layoutGrid(q, applyLayout)));
  }, { x, y });
}
function stageMenu(x, y) {
  const at = toSlide({ clientX: x, clientY: y });
  openPopup(null, (p) => {
    if (flowEl(S())) p.appendChild(mi('다음 쪽 넣기', insertPageBreak, { key: 'Ctrl+Enter' }));
    else p.appendChild(mi('여기에 새 텍스트 상자', () => textBoxAt(at)));
    p.appendChild(hr());
    p.appendChild(mi('붙여넣기', paste, { key: 'Ctrl+V' }));
    p.appendChild(hr());
    p.appendChild(mi('새 슬라이드', () => addSlide(), { key: 'Ctrl+N' }));
    if (!tplMode) p.appendChild(sub('레이아웃 바꾸기', (q) => layoutGrid(q, applyLayout)));
    p.appendChild(mi('눈금선', () => { showGrid = !showGrid; renderStage(); }, { check: showGrid }));
  }, { x, y });
}
// 우클릭한 자리에 텍스트 상자를 만들고 바로 입력 (슬라이드 밖이면 안쪽으로 당김)
function textBoxAt(at) {
  if (insertMode) setInsertMode(null);
  const w = 240, h = 30;
  const x = Math.max(0, Math.min(at.x, doc.w - w)), y = Math.max(0, Math.min(at.y, doc.h - h));
  const el = newTextBox(x, y, w, h);
  addElement(el, true);
  autoGrow(el, nodeOf(el.id)); drawSelection();
}
function toggleHidden() { change(() => (S().hidden = !S().hidden)); }

// ---------- 슬라이드 쇼 ----------
function runTransition(nw, old, t) {
  const type = t?.type || 'none';
  const opt = { duration: (t?.dur ?? 0.7) * 1000, easing: 'ease-in-out', fill: 'both' };
  let a = null;
  if (type === 'fade') a = nw.animate([{ opacity: 0 }, { opacity: 1 }], opt);
  if (type === 'push') { old?.animate([{ transform: 'none' }, { transform: 'translateX(-100%)' }], opt); a = nw.animate([{ transform: 'translateX(100%)' }, { transform: 'none' }], opt); }
  if (type === 'wipe') a = nw.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], opt);
  if (type === 'cover') a = nw.animate([{ transform: 'translateX(100%)' }, { transform: 'none' }], opt);
  if (type === 'zoom') a = nw.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'none', opacity: 1 }], opt);
  if (type === 'split') a = nw.animate([{ clipPath: 'inset(0 50% 0 50%)' }, { clipPath: 'inset(0 0 0 0)' }], opt);
  return a ? a.finished.catch(() => {}) : Promise.resolve();
}
const TRANSITIONS = [['none', '없음', '∅'], ['fade', '밝기 변화', '◐'], ['push', '밀어내기', '⇐'], ['wipe', '닦아내기', '▷'], ['split', '나누기', '⇹'], ['cover', '덮기', '⇤'], ['zoom', '확대/축소', '⤢']];

function layoutShowLayer(wrap) {
  const W = innerWidth, H = innerHeight, s = Math.min(W / doc.w, H / doc.h);
  Object.assign(wrap.style, { left: (W - doc.w * s) / 2 + 'px', top: (H - doc.h * s) / 2 + 'px', width: doc.w * s + 'px', height: doc.h * s + 'px' });
  const r = wrap.querySelector('.slide-render');
  if (r) { r.style.transform = `scale(${s})`; r.style.transformOrigin = '0 0'; }
}
function startShow(fromCur) {
  if (editing) finishEdit();
  closePopup(); closeBackstage();
  // 원고가 여러 쪽이면 쪽마다 한 화면씩 {i: 슬라이드, p: 쪽}
  const list = doc.slides.flatMap((s, i) => (s.hidden ? [] : Array.from({ length: flowPageCount(doc, s) }, (_, p) => ({ i, p }))));
  if (!list.length) { toast('보여 줄 슬라이드가 없어요 (모두 숨김)'); return; }
  let pos = 0;
  if (fromCur) { pos = list.findIndex((x) => x.i >= cur); if (pos < 0) pos = list.length - 1; }
  show = { list, pos, end: false };
  $('showStage').innerHTML = '';
  $('show').classList.remove('hidden');
  window.api.setFullScreen(true);
  showRender(false);
  showCursor();
}
function showRender(animate) {
  const stage = $('showStage');
  stage.querySelectorAll('.show-blank').forEach((n) => n.remove());
  const old = stage.lastElementChild;
  let wrap;
  if (show.end) {
    wrap = document.createElement('div'); wrap.className = 'show-end';
    wrap.textContent = '슬라이드 쇼의 끝입니다. 클릭하면 끝납니다.';
  } else {
    const { i, p } = show.list[show.pos];
    wrap = document.createElement('div'); wrap.className = 'show-layer';
    wrap.appendChild(renderSlide(doc, doc.slides[i], { index: i, page: p }));
    layoutShowLayer(wrap);
  }
  [...stage.children].forEach((c) => { if (c !== old) c.remove(); });
  stage.appendChild(wrap);
  const it = show.end ? null : show.list[show.pos];
  const t = animate && it && it.p === 0 ? doc.slides[it.i].transition : null;   // 원고 다음 쪽은 전환 효과 없이
  if (!t || t.type === 'none') old?.remove();
  else runTransition(wrap, old, t).then(() => { if (old && old !== wrap) old.remove(); });
  $('showHint').textContent = show.end ? '' : `${show.pos + 1} / ${show.list.length}   ·   ← → 이동   ·   Esc 끝내기`;
}
function showNext() {
  if (!show) return;
  if (show.end) return endShow();
  if (show.pos < show.list.length - 1) { show.pos++; showRender(true); } else { show.end = true; showRender(false); }
}
function showPrev() {
  if (!show) return;
  if (show.end) { show.end = false; showRender(false); return; }
  if (show.pos > 0) { show.pos--; showRender(false); }
}
function endShow() {
  if (!show) return;
  const i = show.list[Math.min(show.pos, show.list.length - 1)].i;
  show = null;
  $('show').classList.add('hidden');
  $('showStage').innerHTML = '';
  window.api.setFullScreen(focusMode);
  goSlide(i);
}
let cursorTimer;
function showCursor() {
  $('show').classList.add('cursor');
  clearTimeout(cursorTimer);
  cursorTimer = setTimeout(() => $('show').classList.remove('cursor'), 2000);
}
function showBlank(color) {
  const stg = $('showStage');
  const ex = stg.querySelector('.show-blank');
  if (ex) { const same = ex.dataset.c === color; ex.remove(); if (same) return; }
  const d = document.createElement('div'); d.className = 'show-blank'; d.style.background = color; d.dataset.c = color;
  stg.appendChild(d);
}
function showKey(e) {
  const k = e.key;
  e.preventDefault();
  if (k === 'Escape') return endShow();
  const blank = $('showStage').querySelector('.show-blank');
  if (blank && !['b', 'B', 'w', 'W', '.', ','].includes(k)) { blank.remove(); return; }
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter', 'n', 'N'].includes(k)) return showNext();
  if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace', 'p', 'P'].includes(k)) return showPrev();
  if (k === 'Home') { show.end = false; show.pos = 0; return showRender(false); }
  if (k === 'End') { show.end = false; show.pos = show.list.length - 1; return showRender(false); }
  if (k === 'b' || k === 'B' || k === '.') return showBlank('#000');
  if (k === 'w' || k === 'W' || k === ',') return showBlank('#fff');
}

function previewTransition() {
  if (editing) finishEdit();
  const t = S().transition;
  if (!t || t.type === 'none') { toast('먼저 화면 전환 효과를 고르세요'); return; }
  const box = document.createElement('div');
  Object.assign(box.style, { position: 'absolute', inset: '0', overflow: 'hidden', zIndex: 5, background: '#000' });
  const mk = (s, i) => { const w = document.createElement('div'); w.style.cssText = 'position:absolute;inset:0'; w.appendChild(renderSlide(doc, s, { index: i })); return w; };
  const old = cur > 0 ? mk(doc.slides[cur - 1], cur - 1) : null;
  if (old) box.appendChild(old);
  const nw = mk(S(), cur);
  box.appendChild(nw);
  $('slide').appendChild(box);
  runTransition(nw, old, t).then(() => setTimeout(() => box.remove(), 150));
}

// ---------- 파일 ----------
// 자동 저장 (스크리브너처럼): 손을 멈추면 0.6초 뒤, 계속 치고 있어도 최소 2초마다 저장.
// 파일로 저장한 문서는 그 파일에도 바로 저장, 아직 파일이 없는 문서는 %APPDATA%\slidemaker\autosave.json에 보관.
// 창을 닫을 때도 마지막 내용을 저장한 뒤 닫힘 (main.js 'close').
let autoTimer = null, retryTimer = null, lastSave = 0, lastDocSize = 0, saveChain = Promise.resolve();
// "Error invoking remote method 'file-save': Error: …" 같은 앞머리를 떼고 이유만
const cleanErr = (e) => String(e?.message || e).replace(/^Error invoking remote method '[^']+': /, '').replace(/^Error: /, '');
function scheduleAutosave() {
  clearTimeout(autoTimer);
  // 보통은 쉬면 0.6초 뒤, 계속 쳐도 2초마다. 그림이 많아 5MB가 넘는 큰 파일은 쉬면 1.5초 뒤, 계속 쳐도 8초마다 (디스크가 쉴 틈 없이 바쁘지 않게)
  const big = lastDocSize > 5e6;
  autoTimer = setTimeout(autosaveNow, Date.now() - lastSave > (big ? 8000 : 2000) ? 0 : big ? 1500 : 600);
}
function autosaveNow() {
  clearTimeout(autoTimer);
  if (editing) syncEdit();
  lastSave = Date.now();
  if (tplMode) { templates = { w: doc.w, h: doc.h, slides: doc.slides }; dirty = false; return saveTemplates(); }
  const no = changeNo, path = filePath, wasDirty = dirty;
  const dj = JSON.stringify(doc);   // 큰 파일도 한 번만 글자로 바꿈
  lastDocSize = dj.length;
  const box = `{"doc":${dj},"filePath":${JSON.stringify(filePath)},"cur":${cur},"dirty":${dirty},${tabsBox()}}`;
  const fileText = path && wasDirty && !conflictBusy ? `{"app":"SlideMaker","v":1,"doc":${dj}}` : null;
  savingNow = true;
  saveChain = saveChain.then(async () => {
    await window.api.autosaveWrite(box);
    if (fileText) {
      await window.api.fileSave({ path, text: fileText });
      if (changeNo === no && filePath === path) dirty = false;
    }
    if (saveError) { saveError = ''; toast('다시 저장됐어요'); }
  }).catch((e) => {
    if (cleanErr(e) === 'CHANGED_OUTSIDE') { resolveConflict(); return; }
    // 저장이 막혀도(OneDrive 잠금·디스크 꽉 참·USB 뺌 등) 알리고 5초마다 다시 시도. 알림은 이유가 바뀔 때만.
    const msg = cleanErr(e);
    console.error(e);
    if (msg !== saveError) toast('저장이 막혔어요: ' + msg + ' — 계속 다시 시도할게요');
    saveError = msg;
    clearTimeout(retryTimer); retryTimer = setTimeout(() => { if (saveError) autosaveNow(); }, 5000);
  }).finally(() => { savingNow = false; updateTitle(); });
  return saveChain;
}
window.beforeAppUpdate = () => { localStorage.setItem('updateRestart', String(Date.now())); return autosaveNow(); };
// 어떤 식으로든 창이 닫히거나 새로고침되기 직전: 마지막 내용을 그 자리에서 저장
addEventListener('beforeunload', () => {
  try {
    if (editing) syncEdit();
    const r = tplMode || { doc, filePath, cur, dirty };
    window.api.saveSync({
      box: JSON.stringify({ doc: r.doc, filePath: r.filePath, cur: r.cur, dirty: r.dirty && !r.filePath }).slice(0, -1) + ',' + tabsBox() + '}',
      path: r.dirty ? r.filePath : null,
      fileText: r.dirty && r.filePath ? JSON.stringify({ app: 'SlideMaker', v: 1, doc: r.doc }) : null,
      layouts: tplMode ? JSON.stringify({ w: doc.w, h: doc.h, slides: doc.slides }) : null,
    });
  } catch (e) { console.error(e); }
});
window.api.onFlushNow?.(() => { autosaveNow(); });
// 예상 못 한 오류가 나면 일단 지금 내용을 바로 보관 (오류가 반복돼도 10초에 한 번만)
let lastErrSave = 0;
const saveOnError = (e) => { console.error('오류:', e?.message || e?.reason || e); if (Date.now() - lastErrSave > 10000) { lastErrSave = Date.now(); try { autosaveNow(); } catch {} } };
addEventListener('error', saveOnError);
addEventListener('unhandledrejection', saveOnError);
window.api.onFlushBeforeClose(async () => {
  try { await autosaveNow(); } finally { window.api.closeReady(); }
});

// ---------- 드롭박스로 데스크톱·노트북 같이 쓰기 (2026-12-16) ----------
const agoText = (ms) => (ms < 90e3 ? '방금' : `${Math.round(ms / 60e3)}분 전`);
let syncInfo = { on: false }, conflictBusy = false, presencePath, warnedOther = '';
// 제목이 바뀔 때마다 부름: 지금 연 파일을 "열려 있음"으로 알리고 지켜봄
function syncPresence() {
  if (filePath === presencePath) return;
  presencePath = filePath;
  window.api.presenceSet?.(filePath);
  window.api.watchFile?.(filePath);
  warnedOther = '';
}
// 다른 컴퓨터가 고친 내용이 드롭박스로 내려옴
window.api.onFileChangedOutside?.(async (p) => {
  if (p !== filePath || conflictBusy) return;
  if (dirty || editing) return resolveConflict();
  const r = await window.api.fileRead(p);
  const d = r && parseDocText(r.text);
  if (p !== filePath) return;   // 읽는 사이 다른 탭으로 감 (돌아올 때 다시 읽음)
  if (dirty || editing) return resolveConflict();
  if (!d) return;   // 아직 다 안 내려왔거나 깨짐 → 다음 변화 때
  replaceDoc(d);
  toast('다른 컴퓨터에서 고친 내용을 불러왔어요 (Ctrl+Z로 되돌리기)');
});
// 지금 문서를 다른 내용으로 바꿈 (Ctrl+Z로 원래대로). 저장 안 된 걸로 표시하지 않음
function replaceDoc(d) {
  if (editing) finishEdit(true);
  const keep = cur;
  change(() => { doc = d; cur = clamp(keep, 0, doc.slides.length - 1); sel = []; });
  dirty = false; updateTitle();
}
// 양쪽에서 고쳤을 때 어떻게 할지 물어봄
async function resolveConflict() {
  if (conflictBusy || !filePath) return;
  conflictBusy = true;
  try {
    const others = await window.api.presenceCheck?.(filePath).catch(() => []) || [];
    const a = await window.api.conflictAsk({ name: docName(), computer: others[0]?.computer });
    const p = filePath;
    if (editing) finishEdit();
    if (a === 'mine') {
      await window.api.fileSave({ path: p, text: JSON.stringify({ app: 'SlideMaker', v: 1, doc }), force: true });
      dirty = false; toast('내 것으로 저장했어요');
    } else {
      const r = await window.api.fileRead(p), d = r && parseDocText(r.text);
      if (!d) { toast('다른 쪽 파일을 읽지 못했어요. 잠시 뒤 다시 물어볼게요'); return; }
      if (a === 'both') {
        const copy = p.replace(/(\.slides)?$/i, ` (${syncInfo.host || '이 컴퓨터'} 사본).slides`);
        await window.api.fileSave({ path: copy, text: JSON.stringify({ app: 'SlideMaker', v: 1, doc }), force: true });
        toast(`내 것은 "${copy.split(/[\\/]/).pop()}"로 따로 저장했어요`);
      }
      replaceDoc(d);
      if (a === 'theirs') toast('다른 쪽 것을 불러왔어요 (Ctrl+Z로 내 것으로)');
    }
  } catch (e) { console.error(e); toast('저장하지 못했어요: ' + cleanErr(e)); }
  finally { conflictBusy = false; updateTitle(); }
}
// 1분마다: 내가 연 파일을 다른 컴퓨터도 열었는지 (한 번만 알림)
setInterval(async () => {
  if (!syncInfo.on || !filePath) return;
  const o = await window.api.presenceCheck(filePath).catch(() => []);
  const key = o.map((x) => x.computer).join(',');
  if (key && key !== warnedOther) toast(`"${o[0].computer}" 컴퓨터에서도 이 파일을 열었어요. 한쪽에서만 고치세요`);
  warnedOther = key;
}, 60e3);
// 글자 기본값을 두 컴퓨터가 같이 씀 (나중에 바꾼 쪽이 이김)
async function pullSharedSettings() {
  try {
    const t = await window.api.sharedSettingsRead?.();
    const o = t && JSON.parse(t);
    const mine = +localStorage.getItem('textDefaultsAt') || 0;
    if (o?.textDefaults && o.at > mine) {
      DEF = { ...DEF_FALLBACK, ...o.textDefaults };
      localStorage.setItem('textDefaults', JSON.stringify(DEF));
      localStorage.setItem('textDefaultsAt', String(o.at));
    } else if (syncInfo.on && (!o || mine > (o.at || 0))) pushSharedSettings(mine || Date.now());
  } catch (e) { console.error(e); }
}
function pushSharedSettings(at = Date.now()) {
  localStorage.setItem('textDefaultsAt', String(at));
  window.api.sharedSettingsWrite?.(JSON.stringify({ at, textDefaults: DEF })).catch(() => {});
}
// 다른 창에 갔다 오면 템플릿·설정을 다시 읽음 (다른 컴퓨터에서 고쳤을 수 있음)
addEventListener('focus', () => {
  if (syncInfo.on && !tplMode) { loadTemplates(); pullSharedSettings(); }
  if (!$('backstage').classList.contains('hidden') && $('backstage').classList.contains('is-home')) renderFolders();   // 다른 컴퓨터가 만든 파일도 보이게
});

function recent() { try { return JSON.parse(localStorage.getItem('recent') || '[]'); } catch { return []; } }
function addRecent(p) { localStorage.setItem('recent', JSON.stringify([p, ...recent().filter((x) => x !== p)].slice(0, 12))); }

async function save(saveAs) {
  if (tplMode && !saveAs) { autosaveNow(); toast('템플릿은 고칠 때마다 자동으로 저장돼요'); return true; }
  exitTemplateMode();
  if (editing) finishEdit();
  const text = JSON.stringify({ app: 'SlideMaker', v: 1, doc });
  let p;
  const no = changeNo;
  saveBusy = true;   // 저장하는 사이 다른 탭으로 못 가게 (경로가 엉뚱한 탭에 붙지 않게)
  try { p = await window.api.fileSave({ path: filePath, text, saveAs, defaultName: docName() + '.slides' }); }
  catch (e) {
    if (cleanErr(e) === 'CHANGED_OUTSIDE') { resolveConflict(); return false; } alert('저장하지 못했어요.\n' + cleanErr(e) + '\n\n작업 내용은 앱 안 자동 보관본에 남아 있어요. 다른 곳에 "다른 이름으로 저장"을 해 보세요.'); return false; }
  finally { saveBusy = false; }
  if (!p) return false;
  const same = findTab(p);
  if (same >= 0 && same !== tabNo) dropTab(same);   // 다른 탭에 열린 파일 위에 덮어썼으면 그 탭은 닫음
  filePath = p; dirty = changeNo !== no;
  addRecent(p); updateTitle(); autosaveNow(); closeBackstage();
  toast('저장했어요');
  return true;
}
async function confirmDiscard() {
  if (!dirty) return true;
  const a = await window.api.askSave(docName());
  if (a === 'cancel') return false;
  if (a === 'save') return save(false);
  return true;
}
function loadDoc(d, path) {
  doc = d; filePath = path; cur = 0; sel = []; editing = null; dirty = false;
  undoStack = []; redoStack = []; undoBytes = 0; zoomMode = 'fit'; splitT = null;
  closeBackstage(); renderAll(); updateTitle(); autosaveNow();
}
// ---------- 프로젝트 탭: 여러 파일을 한 창에 열어 두고 오가기 (2026-12-19) ----------
// 지금 탭의 내용은 doc·filePath·cur·dirty·undoStack… 변수에 그대로 있고, 나머지 탭은 tabs[i]에 넣어 둠(stashTab).
// 파일이 있는 탭은 떠나기 전에 꼭 저장을 끝냄(settle) → 넣어 둔 탭은 늘 "저장됨"이거나 "아직 파일이 없는 문서"(autosave.json에 통째로 보관).
let tabs = [{ no: 1 }], tabNo = 0, tabBusy = false, saveBusy = false;
const normPath = (p) => (p || '').replace(/\//g, '\\').toLowerCase();
const tabLive = () => tplMode || { filePath, cur, dirty };
const tabInfo = (i) => (i === tabNo ? tabLive() : tabs[i]);
const findTab = (p) => (p ? tabs.findIndex((_, i) => normPath(tabInfo(i).filePath) === normPath(p)) : -1);
const tabName = (i) => (tabInfo(i).filePath ? baseName(tabInfo(i).filePath) : '프레젠테이션' + tabs[i].no);
const isBlankTab = () => !filePath && !dirty && !undoStack.length;
function freeNo() { const used = new Set(tabs.filter((_, i) => !tabInfo(i).filePath).map((t) => t.no)); let n = 1; while (used.has(n)) n++; return n; }
// 자동 보관본에 같이 넣을 다른 탭들 (파일이 있으면 경로만, 없으면 내용까지)
function tabsBox() {
  const L = tabs.map((t, i) => (i === tabNo ? `{"no":${t.no}}` : `{"no":${t.no},"filePath":${JSON.stringify(t.filePath || null)},"cur":${t.cur || 0},"dirty":${!!t.dirty}${t.json ? `,"doc":${t.json}` : ''}}`));
  return `"tab":${tabNo},"tabs":[${L.join(',')}]`;
}
function restoreTabs(o) {
  if (!Array.isArray(o.tabs) || !o.tabs[o.tab]) return;
  const act = o.tabs[o.tab];
  const L = o.tabs.filter((t) => t === act || t.filePath || t.doc?.slides?.length);
  tabs = L.map((t) => (t === act ? { no: t.no || 1 } : { no: t.no || 1, filePath: t.filePath || null, cur: t.cur || 0, dirty: !!t.dirty, doc: t.doc || null, json: t.doc ? JSON.stringify(t.doc) : null, undoStack: [], redoStack: [] }));
  tabNo = L.indexOf(act);
}
// 지금 탭을 떠나도 되게 마무리: 쓰던 글을 끝내고 파일 저장이 끝날 때까지 기다림
async function settle() {
  for (let k = 0; k < 5; k++) {
    if (saveBusy || conflictBusy) return false;
    if (editing) finishEdit();
    if (!filePath || !dirty) return true;
    await autosaveNow();
  }
  return false;
}
function stashTab() {
  Object.assign(tabs[tabNo], { doc, filePath, cur, dirty, undoStack, redoStack, splitT, scroll: $('stageWrap').scrollTop, json: filePath ? null : JSON.stringify(doc) });
}
// 탭을 바꾸는 일은 한 번에 하나씩만
async function withTabs(fn) {
  if (tabBusy || show) return false;
  tabBusy = true;
  try {
    exitTemplateMode();
    closePopup(); setInsertMode(null);
    return await fn();
  } finally { tabBusy = false; renderTabs(); }
}
const cantLeave = () => { if (!conflictBusy) toast('지금 파일의 저장이 안 끝나서 아직 옮길 수 없어요. 계속 안 되면 다른 이름으로 저장해 보세요'); return false; };
// 새 탭에 열기 (지금 탭이 손대지 않은 빈 문서면 그 자리에)
const openInTab = (d, path) => withTabs(async () => {
  if (!(await settle())) return cantLeave();
  const old = findTab(path);
  if (old >= 0 && old !== tabNo) dropTab(old);
  if (old !== tabNo && !isBlankTab()) {
    stashTab();
    tabs.push({ no: path ? 1 : freeNo() });
    tabNo = tabs.length - 1;
  }
  loadDoc(d, path);
  return true;
});
const goTab = (i) => (i === tabNo ? Promise.resolve(true) : withTabs(() => switchTab(i)));
async function switchTab(i) {
  const t = tabs[i];
  if (!t) return false;
  // 넣어 둔 사이 다른 컴퓨터에서 고쳤을 수 있으니 파일을 다시 읽음
  const r = t.filePath ? await window.api.fileRead(t.filePath).catch(() => null) : null;
  const d = r && parseDocText(r.text);
  if (!t.doc && !d) { toast(r ? '파일을 읽을 수 없어요. 파일 → 열기로 열면 예비본으로 되살릴 수 있어요' : '파일을 찾을 수 없어요'); return false; }
  if (!(await settle())) return cantLeave();
  stashTab();
  const fresh = d && t.doc && JSON.stringify(d) !== JSON.stringify(t.doc) ? d : null;
  activateTab(tabs.indexOf(t), t.doc || d);
  if (fresh) { replaceDoc(fresh); toast('다른 곳에서 고친 내용을 불러왔어요 (Ctrl+Z로 되돌리기)'); }
  else if (t.filePath && !r) toast('원래 파일을 찾을 수 없어요. 고치면 그 자리에 다시 저장돼요');
  return true;
}
function activateTab(i, d) {
  const t = tabs[i];
  tabNo = i;
  doc = d; filePath = t.filePath || null; dirty = !!t.dirty; cur = clamp(t.cur || 0, 0, doc.slides.length - 1);
  undoStack = t.undoStack || []; redoStack = t.redoStack || []; undoBytes = undoStack.reduce((n, x) => n + x.length, 0);
  sel = []; editing = null; splitT = t.splitT || null; zoomMode = 'fit';
  const top = t.scroll || 0;
  tabs[i] = { no: t.no };
  closeBackstage(); renderAll(); updateTitle(); autosaveNow();
  $('stageWrap').scrollTop = top;
}
function dropTab(i) { tabs.splice(i, 1); if (i < tabNo) tabNo--; }   // 지금 탭이 아닌 것만
async function closeTab(i) {
  const id = tabs[i];
  if (!id) return false;
  if (i !== tabNo) {
    if (id.filePath || !id.dirty) return withTabs(async () => { const k = tabs.indexOf(id); if (k < 0 || k === tabNo) return false; dropTab(k); autosaveNow(); return true; });
    if (!(await goTab(i))) return false;   // 아직 파일로 안 남긴 문서는 보여 주고 물어봄
  }
  return withTabs(async () => {
    const ok = await settle();
    if (conflictBusy || saveBusy) return false;
    if ((!ok || dirty) && !(await confirmDiscard())) return false;
    // 옆 탭으로 (못 여는 탭은 건너뜀). 남은 게 없으면 빈 문서 + 시작 화면
    const order = [...tabs.keys()].filter((k) => k !== tabNo).sort((a, b) => Math.abs(a - tabNo) - Math.abs(b - tabNo) || b - a);
    for (const k of order) {
      const t = tabs[k];
      const r = t.filePath ? await window.api.fileRead(t.filePath).catch(() => null) : null, d = (r && parseDocText(r.text)) || t.doc;
      if (!d) continue;
      if (d !== t.doc) { t.undoStack = JSON.stringify(d) === JSON.stringify(t.doc) ? t.undoStack : []; if (!t.undoStack?.length) t.redoStack = []; }
      tabs.splice(tabNo, 1);
      activateTab(tabs.indexOf(t), d);
      return true;
    }
    tabs[tabNo] = { no: 1 };
    loadDoc(newDocObj(), null);
    tabs[tabNo].no = 1; updateTitle();
    openBackstage('home');
    return true;
  });
}
let tabsSig = '';
function renderTabs() {
  const box = $('docTabs');
  if (!box) return;
  const sig = JSON.stringify([tabNo, tabs.map((_, i) => [tabName(i), tabInfo(i).filePath, !tabInfo(i).filePath && !!tabInfo(i).dirty])]);
  if (sig === tabsSig) return;
  tabsSig = sig;
  box.replaceChildren();
  tabs.forEach((t, i) => {
    const b = document.createElement('div');
    b.className = 'doc-tab' + (i === tabNo ? ' on' : '');
    b.title = tabInfo(i).filePath || '아직 파일로 저장하지 않았어요 (Ctrl+S)';
    b.innerHTML = `<span class="dt-name">${esc(tabName(i))}</span>${!tabInfo(i).filePath && tabInfo(i).dirty ? '<span class="dt-dot">●</span>' : ''}<button class="dt-x" title="이 프로젝트 닫기 (Ctrl+W)">✕</button>`;
    b.onmousedown = (e) => { if (e.button === 1) e.preventDefault(); };
    b.onclick = (e) => (e.target.closest('.dt-x') ? closeTab(tabs.indexOf(t)) : goTab(tabs.indexOf(t)));
    b.onauxclick = (e) => { if (e.button === 1) closeTab(tabs.indexOf(t)); };
    box.appendChild(b);
  });
  const add = document.createElement('button');
  add.className = 'dt-add'; add.textContent = '＋ 프로젝트 열기'; add.title = '다른 프로젝트를 새 탭에 열거나 새로 만들기';
  add.onclick = () => { exitTemplateMode(); openBackstage('home'); };
  box.appendChild(add);
  box.querySelector('.doc-tab.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
const parseDocText = (t) => { try { const o = JSON.parse(t); return o?.doc && Array.isArray(o.doc.slides) && o.doc.slides.length ? o.doc : null; } catch { return null; } };
const fmtWhen = (ms) => { const d = new Date(ms); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
// 파일 열기. 깨진 파일이면(저장 중 전기가 나간 경우 등) 가장 최근 예비본으로 되살릴지 물어봄 (2026-12-15)
async function loadFileText(r) {
  const at = findTab(r.path);
  if (at >= 0 && at !== tabNo) { await goTab(at); return; }
  if (at === tabNo) {   // 이미 보고 있는 파일: 파일 쪽이 더 새것이면 불러옴
    const now = parseDocText(r.text);
    closeBackstage();
    if (now && JSON.stringify(now) !== JSON.stringify(doc)) { if (dirty || editing) resolveConflict(); else replaceDoc(now); }
    return;
  }
  const others = await window.api.presenceCheck?.(r.path).catch(() => []) || [];
  if (others.length && !confirm(`이 파일은 지금 "${others[0].computer}" 컴퓨터에서도 열려 있어요 (${agoText(others[0].ago)} 확인).\n양쪽에서 같이 고치면 한쪽 내용이 덮어써질 수 있어요.\n저쪽 앱을 먼저 끄는 게 안전해요.\n\n그래도 열까요?`)) return;
  const d = parseDocText(r.text);
  if (d) { if (await openInTab(d, r.path)) addRecent(r.path); return; }
  const name = r.path.split(/[\\/]/).pop();
  const empty = !r.text || /^\0+$/.test(r.text.slice(0, 200));
  if (!/\.slides$/i.test(r.path) && !empty) { alert(`"${name}"은(는) 슬라이드 메이커 파일이 아니라서 열 수 없어요.`); return; }
  const why = empty ? '파일 속이 비어 있어요. 저장하던 순간 전기가 나가거나 컴퓨터가 꺼지면 이렇게 돼요.' : '파일 내용이 깨져 있어요.';
  const bs = r.backups || [];
  if (!bs.length) { alert(`"${name}"을(를) 열 수 없어요.\n${why}\n\n이 파일의 예비본이 없어요.\nOneDrive에 있는 파일이면 파일을 우클릭 → "버전 기록"에서 예전 버전을 찾을 수 있어요.`); return; }
  if (!confirm(`"${name}"을(를) 열 수 없어요.\n${why}\n\n가장 최근 예비본(${fmtWhen(bs[0].when)})으로 되살릴까요?\n되살린 내용은 원래 파일 자리에 다시 저장돼요.\n(다른 시간의 예비본은 파일 메뉴 → 예비본에서 고를 수 있어요)`)) return;
  const bd = parseDocText(await window.api.backupRead(bs[0].file));
  if (!bd) { alert('예비본도 읽지 못했어요. 예비본 폴더에서 다른 시간 것을 찾아 보세요.'); window.api.backupFolder(r.path); return; }
  if (!(await openInTab(bd, r.path))) return;
  addRecent(r.path);
  markDirty(); autosaveNow();
  toast(`예비본(${fmtWhen(bs[0].when)})으로 되살렸어요`);
}
// 파일 메뉴 → 예비본: 지금 파일의 예전 내용으로 되돌리기 (Ctrl+Z로 다시 지금 내용으로)
async function restoreBackup(b) {
  if (!confirm(`지금 내용을 ${fmtWhen(b.when)} 예비본으로 바꿀까요?\n마음에 안 들면 Ctrl+Z로 지금 내용으로 돌아와요.`)) return;
  const at = filePath;
  const bd = parseDocText(await window.api.backupRead(b.file));
  if (filePath !== at) return;
  if (!bd) { toast('이 예비본은 읽을 수 없어요'); return; }
  if (editing) finishEdit(true);
  change(() => { doc = bd; cur = clamp(cur, 0, doc.slides.length - 1); sel = []; });
  toast(`${fmtWhen(b.when)} 예비본으로 바꿨어요 (Ctrl+Z로 되돌리기)`);
}
function backupItems(q) {
  if (!filePath) { q.appendChild(ptitle('파일로 저장하면 그때부터 생겨요')); return; }
  q.appendChild(ptitle('불러오는 중…'));
  window.api.backupList(filePath).then((L) => {
    q.replaceChildren(ptitle('5분마다 예전 내용을 하나씩 남겨요'));
    if (!L.length) q.appendChild(ptitle('아직 예비본이 없어요'));
    L.slice(0, 20).forEach((b) => q.appendChild(mi(fmtWhen(b.when), () => restoreBackup(b))));
    q.appendChild(hr());
    q.appendChild(mi('예비본 폴더 열기', () => window.api.backupFolder(filePath)));
  });
}
async function openDoc() {
  exitTemplateMode();
  const r = await window.api.fileOpen();
  if (r) loadFileText(r);
}
async function openRecent(p) {
  exitTemplateMode();
  const at = findTab(p);
  if (at >= 0) { if (await goTab(at)) closeBackstage(); return; }   // 이미 열려 있으면 그 탭으로
  const r = await window.api.fileRead(p);
  if (!r) { toast('파일을 찾을 수 없어요'); localStorage.setItem('recent', JSON.stringify(recent().filter((x) => x !== p))); renderRecent(); return; }
  loadFileText(r);
}
async function newDocument(themeId) {
  exitTemplateMode();
  await openInTab(newDocObj(themeId), null);
}
async function exportPdf(testPath) {
  exitTemplateMode();
  if (editing) finishEdit();
  const area = $('printArea');
  fillPrintArea(doc, area);
  await Promise.all([...area.querySelectorAll('img')].map((i) => i.decode().catch(() => {})));
  try {
    const p = await window.api.exportPdf({ defaultName: docName() + '.pdf', testPath });
    if (p) { closeBackstage(); toast('PDF로 내보냈어요', '열기', () => window.api.openPath(p)); }
    return p;
  } catch (e) { alert('PDF를 만들지 못했어요.\n' + e.message); }
  finally { area.innerHTML = ''; }
}

// ---------- 알림 ----------
let toastTimer;
function toast(msg, btn, fn) {
  const t = $('toast');
  t.innerHTML = `<span>${esc(msg)}</span>`;
  if (btn) { const b = document.createElement('button'); b.textContent = btn; b.onclick = () => { fn(); hideToast(); }; t.appendChild(b); }
  t.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, btn ? 6000 : 2500);
}
function hideToast() { $('toast').classList.add('hidden'); }

// ---------- 백스테이지 (파일 메뉴) ----------
function openBackstage(page = 'home') {
  if (editing) finishEdit();
  $('backstage').classList.remove('hidden');
  bsPage(page);
}
function closeBackstage() { $('backstage').classList.add('hidden'); }
function bsPage(page) {
  document.querySelectorAll('.bs-item[data-bs]').forEach((b) => b.classList.toggle('active', b.dataset.bs === page));
  document.querySelectorAll('[data-bspage]').forEach((s) => s.classList.toggle('hidden', s.dataset.bspage !== page));
  $('backstage').classList.toggle('is-home', page === 'home');
  if (page === 'open') renderRecent();
  if (page === 'home') { renderHome(); renderFolders(); }
}
// 시작 화면: 이어서 하기 · 최근 파일 · 새로 만들기
function slideThumb(d, s, width) {
  const f = document.createElement('div'); f.className = 'mini-slide';
  const sc = width / d.w;
  f.style.width = width + 'px'; f.style.height = d.h * sc + 'px';
  const r = renderSlide(d, s, { index: 0 });
  Object.assign(r.style, { transform: `scale(${sc})`, transformOrigin: '0 0', position: 'absolute', left: '0', top: '0' });
  f.appendChild(r);
  return f;
}
const folderOf = (p) => { const a = p.split(/[\\/]/); return a.length > 1 ? a[a.length - 2] : ''; };
const baseName = (p) => p.split(/[\\/]/).pop().replace(/\.slides$/i, '');
function renderHome() {
  const h = new Date().getHours();
  $('homeHello').textContent = h >= 5 && h < 11 ? '좋은 아침이에요' : h < 17 && h >= 11 ? '좋은 오후예요' : h >= 17 && h < 22 ? '좋은 저녁이에요' : '늦은 시간까지 수고 많아요';
  $('homeMore').onclick = () => bsPage('new');
  const c = $('homeContinue');
  c.innerHTML = '';
  $('homeContinueWrap').classList.toggle('hidden', !doc.slides.length || !!tplMode);
  if (doc.slides.length && !tplMode) {
    const b = document.createElement('button');
    b.className = 'home-continue';
    b.appendChild(slideThumb(doc, doc.slides[0], 300));
    b.insertAdjacentHTML('beforeend', `<div class="hc-text">
      <b>${esc(docName())}</b>
      <span class="muted">${filePath ? '📁 ' + esc(folderOf(filePath)) : '아직 파일로 저장하지 않았어요'}</span>
      <span class="muted">슬라이드 ${doc.slides.length}장</span>
      <span class="hc-go">이어서 쓰기 →</span></div>`);
    b.onclick = closeBackstage;
    c.appendChild(b);
  }
  const th = $('homeThemes');
  if (!th.children.length) for (const t of THEMES) {
    const b = document.createElement('button');
    b.className = 'home-theme';
    b.appendChild(themeCard(t));
    b.insertAdjacentHTML('beforeend', `<span>${t.name}</span>`);
    b.onclick = () => newDocument(t.id);
    th.appendChild(b);
  }
  const box = $('homeRecent');
  const list = recent().filter((p) => p !== filePath).slice(0, 8);
  box.innerHTML = list.length ? '' : '<p class="muted home-empty">최근에 연 파일이 여기에 보여요.</p>';
  for (const p of list) {
    const b = document.createElement('button');
    b.className = 'home-file';
    const ph = document.createElement('div'); ph.className = 'mini-slide ph'; ph.style.width = '100%';
    b.appendChild(ph);
    b.insertAdjacentHTML('beforeend', `<b>${esc(baseName(p))}</b><small>📁 ${esc(folderOf(p))}</small>`);
    b.title = p;
    b.onclick = () => openRecent(p);
    box.appendChild(b);
    // 첫 슬라이드 미리 보기는 파일을 읽어서 나중에 채움
    window.api.fileRead(p).then((r) => {
      if (!r) { b.classList.add('missing'); ph.textContent = '파일을 찾을 수 없어요'; return; }
      try {
        const o = JSON.parse(r.text);
        if (o.doc?.slides?.length) ph.replaceWith(slideThumb(o.doc, o.doc.slides[0], 180));
      } catch {}
    });
  }
}
// ---------- 연결된 폴더 (2026-12-16 사용자: 드롭박스 폴더를 연결해서 그 안 파일을 골라 바로 쓰기) ----------
// 드롭박스 안 폴더는 두 컴퓨터가 같은 목록(main: 설정\folders.json). 시작 화면과 파일 메뉴 → 연결된 폴더에서 파일을 눌러 열기, ＋ 새 파일
const pad2 = (n) => String(n).padStart(2, '0');
const whenShort = (ms) => { const d = new Date(ms), n = new Date(); return d.toDateString() === n.toDateString() ? `오늘 ${d.getHours()}:${pad2(d.getMinutes())}` : d.getFullYear() === n.getFullYear() ? `${d.getMonth() + 1}월 ${d.getDate()}일` : `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}`; };
let folderCache = [];
const openFolds = new Set();   // "모두 보기"로 펼친 폴더
async function loadFolders() { folderCache = (await window.api.foldersList?.().catch(() => [])) || []; return folderCache; }
function folderBtn(label, title, fn) { const b = document.createElement('button'); b.className = 'fold-btn'; b.textContent = label; b.title = title; b.onclick = (e) => { e.stopPropagation(); fn(); }; return b; }
async function renderFolders() {
  const box = $('homeFolders');
  if (!box) return;
  $('folderAddBtn').onclick = () => addFolder();
  const L = await loadFolders();
  box.innerHTML = '';
  if (!L.length) box.innerHTML = '<p class="muted home-empty">드롭박스 폴더를 연결하면 그 안의 슬라이드 파일이 여기 보여요.</p>';
  for (const f of L) {
    const card = document.createElement('div');
    card.className = 'fold-card' + (f.missing ? ' missing' : '');
    const head = document.createElement('div');
    head.className = 'fold-head';
    head.innerHTML = `<div class="fold-title"><b>📁 ${esc(f.name)}</b><small>${esc(f.rel || f.path)} · ${f.shared ? '두 컴퓨터 같이' : '이 컴퓨터만'}</small></div>`;
    head.append(folderBtn('＋ 새 파일', '이 폴더에 새 프레젠테이션 만들기', () => newFileIn(f.path)),
      folderBtn('폴더 열기', '탐색기에서 열기', () => window.api.openPath(f.path)),
      folderBtn('✕', '연결 끊기 (폴더와 파일은 그대로)', () => removeFolder(f)));
    card.appendChild(head);
    const list = document.createElement('div');
    list.className = 'fold-list';
    if (f.missing) list.innerHTML = '<p class="muted">폴더를 찾을 수 없어요. 드롭박스가 아직 안 내려왔거나 폴더를 옮겼을 수 있어요.</p>';
    else if (!f.files.length) list.innerHTML = '<p class="muted">아직 슬라이드 파일이 없어요. ＋ 새 파일로 만들어 보세요.</p>';
    const all = openFolds.has(f.path), shown = all ? f.files : f.files.slice(0, 8);
    for (const x of shown) {
      const b = document.createElement('button');
      const cur = filePath && x.path.toLowerCase().replace(/\//g, '\\') === filePath.toLowerCase().replace(/\//g, '\\');
      b.className = 'fold-file' + (cur ? ' cur' : '');
      b.innerHTML = `<span class="ff-name">${esc(x.name)}</span>${x.sub ? `<span class="ff-sub">${esc(x.sub)}</span>` : ''}<span class="ff-when">${cur ? '지금 여는 중' : findTab(x.path) >= 0 ? '탭에 열려 있음' : whenShort(x.mtime)}</span>`;
      b.title = x.path;
      b.onclick = () => (cur ? closeBackstage() : openRecent(x.path));
      list.appendChild(b);
    }
    if (f.files.length > 8) {
      const m = document.createElement('button');
      m.className = 'fold-more';
      m.textContent = all ? '접기' : `모두 보기 (${f.files.length}개)`;
      m.onclick = () => { all ? openFolds.delete(f.path) : openFolds.add(f.path); renderFolders(); };
      list.appendChild(m);
    }
    card.appendChild(list);
    box.appendChild(card);
  }
}
async function addFolder(testPath) {
  const p = await window.api.folderAdd(testPath);
  if (p) { toast(`"${p.split(/[\\/]/).pop()}" 폴더를 연결했어요`); renderFolders(); }
  return p;
}
async function removeFolder(f) {
  if (!confirm(`"${f.name}" 폴더 연결을 끊을까요?\n폴더와 파일은 그대로 있고, 목록에서만 빠져요.`)) return;
  await window.api.folderRemove(f.path);
  renderFolders();
}
// 연결된 폴더 안에 새 파일을 바로 만들어 열기 (저장 창 없이)
async function newFileIn(dir, nameArg) {
  const name = nameArg ?? (await askText('새 파일 이름', '새 프레젠테이션'));
  const clean = (name || '').replace(/[\\/:*?"<>|]/g, '').trim();
  if (!clean) return null;
  const p = dir.replace(/[\\/]+$/, '') + '\\' + clean + '.slides';
  if (await window.api.pathExists(p)) { toast('같은 이름의 파일이 이미 있어요'); return null; }
  exitTemplateMode();
  const d = newDocObj(doc.theme);
  try { await window.api.fileSave({ path: p, text: JSON.stringify({ app: 'SlideMaker', v: 1, doc: d }), force: true }); }
  catch (e) { alert('파일을 만들지 못했어요.\n' + cleanErr(e)); return null; }
  if (!(await openInTab(d, p))) return null;
  addRecent(p);
  toast(`"${clean}"을(를) 만들었어요`);
  return p;
}
function folderMenuItems(q) {
  q.appendChild(ptitle('불러오는 중…'));
  loadFolders().then((L) => {
    q.replaceChildren();
    for (const f of L) {
      q.appendChild(ptitle('📁 ' + f.name));
      if (f.missing) q.appendChild(ptitle('  (폴더를 찾을 수 없어요)'));
      f.files.slice(0, 10).forEach((x) => q.appendChild(mi(esc(x.name), () => openRecent(x.path))));
      q.appendChild(mi('＋ 여기에 새 파일…', () => newFileIn(f.path)));
      q.appendChild(hr());
    }
    q.appendChild(mi('＋ 폴더 연결…', () => addFolder()));
    q.appendChild(mi('시작 화면에서 보기', () => openBackstage('home')));
  });
}

function renderRecent() {
  const box = $('recentList');
  const list = recent();
  box.innerHTML = list.length ? '' : '<p class="muted">아직 없어요.</p>';
  for (const p of list) {
    const b = document.createElement('button');
    b.innerHTML = `<b>${esc(p.split(/[\\/]/).pop())}</b><small>${esc(p)}</small>`;
    b.onclick = () => openRecent(p);
    box.appendChild(b);
  }
}
function themeCard(t) {
  const d = document.createElement('div');
  d.className = 'theme-card'; d.dataset.t = t.id;
  d.style.background = t.bg;
  d.innerHTML = `<span class="tc-title" style="color:${t.title};font-family:'${t.titleFont}'">가나다</span><span class="tc-bar" style="background:${t.accent}"></span><span class="tc-name" style="color:${t.text}">${t.name}</span>`;
  return d;
}

// ---------- 명령 ----------
const CMD = {
  save: () => save(false), saveAs: () => save(true), open: openDoc,
  undo, redo,
  showFromStart: () => startShow(false), showFromCurrent: () => startShow(true),
  paste, cut: () => copySel(true), copy: () => copySel(false), duplicate: duplicateSel,
  newSlideMenu: (a, btn) => { if (tplMode) return addSlide(); layoutMenu(btn, (k) => addSlide(k)); },
  layoutMenu: (a, btn) => layoutMenu(btn, applyLayout),
  dupSlide, deleteSlide,
  growFont: () => stepSize(1), shrinkFont: () => stepSize(-1),
  bold: () => inlineCmd('bold'), italic: () => inlineCmd('italic'), underline: () => inlineCmd('underline'), strikeThrough: () => inlineCmd('strikeThrough'),
  fontColor: (a, btn) => colorMenu(btn, (c) => setTextColor(c === 'none' ? null : c), { auto: '자동' }),
  clearFormat,
  list: (a) => { const el = textTargets()[0]; setProp('list', el && el.list === a ? null : a); },
  align: (a) => setProp('align', a),
  valign: (a) => setProp('valign', a),
  spacingMenu: (a, btn) => openPopup(btn, spacingItems),
  arrangeMenu: (a, btn) => openPopup(btn, arrangeItems),
  fillMenu: (a, btn) => colorMenu(btn, (c) => { if (sel.length) change(() => selEls().forEach((el) => (el.fill = c))); }, { none: '채우기 없음', auto: '테마 기본' }),
  strokeMenu: (a, btn) => colorMenu(btn, (c) => { if (sel.length) change(() => selEls().forEach((el) => (el.stroke = c))); }, { none: '윤곽선 없음', auto: '테마 기본' }),
  strokeWMenu: (a, btn) => openPopup(btn, strokeWItems),
  tableMenu: (a, btn) => openPopup(btn, tableGrid),
  insertImage: () => $('imgInput').click(),
  toggleSplit: () => setSplit(!splitOn),
  insertText: () => setInsertMode(insertMode?.type === 'text' ? null : { type: 'text' }),
  insertSlideNumber: () => {
    const el = newTextBox(doc.w - 140, doc.h - 46, 110, 30);
    Object.assign(el, { field: 'slidenum', align: 'right', size: 14, autofit: false });
    addElement(el);
  },
  insertDate: () => {
    const d = new Date();
    const el = newTextBox(40, doc.h - 46, 220, 30);
    el.html = `<div>${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일</div>`;
    el.size = 14;
    addElement(el);
  },
  fontSizeMenu: (a, btn) => sizeList(btn.parentElement),
  exitFocus: () => setFocusMode(false), focusMode: () => setFocusMode(!focusMode),
  settingsOk: () => closeSettings(true), settingsCancel: () => closeSettings(false),
  sizeMenu: (a, btn) => openPopup(btn, (p) => {
    p.appendChild(mi('와이드스크린 (16:9)', () => setSlideSize(960, 540), { on: doc.w / doc.h > 1.5 }));
    p.appendChild(mi('표준 (4:3)', () => setSlideSize(720, 540), { on: doc.w / doc.h < 1.5 }));
  }),
  bgMenu: (a, btn) => colorMenu(btn, (c) => change(() => (S().bg = c === 'none' ? null : c)), {
    auto: '테마 기본 배경',
    bottom: (p) => { p.appendChild(hr()); p.appendChild(mi('이 배경을 모든 슬라이드에 적용', () => { const bg = S().bg; change(() => doc.slides.forEach((s) => (s.bg = bg))); })); },
  }),
  previewTrans: previewTransition,
  transAll: () => { const t = clone(S().transition || { type: 'none', dur: 0.7 }); change(() => doc.slides.forEach((s) => (s.transition = clone(t)))); toast('모든 슬라이드에 적용했어요'); },
  toggleHidden,
  viewNormal: () => setView('normal'), viewSorter: () => setView('sorter'),
  zoomFit: () => { zoomMode = 'fit'; applyZoom(); drawSelection(); },
  zoomIn: () => setZoom(Math.round(zoom * 100 + 10) / 100), zoomOut: () => setZoom(Math.round(zoom * 100 - 10) / 100),
  toggleNotes: () => { showNotes = !showNotes; applyNotes(); renderSplit(); },
  highlightMenu: (a, btn) => colorMenu(btn, setHighlight, { none: '강조 없음' }),
  valignMenu: (a, btn) => openPopup(btn, valignItems),
  shapesMenu: (a, btn) => openPopup(btn, shapeGrid),
  insertLine: () => setInsertMode(insertMode?.shape === 'line' ? null : { type: 'shape', shape: 'line' }),
  phMenu: (a, btn) => openPopup(btn, phItems),
  renameTpl: () => renameTemplate(), resetTpl: () => resetTemplates(), exitTpl: () => exitTemplateMode(), enterTpl: () => enterTemplateMode(),
  closeBackstage, exportPdf: () => exportPdf(),
};
// ---------- 메뉴 막대 (스크리브너처럼) ----------
const MENUS = [['file', '파일'], ['edit', '편집'], ['insert', '삽입'], ['format', '서식'], ['design', '디자인'], ['slide', '슬라이드'], ['show', '슬라이드 쇼'], ['view', '보기'], ['help', '도움말']];


function setToolbarHidden(on) {
  toolbarHidden = on;
  localStorage.setItem('toolbarHidden', on ? '1' : '0');
  $('toolbar').classList.toggle('hidden', on);
}
function openMenu(name, btn) {
  openPopup(btn, (p) => buildMenu(name, p));
  openMenuName = name;
  document.querySelectorAll('.mb-item').forEach((x) => x.classList.toggle('open', x === btn));
}
function buildMenu(name, p) {
  const add = (...xs) => xs.forEach((x) => p.appendChild(x));
  const fillPick = (key) => (c) => { if (sel.length) change(() => selEls().forEach((el) => (el[key] = c))); };
  switch (name) {
    case 'file':
      add(mi('새 프레젠테이션', () => newDocument(doc.theme), { key: 'Ctrl+Shift+N' }),
        mi('테마 골라 새로 만들기…', () => openBackstage('new')),
        mi('열기…', openDoc, { key: 'Ctrl+O' }),
        mi('이 프로젝트 닫기', () => closeTab(tabNo), { key: 'Ctrl+W' }),
        sub('연결된 폴더', folderMenuItems),
        sub('최근 파일', (q) => {
          const list = recent();
          if (!list.length) q.appendChild(ptitle('아직 없어요'));
          for (const f of list) q.appendChild(mi(esc(f.split(/[\\/]/).pop()), () => openRecent(f)));
        }),
        hr(),
        mi('저장', () => save(false), { key: 'Ctrl+S' }),
        mi('다른 이름으로 저장…', () => save(true), { key: 'Ctrl+Shift+S' }),
        sub('예비본 (자동 백업)', backupItems),
        hr(),
        mi('PDF로 내보내기…', () => exportPdf(), { key: 'Ctrl+P' }), hr(),
        mi('설정…', openSettings, { key: 'Ctrl+,' }));
      break;
    case 'edit':
      add(mi('실행 취소', undo, { key: 'Ctrl+Z' }), mi('다시 실행', redo, { key: 'Ctrl+Y', disabled: !redoStack.length }), hr(),
        mi('잘라내기', () => copySel(true), { key: 'Ctrl+X' }), mi('복사', () => copySel(false), { key: 'Ctrl+C' }),
        mi('붙여넣기', paste, { key: 'Ctrl+V' }), mi('복제', duplicateSel, { key: 'Ctrl+D' }),
        mi('삭제 (휴지통으로)', deleteSel, { key: 'Delete', disabled: !sel.length }), mi(`휴지통…${doc.trash?.length ? ` (${doc.trash.length})` : ''}`, openTrash, { disabled: !!tplMode }), hr(),
        mi('모두 선택', () => { if (editing) finishEdit(); sel = pickable(S().elements).map((x) => x.id); drawSelection(); updateRibbon(); }, { key: 'Ctrl+A' }));
      break;
    case 'insert':
      add(tplMode ? mi('새 템플릿', () => addSlide(), { key: 'Ctrl+N' }) : sub('새 슬라이드', (q) => layoutGrid(q, (k) => addSlide(k))), hr(),
        mi('텍스트 상자', CMD.insertText), mi('그림…', CMD.insertImage), sub('표', tableGrid), sub('도형', shapeGrid), mi('선', CMD.insertLine), hr(),
        mi('슬라이드 번호', CMD.insertSlideNumber), mi('날짜', CMD.insertDate));
      if (tplMode) add(hr(), sub('개체 틀', phItems));
      break;
    case 'format':
      add(sub('글자 스타일', (q) => TEXT_STYLES.forEach(([l], i) => q.appendChild(mi(l, () => applyTextStyle(i))))),
        sub('글꼴 색', (q) => colorItems(q, (c) => setTextColor(c === 'none' ? null : c), { auto: '자동' })),
        sub('텍스트 강조 색', (q) => colorItems(q, setHighlight, { none: '강조 없음' })),
        mi('글자 크게', () => stepSize(1), { key: 'Ctrl+]' }), mi('글자 작게', () => stepSize(-1), { key: 'Ctrl+[' }),
        mi('서식 지우기', clearFormat), hr(),
        sub('세로 맞춤', valignItems), sub('줄 간격', spacingItems), hr(),
        sub('도형 채우기', (q) => colorItems(q, fillPick('fill'), { none: '채우기 없음', auto: '테마 기본' })),
        sub('도형 윤곽선', (q) => colorItems(q, fillPick('stroke'), { none: '윤곽선 없음', auto: '테마 기본' })),
        sub('윤곽선 두께·점선', strokeWItems), hr(),
        sub('정렬·회전', arrangeItems));
      break;
    case 'design':
      add(sub('테마', (q) => THEMES.forEach((t) => q.appendChild(mi(t.name, () => change(() => (doc.theme = t.id)), { check: doc.theme === t.id })))),
        sub('배경 색', (q) => colorItems(q, (c) => change(() => (S().bg = c === 'none' ? null : c)), { auto: '테마 기본 배경' })),
        mi('이 배경을 모든 슬라이드에 적용', () => { const bg = S().bg; change(() => doc.slides.forEach((s) => (s.bg = bg))); }), hr(),
        sub('슬라이드 크기', (q) => {
          q.appendChild(mi('와이드스크린 (16:9)', () => setSlideSize(960, 540), { check: doc.w / doc.h > 1.5 }));
          q.appendChild(mi('표준 (4:3)', () => setSlideSize(720, 540), { check: doc.w / doc.h < 1.5 }));
        }));
      break;
    case 'slide':
      if (tplMode) {
        add(mi('새 템플릿', () => addSlide(), { key: 'Ctrl+N' }), mi('템플릿 복제', dupSlide), mi('템플릿 삭제', deleteSlide),
          mi('템플릿 이름 바꾸기…', renameTemplate), hr(), sub('개체 틀 넣기', phItems), mi('기본 템플릿으로 되돌리기…', resetTemplates), hr(),
          mi('템플릿 편집 닫기', exitTemplateMode));
        break;
      }
      add(mi('새 슬라이드', () => addSlide(), { key: 'Ctrl+N' }), mi('다음 쪽 넣기', insertPageBreak, { key: 'Ctrl+Enter', disabled: !flowEl(S()) }),
        mi('이 슬라이드를 원고 형식으로 바꾸기', toManuscript, { disabled: !!flowEl(S()) }),
        mi('제목을 맨 위로 붙이기 (모든 슬라이드)', () => setTitleTop(TITLE_TOP), { disabled: !flowEl(S()) || !titleIn(S().elements) }),
        mi('슬라이드 복제', dupSlide), mi('슬라이드 삭제', deleteSlide), mi('슬라이드 숨기기', toggleHidden, { check: S().hidden }), hr(),
        sub('안 (1안·2안·3안)', altItems), hr(),
        sub('레이아웃 바꾸기', (q) => layoutGrid(q, applyLayout)), mi('슬라이드 템플릿 편집…', enterTemplateMode), hr(),
        sub('화면 전환', transItems));
      break;
    case 'show':
      add(mi('처음부터', () => startShow(false), { key: 'F5' }), mi('현재 슬라이드부터', () => startShow(true), { key: 'Shift+F5' }), hr(),
        mi('이 슬라이드 숨기기', toggleHidden, { check: S().hidden }), sub('화면 전환', transItems));
      break;
    case 'view':
      add(mi('집중 모드', () => setFocusMode(!focusMode), { check: focusMode, key: 'F11' }), hr(),
        mi('목록: 미리 보기 그림', () => setListMode('pic'), { check: listMode === 'pic' }), mi('목록: 그림+제목', () => setListMode('both'), { check: listMode === 'both' }), mi('목록: 제목만', () => setListMode('title'), { check: listMode === 'title', key: 'Ctrl+Shift+L' }), hr(),
        mi('기본', () => setView('normal'), { check: view === 'normal' }), mi('여러 슬라이드', () => setView('sorter'), { check: view === 'sorter' }), hr(),
        mi('분할 보기 (두 창)', () => setSplit(!splitOn), { check: splitOn, key: 'Ctrl+\\', disabled: !!tplMode }), hr(),
        mi('도구 모음', () => setToolbarHidden(!toolbarHidden), { check: !toolbarHidden, key: 'Ctrl+F1' }),
        mi('맞춤법 검사 (빨간 밑줄)', () => setSpell(!spellOn), { check: spellOn, key: 'F7' }),
        mi('슬라이드 노트', CMD.toggleNotes, { check: showNotes }),
        mi('눈금선', () => { showGrid = !showGrid; renderStage(); }, { check: showGrid }),
        mi('스마트 가이드', () => (guidesOn = !guidesOn), { check: guidesOn }), hr(),
        mi('창에 맞춤', CMD.zoomFit), mi('확대', CMD.zoomIn), mi('축소', CMD.zoomOut));
      break;
    case 'help':
      add(mi('단축키·정보', () => openBackstage('about')));
      break;
  }
}

// ---------- 슬라이드 템플릿 편집 ----------
async function loadTemplates() {
  try {
    const raw = await window.api.layoutsRead();
    if (raw) { const t = JSON.parse(raw); if (t.slides?.length) templates = t; }
  } catch (e) { console.error('템플릿을 읽지 못함', e); }
  ensureManuscript();
}
function saveTemplates() {
  const t = JSON.stringify(templates);
  saveChain = saveChain.then(() => window.api.layoutsWrite(t)).catch((e) => { console.error(e); toast('템플릿 저장에 실패했어요'); });
  return saveChain;
}
function enterTemplateMode() {
  if (tplMode) return;
  if (editing) finishEdit();
  closePopup(); setInsertMode(null);
  autosaveNow();
  tplMode = { doc, cur, filePath, dirty, undoStack, redoStack };
  doc = { v: 1, w: templates.w, h: templates.h, theme: tplMode.doc.theme, slides: clone(templates.slides) };
  cur = Math.max(0, templates.slides.findIndex((t) => t.id === tplMode.doc.slides[tplMode.cur]?.layout));
  sel = []; undoStack = []; redoStack = []; undoBytes = 0; filePath = null; dirty = false;
  document.body.classList.add('tpl-mode');
  $('tplBar').classList.remove('hidden');
  if (view !== 'normal') setView('normal');
  zoomMode = 'fit'; renderAll(); updateTitle();
}
function exitTemplateMode() {
  if (!tplMode) return;
  if (editing) finishEdit(true);
  closePopup(); setInsertMode(null);
  templates = { w: doc.w, h: doc.h, slides: doc.slides };
  saveTemplates();
  const th = doc.theme;
  ({ doc, cur, filePath, dirty, undoStack, redoStack } = tplMode);
  undoBytes = undoStack.reduce((n, x) => n + x.length, 0);
  tplMode = null; sel = [];
  document.body.classList.remove('tpl-mode');
  $('tplBar').classList.add('hidden');
  if (doc.theme !== th) { doc.theme = th; markDirty(); }
  zoomMode = 'fit'; renderAll(); updateTitle();
  toast('템플릿을 저장했어요. 새 슬라이드를 만들 때 바로 쓰여요');
}
async function renameTemplate() {
  if (!tplMode) return;
  const s = S();
  const v = await askText('템플릿 이름', s.name || '');
  if (v && v.trim()) change(() => (s.name = v.trim()));
}
function resetTemplates() {
  if (!tplMode) return;
  if (!confirm('슬라이드 템플릿을 처음 기본값으로 되돌릴까요?\n(지금까지 고친 템플릿은 사라져요. Ctrl+Z로 되돌릴 수는 있어요)')) return;
  const d = defaultTemplates();
  change(() => { doc.slides = d.slides; doc.w = d.w; doc.h = d.h; cur = 0; sel = []; });
}
function addPlaceholder(kind) {
  const W = doc.w, H = doc.h;
  const el = kind === 'title' ? { ...newTextBox(W * 0.07, H * 0.06, W * 0.86, H * 0.17), role: 'title', ph: '제목을 입력하세요', size: DEF.title, valign: 'middle' }
    : kind === 'body' ? { ...newTextBox(W * 0.07, H * 0.26, W * 0.86, H * 0.66), ph: '텍스트를 입력하세요', size: DEF.body, list: 'bullet' }
      : { ...newTextBox(W * 0.2, H * 0.42, W * 0.6, H * 0.15), ph: '텍스트를 입력하세요', size: DEF.body };
  el.autofit = false;
  addElement(el);
}
async function editPlaceholderHint(el) {
  const v = await askText('안내 문구 (비어 있을 때 회색으로 보이는 글)', el.ph || '');
  if (v != null && v.trim()) change(() => (el.ph = v.trim()));
}
function togglePlaceholder(el) {
  change(() => { if (el.ph) { delete el.ph; delete el.role; } else el.ph = '텍스트를 입력하세요'; });
}

// ---------- 설정 (기본 글자 크기) ----------
// 템플릿의 개체 틀 크기를 기본값에 맞춤: 제목 개체 틀 → 제목 크기, 나머지 개체 틀 → 본문 크기
function applyDefaultsToEls(els) {
  for (const e of els) if (e.type === 'text' && e.ph) e.size = e.role === 'title' ? DEF.title : DEF.body;
  const t = titleIn(els);
  if (t?.fit) placeTitle(els, t.y, isEmptyHtml(t.html) ? null : doc);
}
function openSettings() {
  closePopup();
  $('setTitle').value = DEF.title; $('setBody').value = DEF.body; $('setDoc').checked = false; $('setSpell').checked = spellOn;
  $('setDlg').classList.remove('hidden');
  setTimeout(() => $('setTitle').select());
}
function closeSettings(ok) {
  $('setDlg').classList.add('hidden');
  if (!ok) return;
  const t = +$('setTitle').value, b = +$('setBody').value;
  if (!(t > 0) || !(b > 0)) { toast('글자 크기는 0보다 큰 숫자로 넣어 주세요'); return; }
  DEF = { title: clamp(t, 1, 400), body: clamp(b, 1, 400) };
  localStorage.setItem('textDefaults', JSON.stringify(DEF)); pushSharedSettings();
  // 저장된 템플릿에도 반영
  const tplList = tplMode ? doc.slides : templates.slides;
  tplList.forEach((t) => applyDefaultsToEls(t.elements));
  if (!tplMode) saveTemplates(); else markDirty();
  if ($('setDoc').checked && !tplMode) change(() => doc.slides.forEach((s) => applyDefaultsToEls(s.elements)));
  else renderAll();
  toast(`기본 글자 크기: 제목 ${DEF.title}, 본문 ${DEF.body}`);
  if ($('setSpell').checked !== spellOn) setSpell($('setSpell').checked);
}

// ---------- 맞춤법 검사 켜기·끄기 (이 컴퓨터에서만 기억) ----------
let spellOn = localStorage.getItem('spellOn') !== '0';
const applySpell = () => { document.documentElement.spellcheck = spellOn; };
applySpell();
function setSpell(on) {
  if (editing) finishEdit();   // 이미 그어진 빨간 줄까지 지우려면 글을 다시 그려야 함
  spellOn = !!on;
  localStorage.setItem('spellOn', spellOn ? '1' : '0');
  applySpell();
  const n = $('notes'), v = n.value; n.value = ''; n.value = v;
  renderStage();
  toast(spellOn ? '맞춤법 검사를 켰어요' : '맞춤법 검사를 껐어요 (빨간 밑줄이 안 나와요)');
}

// ---------- 집중 모드 (스크리브너처럼 슬라이드만 크게) ----------
function setFocusMode(on) {
  if (on === focusMode) return;
  focusMode = on;
  closePopup();
  document.body.classList.toggle('focus-mode', on);
  document.body.classList.remove('focus-reveal');
  if (on && view !== 'normal') setView('normal');
  window.api.setFullScreen(on);
  zoomMode = 'fit';
  updateStatus();
  setTimeout(() => { applyZoom(); drawSelection(); }, 60);
  setTimeout(() => { applyZoom(); drawSelection(); }, 400);   // 전체 화면 전환이 끝난 뒤 한 번 더 맞춤
  if (on) toast('집중 모드: 마우스를 맨 위로 올리면 도구 모음이 나와요. F11 또는 Esc로 나가요');
}

// 글 한 줄 입력 창 (Electron은 prompt()를 지원하지 않음)
function askText(title, value = '') {
  return new Promise((done) => {
    const back = $('dlg'), inp = $('dlgInput');
    $('dlgTitle').textContent = title;
    inp.value = value;
    back.classList.remove('hidden');
    setTimeout(() => { inp.focus(); inp.select(); });
    const finish = (v) => { back.classList.add('hidden'); inp.onkeydown = null; $('dlgOk').onclick = $('dlgCancel').onclick = null; done(v); };
    $('dlgOk').onclick = () => finish(inp.value);
    $('dlgCancel').onclick = () => finish(null);
    inp.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') finish(inp.value); if (e.key === 'Escape') finish(null); };
  });
}


function setView(v) {
  if (editing) finishEdit();
  view = v;
  $('workspace').classList.toggle('sorter', v === 'sorter');
  renderThumbs(); updateRibbon();
  if (v === 'normal') requestAnimationFrame(() => { applyZoom(); drawSelection(); });
}
function applyNotes() { $('notesBox').classList.toggle('hidden', !showNotes); requestAnimationFrame(() => { applyZoom(); drawSelection(); }); }

// ---------- 시작 준비 ----------
function setupToolbar() {
  document.querySelectorAll('[data-ic]').forEach((b) => {
    const label = b.dataset.label;
    b.innerHTML = ic(b.dataset.ic) + (label ? `<span class="lbl">${label}</span>` : '') + b.innerHTML;
    if (b.classList.contains('color-btn') && !b.querySelector('.bar')) b.insertAdjacentHTML('beforeend', '<i class="bar"></i>');
  });
  const fs = $('fontSel');
  const px = document.createElement('optgroup'); px.label = '픽셀 글꼴';
  for (const [f, l, g] of FONTS) { const o = new Option(l, f); o.style.fontFamily = f; (g === 'pixel' ? px : fs).appendChild(o); }
  fs.appendChild(px);
  fs.onchange = () => setFont(fs.value);
  const sz = $('sizeSel');
  sz.addEventListener('mousedown', () => setTimeout(() => sizeList(sz), 0));
  sz.addEventListener('change', () => setSize(sz.value));
  sz.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); sz.blur(); } });
  $('weightSel').onchange = () => setBold($('weightSel').value === 'bold');
  const ss = $('styleSel');
  TEXT_STYLES.forEach(([l], i) => ss.add(new Option(l, String(i))));
  ss.onchange = () => { const v = ss.value; ss.value = ''; if (v !== '') applyTextStyle(+v); };
  const sp = $('spacingInput');
  sp.addEventListener('change', () => { const v = +sp.value; if (v > 0) setProp('spacing', clamp(round(v * 100) / 100, 0.5, 5)); });
  sp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); sp.blur(); } });

  // 메뉴 막대
  const mb = $('menubar');
  for (const [k, l] of MENUS) {
    const b = document.createElement('button');
    b.className = 'mb-item'; b.dataset.menu = k; b.textContent = l;
    b.onclick = () => (openMenuName === k ? closePopup() : openMenu(k, b));
    b.onmouseenter = () => { if (openMenuName && openMenuName !== k && MENUS.some(([m]) => m === openMenuName)) openMenu(k, b); };
    mb.appendChild(b);
  }
  setToolbarHidden(localStorage.getItem('toolbarHidden') === '1');

  for (const t of THEMES) {
    const b = document.createElement('button');
    b.className = 'bs-theme';
    b.appendChild(themeCard(t));
    b.insertAdjacentHTML('beforeend', `<span>${t.name}</span>`);
    b.onclick = () => newDocument(t.id);
    $('bsThemes').appendChild(b);
  }
  document.querySelectorAll('.bs-item[data-bs]').forEach((b) => b.addEventListener('click', () => bsPage(b.dataset.bs)));
  $('zoomRange').oninput = () => setZoom(+$('zoomRange').value / 100);
}

function setupEvents() {
  setupTableGrip();
  setupTitleGrip();
  // 리본·메뉴 버튼은 누를 때 포커스를 뺏지 않게 (글자 편집 중 선택 영역 유지)
  document.addEventListener('mousedown', (e) => {
    if (e.target.closest('button') && !e.target.closest('.backstage')) e.preventDefault();
    if (!e.target.closest('#popup, #popup2, #menubar') && !e.target.closest('[data-cmd$="Menu"], [data-cmd="fontColor"]')) closePopup();
  }, true);
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cmd]');
    if (!b || b.disabled) return;
    const f = CMD[b.dataset.cmd];
    if (f) f(b.dataset.arg, b);
  });
  document.addEventListener('selectionchange', () => { if (!editing) return; saveRange(); updateRibbon(); });

  const wrap = $('stageWrap');
  wrap.addEventListener('mousedown', (e) => {
    if (e.target.closest('#altBar')) return;
    focusArea = 'stage';
    if (document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) document.activeElement.blur();
    const node = e.target.closest('.el-layer .el');
    if (e.button === 2) {
      if (editing && node?.dataset.id === editing) return;
      if (editing) finishEdit();
      if (node && isPageTitle(findEl(node.dataset.id))) { e.preventDefault(); startEdit(node.dataset.id, e.clientX, e.clientY); return; }   // 제목은 글 메뉴(잘라내기·복사·붙여넣기)만
      if (node && !sel.includes(node.dataset.id)) { sel = [node.dataset.id]; drawSelection(); updateRibbon(); }
      if (!node) { sel = []; drawSelection(); updateRibbon(); }
      return;
    }
    if (e.button !== 0) return;
    if (insertMode) { e.preventDefault(); beginDraw(e, toSlide(e)); return; }
    const h = e.target.closest('.handle');
    if (h) { e.preventDefault(); beginHandle(e, h.dataset.h, toSlide(e)); return; }
    if (editing && node && node.dataset.id === editing) {
      if (!e.target.closest('[contenteditable="true"]')) e.preventDefault();
      return;
    }
    if (node && isPageTitle(findEl(node.dataset.id))) { e.preventDefault(); startEdit(node.dataset.id, e.clientX, e.clientY); return; }   // Shift·Ctrl을 눌러도 상자로 안 잡힘
    // 원고: 글상자 없이 — 쪽의 빈 곳을 누르면 원고 끝에, 글(제목·본문)을 누르면 그 자리에 바로 쓰기
    const fe = !tplMode && !e.shiftKey && !e.ctrlKey && flowEl(S());
    if (fe && e.target.closest('#slide')) {
      const ne = node && findEl(node.dataset.id);
      if (!node || ne?.type === 'text') {
        e.preventDefault();
        if (!node && editing === fe.id) { caretToEnd(fe.id); return; }
        if (editing) finishEdit();
        if (node) startEdit(ne.id, e.clientX, e.clientY); else { startEdit(fe.id); caretToEnd(fe.id); }
        return;
      }
    }
    e.preventDefault();
    if (editing) finishEdit();
    if (node) {
      const id = node.dataset.id;
      if (e.shiftKey || e.ctrlKey) {
        sel = sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id];
        drawSelection(); updateRibbon();
        if (sel.includes(id)) beginMove(e, toSlide(e), null);
        return;
      }
      const wasOnly = sel.length === 1 && sel[0] === id;
      if (!sel.includes(id)) sel = [id];
      drawSelection(); updateRibbon();
      beginMove(e, toSlide(e), wasOnly && canEdit(findEl(id)) ? id : null);
      return;
    }
    sel = []; drawSelection(); updateRibbon();
    beginMarquee(e, toSlide(e));
  });
  wrap.addEventListener('dblclick', (e) => {
    if (e.target.closest('#altBar')) return;
    const node = e.target.closest('.el-layer .el');
    if (node && !editing) startEdit(node.dataset.id, e.clientX, e.clientY);
  });
  wrap.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (e.target.closest('#altBar')) return;
    const node = e.target.closest('.el-layer .el');
    if (editing && node?.dataset.id === editing) {
      saveRange();
      openPopup(null, (p) => {
        p.appendChild(mi('잘라내기', () => { restoreRange(); document.execCommand('cut'); }, { key: 'Ctrl+X' }));
        p.appendChild(mi('복사', () => { restoreRange(); document.execCommand('copy'); }, { key: 'Ctrl+C' }));
        p.appendChild(mi('붙여넣기', paste, { key: 'Ctrl+V' }));
        if (findEl(editing)?.flow) { p.appendChild(hr()); p.appendChild(mi('다음 쪽 넣기', insertPageBreak, { key: 'Ctrl+Enter' })); }
        const el = findEl(editing), td = e.target.closest('td');
        if (isPageTitle(el)) {
          p.appendChild(hr());
          p.appendChild(mi('제목 위치 조절하기', () => showTitleGrip()));
          p.appendChild(mi('제목을 맨 위로 붙이기 (모든 슬라이드)', () => setTitleTop(TITLE_TOP)));
        }
        if (el?.type === 'table' && td) {
          p.appendChild(hr());
          for (const [op, l] of [['rowAbove', '위에 행 삽입'], ['rowBelow', '아래에 행 삽입'], ['colLeft', '왼쪽에 열 삽입'], ['colRight', '오른쪽에 열 삽입'], ['delRow', '행 삭제'], ['delCol', '열 삭제']]) {
            p.appendChild(mi(l, () => { finishEdit(); tableOp(el, op, +td.dataset.r, +td.dataset.c); }));
          }
        }
      }, { x: e.clientX, y: e.clientY });
      return;
    }
    if (node) elementMenu(e.clientX, e.clientY, e.target.closest('td'));
    else stageMenu(e.clientX, e.clientY);
  });
  wrap.addEventListener('wheel', (e) => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    setZoom(zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1));
  }, { passive: false });

  // 글자 입력
  $('elLayer').addEventListener('input', () => {
    if (!editing) return;
    syncEdit(); markDirty(); drawSelection(); scheduleThumb();
    if (findEl(editing)?.flow) scheduleFlow();
  });
  $('elLayer').addEventListener('paste', (e) => {
    if (!editing) return;
    e.preventDefault();
    const t = e.clipboardData.getData('text/plain');
    const h = e.clipboardData.getData('text/html');
    if (h && !(t || '').startsWith(CLIP_MARK) && pasteRichHtml(h)) { syncEdit(); markDirty(); drawSelection(); scheduleThumb(); return; }
    if (!t) { window.api.clipboardRead().then(pasteImages); return; }   // 글자 없이 그림만 복사돼 있으면 그림으로
    if (t && !t.startsWith(CLIP_MARK)) document.execCommand('insertText', false, t);
  });

  // 그림 끌어다 놓기
  wrap.addEventListener('dragover', (e) => { if ([...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
  wrap.addEventListener('drop', async (e) => {
    const files = [...e.dataTransfer.files].filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;
    e.preventDefault();
    const p = toSlide(e);
    for (const f of files) await insertImage(await readFile(f), p);
  });
  $('imgInput').addEventListener('change', async () => {
    for (const f of $('imgInput').files) await insertImage(await readFile(f));
    $('imgInput').value = '';
  });

  // 미리 보기 목록
  const th = $('thumbs');
  let dragFrom = null;
  th.addEventListener('mousedown', (e) => {
    focusArea = 'thumbs';
    if (e.target.closest('.ch-edit')) { e.preventDefault(); renameCard(e.target.closest('.card-stack').dataset.card); return; }
    const hd = e.target.closest('.card-head');
    if (hd) { e.preventDefault(); if (e.button === 0) toggleCard(hd.parentElement.dataset.card); return; }
    const t = e.target.closest('.thumb');
    if (t && +t.dataset.i !== cur) goSlide(+t.dataset.i);
    else if (t) { if (editing) finishEdit(); sel = []; drawSelection(); updateRibbon(); }
  });
  th.addEventListener('dblclick', (e) => { if (view === 'sorter' && e.target.closest('.thumb')) setView('normal'); });
  th.addEventListener('contextmenu', (e) => {
    e.preventDefault(); focusArea = 'thumbs';
    const hd = e.target.closest('.card-head');
    if (hd) { const id = hd.parentElement.dataset.card; openPopup(null, (p) => { p.appendChild(mi('카드 제목 바꾸기…', () => renameCard(id))); p.appendChild(mi(openCards.has(id) ? '카드 접기' : '카드 펼치기', () => toggleCard(id))); }, { x: e.clientX, y: e.clientY }); return; }
    if (e.target.closest('.thumb')) slideMenu(e.clientX, e.clientY);
    else openPopup(null, (p) => { p.appendChild(mi('새 슬라이드', () => addSlide())); p.appendChild(mi('붙여넣기', paste)); }, { x: e.clientX, y: e.clientY });
  });
  th.addEventListener('dragstart', (e) => { const t = e.target.closest('.thumb'); if (!t) return; dragFrom = +t.dataset.i; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/x-slide', String(dragFrom)); });
  // 놓는 자리: 앞쪽 1/3 = 앞에, 뒤쪽 1/3 = 뒤에, 가운데 = 그 슬라이드와 한 카드로 (접힌 카드면 그 카드 끝에)
  const dropZone = (e, t) => {
    const r = t.getBoundingClientRect();
    const f = view === 'sorter' ? (e.clientX - r.left) / r.width : (e.clientY - r.top) / r.height;
    return !tplMode && f > 0.3 && f < 0.7 ? 'into' : f >= 0.5 ? 'after' : 'before';
  };
  const clearDrop = () => th.querySelectorAll('.drop-before,.drop-after,.drop-into').forEach((x) => x.classList.remove('drop-before', 'drop-after', 'drop-into'));
  th.addEventListener('dragover', (e) => {
    if (dragFrom == null) return;
    e.preventDefault();
    clearDrop();
    const t = e.target.closest('.thumb');
    if (t && +t.dataset.i !== dragFrom) t.classList.add('drop-' + dropZone(e, t));
  });
  th.addEventListener('drop', (e) => {
    if (dragFrom == null) return;
    e.preventDefault();
    const t = e.target.closest('.thumb');
    const from = dragFrom; dragFrom = null; clearDrop();
    if (t && dropZone(e, t) === 'into') return dropIntoCard(from, +t.dataset.i);
    let to = t ? +t.dataset.i + (dropZone(e, t) === 'after' ? 1 : 0) : doc.slides.length;
    // 접힌 카드 뒤에 놓으면 카드 전체 뒤로
    if (t?.classList.contains('stack-top') && dropZone(e, t) === 'after') to = runOf(+t.dataset.i).end + 1;
    if (t?.classList.contains('stack-top') && dropZone(e, t) === 'before') to = runOf(+t.dataset.i).start;
    moveSlide(from, to);
  });
  th.addEventListener('dragend', () => { dragFrom = null; clearDrop(); });
  // 목록 크기: Ctrl+휠, 상태 표시줄 −/+, 오른쪽 끝 끌기
  th.addEventListener('wheel', (e) => { if (!e.ctrlKey) return; e.preventDefault(); zoomThumbs(e.deltaY < 0 ? 1 : -1); }, { passive: false });
  $('thumbSmaller').onclick = () => zoomThumbs(-1);
  $('listPic').onclick = () => setListMode('pic');
  $('listTitle').onclick = () => setListMode('title');
  $('listBoth').onclick = () => setListMode('both');
  syncListBtns();
  $('thumbBigger').onclick = () => zoomThumbs(1);
  const grip = $('thumbsGrip');
  grip.addEventListener('mousedown', (e) => {
    e.preventDefault();
    const x0 = e.clientX, w0 = thumbsW;
    const mv = (m) => { thumbsW = clamp(w0 + m.clientX - x0, 150, 520); applyThumbsW(); };
    const up = () => { removeEventListener('mousemove', mv); removeEventListener('mouseup', up); localStorage.setItem('thumbsW', thumbsW); renderThumbs(); applyZoom(); drawSelection(); };
    addEventListener('mousemove', mv); addEventListener('mouseup', up);
  });
  grip.addEventListener('dblclick', () => { thumbsW = 220; localStorage.setItem('thumbsW', thumbsW); applyThumbsW(); renderThumbs(); applyZoom(); drawSelection(); });
  applyThumbsW();
  // 목록 폭이 바뀌면(창 크기·스크롤 막대) 미리 보기를 다시 맞춤
  // 단, 다시 그린 결과로 또 폭이 바뀌는 되풀이는 막음(1초에 3번 넘으면 그만) — 카드 접을 때 깜빡이며 버벅이던 문제 (2026-12-18)
  let roTimer = null, roHits = [];
  new ResizeObserver(() => {
    cancelAnimationFrame(roTimer);
    roTimer = requestAnimationFrame(() => {
      if (thumbWidth() === lastTW) return;
      const now = Date.now();
      roHits = roHits.filter((x) => now - x < 1000);
      if (roHits.length >= 3) return;
      roHits.push(now);
      renderThumbs();
    });
  }).observe(th);

  // 노트
  let notesUndo = false;
  $('notes').addEventListener('focus', () => { if (editing) finishEdit(); notesUndo = false; });
  $('notes').addEventListener('input', () => { if (!notesUndo) { pushUndo(); notesUndo = true; } S().notes = $('notes').value; markDirty(); });

  // 슬라이드 쇼 마우스
  const sh = $('show');
  sh.addEventListener('mousemove', showCursor);
  sh.addEventListener('click', () => { const b = $('showStage').querySelector('.show-blank'); if (b) { b.remove(); return; } showNext(); });
  sh.addEventListener('contextmenu', (e) => { e.preventDefault(); showPrev(); });
  sh.addEventListener('wheel', (e) => (e.deltaY > 0 ? showNext() : showPrev()));

  addEventListener('mousemove', (e) => {
    if (!focusMode) return;
    const b = document.body, tb = $('toolbar');
    if (e.clientY < 10) b.classList.add('focus-reveal');
    else if (b.classList.contains('focus-reveal') && e.clientY > tb.offsetHeight + 40 && $('popup').classList.contains('hidden')) b.classList.remove('focus-reveal');
  });
  addEventListener('resize', () => {
    if (show) $('showStage').querySelectorAll('.show-layer').forEach(layoutShowLayer);
    if (zoomMode === 'fit') { applyZoom(); drawSelection(); }
  });
  new ResizeObserver(() => { if (zoomMode === 'fit' && !show) { applyZoom(); drawSelection(); } }).observe(wrap);

  document.addEventListener('keydown', onKey);
}

function onKey(e) {
  if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'w' || e.key === 'W' || e.key === 'ㅈ' || e.key === 'Tab')) {   // 프로젝트 탭 (Ctrl+W가 창을 닫아 버리지 않게 늘 막음)
    e.preventDefault();
    if (show || !$('dlg').classList.contains('hidden') || !$('setDlg').classList.contains('hidden') || trashOpen() || !$('backstage').classList.contains('hidden')) return;
    if (e.key === 'Tab') { if (tabs.length > 1) goTab((tabNo + (e.shiftKey ? tabs.length - 1 : 1)) % tabs.length); } else if (!e.repeat) closeTab(tabNo);
    return;
  }
  if (!$('dlg').classList.contains('hidden')) return;
  if (trashOpen()) { if (e.key === 'Escape') { e.preventDefault(); closeTrash(); } return; }
  if (!$('setDlg').classList.contains('hidden')) { const k = e.key; if (k === 'Escape') closeSettings(false); if (k === 'Enter') closeSettings(true); return; }
  if (show) return showKey(e);
  const k = e.key, ctrl = e.ctrlKey || e.metaKey, lk = k.length === 1 ? k.toLowerCase() : k;
  if (!$('backstage').classList.contains('hidden')) { if (k === 'Escape') closeBackstage(); return; }
  if (!$('popup').classList.contains('hidden') && k === 'Escape') { closePopup(); return; }
  if (k === 'F7') { e.preventDefault(); return setSpell(!spellOn); }
  if (k === 'F5') { e.preventDefault(); return startShow(e.shiftKey); }
  if (k === 'F11' || (ctrl && e.shiftKey && lk === 'f')) { e.preventDefault(); return setFocusMode(!focusMode); }
  if (ctrl && e.shiftKey && lk === 'l' && !editing) { e.preventDefault(); return setListMode(LIST_MODES[(LIST_MODES.indexOf(listMode) + 1) % 3]); }
  if (ctrl && k === 'F1') { e.preventDefault(); return setToolbarHidden(!toolbarHidden); }
  if (ctrl && k === 'Enter' && !tplMode && !e.shiftKey && !e.altKey && flowEl(S()) && (focusArea === 'stage' || editing)) { e.preventDefault(); return insertPageBreak(); }
  if (k === 'Escape' && tplMode && !editing && !sel.length && !insertMode) { exitTemplateMode(); return; }
  if (ctrl && lk === 's') { e.preventDefault(); return save(e.shiftKey); }
  if (ctrl && lk === 'o') { e.preventDefault(); return openDoc(); }
  if (ctrl && k === ',') { e.preventDefault(); return openSettings(); }
  if (ctrl && (k === '\\' || e.code === 'Backslash')) { e.preventDefault(); return setSplit(!splitOn); }
  if (ctrl && e.altKey && lk === 'n' && !tplMode) { e.preventDefault(); return newAlt(true); }   // 새 안 (지금 안 복사)
  if (ctrl && lk === 'n') { e.preventDefault(); return e.shiftKey ? newDocument(doc.theme) : addSlide(); }
  if (e.altKey && !ctrl && !tplMode && (k === 'ArrowLeft' || k === 'ArrowRight') && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) {
    e.preventDefault(); return switchAlt(altCurOf(S()) + (k === 'ArrowLeft' ? -1 : 1));   // 이전/다음 안
  }
  if (ctrl && lk === 'p') { e.preventDefault(); return exportPdf(); }
  if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if (editing) {
    if (k === 'Escape') { e.preventDefault(); finishEdit(); dropTitleSel(); drawSelection(); updateRibbon(); return; }
    if (ctrl && ['b', 'i', 'u'].includes(lk)) { e.preventDefault(); return inlineCmd({ b: 'bold', i: 'italic', u: 'underline' }[lk]); }
    if (ctrl && ['l', 'e', 'r', 'j'].includes(lk)) { e.preventDefault(); return setProp('align', { l: 'left', e: 'center', r: 'right', j: 'justify' }[lk]); }
    if (ctrl && (k === ']' || k === '[')) { e.preventDefault(); return stepSize(k === ']' ? 1 : -1); }
    if (k === 'Tab' && findEl(editing)?.type === 'table') {
      e.preventDefault();
      const tds = [...nodeOf(editing).querySelectorAll('td')];
      const i = tds.indexOf(document.activeElement);
      const nx = tds[(i + (e.shiftKey ? -1 : 1) + tds.length) % tds.length];
      nx.focus(); const r = document.createRange(); r.selectNodeContents(nx); getSelection().removeAllRanges(); getSelection().addRange(r);
    }
    return;
  }
  if (ctrl) {
    const map = {
      z: undo, y: redo, c: () => copySel(false), x: () => copySel(true), v: paste, d: duplicateSel,
      a: () => { if (focusArea === 'stage') { sel = pickable(S().elements).map((x) => x.id); drawSelection(); updateRibbon(); } },
      b: () => inlineCmd('bold'), i: () => inlineCmd('italic'), u: () => inlineCmd('underline'),
      l: () => setProp('align', 'left'), e: () => setProp('align', 'center'), r: () => setProp('align', 'right'), j: () => setProp('align', 'justify'),
      ']': () => stepSize(1), '[': () => stepSize(-1),
    };
    if (e.shiftKey && lk === 'z') { e.preventDefault(); return redo(); }
    if (map[lk]) { e.preventDefault(); map[lk](); return; }
    if (k.startsWith('Arrow') && sel.length) { e.preventDefault(); nudge(k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : 0, k === 'ArrowUp' ? -1 : k === 'ArrowDown' ? 1 : 0); }
    return;
  }
  if (k === 'Escape') { if (insertMode) setInsertMode(null); else if (!sel.length && focusMode) setFocusMode(false); else { sel = []; drawSelection(); updateRibbon(); } return; }
  if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); if (sel.length) deleteSel(); else if (focusArea === 'thumbs') deleteSlide(); return; }
  if (k.startsWith('Arrow')) {
    e.preventDefault();
    if (sel.length) { const s = e.shiftKey ? 20 : 4; nudge(k === 'ArrowLeft' ? -s : k === 'ArrowRight' ? s : 0, k === 'ArrowUp' ? -s : k === 'ArrowDown' ? s : 0); }
    else goSlide(cur + (k === 'ArrowLeft' || k === 'ArrowUp' ? -1 : 1));
    return;
  }
  if (k === 'PageDown' || k === 'PageUp') { e.preventDefault(); return goSlide(cur + (k === 'PageDown' ? 1 : -1)); }
  if (!sel.length && (k === 'Home' || k === 'End')) { e.preventDefault(); return goSlide(k === 'Home' ? 0 : doc.slides.length - 1); }
  if (k === 'Tab') {
    e.preventDefault();
    const els = pickable(S().elements); if (!els.length) return;
    const i = els.findIndex((x) => x.id === sel[0]);
    sel = [els[(i + (e.shiftKey ? -1 : 1) + els.length) % els.length].id];
    drawSelection(); updateRibbon(); return;
  }
  const one = sel.length === 1 ? findEl(sel[0]) : null;
  if ((k === 'F2' || k === 'Enter') && canEdit(one)) { e.preventDefault(); return startEdit(one.id, null, null, k === 'Enter'); }
  if (canEdit(one) && one.type !== 'table' && !e.altKey && (k.length === 1 || k === 'Process')) {
    // 선택만 된 상태에서 글자를 치면 바로 그 글 상자에 입력 시작 (치는 글자가 내용을 바꿈)
    startEdit(one.id, null, null, true);
  }
}

// ---------- 시작 ----------
(async () => {
  // 픽셀 글꼴을 먼저 불러옴 (늦게 바뀌면 쪽 넘김 자리가 틀어짐). 2초 안에 안 되면 그냥 시작
  await Promise.race([Promise.allSettled([...document.fonts].map((f) => f.load())), new Promise((r) => setTimeout(r, 2000))]);
  document.execCommand('defaultParagraphSeparator', false, 'div');
  setupToolbar();
  setupEvents();
  syncInfo = (await window.api.syncInfo?.()) || { on: false };
  await loadTemplates();
  await pullSharedSettings();
  if (!localStorage.getItem('textDefaults')) {
    localStorage.setItem('textDefaults', JSON.stringify(DEF)); pushSharedSettings();
    templates.slides.forEach((t) => applyDefaultsToEls(t.elements));
    saveTemplates();
  }
  try {
    const raw = await window.api.autosaveRead();
    if (raw) {
      const o = JSON.parse(raw);
      if (o.doc && o.doc.slides?.length) { doc = o.doc; filePath = o.filePath || null; cur = clamp(o.cur || 0, 0, doc.slides.length - 1); dirty = !!o.dirty; restoreTabs(o); }
    }
  } catch (e) { console.error('자동 저장을 읽지 못함', e); }
  renderAll(); updateTitle();
  setupSplit();
  if (filePath) {
    // 꺼져 있는 동안 다른 컴퓨터에서 고쳤으면: 이쪽에 안 저장된 게 없으면 그걸 불러오고, 있으면 물어봄
    const r = await window.api.fileRead(filePath).catch(() => null), d = r && parseDocText(r.text);
    if (d && JSON.stringify(d) !== JSON.stringify(doc)) {
      if (!dirty) { doc = d; cur = clamp(cur, 0, doc.slides.length - 1); renderAll(); updateTitle(); toast('다른 컴퓨터에서 고친 내용을 불러왔어요'); }
      else resolveConflict();
    } else if (dirty) autosaveNow();   // 지난번에 파일까지 못 쓰고 꺼졌으면 지금 씀
  }
  const upd = +localStorage.getItem('updateRestart') || 0;
  localStorage.removeItem('updateRestart');
  if (Date.now() - upd > 60000) openBackstage('home');   // 앱을 켤 때는 먼저 프레젠테이션 고르는 화면
  $('ver').textContent = 'v' + (await window.api.appVersion());
})();

// 확인·시험용 (개발 도구에서 SM.doc() 등)
window.SM = {
  insertPageBreak, moveFlowTable,
  toManuscript, flowLayout: (i) => flowLayout(doc, doc.slides[i ?? cur]), pageCount: (i) => flowPageCount(doc, doc.slides[i ?? cur]), stageH: () => stageH, caretToEnd,
  doc: () => doc, cur: () => cur, sel: () => sel, editing: () => editing,
  exportPdf,
  addSlide, goSlide, startShow, endShow, showNext, startEdit, finishEdit, insertImage, insertTable, setInsertMode, undo, redo, change, applyLayout,
  setTitleTop, setSpell, openInTab, goTab, closeTab, openRecent, newDocument, tabs: () => tabs.map((_, i) => ({ name: tabName(i), on: i === tabNo, path: tabInfo(i).filePath || null })),
  loadDoc, setView, setFocusMode, openSettings, closeSettings, DEF: () => DEF, enterTemplateMode, exitTemplateMode, templates: () => templates, askText, applyTextStyle, setHighlight, setBold,
  setSplit, splitT: () => splitT, resolveConflict, syncInfo: () => syncInfo, addFolder, newFileIn, renderFolders, folders: () => folderCache, cardJoinNext, cardTakeOut, cardUngroup, toggleCard, renameCard, setListMode, dropIntoCard, moveSlide, zoomThumbs, thumbWidth, newAlt, switchAlt, pasteImages, pasteRichHtml, cleanPastedHtml, htmlTables, deleteSel, deleteSlide, deleteAlt, openTrash, restoreTrash, loadFileText, filePath: () => filePath,
};
