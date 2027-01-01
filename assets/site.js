'use strict';
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const root = document.documentElement;
const theme = $('[data-theme-button]');
function setTheme(next) {
  root.dataset.theme = next;
  theme.setAttribute('aria-label', next === 'light' ? '切换到深色' : '切换到浅色');
}
setTheme(root.dataset.theme || 'light');
theme.onclick = () => {
  setTheme(root.dataset.theme === 'light' ? 'dark' : 'light');
  try { localStorage.setItem('theme', root.dataset.theme); } catch {}
};
const head = $('.site-head'), bar = $('.progress');
// Header border: observe a sentinel instead of listening to every scroll event.
const sentinel = document.createElement('div');
sentinel.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:8px;pointer-events:none';
document.body.prepend(sentinel);
new IntersectionObserver(([e]) => head.classList.toggle('scrolled', !e.isIntersecting)).observe(sentinel);
// Reading progress: CSS scroll-driven animation when supported, passive scroll fallback otherwise.
if (bar && !(window.CSS && CSS.supports('animation-timeline: scroll()'))) {
  const paint = () => {
    const max = root.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, scrollY / max) : 0) + ')';
  };
  addEventListener('scroll', paint, {passive: true});
  paint();
}
const menu = $('[data-menu]');
function toggleMenu(show) {
  menu.setAttribute('aria-expanded',String(show));
  menu.setAttribute('aria-label', show ? '关闭导航' : '打开导航');
  $('#nav').classList.toggle('opened', show);
}
menu.onclick = () => toggleMenu(menu.getAttribute('aria-expanded') !== 'true');
document.addEventListener('click', e => {
  if (!e.target.closest('.site-head')) toggleMenu(false);
});
if ($('.explode')) {
  const button = $('.explode');
  button.onclick = () => {
    const opened = $('.board').classList.toggle('expanded');
    button.setAttribute('aria-pressed',String(opened));
    $('.explode span').textContent = opened ? '合上图层' : '分解图层';
  };
}
$$('[data-filter]').forEach(button => button.onclick = () => {
  const cat = button.dataset.filter;
  $$('[data-filter]').forEach(b => b.setAttribute('aria-pressed',String(b===button)));
  $$('.archive .entry').forEach(c => { c.hidden = !!cat && cat !== c.dataset.topic; });
});
const dialog = $('#search'), query = $('#query'), results = $('#results');
let posts;
function showResults() {
  if (!posts) return;
  const words = query.value.trim().toLowerCase().split(/\s+/);
  const found = posts.filter(p => {
    const index = [p.category,p.title,p.plain,p.description].join(' ').toLowerCase();
    return words.every(word => index.includes(word));
  });
  results.replaceChildren();
  if (!found.length) results.textContent = '没有找到相关文章，试试“走线”或“Qt”。';
  for (const row of found) {
    const link = document.createElement('a'), label = document.createElement('small');
    label.textContent = row.category;
    link.href = row.url;
    link.append(label, document.createTextNode(row.title));
    results.append(link);
  }
}
async function search() {
  toggleMenu(false);
  query.value = '';
  if (!dialog.open) dialog.showModal();
  query.focus();
  if (!posts) {
    results.textContent = '正在读取文章…';
    try {
      const response = await fetch('/search.json');
      if (!response.ok) throw new Error('Failed to load');
      posts = await response.json();
    } catch {
      const link = document.createElement('a');
      link.href = '/blog/';
      link.textContent = '搜索暂不可用，查看全部文章';
      results.replaceChildren(link);
      return;
    }
  }
  showResults();
}
$$('[data-search]').forEach(btn => btn.onclick = search);
query.oninput = showResults;
dialog.addEventListener('click',e=>{ if(e.target===dialog) dialog.close(); });
dialog.addEventListener('keydown', e => {
  if (e.key==='Enter' && e.target===query) {
    e.preventDefault();
    results.querySelector('a')?.click();
  }
});
document.addEventListener('keydown', e => {
  if (e.key==='Escape') toggleMenu(false);
  if (e.key==='/' && !dialog.open && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault(); search();
  }
});
window.addEventListener('pagehide', () => { dialog.close(); toggleMenu(false); });
const copy = $('[data-copy]');
if (copy) copy.onclick = async () => {
  try {
    await navigator.clipboard.writeText(location.origin + location.pathname);
    const span = copy.querySelector('span');
    span.textContent = '已复制';
    setTimeout(() => span.textContent = '复制链接', 1800);
  } catch { window.prompt('复制文章链接', location.href); }
};

