// 슬라이드 메이커 — 내보내기 (PowerPoint .pptx, PDF용 인쇄 화면)
import { renderSlide, slideBg, textColor, fontOf, fillOf, strokeOf, isLine, isEmptyHtml, tableColors, flowEl, flowPages, renderElement, FLOW_MT, FLOW_MB } from './render.js';
// 원고 글을 쪽마다 나눈 HTML (맨 위 줄 단위 문단이 시작하는 쪽에 넣음, pptx용)
function flowPageHtml(doc, s) {
  const el = flowEl(s), pages = flowPages(doc, s);
  if (pages.length < 2) return [el.html];
  const host = document.createElement('div');
  host.style.cssText = `position:fixed;left:-99999px;top:0;width:${doc.w}px;visibility:hidden`;
  const n = renderElement(doc, el, {});
  host.appendChild(n); document.body.appendChild(host);
  const base = n.getBoundingClientRect().top;
  const out = pages.map(() => []);
  for (const ch of n.querySelector('.txt-inner').children) {
    const top = ch.getBoundingClientRect().top - base;
    let k = 0; while (k + 1 < pages.length && pages[k + 1][0] <= top + 1) k++;
    out[k].push(ch.outerHTML);
  }
  host.remove();
  return out.map((a) => a.join(''));
}

const hex = (c) => (c || '#000000').replace('#', '').toUpperCase();
const IN = 72; // 1단위 = 1pt = 1/72인치

// HTML 글 → 문단 목록 [{runs:[{text,b,i,u,s,color,size,font}]}]
export function htmlToParagraphs(html) {
  const root = document.createElement('div');
  root.innerHTML = html || '';
  const paras = [];
  let cur = { runs: [] };
  const flush = (force) => { if (force || cur.runs.length) paras.push(cur); cur = { runs: [] }; };
  const BLOCK = new Set(['DIV', 'P', 'LI', 'UL', 'OL', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'BLOCKQUOTE']);
  const walk = (node, st) => {
    for (const ch of node.childNodes) {
      if (ch.nodeType === 3) { if (ch.nodeValue) cur.runs.push({ text: ch.nodeValue.replace(/\n/g, ' '), ...st }); continue; }
      if (ch.nodeType !== 1) continue;
      if (ch.tagName === 'BR') { flush(true); continue; }
      const s = { ...st };
      const tag = ch.tagName;
      if (tag === 'B' || tag === 'STRONG') s.b = true;
      if (tag === 'I' || tag === 'EM') s.i = true;
      if (tag === 'U') s.u = true;
      if (tag === 'S' || tag === 'STRIKE' || tag === 'DEL') s.s = true;
      if (tag === 'FONT') { if (ch.getAttribute('color')) s.color = ch.getAttribute('color'); if (ch.getAttribute('face')) s.font = ch.getAttribute('face'); }
      const cs = ch.style;
      if (cs) {
        if (cs.fontWeight === 'bold' || +cs.fontWeight >= 600) s.b = true;
        if (cs.fontWeight === 'normal' || (+cs.fontWeight && +cs.fontWeight < 600)) s.b = false;
        if (cs.fontStyle === 'italic') s.i = true;
        const td = cs.textDecorationLine || cs.textDecoration || '';
        if (td.includes('underline')) s.u = true;
        if (td.includes('line-through')) s.s = true;
        if (cs.color) s.color = cssColorToHex(cs.color);
        if (cs.fontSize && cs.fontSize.endsWith('px')) s.size = parseFloat(cs.fontSize);
        if (cs.fontFamily) s.font = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim();
      }
      if (BLOCK.has(tag)) { flush(false); walk(ch, s); flush(false); }
      else walk(ch, s);
    }
  };
  walk(root, {});
  flush(false);
  return paras;
}

function cssColorToHex(c) {
  if (c.startsWith('#')) return c;
  const m = c.match(/\d+(\.\d+)?/g);
  if (!m) return null;
  return '#' + m.slice(0, 3).map((v) => (+v).toString(16).padStart(2, '0')).join('');
}

export function plainText(html) {
  return htmlToParagraphs(html).map((p) => p.runs.map((r) => r.text).join('')).join('\n');
}

function textRuns(doc, el) {
  const paras = htmlToParagraphs(el.html);
  const out = [];
  paras.forEach((p, pi) => {
    const last = pi === paras.length - 1;
    const para = {};
    if (el.list === 'bullet') para.bullet = true;
    if (el.list === 'number') para.bullet = { type: 'number' };
    const runs = p.runs.length ? p.runs : [{ text: '' }];
    runs.forEach((r, ri) => {
      const o = { ...(ri === 0 ? para : {}) };
      if (r.b) o.bold = true;
      if (r.i) o.italic = true;
      if (r.u) o.underline = { style: 'sng' };
      if (r.s) o.strike = 'sngStrike';
      if (r.color) o.color = hex(r.color);
      if (r.size) o.fontSize = r.size;
      if (r.font) o.fontFace = r.font;
      if (ri === runs.length - 1 && !last) o.breakLine = true;
      out.push({ text: r.text, options: o });
    });
  });
  return out;
}

function geom(el) {
  const o = { x: el.x / IN, y: el.y / IN, w: el.w / IN, h: el.h / IN };
  if (el.rot) o.rotate = ((el.rot % 360) + 360) % 360;
  return o;
}

