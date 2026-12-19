// 슬라이드 메이커 — 슬라이드 그리기 (편집 화면·미리 보기·슬라이드 쇼·PDF가 모두 이 코드로 그림)
// 좌표 단위: 슬라이드 16:9 = 960×540 (1단위 = 1pt = 1/72인치 → pptx로 그대로 옮겨짐)

export const THEMES = [
  { id: 'basic',    name: '기본',     bg: '#FFFFFF', title: '#1F1F1F', text: '#3B3B3B', accent: '#D35230', titleFont: 'Malgun Gothic', bodyFont: 'Malgun Gothic' },
  { id: 'slate',    name: '슬레이트', bg: '#1F2937', title: '#F9FAFB', text: '#D1D5DB', accent: '#60A5FA', titleFont: 'Malgun Gothic', bodyFont: 'Malgun Gothic' },
  { id: 'forest',   name: '숲',       bg: '#F1F5EE', title: '#1E4D2B', text: '#2F3E33', accent: '#3F8F4E', titleFont: 'Malgun Gothic', bodyFont: 'Malgun Gothic' },
  { id: 'ocean',    name: '바다',     bg: '#0B3954', title: '#FFFFFF', text: '#BFD7EA', accent: '#FF5A5F', titleFont: 'Malgun Gothic', bodyFont: 'Malgun Gothic' },
  { id: 'sunset',   name: '노을',     bg: '#FFF4E6', title: '#9C2C13', text: '#5A3E36', accent: '#F08A24', titleFont: 'Malgun Gothic', bodyFont: 'Malgun Gothic' },
  { id: 'lavender', name: '라벤더',   bg: '#F3F0FF', title: '#4C3A8C', text: '#3F3D56', accent: '#7C5CFF', titleFont: 'Malgun Gothic', bodyFont: 'Malgun Gothic' },
  { id: 'mono',     name: '모노',     bg: '#111111', title: '#FFFFFF', text: '#CCCCCC', accent: '#FFD166', titleFont: 'Malgun Gothic', bodyFont: 'Malgun Gothic' },
  { id: 'paper',    name: '종이',     bg: '#FAF7F0', title: '#222222', text: '#444444', accent: '#2A9D8F', titleFont: 'Batang', bodyFont: 'Batang' },
];

export const FONTS = [
  ['Malgun Gothic', '맑은 고딕'], ['Gulim', '굴림'], ['Dotum', '돋움'], ['Batang', '바탕'], ['Gungsuh', '궁서'],
  ['Arial', 'Arial'], ['Calibri', 'Calibri'], ['Segoe UI', 'Segoe UI'], ['Georgia', 'Georgia'],
  ['Times New Roman', 'Times New Roman'], ['Verdana', 'Verdana'], ['Tahoma', 'Tahoma'], ['Consolas', 'Consolas'], ['Impact', 'Impact'],
  // 픽셀 글꼴: 앱에 같이 들어 있음 (fonts/, style.css @font-face) → 설치 안 된 컴퓨터에서도 나옴
  ['Galmuri11', '갈무리 11', 'pixel'], ['Galmuri14', '갈무리 14', 'pixel'], ['Galmuri9', '갈무리 9', 'pixel'], ['Galmuri7', '갈무리 7', 'pixel'], ['DungGeunMo', '둥근모꼴', 'pixel'],
];
export const fontLabel = (f) => (FONTS.find((x) => x[0] === f) || [f, f])[1];

export const SHAPES = [
  ['rect', '사각형'], ['roundRect', '둥근 사각형'], ['ellipse', '타원'], ['triangle', '삼각형'], ['rtTriangle', '직각 삼각형'],
  ['diamond', '다이아몬드'], ['pentagon', '오각형'], ['hexagon', '육각형'], ['star5', '별'],
  ['rightArrow', '오른쪽 화살표'], ['leftArrow', '왼쪽 화살표'], ['upArrow', '위쪽 화살표'], ['downArrow', '아래쪽 화살표'],
  ['line', '선'], ['arrow', '화살표 선'],
];

