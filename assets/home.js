/* Skadi_Hermes · 首页总览 */
(function () {
  'use strict';
  var GAME_DATA = window.GAME_DATA || { meta: {}, games: [] };
  var EXTRA = window.EXTRA_DATA || { anime: [], movies: [], books: [], awards: [], meta: {} };
  var games = Array.isArray(GAME_DATA.games) ? GAME_DATA.games : [];
  var anime = Array.isArray(EXTRA.anime) ? EXTRA.anime : [];
  var movies = Array.isArray(EXTRA.movies) ? EXTRA.movies : [];
  var books = Array.isArray(EXTRA.books) ? EXTRA.books : [];
  var awards = Array.isArray(EXTRA.awards) ? EXTRA.awards : [];
  var SEC = window.SITE_SECTIONS || (GAME_DATA.meta && GAME_DATA.meta.sections) || { games: true, anime: false, movies: false, books: false, awards: false };
  var LABELS = { games: '游戏', anime: '番剧', movies: '电影', books: '书籍', awards: '年度颁奖' };

  function $(s) { return document.querySelector(s); }
  function escapeHtml(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function tagClass(t) { return window.skadiTagClass ? ' ' + window.skadiTagClass(t) : ''; }
  function fmtPlaytime(min) {
    min = Number(min) || 0;
    if (min <= 0) return '0 分钟';
    if (min < 60) return Math.round(min) + ' 分钟';
    var h = min / 60;
    if (h >= 100) return Math.round(h).toLocaleString('en-US') + ' 小时';
    return (Math.round(h * 10) / 10).toLocaleString('en-US', { maximumFractionDigits: 1 }) + ' 小时';
  }
  function fmtYearMonth(d) { return d ? String(d).slice(0, 7).replace('-', '.') : ''; }
  function fmtRating(r) { var n = Number(r); return isFinite(n) ? (Math.round(n * 100) / 100).toFixed(2) : '—'; }
  function hasRating(g) { return g && typeof g.rating === 'number' && !isNaN(g.rating) && g.rating > 0; }
  function noteCount(list) {
    return list.filter(function (g) { return (g.summary && g.summary.trim()) || (g.review && g.review.trim()); }).length;
  }
  function gameStats() {
    var ratedGames = games.filter(hasRating);
    var rated = ratedGames.length;
    var avg = rated ? ratedGames.reduce(function (s, g) { return s + Number(g.rating); }, 0) / rated : null;
    return [
      { num: games.length.toLocaleString('en-US'), label: '部游戏' },
      { num: String(rated), label: '部已评分' },
      { num: avg !== null ? avg.toFixed(2) : '—', label: '平均分' },
      { num: String(noteCount(games)), label: '篇笔记' }
    ];
  }
  function renderGameStats(el) {
    if (!el) return;
    el.innerHTML = gameStats().map(function (s) {
      return '<div class="lc-stat"><span class="lc-num">' + escapeHtml(s.num) + '</span><span class="lc-label">' + escapeHtml(s.label) + '</span></div>';
    }).join('');
  }

  function setText(sel, txt) { var el = $(sel); if (el) el.textContent = txt; }

  // 馆藏游戏统计卡（首页 / 关于页共用）
  renderGameStats($('#home-stats'));
  renderGameStats($('#about-stats'));
  setText('#cat-games', String(games.length));
  setText('#cat-anime', String(anime.length));
  setText('#cat-movies', String(movies.length));
  setText('#cat-books', String(books.length));
  setText('#cat-awards', String(awards.length));

  // 按栏目开关调整首页文案与模块
  var recentSection = $('.recent-games');
  if (recentSection && !SEC.games) recentSection.hidden = true;

  var visibleNames = ['games', 'anime', 'movies', 'books', 'awards'].filter(function (k) { return SEC[k]; }).map(function (k) { return LABELS[k]; });
  var leadEl = $('.hero-copy .hero-lead');
  if (leadEl) {
    leadEl.textContent = visibleNames.length ? '收录栏目：' + visibleNames.join('、') + '。' : '暂无收录栏目。';
  }
  var gridEl = $('#category-grid');
  if (gridEl) {
    var visibleCards = Array.prototype.filter.call(gridEl.querySelectorAll('.category-card'), function (a) { return !a.hidden; });
    gridEl.classList.toggle('is-single', visibleCards.length === 1);
    if (visibleCards.length === 0) {
      var collections = $('#collections');
      if (collections) collections.hidden = true;
    }
  }

  // 已收录游戏（展示评分，不在公开页面显示时长 / 最近游玩时间）
  var recentEl = $('#recent-games');
  if (recentEl) {
    var recent = games.slice().sort(function (a, b) {
      return String(b.last_played || '').localeCompare(String(a.last_played || '')) || (b.playtime_minutes || 0) - (a.playtime_minutes || 0);
    }).slice(0, 6);
    recentEl.innerHTML = recent.map(function (g) {
      var initial = escapeHtml(String(g.title || '?').trim().slice(0, 1));
      var meta = hasRating(g) ? '总评 ' + fmtRating(g.rating) : '待评分';
      var miniTags = (g.tags || []).slice(0, 3).map(function (t) {
        return '<span class="tag' + tagClass(t) + '">' + escapeHtml(t) + '</span>';
      }).join('');
      return '<a class="mini-card" href="games/view.html?slug=' + encodeURIComponent(g.slug) + '">' +
        '<span class="mini-thumb"><span class="cover-fallback" aria-hidden="true">' + initial + '</span>' +
        '<img src="' + escapeHtml(g.cover || '') + '" alt="" loading="lazy" onerror="this.style.display=\'none\'"></span>' +
        '<span class="mini-main"><span class="mini-title">' + escapeHtml(g.title) + '</span>' +
        '<span class="mini-meta">' + escapeHtml(meta) + '</span>' +
        (miniTags ? '<span class="mini-tags">' + miniTags + '</span>' : '') + '</span>' +
      '</a>';
    }).join('');
  }

  // 页脚更新日期（取两个数据源里较新的一个）
  var updated = GAME_DATA.meta && GAME_DATA.meta.generated ? String(GAME_DATA.meta.generated) : '';
  var extraUpdated = EXTRA.meta && EXTRA.meta.generated ? String(EXTRA.meta.generated) : '';
  if (extraUpdated > updated) updated = extraUpdated;
  Array.prototype.forEach.call(document.querySelectorAll('.js-updated'), function (el) { el.textContent = updated || '2026-12-31'; });
})();