function textOpts(doc, el) {
  return {
    fontFace: fontOf(doc, el), fontSize: el.size || 18, color: hex(textColor(doc, el)),
    align: el.align || 'left', valign: el.valign || 'top',
    lineSpacingMultiple: el.spacing || 1, fit: 'none', wrap: true,
  };
}

export async function buildPptx(doc, title) {
  const Pptx = window.PptxGenJS;
  const pptx = new Pptx();
  pptx.defineLayout({ name: 'SM', width: doc.w / IN, height: doc.h / IN });
  pptx.layout = 'SM';
  pptx.title = title || '프레젠테이션';
  pptx.author = '슬라이드 메이커';
  // 원고가 여러 쪽이면 쪽마다 슬라이드 한 장 (다음 쪽은 원고 글만)
  const items = [];
  for (const s of doc.slides) {
    const fe = flowEl(s);
    const parts = fe ? flowPageHtml(doc, s) : null;
    if (!parts || parts.length < 2) { items.push(s); continue; }
    parts.forEach((html, k) => {
      const body = { ...fe, html, ...(k ? { y: FLOW_MT } : {}), h: doc.h - FLOW_MB - (k ? FLOW_MT : fe.y) };
      items.push({ ...s, notes: k ? '' : s.notes, elements: k ? [body] : s.elements.map((e) => (e === fe ? body : e)) });
    });
  }
  for (const s of items) {
    const sl = pptx.addSlide();
    sl.background = { color: hex(slideBg(doc, s)) };
    if (s.hidden) sl.hidden = true;
    if (s.notes) sl.addNotes(s.notes);
    for (const el of s.elements) {
      if (el.ph && isEmptyHtml(el.html)) continue;
      const g = geom(el);
      if (el.field === 'slidenum') {
        sl.slideNumber = { ...g, fontFace: fontOf(doc, el), fontSize: el.size || 14, color: hex(textColor(doc, el)), align: el.align || 'right' };
        continue;
      }
      if (el.type === 'text') {
        const f = fillOf(doc, el), ln = strokeOf(doc, el);
        sl.addText(textRuns(doc, el), {
          ...g, ...textOpts(doc, el),
          ...(f ? { fill: { color: hex(f) } } : {}),
          ...(ln ? { line: { color: hex(ln), width: el.strokeW ?? 1 } } : {}),
        });
      } else if (el.type === 'shape' && isLine(el)) {
        const ln = strokeOf(doc, el);
        sl.addShape('line', {
          ...g, h: 0,
          line: { color: hex(ln || '#000000'), width: el.strokeW ?? 2.25, ...(el.shape === 'arrow' ? { endArrowType: 'triangle' } : {}), ...(el.dash ? { dashType: 'dash' } : {}) },
        });
      } else if (el.type === 'shape') {
        const f = fillOf(doc, el), ln = strokeOf(doc, el);
        const opts = {
          ...g, shape: el.shape, ...textOpts(doc, el),
          fill: f ? { color: hex(f) } : { type: 'none' },
          line: ln ? { color: hex(ln), width: el.strokeW ?? 1, ...(el.dash ? { dashType: 'dash' } : {}) } : { type: 'none' },
        };
        if (isEmptyHtml(el.html)) sl.addShape(el.shape, opts);
        else sl.addText(textRuns(doc, el), opts);
      } else if (el.type === 'image') {
        sl.addImage({ data: el.src.replace(/^data:/, ''), ...g, ...(el.opacity != null && el.opacity < 1 ? { transparency: Math.round((1 - el.opacity) * 100) } : {}) });
      } else if (el.type === 'table') {
        const c = tableColors(doc, el);
        const rows = el.cells.map((row, r) => row.map((cell, ci) => {
          const head = r === 0 && el.header !== false;
          return { text: cell, options: { fill: { color: hex(head ? c.head : r % 2 ? c.row1 : c.row2) }, color: hex(head ? c.headText : c.text), bold: head } };
        }));
        const total = (el.colW || []).reduce((a, b) => a + b, 0) || el.cells[0].length;
        const colW = (el.colW || el.cells[0].map(() => 1)).map((w) => (w / total) * g.w);
        sl.addTable(rows, {
          x: g.x, y: g.y, w: g.w, colW, rowH: g.h / el.cells.length,
          fontFace: fontOf(doc, el), fontSize: el.size || 14, valign: 'middle',
          border: { type: 'solid', pt: 1, color: hex(c.border) },
        });
      }
    }
  }
  return pptx.write({ outputType: 'uint8array' });
}

// PDF: 슬라이드마다 한 쪽씩 인쇄 화면을 만듦 (숨긴 슬라이드는 뺌)
export function fillPrintArea(doc, area) {
  area.innerHTML = '';
  let st = document.getElementById('printPageStyle');
  if (!st) { st = document.createElement('style'); st.id = 'printPageStyle'; document.head.appendChild(st); }
  st.textContent = `@page { size: ${doc.w}px ${doc.h}px; margin: 0; }`;
  for (const s of doc.slides) {
    if (s.hidden) continue;
    const n = flowEl(s) ? flowPages(doc, s).length : 1;   // 원고는 쪽마다 한 장
    for (let k = 0; k < n; k++) {
      const page = document.createElement('div');
      page.className = 'print-page';
      page.appendChild(renderSlide(doc, s, flowEl(s) ? { page: k } : {}));
      area.appendChild(page);
    }
  }
}