export const theme = (doc) => THEMES.find((t) => t.id === doc.theme) || THEMES[0];
export const isLine = (el) => el.type === 'shape' && (el.shape === 'line' || el.shape === 'arrow');
export const slideBg = (doc, s) => s.bg || theme(doc).bg;
export function textColor(doc, el) {
  if (el.color) return el.color;
  if (el.type === 'shape') return '#FFFFFF';
  return el.role === 'title' ? theme(doc).title : theme(doc).text;
}
export const fontOf = (doc, el) => el.font || (el.role === 'title' ? theme(doc).titleFont : theme(doc).bodyFont);
export function fillOf(doc, el) {
  if (el.fill === 'none') return null;
  if (el.fill) return el.fill;
  return el.type === 'shape' ? theme(doc).accent : null;
}
export function strokeOf(doc, el) {
  if (el.stroke === 'none') return null;
  if (el.stroke) return el.stroke;
  if (el.type !== 'shape') return null;
  return isLine(el) ? theme(doc).accent : shade(theme(doc).accent, -0.25);
}

// 색 섞기: amt > 0 → 흰색 쪽, < 0 → 검은색 쪽
export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt)));
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
}

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export function isEmptyHtml(html) {
  if (!html) return true;
  const d = document.createElement('div');
  d.innerHTML = html;
  return !d.textContent.trim() && !d.querySelector('img');
}

// ---------- 도형 모양 (실제 크기 좌표의 SVG path) ----------
function poly(pts) { return 'M' + pts.map((p) => p.map((v) => +v.toFixed(2)).join(' ')).join(' L') + ' Z'; }
export function shapePath(kind, w, h) {
  switch (kind) {
    case 'roundRect': {
      const r = Math.min(w, h) * 0.1667;
      return `M${r} 0 H${w - r} A${r} ${r} 0 0 1 ${w} ${r} V${h - r} A${r} ${r} 0 0 1 ${w - r} ${h} H${r} A${r} ${r} 0 0 1 0 ${h - r} V${r} A${r} ${r} 0 0 1 ${r} 0 Z`;
    }
    case 'ellipse': return `M0 ${h / 2} A${w / 2} ${h / 2} 0 1 0 ${w} ${h / 2} A${w / 2} ${h / 2} 0 1 0 0 ${h / 2} Z`;
    case 'triangle': return poly([[w / 2, 0], [w, h], [0, h]]);
    case 'rtTriangle': return poly([[0, 0], [w, h], [0, h]]);
    case 'diamond': return poly([[w / 2, 0], [w, h / 2], [w / 2, h], [0, h / 2]]);
    case 'hexagon': { const a = Math.min(w * 0.25, h * 0.5 * 0.577 * 2); return poly([[a, 0], [w - a, 0], [w, h / 2], [w - a, h], [a, h], [0, h / 2]]); }
    case 'pentagon': {
      const pts = [];
      for (let i = 0; i < 5; i++) { const t = -Math.PI / 2 + (i * 2 * Math.PI) / 5; pts.push([Math.cos(t), Math.sin(t)]); }
      const minY = -1, maxY = Math.max(...pts.map((p) => p[1])), minX = Math.min(...pts.map((p) => p[0]));
      return poly(pts.map(([x, y]) => [((x - minX) / (-minX * 2)) * w, ((y - minY) / (maxY - minY)) * h]));
    }
    case 'star5': {
      const pts = [];
      for (let i = 0; i < 10; i++) {
        const t = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.382 : 1;
        pts.push([r * Math.cos(t), r * Math.sin(t)]);
      }
      const ys = pts.map((p) => p[1]), minY = Math.min(...ys), maxY = Math.max(...ys);
      return poly(pts.map(([x, y]) => [((x + 0.951) / 1.902) * w, ((y - minY) / (maxY - minY)) * h]));
    }
    case 'rightArrow': { const hl = Math.min(w, h) * 0.5; return poly([[0, h * 0.25], [w - hl, h * 0.25], [w - hl, 0], [w, h / 2], [w - hl, h], [w - hl, h * 0.75], [0, h * 0.75]]); }
    case 'leftArrow': { const hl = Math.min(w, h) * 0.5; return poly([[w, h * 0.25], [hl, h * 0.25], [hl, 0], [0, h / 2], [hl, h], [hl, h * 0.75], [w, h * 0.75]]); }
    case 'upArrow': { const hl = Math.min(w, h) * 0.5; return poly([[w * 0.25, h], [w * 0.25, hl], [0, hl], [w / 2, 0], [w, hl], [w * 0.75, hl], [w * 0.75, h]]); }
    case 'downArrow': { const hl = Math.min(w, h) * 0.5; return poly([[w * 0.25, 0], [w * 0.25, h - hl], [0, h - hl], [w / 2, h], [w, h - hl], [w * 0.75, h - hl], [w * 0.75, 0]]); }
    default: return `M0 0 H${w} V${h} H0 Z`;
  }
}

