"""Build the public blog from posts/*.md and templates. Run with Python 3.12."""
from datetime import date, datetime, time, timedelta, timezone
from email.utils import format_datetime
from pathlib import Path
import json
import re
import shutil
from xml.etree import ElementTree as ET

import mistune
import yaml
from jinja2 import Environment, FileSystemLoader, StrictUndefined, select_autoescape

ROOT = Path(__file__).resolve().parent
OUT = ROOT / '_site'
URL = 'https://tan3stone.github.io'
NAME = 'Tan3Stone'
DESCRIPTION = 'Tan3Stone 的个人技术博客。记录 PCB 编辑器、几何算法与 C++ / Qt 桌面开发中的实践。'
TZ = timezone(timedelta(hours=8))
env = Environment(loader=FileSystemLoader(ROOT / 'templates'),
                  autoescape=select_autoescape(['html']), undefined=StrictUndefined,
                  trim_blocks=True, lstrip_blocks=True)
md = mistune.create_markdown(escape=True, plugins=['table', 'strikethrough', 'task_lists'])
env.globals.update(site=URL, author=NAME, profile='https://github.com/Tan3Stone')


def load_post(path):
    slug = path.stem
    if not re.fullmatch('[a-z0-9]+(?:-[a-z0-9]+)*', slug):
        raise ValueError(f'{path.name} 文件名请使用英文小写字母、数字及短横线')
    text = path.read_text(encoding='utf-8-sig')
    start, header, content = text.split('---\n', 2)
    if start.strip():
        raise ValueError(f'{path.name} 开头需要 ---')
    meta = yaml.safe_load(header)
    when = date.fromisoformat(str(meta['date']))
    illustration = meta.get('cover', 'board')
    if illustration not in ('pad', 'copper', 'state', 'board'):
        raise ValueError(f'Unknown cover in {path.name}')
    sections = content.split('<!-- demo -->', 1)
    return dict(slug=slug, url=f'/posts/{slug}/', title=str(meta['title']),
                date=when, stamp=format_datetime(datetime.combine(when, time(9), TZ)),
                category=str(meta.get('category', '随笔')), cover=illustration,
                description=str(meta['summary']), rank=int(meta.get('order', 0)),
                body=[md(s) for s in sections],
                plain=' '.join(content.replace('<!-- demo -->', '').split()))


def write(path, data):
    target = OUT / path
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(data, encoding='utf-8', newline='\n')


def build():
    posts = sorted((load_post(path) for path in sorted((ROOT/'posts').glob('*.md'))),
                   key=lambda p: (p['date'], p['rank']), reverse=True)
    if OUT.exists():
        if OUT.is_symlink() or OUT.resolve().parent != ROOT:
            raise ValueError('Unexpected _site path')
        shutil.rmtree(OUT)
    shutil.copytree(ROOT / 'assets', OUT / 'assets')
    pages = []

    def page(path, template, title, section, description=DESCRIPTION, **kwargs):
        html = env.get_template(template + '.html').render(
            path=path, title=title, section=section, description=description,
            posts=posts, categories=list(dict.fromkeys(p['category'] for p in posts)),
            **kwargs)
        file = path.lstrip('/') + ('index.html' if path.endswith('/') else '')
        write(file, html)
        if path != '/404.html':
            pages.append(path)

    page('/', 'index', 'EDA 开发笔记', 'home')
    page('/blog/', 'blog', '全部文章', 'blog')
    page('/projects/', 'projects', '项目', 'projects',
         '芯片测试板设计工具、PCB 几何与设计导入、Qt 编辑器生命周期。')
    page('/about/', 'about', '关于我', 'about', 'Tan3Stone，使用 C++ 与 Qt 的 EDA 客户端开发工程师。')
    page('/404.html', '404', '页面未找到', '')
    for p in posts:
        page(p['url'], 'post', p['title'], 'blog', p['description'], post=p,
             others=[q for q in posts if q['slug'] != p['slug']][:2])
    write('search.json', json.dumps([{k: p[k] for k in ('url','title','category','description','plain')}
                                    for p in posts], ensure_ascii=False))
    feed = ET.Element('rss', version='2.0')
    ch = ET.SubElement(feed, 'channel')
    for tag, value in [('title', NAME + ' · EDA 开发笔记'),('link',URL+'/'),
                       ('language','zh-CN'),('description',DESCRIPTION)]:
        ET.SubElement(ch, tag).text = value
    for p in posts:
        item = ET.SubElement(ch, 'item')
        for tag, value in [('title',p['title']), ('link',URL + p['url']),
                           ('guid',URL+p['url']), ('category',p['category']),
                           ('pubDate',p['stamp']),('description',p['description'])]:
            ET.SubElement(item, tag).text = value
    write('feed.xml', ET.tostring(feed, encoding='utf-8', xml_declaration=True).decode())
    sitemap = ET.Element('urlset', xmlns='http://www.sitemaps.org/schemas/sitemap/0.9')
    for path in pages:
        ET.SubElement(ET.SubElement(sitemap, 'url'), 'loc').text = URL + path
    write('sitemap.xml', ET.tostring(sitemap, encoding='utf-8', xml_declaration=True).decode())
    write('robots.txt', 'User-agent: *\nAllow: /\nSitemap: ' + URL + '/sitemap.xml\n')
    print(f'{len(posts)} posts, {len(pages)} public URLs.')


if __name__ == '__main__':
    build()
