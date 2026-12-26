# Tan3Stone 的个人技术博客

[首页](https://tan3stone.github.io/) · [文章](https://tan3stone.github.io/blog/) · [项目](https://tan3stone.github.io/projects/) · [RSS](https://tan3stone.github.io/feed.xml)

记录 EDA、PCB 编辑器与 C++ / Qt 开发中的实践。

## 发布新文章

1. 在 GitHub 上[新建文章](https://github.com/Tan3Stone/tan3stone.github.io/new/main/posts)。文件名用英文小写字母、数字和短横线，例如 `qt-notes.md`。文件名将成为文章网址的一部分。
2. 复制下方模板，修改日期、标题、摘要和正文。
3. 提交到 `main`。[发布工作流](https://github.com/Tan3Stone/tan3stone.github.io/actions/workflows/pages.yml) 会生成文章页面、首页、分类、搜索索引、RSS 和站点地图。
4. 等工作流完成后，打开[文章列表](https://tan3stone.github.io/blog/)查看文章。仓库和网站都是公开的，提交前请检查文章和图片。

```markdown
---
title: 第一篇开发笔记
date: 2026-12-12
category: C++ / Qt
summary: 用一句话说明文章要解决的问题。
cover: board
---

开头写一个具体场景。

## 问题

用 Markdown 写正文。
```

内置封面可选 `board`、`pad`、`copper` 或 `state`。分类会根据文章头部的 `category` 自动生成。同一天的文章可以用 `order` 排序，数字越大越靠前。日期只用于显示和排序，提交的文章会直接发布。

正文图片可以放在 `assets/`，用 `![图片说明](/assets/filename.png)` 引用。首页、项目和个人介绍分别在 `templates/index.html`、`templates/projects.html` 与 `templates/about.html`，项目内容（首页“在做的事”也会用到）在 `build.py` 的 `PROJECTS` 中维护。

## 本地预览

使用 Python 3.12，在仓库根目录执行以下命令。构建会重建 `_site/`，该目录只存放生成的页面。

```sh
python -m pip install -r requirements.txt
python build.py
python -m http.server 8000 --directory _site --bind 127.0.0.1
```

浏览器打开 [本地预览](http://127.0.0.1:8000/)。修改源文件后再次运行 `python build.py`，刷新页面即可。