const SVGNS = 'http://www.w3.org/2000/svg';
function shapeSvg(doc, el) {
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('class', 'shape-svg');
  const stroke = strokeOf(doc, el), sw = el.strokeW ?? (isLine(el) ? 2.25 : 1);
  if (isLine(el)) {
    svg.setAttribute('viewBox', `0 0 ${Math.max(el.w, 1)} 12`);
    svg.setAttribute('width', el.w); svg.setAttribute('height', 12);
    const ln = document.createElementNS(SVGNS, 'line');
    const head = el.shape === 'arrow' ? Math.max(sw * 3, 6) : 0;
    ln.setAttribute('x1', 0); ln.setAttribute('y1', 6); ln.setAttribute('x2', Math.max(el.w - head * 0.8, 0)); ln.setAttribute('y2', 6);
    ln.setAttribute('stroke', stroke || 'transparent'); ln.setAttribute('stroke-width', sw);
    if (el.dash) ln.setAttribute('stroke-dasharray', `${sw * 3} ${sw * 2}`);
    svg.appendChild(ln);
    if (head) {
      const p = document.createElementNS(SVGNS, 'path');
      p.setAttribute('d', poly([[el.w, 6], [el.w - head, 6 - head / 2], [el.w - head, 6 + head / 2]]));
      p.setAttribute('fill', stroke || 'transparent');
      svg.appendChild(p);
    }
    return svg;
  }
  svg.setAttribute('viewBox', `0 0 ${el.w} ${el.h}`);
  svg.setAttribute('width', el.w); svg.setAttribute('height', el.h);
  const p = document.createElementNS(SVGNS, 'path');
  p.setAttribute('d', shapePath(el.shape, el.w, el.h));
  p.setAttribute('fill', fillOf(doc, el) || 'none');
  p.setAttribute('stroke', stroke || 'none');
  p.setAttribute('stroke-width', sw);
  if (el.dash) p.setAttribute('stroke-dasharray', `${sw * 3} ${sw * 2}`);
  svg.appendChild(p);
  return svg;
}

// 요소 위치·글자 모양을 노드에 입힘 (편집 중인 노드도 다시 만들지 않고 이것만 다시 부름)
export function applyElStyles(doc, el, node) {
  const line = isLine(el);
  Object.assign(node.style, {
    left: el.x + 'px', top: (line ? el.y - 6 : el.y) + 'px', width: el.w + 'px', height: (line ? 12 : el.h) + 'px',
    transform: el.rot ? `rotate(${el.rot}deg)` : '',
  });
  if (el.type === 'shape') {
    const old = node.querySelector('.shape-svg');
    const svg = shapeSvg(doc, el);
    old ? old.replaceWith(svg) : node.prepend(svg);
  }
  if (el.type === 'text') {
    const f = fillOf(doc, el), s = strokeOf(doc, el);
    node.style.background = f || '';
    node.style.outline = s ? `${el.strokeW ?? 1}px solid ${s}` : '';
    node.style.outlineOffset = s ? `-${el.strokeW ?? 1}px` : '';
  }
  const txt = node.querySelector('.txt');
  if (txt) {
    Object.assign(txt.style, {
      fontFamily: `"${fontOf(doc, el)}", "Malgun Gothic", sans-serif`,
      fontSize: (el.size || 18) + 'px',
      color: textColor(doc, el),
      textAlign: el.align || 'left',
      justifyContent: { top: 'flex-start', middle: 'center', bottom: 'flex-end' }[el.valign || 'top'],
      lineHeight: String(1.2 * (el.spacing || 1)),
    });
    const inner = txt.firstChild;
    inner.className = 'txt-inner' + (el.list ? ' list-' + el.list : '') + (el.ph ? ' ph' : '');
    inner.dataset.ph = el.ph || '';
  }
  if (el.type === 'table') {
    const tb = node.querySelector('table');
    tb.style.fontFamily = `"${fontOf(doc, el)}", "Malgun Gothic", sans-serif`;
    tb.style.fontSize = (el.size || 14) + 'px';
  }
  if (el.type === 'image') node.style.opacity = el.opacity ?? 1;
}

