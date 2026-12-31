/* Skadi_Hermes · 番剧 / 电影 / 书籍 栏目列表 */
(function () {
  'use strict';

  var EXTRA = window.EXTRA_DATA || {};
  var cat = document.body.getAttribute('data-category');
  var CONFIG = {
    anime: { name: '番剧', unit: '部', file: 'data/anime.json' },
    movies: { name: '电影', unit: '部', file: 'data/movies.json' },
    books: { name: '书籍', unit: '本', file: 'data/books.json' }
  };
  var conf = CONFIG[cat];
  if (!conf) return;
  var ITEMS = Array.isArray(EXTRA[cat]) ? EXTRA[cat].slice() : [];

  function $(s) { return document.querySelector(s); }
  function escapeHtml(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function tagClass(t) { return window.skadiTagClass ? ' ' + window.skadiTagClass(t) : ''; }
  function hasRating(g) { return g && typeof g.rating === 'number' && !isNaN(g.rating) && g.rating > 0; }
  function fmtRating(r) { var n = Number(r); return isFinite(n) ? (Math.round(n * 10) / 10).toString() : '—'; }
  function cmpTitle(a, b) { return String(a.title || '').localeCompare(String(b.title || ''), 'zh-Hans-CN'); }

  var grid = $('#media-grid');
  var emptyEl = $('#media-empty');
  var emptyText = $('#media-empty-text');
  var countEl = $('#media-count');
  var searchEl = $('#media-search');
  var sortEl = $('#media-sort');
  var state = { q: '', sort: 'rating' };

  function cardHtml(g) {
    var rated = hasRating(g);
    var tags = (g.tags || []).slice(0, 5);
    var initial = escapeHtml(String(g.title || '?').trim().slice(0, 1));
    var metaBits = [];
    if (g.year) metaBits.push(String(g.year));
    if (g.status) metaBits.push(g.status);
    return '<article class="game-card">' +
      '<a class="game-card-link" href="' + cat + '/view.html?slug=' + encodeURIComponent(g.slug) + '">' +
        '<div class="cover">' +
          '<span class="cover-fallback" aria-hidden="true">' + initial + '</span>' +
          '<img src="' + escapeHtml(g.cover || '') + '" alt="' + escapeHtml(g.title) + ' 封面" loading="lazy" onerror="this.style.display=\'none\'">' +
          (g.favorite ? '<span class="fav-badge" aria-label="收藏">★</span>' : '') +
          '<span class="score-badge' + (rated ? '' : ' is-unrated') + '">' + (rated ? fmtRating(g.rating) : '待评') + '</span>' +
        '</div>' +
        '<div class="card-body">' +
          '<h3 class="card-title">' + escapeHtml(g.title) + '</h3>' +
          (g.alt_title ? '<p class="card-alt">' + escapeHtml(g.alt_title) + '</p>' : '') +
          (tags.length ? '<div class="card-tags">' + tags.map(function (t) { return '<span class="tag' + tagClass(t) + '">' + escapeHtml(t) + '</span>'; }).join('') + '</div>' : '') +
          (g.summary && String(g.summary).trim() ? '<p class="card-summary">' + escapeHtml(String(g.summary).trim()) + '</p>' : '') +
          (metaBits.length ? '<div class="card-meta"><span>' + escapeHtml(metaBits.join(' · ')) + '</span><span>' + conf.name + '</span></div>' : '') +
        '</div>' +
      '</a>' +
    '</article>';
  }

  function filtered() {
    var q = state.q.trim().toLowerCase();
    return ITEMS.filter(function (g) {
      if (!q) return true;
      var hay = [g.title, g.alt_title, g.author, (g.tags || []).join(' '), g.summary, g.review, g.year, g.status].join(' ').toLowerCase();
      return hay.indexOf(q) !== -1;
    });
  }

  function sorted(list) {
    var arr = list.slice();
    var rv = function (g) { return hasRating(g) ? g.rating : -1; };
    if (state.sort === 'year') {
      arr.sort(function (a, b) { return (Number(b.year) || 0) - (Number(a.year) || 0) || rv(b) - rv(a) || cmpTitle(a, b); });
    } else if (state.sort === 'title') {
      arr.sort(cmpTitle);
    } else {
      arr.sort(function (a, b) { return rv(b) - rv(a) || (Number(b.year) || 0) - (Number(a.year) || 0) || cmpTitle(a, b); });
    }
    return arr;
  }

  function render() {
    if (!grid) return;
    if (!ITEMS.length) {
      grid.innerHTML = '';
      if (countEl) countEl.innerHTML = '共 <strong>0</strong> ' + conf.unit + conf.name;
      if (emptyEl) emptyEl.hidden = false;
      if (emptyText) emptyText.textContent = '暂无收录内容。';
      return;
    }
    var list = sorted(filtered());
    grid.innerHTML = list.map(cardHtml).join('');
    if (countEl) countEl.innerHTML = '共 <strong>' + list.length + '</strong> ' + conf.unit + conf.name + (list.length !== ITEMS.length ? '（全部 ' + ITEMS.length + ' ' + conf.unit + '）' : '');
    var noMatch = list.length === 0;
    if (emptyEl) emptyEl.hidden = !noMatch;
    if (noMatch && emptyText) emptyText.textContent = '没有找到符合条件的' + conf.name + '。换个关键词试试。';
  }

  if (searchEl) searchEl.addEventListener('input', function () { state.q = searchEl.value; render(); });
  if (sortEl) sortEl.addEventListener('change', function () { state.sort = sortEl.value; render(); });
  render();
})();
