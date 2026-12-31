#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
游戏图书馆 · 构建脚本
用法：在 game-library 目录运行 `python build.py`

输入：data/games.json
输出：assets/data.js、games/<slug>.html（每款游戏独立页面）、404.html、.nojekyll
"""
import html
import json
import os
import re
import sys

BASE = os.path.dirname(os.path.abspath(__file__))
DATA_FILE = os.path.join(BASE, "data", "games.json")
GAMES_DIR = os.path.join(BASE, "games")
DATA_JS = os.path.join(BASE, "assets", "data.js")
SLUG_RE = re.compile(r"^[a-z0-9][a-z0-9-]*$")

STUB = r'''<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>%%TITLE%% · 游戏图书馆 · Skadi_Hermes</title>
  <meta name="description" content="%%DESC%%">
  <meta name="theme-color" content="#0a0a0c">
  <link rel="icon" href="../assets/favicon-s.svg?v=1" type="image/svg+xml">
  <link rel="stylesheet" href="../assets/style.css">
</head>
<body class="detail-page" data-game-id="%%ID%%">
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="../index.html" aria-label="Skadi_Hermes 首页">
        <span class="brand-seal" aria-hidden="true">S</span>
        <span class="brand-text"><small>Skadi_Hermes</small></span>
      </a>
      <nav class="site-nav" aria-label="主导航">
        <a href="../index.html">首页</a>
        <a href="../games.html" class="active">游戏</a>
        <a href="../anime.html">番剧</a>
        <a href="../movies.html">电影</a>
        <a href="../books.html">书籍</a>
        <a href="../awards.html">年度颁奖</a>
        <a href="../about.html">关于</a>
      </nav>
    </div>
  </header>

  <main class="container detail-main">
    <div id="detail-content">
      <nav class="breadcrumb" aria-label="面包屑">
        <a href="../games.html">游戏图书馆</a>
        <span class="crumb-sep">/</span>
        <span>游戏笔记</span>
        <span class="crumb-sep">/</span>
        <span id="crumb-title">%%TITLE%%</span>
      </nav>

      <article class="detail-hero">
        <div class="detail-cover">
          <span class="cover-fallback" id="detail-cover-fallback" aria-hidden="true"></span>
          <img id="detail-cover" src="" alt="">
        </div>
        <div class="detail-info">
          <p class="eyebrow" id="detail-eyebrow"></p>
          <h1 id="detail-title">%%TITLE%%</h1>
          <p class="detail-alt" id="detail-alt"></p>
          <div class="tag-row" id="detail-tags"></div>
          <div class="detail-rating" aria-label="总评">
            <span class="detail-rating-num" id="detail-score">—</span>
            <span class="detail-rating-max">/ 10</span>
            <span class="detail-rating-label" id="detail-score-label">尚未评分</span>
          </div>
          <dl class="detail-facts" id="detail-facts"></dl>
          <div class="detail-actions">
            <a class="btn btn-primary" href="../ranking.html">看评分榜</a>
            <a class="btn btn-ghost" href="../games.html">返回游戏图书馆</a>
          </div>
        </div>
      </article>

      <div class="detail-grid">
        <section class="paper-panel detail-review-panel">
          <div class="panel-head">
            <span class="panel-kicker">Review</span>
            <h2>笔记</h2>
          </div>
          <p class="detail-summary" id="detail-summary"></p>
          <div class="prose" id="detail-review"></div>
        </section>

        <aside class="detail-side">
          <section class="paper-panel">
            <div class="panel-head">
              <span class="panel-kicker">Score Breakdown</span>
              <h2>评分构成</h2>
            </div>
            <div class="radar-wrap" id="radar-wrap"></div>
            <div class="subscore-list" id="detail-subscores"></div>
            <p class="detail-note">总分由叙事、美术、配乐、游戏性、游戏理念五项评分取平均分。</p>
          </section>

          <section class="paper-panel">
            <div class="panel-head">
              <span class="panel-kicker">Catalog Card</span>
              <h2>馆藏书目</h2>
            </div>
            <dl class="catalog-facts" id="detail-catalog"></dl>
          </section>
        </aside>
      </div>

      <nav class="detail-nav" id="detail-nav" aria-label="上一部 / 下一部"></nav>
    </div>

    <div id="detail-missing" hidden class="empty-state" style="margin-top:24px">
      <div class="empty-mark" aria-hidden="true">〰</div>
      <p>没有找到这部游戏。</p>
      <p style="margin-top:14px"><a class="btn btn-primary btn-small" href="../index.html">回到馆藏目录</a></p>
    </div>
  </main>

  <footer class="site-footer">
    <div class="container footer-inner">
      <div class="footer-brand"><span class="brand-seal small" aria-hidden="true">S</span><span class="footer-brand-en">Skadi_Hermes</span></div>
      <p class="footer-quote">“人生在世，头号观众不是别人，而是我们自己。所以人生不能懈怠。”<span class="footer-quote-src">——《魔法使之夜》苍崎青子</span></p>
      <p class="footer-meta">更新于 <span class="js-updated">%%UPDATED%%</span> · <a href="../about.html">关于本站</a></p>
    </div>
  </footer>

  <script src="../assets/data.js"></script>
  <script src="../assets/scoring.js"></script>
  <script src="../assets/site.js"></script>
  <script src="../assets/detail.js"></script>
</body>
</html>
'''

NOT_FOUND = r'''<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>页面不存在 · Skadi_Hermes</title>
  <meta name="theme-color" content="#0a0a0c">
  <link rel="icon" href="assets/favicon-s.svg?v=1" type="image/svg+xml">
  <link rel="stylesheet" href="assets/style.css">
</head>
<body>
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="index.html" aria-label="Skadi_Hermes 首页">
        <span class="brand-seal" aria-hidden="true">S</span>
        <span class="brand-text"><small>Skadi_Hermes</small></span>
      </a>
      <nav class="site-nav" aria-label="主导航">
        <a href="index.html">首页</a>
        <a href="games.html">游戏</a>
        <a href="anime.html">番剧</a>
        <a href="movies.html">电影</a>
        <a href="books.html">书籍</a>
        <a href="awards.html">年度颁奖</a>
        <a href="about.html">关于</a>
      </nav>
    </div>
  </header>
  <main class="container notfound">
    <h1>404</h1>
    <p>这一页不在馆藏里。</p>
    <a class="btn btn-primary" href="index.html">回到首页</a>
  </main>
  <footer class="site-footer">
    <div class="container footer-inner">
      <div class="footer-brand"><span class="brand-seal small" aria-hidden="true">S</span><span class="footer-brand-en">Skadi_Hermes</span></div>
      <p class="footer-quote">“人生在世，头号观众不是别人，而是我们自己。所以人生不能懈怠。”<span class="footer-quote-src">——《魔法使之夜》苍崎青子</span></p>
    </div>
  </footer>
</body>
</html>
'''

MEDIA_STUB = r'''<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>%%TITLE%% · %%CATLABEL%% · Skadi_Hermes</title>
  <meta name="description" content="%%DESC%%">
  <meta name="theme-color" content="#0a0a0c">
  <link rel="icon" href="../assets/favicon-s.svg?v=1" type="image/svg+xml">
  <link rel="stylesheet" href="../assets/style.css">
</head>
<body class="media-detail-page" data-category="%%CATEGORY%%" data-item-id="%%ITEMID%%">
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="../index.html" aria-label="Skadi_Hermes 首页">
        <span class="brand-seal" aria-hidden="true">S</span>
        <span class="brand-text"><small>Skadi_Hermes</small></span>
      </a>
      <nav class="site-nav" aria-label="主导航">
%%NAV%%
      </nav>
    </div>
  </header>

  <main class="container detail-main">
    <div id="detail-content">
      <nav class="breadcrumb" aria-label="面包屑">
        <a href="../index.html">首页</a>
        <span class="crumb-sep">/</span>
        <a href="../%%CATEGORY%%.html">%%CATLABEL%%</a>
        <span class="crumb-sep">/</span>
        <span id="crumb-title">%%TITLE%%</span>
      </nav>

      <article class="detail-hero">
        <div class="detail-cover">
          <span class="cover-fallback" id="detail-cover-fallback" aria-hidden="true"></span>
          <img id="detail-cover" src="" alt="">
        </div>
        <div class="detail-info">
          <p class="eyebrow" id="detail-eyebrow"></p>
          <h1 id="detail-title">%%TITLE%%</h1>
          <p class="detail-alt" id="detail-alt"></p>
          <div class="tag-row" id="detail-tags"></div>
          <dl class="detail-facts" id="detail-facts"></dl>
          <div class="detail-actions">
            <a class="btn btn-primary" href="../%%CATEGORY%%.html">返回%%CATLABEL%%记录</a>
            <a class="btn btn-ghost" href="../index.html">回到首页</a>
          </div>
        </div>
      </article>

      <div class="detail-grid">
        <section class="paper-panel detail-review-panel">
          <div class="panel-head">
            <span class="panel-kicker">Review</span>
            <h2>笔记</h2>
          </div>
          <p class="detail-summary" id="detail-summary"></p>
          <div class="prose" id="detail-review"></div>
        </section>

        <aside class="detail-side">
          <section class="paper-panel">
            <div class="panel-head">
              <span class="panel-kicker">Catalog Card</span>
              <h2>条目信息</h2>
            </div>
            <dl class="catalog-facts" id="detail-catalog"></dl>
          </section>
        </aside>
      </div>
    </div>

    <div id="detail-missing" hidden class="empty-state" style="margin-top:24px">
      <div class="empty-mark" aria-hidden="true">〰</div>
      <p>没有找到这个条目。</p>
      <p style="margin-top:14px"><a class="btn btn-primary btn-small" href="../index.html">回到首页</a></p>
    </div>
  </main>

  <footer class="site-footer">
    <div class="container footer-inner">
      <div class="footer-brand"><span class="brand-seal small" aria-hidden="true">S</span><span class="footer-brand-en">Skadi_Hermes</span></div>
      <p class="footer-quote">“人生在世，头号观众不是别人，而是我们自己。所以人生不能懈怠。”<span class="footer-quote-src">——《魔法使之夜》苍崎青子</span></p>
      <p class="footer-meta">更新于 <span class="js-updated">%%UPDATED%%</span> · <a href="../about.html">关于本站</a></p>
    </div>
  </footer>

  <script src="../assets/data.js"></script>
  <script src="../assets/extra-data.js"></script>
  <script src="../assets/site.js"></script>
  <script src="../assets/media-detail.js"></script>
</body>
</html>
'''

EXTRA_CATS = [
    ("anime", "番剧", "部"),
    ("movies", "电影", "部"),
    ("books", "书籍", "本"),
]
NAV_ITEMS = [
    ("index.html", "首页", "home"),
    ("games.html", "游戏", "games"),
    ("anime.html", "番剧", "anime"),
    ("movies.html", "电影", "movies"),
    ("books.html", "书籍", "books"),
    ("awards.html", "年度颁奖", "awards"),
    ("about.html", "关于", "about"),
]


def make_nav(prefix, active):
    lines = []
    for href, label, key in NAV_ITEMS:
        cls = ' class="active"' if key == active else ""
        lines.append(f'        <a href="{prefix}{href}"{cls}>{label}</a>')
    return "\n".join(lines)


def fail(msg):
    print("ERROR:", msg, file=sys.stderr)
    sys.exit(1)


def load_data():
    if not os.path.isfile(DATA_FILE):
        fail("找不到 data/games.json")
    with open(DATA_FILE, "r", encoding="utf-8") as f:
        data = json.load(f)
    games = data.get("games")
    if not isinstance(games, list):
        fail("data/games.json 缺少 games 数组")
    seen_slugs, seen_ids = set(), set()
    for i, g in enumerate(games):
        title = g.get("title")
        if not title or not str(title).strip():
            fail(f"第 {i + 1} 个条目缺少 title")
        slug = g.get("slug", "")
        if not SLUG_RE.match(slug):
            fail(f"条目「{title}」的 slug 不合法：{slug!r}（只能用 a-z 0-9 -）")
        if slug in seen_slugs:
            fail(f"slug 重复：{slug}")
        if slug == "view":
            fail("slug 不能是保留字 view")
        seen_slugs.add(slug)
        gid = g.get("id", "")
        if not gid or gid in seen_ids:
            fail(f"条目「{title}」的 id 缺失或重复：{gid!r}")
        seen_ids.add(gid)
        rating = g.get("rating")
        if rating is not None and (not isinstance(rating, (int, float)) or isinstance(rating, bool) or rating < 0 or rating > 10):
            fail(f"条目「{title}」的 rating 必须在 0–10 之间或为 null")
        scores = g.get("scores")
        if scores is not None:
            if not isinstance(scores, dict):
                fail(f"条目「{title}」的 scores 必须是对象")
            for k, v in scores.items():
                if v is not None and (not isinstance(v, (int, float)) or isinstance(v, bool) or v < 0 or v > 10):
                    fail(f"条目「{title}」的 scores.{k} 必须在 0–10 之间或为 null")
        tags = g.get("tags")
        if tags is not None and not isinstance(tags, list):
            fail(f"条目「{title}」的 tags 必须是数组")
    return data


def load_extra():
    extra = {}
    for key in ("anime", "movies", "books", "awards"):
        path = os.path.join(BASE, "data", key + ".json")
        if not os.path.isfile(path):
            extra[key] = []
            continue
        try:
            with open(path, "r", encoding="utf-8") as f:
                arr = json.load(f)
        except Exception as e:
            fail(f"data/{key}.json 解析失败：{e}")
        if not isinstance(arr, list):
            fail(f"data/{key}.json 必须是一个数组")
        if key != "awards":
            seen_slugs, seen_ids = set(), set()
            for i, g in enumerate(arr):
                if not isinstance(g, dict):
                    fail(f"data/{key}.json 第 {i + 1} 个条目不是对象")
                title = g.get("title")
                if not title or not str(title).strip():
                    fail(f"data/{key}.json 第 {i + 1} 个条目缺少 title")
                slug = g.get("slug", "")
                if not SLUG_RE.match(str(slug)):
                    fail(f"data/{key}.json 条目「{title}」的 slug 不合法：{slug!r}（只能用 a-z 0-9 -）")
                if slug in seen_slugs:
                    fail(f"data/{key}.json 的 slug 重复：{slug}")
                seen_slugs.add(slug)
                gid = g.get("id", "")
                if not gid or gid in seen_ids:
                    fail(f"data/{key}.json 条目「{title}」的 id 缺失或重复：{gid!r}")
                seen_ids.add(gid)
                rating = g.get("rating")
                if rating is not None and (not isinstance(rating, (int, float)) or isinstance(rating, bool) or rating < 0 or rating > 10):
                    fail(f"data/{key}.json 条目「{title}」的 rating 必须在 0–10 之间或为 null")
                tags = g.get("tags")
                if tags is not None and not isinstance(tags, list):
                    fail(f"data/{key}.json 条目「{title}」的 tags 必须是数组")
        else:
            for i, a in enumerate(arr):
                if not isinstance(a, dict):
                    fail(f"data/awards.json 第 {i + 1} 个条目不是对象")
                if not a.get("winner") or not a.get("year"):
                    fail(f"data/awards.json 第 {i + 1} 个条目需要 year 和 winner")
        extra[key] = arr
    return extra


def main():
    data = load_data()
    games = data["games"]
    meta = data.get("meta") or {}
    updated = meta.get("generated") or ""
    os.makedirs(GAMES_DIR, exist_ok=True)

    # 1) assets/data.js
    payload = "window.GAME_DATA = " + json.dumps(data, ensure_ascii=False, indent=2) + ";\n"
    with open(DATA_JS, "w", encoding="utf-8", newline="\n") as f:
        f.write(payload)

    # 2) 每款游戏一个独立页面
    slugs = set()
    for g in games:
        slug = g["slug"]
        slugs.add(slug)
        title = html.escape(str(g["title"]), quote=True)
        desc_src = (g.get("summary") or "").strip() or f"{g['title']} 的游戏笔记。"
        desc = html.escape(desc_src, quote=True)
        page = (STUB.replace("%%TITLE%%", title)
                    .replace("%%DESC%%", desc)
                    .replace("%%ID%%", html.escape(str(g["id"]), quote=True))
                    .replace("%%UPDATED%%", html.escape(updated)))
        with open(os.path.join(GAMES_DIR, slug + ".html"), "w", encoding="utf-8", newline="\n") as f:
            f.write(page)

    # 统一动态游戏页：games/view.html?slug=xxx（新增游戏无需再生成独立 HTML）
    view_page = (STUB.replace("%%TITLE%%", "游戏笔记")
                     .replace("%%DESC%%", "游戏笔记 · Skadi_Hermes")
                     .replace('data-game-id="%%ID%%"', 'data-view="game"')
                     .replace("%%UPDATED%%", html.escape(updated)))
    with open(os.path.join(GAMES_DIR, "view.html"), "w", encoding="utf-8", newline="\n") as f:
        f.write(view_page)

    # 清理已不存在的旧页面
    removed = 0
    for name in os.listdir(GAMES_DIR):
        if name.endswith(".html") and name[:-5] not in slugs:
            if name == "view.html":
                continue
            os.remove(os.path.join(GAMES_DIR, name))
            removed += 1

    # 2.5) 番剧 / 电影 / 书籍 / 年度颁奖
    extra = load_extra()
    extra_payload = "window.EXTRA_DATA = " + json.dumps(
        {"meta": {"generated": updated}, **extra}, ensure_ascii=False, indent=2
    ) + ";\n"
    with open(os.path.join(BASE, "assets", "extra-data.js"), "w", encoding="utf-8", newline="\n") as f:
        f.write(extra_payload)

    extra_removed = 0
    for cat, label, unit in EXTRA_CATS:
        cat_dir = os.path.join(BASE, cat)
        os.makedirs(cat_dir, exist_ok=True)
        nav_html = make_nav("../", cat)
        cat_slugs = set()
        for it in extra[cat]:
            slug = it["slug"]
            cat_slugs.add(slug)
            title = html.escape(str(it["title"]), quote=True)
            desc_src = (it.get("summary") or "").strip() or f"{it['title']} 的{label}笔记。"
            desc = html.escape(desc_src, quote=True)
            page = (MEDIA_STUB.replace("%%TITLE%%", title)
                              .replace("%%DESC%%", desc)
                              .replace("%%ITEMID%%", html.escape(str(it["id"]), quote=True))
                              .replace("%%CATEGORY%%", cat)
                              .replace("%%CATLABEL%%", label)
                              .replace("%%NAV%%", nav_html)
                              .replace("%%UPDATED%%", html.escape(updated)))
            with open(os.path.join(cat_dir, slug + ".html"), "w", encoding="utf-8", newline="\n") as f:
                f.write(page)
        # 统一动态条目页：<cat>/view.html?slug=xxx（新增番剧/电影/书籍无需再生成独立 HTML）
        view_media = (MEDIA_STUB.replace("%%TITLE%%", label + "笔记")
                                 .replace("%%DESC%%", label + "笔记 · Skadi_Hermes")
                                 .replace("%%ITEMID%%", "")
                                 .replace("%%CATEGORY%%", cat)
                                 .replace("%%CATLABEL%%", label)
                                 .replace("%%NAV%%", nav_html)
                                 .replace("%%UPDATED%%", html.escape(updated)))
        with open(os.path.join(cat_dir, "view.html"), "w", encoding="utf-8", newline="\n") as f:
            f.write(view_media)
        for name in os.listdir(cat_dir):
            if name.endswith(".html") and name[:-5] not in cat_slugs:
                if name == "view.html":
                    continue
                os.remove(os.path.join(cat_dir, name))
                extra_removed += 1

    # 3) 404 + .nojekyll
    with open(os.path.join(BASE, "404.html"), "w", encoding="utf-8", newline="\n") as f:
        f.write(NOT_FOUND)
    with open(os.path.join(BASE, ".nojekyll"), "w", encoding="utf-8") as f:
        f.write("")

    rated = sum(1 for g in games if isinstance(g.get("rating"), (int, float)) and g.get("rating", 0) > 0)
    print(f"[OK] {len(games)} 部游戏  ->  games/*.html")
    print(f"[OK] 已评分 {rated} 部，待评分 {len(games) - rated} 部")
    print(f"[OK] 写入 assets/data.js（{len(payload.encode('utf-8')) / 1024:.1f} KB）")
    print(f"[OK] 番剧 {len(extra['anime'])} 部 / 电影 {len(extra['movies'])} 部 / 书籍 {len(extra['books'])} 本 / 年度颁奖 {len(extra['awards'])} 项")
    print(f"[OK] 写入 assets/extra-data.js（{len(extra_payload.encode('utf-8')) / 1024:.1f} KB）")
    if removed:
        print(f"[OK] 清理旧页面 {removed} 个")
    if extra_removed:
        print(f"[OK] 清理番剧/电影/书籍旧页面 {extra_removed} 个")
    print("完成。本地预览：在 game-library 目录运行 python -m http.server 8765，然后打开 http://127.0.0.1:8765/")


if __name__ == "__main__":
    main()