// 표 색: 머리글 = 강조색, 본문 = 강조색을 아주 연하게 (줄마다 번갈아)
export function tableColors(doc, el) {
  const a = el.fill && el.fill !== 'none' ? el.fill : theme(doc).accent;
  return { head: a, headText: '#FFFFFF', row1: shade(a, 0.85), row2: shade(a, 0.93), text: el.color || '#222222', border: '#FFFFFF' };
}

export function renderElement(doc, el, opts = {}) {
  const node = document.createElement('div');
  node.className = 'el el-' + el.type + (isLine(el) ? ' el-line' : '');
  node.dataset.id = el.id;
  if ((el.type === 'text' || (el.type === 'shape' && !isLine(el)))) {
    const txt = document.createElement('div');
    txt.className = 'txt';
    const inner = document.createElement('div');
    inner.innerHTML = el.field === 'slidenum' ? `<div>${(opts.index ?? 0) + 1}</div>` : el.html || '';
    txt.appendChild(inner);
    node.appendChild(txt);
  }
  if (el.type === 'image') {
    const img = document.createElement('img');
    img.src = el.src; img.draggable = false;
    node.appendChild(img);
  }
  if (el.type === 'table') {
    const c = tableColors(doc, el);
    const tb = document.createElement('table');
    tb.className = 'tbl';
    const cg = document.createElement('colgroup');
    const total = (el.colW || []).reduce((a, b) => a + b, 0) || 1;
    (el.colW || el.cells[0].map(() => 1)).forEach((w) => { const col = document.createElement('col'); col.style.width = (w / total) * 100 + '%'; cg.appendChild(col); });
    tb.appendChild(cg);
    el.cells.forEach((row, r) => {
      const tr = document.createElement('tr');
      row.forEach((cell, ci) => {
        const td = document.createElement('td');
        td.textContent = cell;
        td.dataset.r = r; td.dataset.c = ci;
        const head = r === 0 && el.header !== false;
        td.style.background = head ? c.head : r % 2 ? c.row1 : c.row2;
        td.style.color = head ? c.headText : c.text;
        td.style.fontWeight = head ? '700' : '';
        td.style.borderColor = c.border;
        tr.appendChild(td);
      });
      tb.appendChild(tr);
    });
    node.appendChild(tb);
  }
  applyElStyles(doc, el, node);
  if (opts.editor && el.ph && isEmptyHtml(el.html)) node.querySelector('.txt-inner')?.classList.add('is-empty');
  return node;
}

// 슬라이드 한 장 (미리 보기·쇼·PDF용: 비어 있는 개체 틀은 그리지 않음)
export function renderSlide(doc, s, opts = {}) {
  const d = document.createElement('div');
  d.className = 'slide-render';
  d.style.width = doc.w + 'px';
  d.style.height = doc.h + 'px';
  d.style.background = slideBg(doc, s);
  // 원고 쪽: opts.page = 몇 번째 쪽(0부터). 편집 화면처럼 쪽을 세로로 이어 붙인 큰 판에서 그 쪽만 잘라 보여 줌
  const fe = opts.page != null ? flowEl(s) : null;
  if (fe) {
    const lay = flowLayout(doc, s), stride = doc.h + PAGE_GAP;
    d.style.overflow = 'hidden';
    const tall = document.createElement('div');
    tall.style.cssText = `position:absolute;left:0;top:${-opts.page * stride}px;width:${doc.w}px;height:${lay.pages * stride}px`;
    for (const el of s.elements) {
      if (el.ph && isEmptyHtml(el.html) && !opts.showPlaceholders) continue;
      const n = renderElement(doc, el, { editor: opts.showPlaceholders, index: opts.index });
      if (el === fe) { const inner = n.querySelector('.txt-inner'); if (inner) inner.innerHTML = lay.html; n.style.height = 'auto'; }
      tall.appendChild(n);
    }
    d.appendChild(tall);
    return d;
  }
  for (const el of s.elements) {
    if (el.ph && isEmptyHtml(el.html) && !opts.showPlaceholders) continue;
    d.appendChild(renderElement(doc, el, { editor: opts.showPlaceholders, index: opts.index }));
  }
  return d;
}

