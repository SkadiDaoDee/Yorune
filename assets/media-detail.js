/* Skadi_Hermes · 番剧 / 电影 / 书籍 独立笔记页 */
(function () {
  'use strict';
  var EXTRA = window.EXTRA_DATA || {};
  var CONFIG = {
    anime: { name: '番剧', eyebrow: 'ANIME', list: 'anime.html' },
    movies: { name: '电影', eyebrow: 'MOVIE', list: 'movies.html' },
    books: { name: '书籍', eyebrow: 'BOOK', list: 'books.html' }
  };
  var cat = document.body.getAttribute('data-category');
  var conf = CONFIG[cat];
  if (!conf) return;
  var items = Array.isArray(EXTRA[cat]) ? EXTRA[cat] : [];
  var id = document.body.getAttribute('data-item-id') || '';
  var slug = '';
  try { slug = new URLSearchParams(location.search).get('slug') || ''; } catch (e) { slug = ''; }
  var item = null;
  for (var i = 0; i < items.length; i++) {
    if ((slug && items[i].slug === slug) || (!slug && id && items[i].id === id)) { item = items[i]; break; }
  }
  if (!item) {
    var content = document.querySelector('#detail-content');
    var missing = document.querySelector('#detail-missing');
    if (content) content.hidden = true;
    if (missing) missing.hidden = false;
    return;
  }

  function $(s) { return document.querySelector(s); }
  function escapeHtml(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function tagClass(t) { return window.skadiTagClass ? ' ' + window.skadiTagClass(t) : ''; }
  function hasRating(g) { return typeof g.rating === 'number' && !isNaN(g.rating) && g.rating > 0; }
  function fmtRating(r) { var n = Number(r); return isFinite(n) ? (Math.round(n * 100) / 100).toFixed(2) : '—'; }
  function ratingLabel(r) {
    if (r >= 9.5) return '殿堂级';
    if (r >= 8.5) return '年度挚爱';
    if (r >= 7.5) return '非常推荐';
    if (r >= 6.5) return '值得一看';
    if (r >= 5) return '中规中矩';
    return '不太合拍';
  }

  function inlineMd(text) {
    var s = escapeHtml(text);
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (m, label, url) {
      if (!/^(https?:|mailto:)/i.test(url)) return m;
      return '<a href="' + url + '" target="_blank" rel="noopener">' + label + '</a>';
    });
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    return s;
  }
  function renderMarkdown(md) {
    var lines = String(md || '').replace(/\r\n?/g, '\n').split('\n');
    var html = '';
    var i = 0;
    while (i < lines.length) {
      var line = lines[i];
      if (!line.trim()) { i++; continue; }
      if (/^```/.test(line.trim())) {
        var code = []; i++;
        while (i < lines.length && !/^```/.test(lines[i].trim())) { code.push(lines[i]); i++; }
        i++;
        html += '<pre><code>' + escapeHtml(code.join('\n')) + '</code></pre>';
        continue;
      }
      var hm = line.match(/^(#{1,4})\s+(.*)$/);
      if (hm) { var lvl = Math.min(4, hm[1].length + 2); html += '<h' + lvl + '>' + inlineMd(hm[2]) + '</h' + lvl + '>'; i++; continue; }
      if (/^\s*([-*_])\s*\1\s*\1[\s\-*_]*$/.test(line)) { html += '<hr>'; i++; continue; }
      if (/^\s*>\s?/.test(line)) {
        var buf = [];
        while (i < lines.length && /^\s*>\s?/.test(lines[i])) { buf.push(lines[i].replace(/^\s*>\s?/, '')); i++; }
        html += '<blockquote><p>' + buf.map(inlineMd).join('<br>') + '</p></blockquote>';
        continue;
      }
      if (/^\s*[-*+]\s+/.test(line)) {
        var ul = [];
        while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) { ul.push('<li>' + inlineMd(lines[i].replace(/^\s*[-*+]\s+/, '')) + '</li>'); i++; }
        html += '<ul>' + ul.join('') + '</ul>';
        continue;
      }
      if (/^\s*\d+[.)]\s+/.test(line)) {
        var ol = [];
        while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) { ol.push('<li>' + inlineMd(lines[i].replace(/^\s*\d+[.)]\s+/, '')) + '</li>'); i++; }
        html += '<ol>' + ol.join('') + '</ol>';
        continue;
      }
      var para = [line]; i++;
      while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|```|\s*>|\s*[-*+]\s+|\s*\d+[.)]\s+)/.test(lines[i])) { para.push(lines[i]); i++; }
      html += '<p>' + para.map(inlineMd).join('<br>') + '</p>';
    }
    return html;
  }

  document.title = item.title + ' · ' + conf.name + ' · Skadi_Hermes';
  var crumb = $('#crumb-title');
  if (crumb) crumb.textContent = item.title;
  var cover = $('#detail-cover');
  if (cover) {
    cover.onerror = function () { this.style.display = 'none'; };
    cover.alt = item.title + ' 封面';
    cover.src = item.cover || '';
  }
  var fb = $('#detail-cover-fallback');
  if (fb) fb.textContent = String(item.title || '?').trim().slice(0, 1);
  var titleEl = $('#detail-title');
  if (titleEl) titleEl.textContent = item.title;
  var altEl = $('#detail-alt');
  if (altEl) { altEl.textContent = item.alt_title || ''; altEl.hidden = !item.alt_title; }
  var eyebrow = $('#detail-eyebrow');
  if (eyebrow) eyebrow.textContent = conf.eyebrow + (item.year ? ' · ' + item.year : '') + (item.favorite ? ' · ★ 收藏' : '');
  var tagsEl = $('#detail-tags');
  if (tagsEl) tagsEl.innerHTML = (item.tags || []).map(function (t) { return '<span class="tag' + tagClass(t) + '">' + escapeHtml(t) + '</span>'; }).join('');

  var rated = hasRating(item);
  var facts = [];
  if (item.author) facts.push(['作者', item.author]);
  if (item.director) facts.push(['导演', item.director]);
  if (item.studio) facts.push(['制作', item.studio]);
  if (item.episodes) facts.push(['集数', String(item.episodes)]);
  facts.push(['评分', rated ? fmtRating(item.rating) + ' / 10 · ' + ratingLabel(Number(item.rating)) : '尚未评分']);
  facts.push(['状态', item.status || (cat === 'books' ? '读过' : '看过')]);
  facts.push(['年份', item.year ? String(item.year) : '—']);
  facts.push(['类型', conf.name]);
  var factsEl = $('#detail-facts');
  if (factsEl) factsEl.innerHTML = facts.map(function (f) { return '<div><dt>' + escapeHtml(f[0]) + '</dt><dd>' + escapeHtml(f[1]) + '</dd></div>'; }).join('');

  var sumEl = $('#detail-summary');
  if (sumEl) {
    if (item.summary && String(item.summary).trim()) { sumEl.classList.remove('is-empty'); sumEl.textContent = String(item.summary).trim(); }
    else { sumEl.classList.add('is-empty'); sumEl.textContent = '暂无短评。'; }
  }
  var reviewEl = $('#detail-review');
  if (reviewEl) {
    if (item.review && String(item.review).trim()) reviewEl.innerHTML = renderMarkdown(item.review);
    else reviewEl.innerHTML = '<p class="placeholder">暂无笔记。</p>';
  }

  var catalog = [
    ['条目编号', item.id || '—'],
    ['类型', conf.name],
    ['年份', item.year ? String(item.year) : '—'],
    ['状态', item.status || '—'],
    ['收藏', item.favorite ? '★ 是' : '否']
  ];
  var catEl = $('#detail-catalog');
  if (catEl) catEl.innerHTML = catalog.map(function (f) { return '<div><dt>' + escapeHtml(f[0]) + '</dt><dd>' + escapeHtml(f[1]) + '</dd></div>'; }).join('');
})();
