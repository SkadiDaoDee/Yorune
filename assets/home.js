/* 年度记录 · 首页总览 */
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
  function fmtPlaytime(min) {
    min = Number(min) || 0;
    if (min <= 0) return '0 分钟';
    if (min < 60) return Math.round(min) + ' 分钟';
    var h = min / 60;
    if (h >= 100) return Math.round(h).toLocaleString('en-US') + ' 小时';
    return (Math.round(h * 10) / 10).toLocaleString('en-US', { maximumFractionDigits: 1 }) + ' 小时';
  }
  function fmtYearMonth(d) { return d ? String(d).slice(0, 7).replace('-', '.') : ''; }

  function setText(sel, txt) { var el = $(sel); if (el) el.textContent = txt; }

  // 年度统计卡
  var statsEl = $('#home-stats');
  if (statsEl) {
    var allStats = [
      { key: 'games', n: games.length, label: '部游戏' },
      { key: 'anime', n: anime.length, label: '部番剧' },
      { key: 'movies', n: movies.length, label: '部电影' },
      { key: 'books', n: books.length, label: '本书籍' }
    ];
    var stats = allStats.filter(function (s) { return SEC[s.key]; });
    statsEl.innerHTML = stats.map(function (s) {
      return '<div class="lc-stat"><span class="lc-num">' + s.n.toLocaleString('en-US') + '</span><span class="lc-label">' + s.label + '</span></div>';
    }).join('');
    if (stats.length === 1) statsEl.classList.add('is-single');
  }
  setText('#home-award-count', String(awards.length));
  setText('#cat-games', String(games.length));
  setText('#cat-anime', String(anime.length));
  setText('#cat-movies', String(movies.length));
  setText('#cat-books', String(books.length));
  setText('#cat-awards', String(awards.length));

  // 按栏目开关调整首页文案与模块
  var awardLine = $('.home-award-line');
  if (awardLine && !SEC.awards) {
    var awardDivider = awardLine.previousElementSibling;
    if (awardDivider && awardDivider.classList.contains('lc-divider')) awardDivider.hidden = true;
    awardLine.hidden = true;
  }
  var recentSection = $('.recent-games');
  if (recentSection && !SEC.games) recentSection.hidden = true;

  var visibleNames = ['games', 'anime', 'movies', 'books', 'awards'].filter(function (k) { return SEC[k]; }).map(function (k) { return LABELS[k]; });
  var leadEl = $('.hero-copy .hero-lead');
  if (leadEl) {
    leadEl.innerHTML = '一座只收藏自己喜欢的东西的私人档案馆。<br>现在收录：' + visibleNames.join('、') + '。';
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

  // 最近打开的游戏
  var recentEl = $('#recent-games');
  if (recentEl) {
    var recent = games.slice().sort(function (a, b) {
      return String(b.last_played || '').localeCompare(String(a.last_played || '')) || (b.playtime_minutes || 0) - (a.playtime_minutes || 0);
    }).slice(0, 6);
    recentEl.innerHTML = recent.map(function (g) {
      var initial = escapeHtml(String(g.title || '?').trim().slice(0, 1));
      var meta = fmtYearMonth(g.last_played) + ' · ' + fmtPlaytime(g.playtime_minutes);
      return '<a class="mini-card" href="games/view.html?slug=' + encodeURIComponent(g.slug) + '">' +
        '<span class="mini-thumb"><span class="cover-fallback" aria-hidden="true">' + initial + '</span>' +
        '<img src="' + escapeHtml(g.cover || '') + '" alt="" loading="lazy" onerror="this.style.display=\'none\'"></span>' +
        '<span class="mini-main"><span class="mini-title">' + escapeHtml(g.title) + '</span>' +
        '<span class="mini-meta">' + escapeHtml(meta) + '</span></span>' +
      '</a>';
    }).join('');
  }

  // 页脚更新日期（取两个数据源里较新的一个）
  var updated = GAME_DATA.meta && GAME_DATA.meta.generated ? String(GAME_DATA.meta.generated) : '';
  var extraUpdated = EXTRA.meta && EXTRA.meta.generated ? String(EXTRA.meta.generated) : '';
  if (extraUpdated > updated) updated = extraUpdated;
  Array.prototype.forEach.call(document.querySelectorAll('.js-updated'), function (el) { el.textContent = updated || '2026-12-31'; });
})();