// ---------- 원고 (2026-12-18 사용자: 글상자 대신 원고처럼 바로 쓰기, 넘치면 밑에 다음 쪽 — 한글처럼) ----------
// 슬라이드 안 flow:true 글이 원고 본문. 쪽은 세로로 이어 붙임: k쪽은 y = k × (doc.h + PAGE_GAP)부터.
// 쪽이 넘치는 줄 앞에 '쪽 넘김 칸'(.pg-gap, 저장 안 함)을 넣어 그 줄을 다음 쪽 위 여백 자리로 밀어냄. Ctrl+Enter = 쪽 나눔 표시(.pb, 저장됨).
export const FLOW_MT = 40, FLOW_MB = 36, PAGE_GAP = 28;
export const flowEl = (s) => s?.elements?.find((e) => e.flow && e.type === 'text') || null;
export const stripGaps = (html) => (html || '').replace(/<(span|div) class="pg-gap"[^>]*><\/\1>/g, '');
// 글 조각(글자 줄 조각·줄바꿈·표·그림·쪽 나눔)을 문서 순서대로
function lineItems(node, scale) {
  const base = node.getBoundingClientRect().top;
  const inner = node.querySelector('.txt-inner') || node;
  const items = [];
  const rg = document.createRange();
  const walk = (p) => {
    for (const n of p.childNodes) {
      if (n.nodeType === 3) {
        if (!n.nodeValue.replace(/[\s\u200b]/g, '')) continue;
        rg.selectNodeContents(n);
        [...rg.getClientRects()].filter((r) => r.height > 0).forEach((r, i) => items.push({ top: (r.top - base) / scale, bottom: (r.bottom - base) / scale, node: n, frag: i, rtop: r.top }));
      } else if (n.nodeType === 1) {
        if (n.classList.contains('pg-gap')) continue;
        if (n.classList.contains('pb')) { items.push({ pb: true, node: n }); continue; }
        if (/^(TABLE|IMG|BR|HR)$/.test(n.tagName)) {
          const r = n.getBoundingClientRect();
          if (n.tagName === 'BR' && r.height === 0) continue;
          items.push({ top: (r.top - base) / scale, bottom: (r.bottom - base) / scale, node: n, el: true });
          continue;
        }
        walk(n);
      }
    }
  };
  walk(inner);
  return items;
}
function groupLines(items) {
  const lines = [];
  let forced = false;
  for (const it of items) {
    if (it.pb) { forced = true; continue; }
    const last = lines[lines.length - 1];
    if (last && !forced && it.top < last.bottom - Math.min(4, (last.bottom - last.top) / 2)) { last.bottom = Math.max(last.bottom, it.bottom); continue; }
    lines.push({ top: it.top, bottom: it.bottom, first: it, forced });
    forced = false;
  }
  return lines;
}
export const measureLines = (node, scale = 1) => groupLines(lineItems(node, scale)).map(({ top, bottom }) => ({ top, bottom }));
// 줄 맨 앞에 쪽 넘김 칸 넣기 (글 조각 중간 줄이면 그 줄 첫 글자를 찾아 나눔)
function insertGap(line, h) {
  const it = line.first;
  const sp = document.createElement('span');
  sp.className = 'pg-gap'; sp.contentEditable = 'false';
  sp.style.cssText = `display:inline-block;width:100%;height:${h}px;vertical-align:top`;
  // 문단 맨 앞에서 넘기면 문단 앞에 블록 칸을 넣음 (줄 안에 넣으면 커서가 쪽 사이 틈만큼 길게 보임, 2026-12-18)
  const blk = it.frag > 0 ? null : blockStart(it.node);
  if (blk) { sp.style.cssText = `display:block;height:${h}px`; const d = document.createElement('div'); d.className = 'pg-gap'; d.contentEditable = 'false'; d.style.cssText = sp.style.cssText; blk.before(d); return d; }
  if (it.el) { it.node.before(sp); return sp; }
  let node = it.node;
  if (it.frag > 0) {
    const rg = document.createRange();
    let lo = 0, hi = node.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      rg.setStart(node, mid); rg.setEnd(node, mid + 1);
      const rs = rg.getClientRects();
      const t = rs.length ? rs[rs.length - 1].top : -1e9;
      if (t >= it.rtop - 1) hi = mid; else lo = mid + 1;
    }
    if (lo > 0) node = node.splitText(lo);
  }
  node.before(sp);
  return sp;
}
// node가 들어 있는 문단(블록)의 맨 앞이면 그 블록 (원고 맨 바깥 .txt-inner는 빼고)
const BLOCK_TAGS = /^(DIV|P|LI|H[1-6]|BLOCKQUOTE|TABLE|UL|OL|HR)$/;
function blockStart(node) {
  let b = node.nodeType === 1 && BLOCK_TAGS.test(node.tagName) ? node : node.parentElement;
  while (b && !BLOCK_TAGS.test(b.tagName) && !b.classList.contains('txt-inner')) b = b.parentElement;
  if (!b || b.classList.contains('txt-inner')) return null;
  const r = document.createRange(); r.setStart(b, 0); r.setEndBefore(node);
  const f = r.cloneContents();
  if (f.textContent.replace(/[\s\u200b]/g, '') || f.querySelector?.('img,br,table,hr')) return null;
  // 바깥 블록들도 같은 자리에서 시작하면 가장 바깥(원고 바로 아래)까지 올라감
  while (b.parentElement && !b.parentElement.classList.contains('txt-inner') && b.parentElement.firstChild === b) b = b.parentElement;
  return b;
}
// 원고 노드(그려진 것)에 쪽 넘김 칸을 다시 넣고 쪽 수를 돌려줌. scale = 화면 배율
export function layoutFlow(doc, el, node, scale = 1) {
  const inner = node.querySelector('.txt-inner') || node;
  inner.querySelectorAll('.pg-gap').forEach((n) => n.remove());
  const stride = doc.h + PAGE_GAP;
  let page = 0;
  for (let guard = 0; guard < 400; guard++) {
    const startTop = page === 0 ? 0 : page * stride + FLOW_MT - el.y;
    const limit = page * stride + doc.h - FLOW_MB - el.y;
    const L = groupLines(lineItems(node, scale)).find((ln) => ln.top > startTop + 1 && (ln.bottom > limit + 0.5 || ln.forced));
    if (!L) break;
    page++;
    const target = page * stride + FLOW_MT - el.y;
    const sp = insertGap(L, Math.max(1, target - L.top));
    const got = (sp.getBoundingClientRect().bottom - node.getBoundingClientRect().top) / scale;
    if (Math.abs(target - got) > 0.5) sp.style.height = Math.max(1, parseFloat(sp.style.height) + target - got) + 'px';
  }
  return page + 1;
}
// 쇼·PDF·목록 그림용: 몰래 그려 쪽 넘김 칸을 넣은 HTML과 쪽 수 (캐시)
const flowCache = new Map();
export function flowLayout(doc, s) {
  const el = flowEl(s);
  if (!el) return { pages: 1, html: '' };
  const key = doc.w + 'x' + doc.h + '|' + (doc.theme || '') + '|' + JSON.stringify(el);
  if (flowCache.has(key)) return flowCache.get(key);
  const host = document.createElement('div');
  host.style.cssText = `position:fixed;left:-99999px;top:0;width:${doc.w}px;height:${doc.h}px;visibility:hidden`;
  const n = renderElement(doc, el, {});
  n.style.height = 'auto';
  host.appendChild(n); document.body.appendChild(host);
  const pages = layoutFlow(doc, el, n, 1);
  const out = { pages, html: n.querySelector('.txt-inner').innerHTML };
  host.remove();
  if (flowCache.size > 300) flowCache.clear();
  flowCache.set(key, out);
  return out;
}
// 쪽 수: 원고 글 + 다음 쪽 자리에 옮겨 둔 그림·표
export function flowPageCount(doc, s) {
  if (!flowEl(s)) return 1;
  const stride = doc.h + PAGE_GAP;
  let n = flowLayout(doc, s).pages;
  for (const e of s.elements) if (!e.flow) n = Math.max(n, Math.floor((e.y + Math.min(e.h, 20)) / stride) + 1);
  return n;
}