// Set text only when it changes, so live regions don't re-announce identical content.
const say = (el, text) => { if (el.textContent !== text) el.textContent = text; };

// Demo: snap a trace endpoint to the pad centre. Slider and draggable handle share one state.
if ($('#pos')) {
  const slider = $('#pos'), svg = slider.closest('figure').querySelector('svg');
  const handle = $('#handle'), alignBtn = $('[data-align]');
  function align() {
    const part = +slider.value / 100, x = 320 + 44 * part, y = 139 - 25 * part;
    $('#trace').setAttribute('d', 'M56 174H179L' + (179 + 174 - y) + ' ' + y + 'H' + x);
    for (const el of [$('#endpoint'), handle]) { el.setAttribute('cx', x); el.setAttribute('cy', y); }
    $('#endLabel').setAttribute('x', x);
    $('#endLabel').setAttribute('y', y + 33);
    const done = part === 1;
    slider.setAttribute('aria-valuetext', done ? '已对齐焊盘中心' : '偏离焊盘中心 ' + Math.round((1 - part) * 100) + '%');
    say(alignBtn, done ? '重新演示' : '对齐中心');
    say($('#caption'), done ? '端点现在和焊盘中心重合。' : '拖动滑块或橙色端点，观察它与焊盘中心的距离。');
  }
  function drag(e) {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    const t = ((p.x - 320) * 44 + (139 - p.y) * 25) / (44 * 44 + 25 * 25);
    slider.value = Math.round(Math.max(0, Math.min(1, t)) * 100);
    align();
  }
  handle.addEventListener('pointerdown', e => {
    handle.setPointerCapture(e.pointerId);
    svg.classList.add('dragging');
    drag(e);
  });
  handle.addEventListener('pointermove', e => { if (handle.hasPointerCapture(e.pointerId)) drag(e); });
  const stop = () => svg.classList.remove('dragging');
  handle.addEventListener('pointerup', stop);
  handle.addEventListener('pointercancel', stop);
  slider.oninput = align;
  alignBtn.onclick = () => { slider.value = slider.value === '100' ? 0 : 100; align(); };
  align();
}

// Demo: mirror a polygon and keep the vertex order.
if ($('#poly')) {
  const btn = $('[data-mirror]');
  btn.onclick = () => {
    const mirrored = btn.getAttribute('aria-pressed') !== 'true';
    btn.setAttribute('aria-pressed', String(mirrored));
    $('#poly').setAttribute('transform', mirrored ? 'translate(500 0) scale(-1 1)' : '');
    $$('#poly text').forEach(t => t.setAttribute('transform', mirrored ? 'translate(' + 2 * Number(t.getAttribute('x')) + ' 0) scale(-1 1)' : ''));
    say($('#orientation'), mirrored ? '当前顺序为逆时针' : '当前顺序为顺时针');
  };
}

// Demo: which state follows a board when switching editors.
if ($('#boardName')) {
  const layers = {A: 'top', B: 'top'};
  let current = 'A', wire = false;
  function draw() {
    for (const id of ['A', 'B']) {
      const g = $('#board' + id);
      g.classList.toggle('active', id === current);
      g.classList.toggle('wiring', id === current && wire);
      g.dataset.side = layers[id];
      g.querySelector('.st-chip-text').textContent = layers[id] === 'top' ? '顶层' : '底层';
    }
    $$('[data-editor]').forEach(btn => btn.setAttribute('aria-pressed', String(current === btn.dataset.editor)));
    $('[data-wire]').setAttribute('aria-pressed', String(wire));
    say($('#boardName'), '板 ' + current);
    say($('#layer'), layers[current] === 'top' ? '顶层' : '底层');
    say($('#wire'), wire ? '正在预览走线' : '已退出');
  }
  $$('[data-editor]').forEach(btn => btn.onclick = () => {
    if (current !== btn.dataset.editor) { current = btn.dataset.editor; wire = false; draw(); }
  });
  $('[data-layer]').onclick = () => { layers[current] = layers[current] === 'top' ? 'bottom' : 'top'; draw(); };
  $('[data-wire]').onclick = () => { wire = !wire; draw(); };
  draw();
}

