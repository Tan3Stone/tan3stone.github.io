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
function onScroll() {
  head.classList.toggle('scrolled', scrollY > 8);
  if (bar) {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, scrollY / max) : 0) + ')';
  }
}
addEventListener('scroll', onScroll, {passive: true});
onScroll();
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
    copy.querySelector('span').textContent = '已复制';
    setTimeout(()=>copy.querySelector('span').textContent='复制链接',1800);
  } catch { window.prompt('复制文章链接', location.href); }
};

if ($('#pos')) {
  const slider = $('#pos');
  function align() {
    const part = +slider.value/100, x = 320+44*part, y = 139-25*part;
    $('#trace').setAttribute('d','M56 174H179L'+(179+174-y)+' '+y+'H'+x);
    $('#endpoint').setAttribute('cx',x);
    $('#endpoint').setAttribute('cy',y);
    $('[data-align]').textContent = part===1 ? '重新演示' : '对齐中心';
    $('#caption').textContent = part===1 ? '端点现在和焊盘中心重合。' : '拖动滑块，观察橙色端点与焊盘中心的距离。';
  }
  slider.oninput=align;
  $('[data-align]').onclick=()=>{slider.value=slider.value==='100'?0:100;align();};
  align();
}
if ($('#poly')) {
  const btn = $('[data-mirror]');
  btn.onclick = () => {
    const mirrored = btn.getAttribute('aria-pressed') !== 'true';
    btn.setAttribute('aria-pressed',String(mirrored));
    $('#poly').setAttribute('transform',mirrored?'translate(500 0) scale(-1 1)':'');
    $$('#poly text').forEach(t=>t.setAttribute('transform',mirrored?'translate('+2*Number(t.getAttribute('x'))+' 0) scale(-1 1)':''));
    $('#orientation').textContent = mirrored?'当前顺序为逆时针':'当前顺序为顺时针';
    btn.textContent=mirrored?'恢复原图':'左右镜像';
  };
}
if ($('#boardName')) {
  const layers = {A:true, B:true};
  let current = 'A', wire = false;
  function draw() {
    $$('[data-editor]').forEach(btn => btn.setAttribute('aria-pressed',String(current===btn.dataset.editor)));
    $('#boardName').textContent='板 '+current;
    $('#layer').textContent='当前层为'+(layers[current]?'顶层':'底层');
    $('#wire').textContent=wire?'正在预览临时走线':'布线工具已退出';
    $('[data-wire]').textContent=wire?'取消布线':'开始布线';
  }
  $$('[data-editor]').forEach(btn=>btn.onclick=()=>{
    if (current !== btn.dataset.editor) { current=btn.dataset.editor; wire=false; draw(); }
  });
  $('[data-layer]').onclick=()=>{layers[current]=!layers[current];draw();};
  $('[data-wire]').onclick=()=>{wire=!wire;draw();};
  draw();
}