// Demo: Canvas backing store without vs with devicePixelRatio scaling.
if ($('#dprCanvas')) {
  const canvas = $('#dprCanvas'), ctx = canvas.getContext('2d');
  const off = document.createElement('canvas'), octx = off.getContext('2d');
  let mode = 'screen';
  function paintScene(c, w, h, label) {
    const dark = root.dataset.theme === 'dark';
    c.fillStyle = dark ? '#141d1a' : '#fffdf9';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = dark ? 'rgba(111,207,159,.14)' : 'rgba(23,88,63,.12)';
    c.lineWidth = 1;
    for (let x = 16.5; x < w; x += 18) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    for (let y = 16.5; y < h; y += 18) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    const cx = w * 0.56, cy = h * 0.54;
    c.fillStyle = dark ? 'rgba(111,207,159,.18)' : 'rgba(23,88,63,.13)';
    c.strokeStyle = dark ? '#6fcf9f' : '#1f7552';
    c.lineWidth = 2;
    c.beginPath(); c.roundRect(cx - 34, cy - 34, 68, 68, 12); c.fill(); c.stroke();
    c.strokeStyle = dark ? '#6fcf9f' : '#17583f';
    c.lineWidth = 7; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(22, cy + 28); c.lineTo(cx - 56, cy + 28); c.lineTo(cx - 28, cy); c.lineTo(cx, cy); c.stroke();
    c.fillStyle = dark ? '#ec9a5f' : '#c95f1f';
    c.beginPath(); c.arc(cx, cy, 8, 0, Math.PI * 2); c.fill();
    c.fillStyle = dark ? '#edf1ec' : '#15181a';
    c.font = '600 13px system-ui, -apple-system, sans-serif';
    c.fillText(label, 14, 24);
  }
  function render() {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(260, Math.round(rect.width)), h = Math.round(w * 200 / 520);
    const nativeDpr = window.devicePixelRatio || 1;
    const sharp = mode === 'zoom' ? Math.max(nativeDpr, 2.5) : nativeDpr;
    const low = mode === 'zoom' ? 0.55 : 1;
    canvas.width = Math.round(w * sharp);
    canvas.height = Math.round(h * sharp);
    const half = Math.round(w / 2);
    // Left half: rasterized at 1x (or sub-1x in zoom comparison) then stretched, simulating missing DPR scaling.
    off.width = Math.max(1, Math.round(half * low));
    off.height = Math.max(1, Math.round(h * low));
    octx.setTransform(low, 0, 0, low, 0, 0);
    paintScene(octx, half, h, mode === 'zoom' ? '未缩放 (模拟低清缓冲)' : '未乘 DPR (1× 像素)');
    ctx.setTransform(sharp, 0, 0, sharp, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(off, 0, 0, off.width, off.height, 0, 0, half, h);
    // Right half: drawn directly at full DPR resolution.
    ctx.save();
    ctx.beginPath(); ctx.rect(half, 0, w - half, h); ctx.clip();
    ctx.translate(half, 0);
    paintScene(ctx, w - half, h, mode === 'zoom' ? '乘以 2.5× 像素密度' : '乘以 DPR (' + +nativeDpr.toFixed(2) + '×)');
    ctx.restore();
    ctx.strokeStyle = root.dataset.theme === 'dark' ? '#ec9a5f' : '#b5541b';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(half + 0.5, 0); ctx.lineTo(half + 0.5, h); ctx.stroke();
    say($('#dprReadout'), '当前 DPR: ' + +nativeDpr.toFixed(2) + '×');
  }
  $$('[data-dpr]').forEach(btn => btn.onclick = () => {
    mode = btn.dataset.dpr;
    $$('[data-dpr]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    render();
  });
  new ResizeObserver(render).observe(canvas);
  new MutationObserver(render).observe(root, {attributes: true, attributeFilter: ['data-theme']});
  (function watchDpr() {
    matchMedia('(resolution: ' + (window.devicePixelRatio || 1) + 'dppx)')
      .addEventListener('change', () => { render(); watchDpr(); }, {once: true});
  })();
  render();
}
