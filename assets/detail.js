/* 游戏图书馆 · 单款游戏笔记页 */
(function () {
  'use strict';

  var DATA = window.GAME_DATA || { meta: {}, games: [] };
  var GAMES = Array.isArray(DATA.games) ? DATA.games : [];
  var SCORE_MODEL = window.SKADI_SCORE || null;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function hasRating(g) { return g && typeof g.rating === 'number' && !isNaN(g.rating) && g.rating > 0; }
  function fmtRating(r) { var n = Number(r); return isFinite(n) ? (Math.round(n * 100) / 100).toString() : '—'; }
  function fmtPlaytime(min) {
    min = Number(min) || 0;
    if (min <= 0) return '0 分钟';
    if (min < 60) return Math.round(min) + ' 分钟';
    var h = min / 60;
    if (h >= 100) return Math.round(h).toLocaleString('en-US') + ' 小时';
    return (Math.round(h * 10) / 10).toLocaleString('en-US', { maximumFractionDigits: 1 }) + ' 小时';
  }
  function ratingLabel(r) {
    if (SCORE_MODEL && SCORE_MODEL.tier) return SCORE_MODEL.tier(r);
    if (r >= 9.5) return '殿堂级';
    if (r >= 8.5) return '年度挚爱';
    if (r >= 7.5) return '非常推荐';
    if (r >= 6.5) return '值得一玩';
    if (r >= 5) return '中规中矩';
    return '不太合拍';
  }
  function cmpTitle(a, b) { return String(a.title || '').localeCompare(String(b.title || ''), 'zh-Hans-CN'); }

  /* ---------- 小型 Markdown 渲染（安全：先转义，再应用有限语法） ---------- */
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
      if (hm) { var lvl = Math.min(4, hm[1].length + 1); html += '<h' + lvl + '>' + inlineMd(hm[2]) + '</h' + lvl + '>'; i++; continue; }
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

  /* ---------- 雷达图 ---------- */
  function renderRadar(values, labels) {
    var n = values.length;
    var cx = 160, cy = 162, R = 110;
    var rings = [2, 4, 6, 8, 10];
    function pt(i, v) {
      var ang = -Math.PI / 2 + i * 2 * Math.PI / n;
      var r = R * v / 10;
      return [cx + r * Math.cos(ang), cy + r * Math.sin(ang)];
    }
    function poly(arr) { return arr.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '); }
    var out = '<svg viewBox="0 0 320 330" role="img" aria-label="八维评分雷达图">';
    rings.forEach(function (ring) {
      var pts = [];
      for (var i = 0; i < n; i++) pts.push(pt(i, ring));
      out += '<polygon points="' + poly(pts) + '" fill="none" stroke="#332e24" stroke-width="1"' + (ring === 10 ? ' stroke="#5c4b2d"' : '') + '/>';
    });
    for (var i = 0; i < n; i++) {
      var p = pt(i, 10);
      out += '<line x1="' + cx + '" y1="' + cy + '" x2="' + p[0].toFixed(1) + '" y2="' + p[1].toFixed(1) + '" stroke="#332e24" stroke-width="1"/>';
    }
    var dataPts = values.map(function (v, i) { return pt(i, Math.max(0, Math.min(10, Number(v) || 0))); });
    out += '<polygon points="' + poly(dataPts) + '" fill="rgba(199,167,106,.18)" stroke="#c7a76a" stroke-width="2.2" stroke-linejoin="round"/>';
    dataPts.forEach(function (p) {
      out += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3.2" fill="#c7a76a" stroke="#0a0a0c" stroke-width="1.5"/>';
    });
    for (var j = 0; j < n; j++) {
      var lp = pt(j, 10);
      var dx = lp[0] - cx, dy = lp[1] - cy;
      var tx = cx + dx * 1.15, ty = cy + dy * 1.12;
      var anchor = Math.abs(dx) < 4 ? 'middle' : (dx > 0 ? 'start' : 'end');
      out += '<text x="' + tx.toFixed(1) + '" y="' + (ty + 4).toFixed(1) + '" text-anchor="' + anchor + '" font-size="12.5" fill="#b8ae96" font-family="sans-serif">' + escapeHtml(labels[j]) + '</text>';
    }
    out += '</svg>';
    return out;
  }

  function init() {
    var meta = DATA.meta || {};
    var updated = $('.js-updated');
    if (updated) updated.textContent = meta.generated || '';

    var id = document.body.getAttribute('data-game-id') || '';
    var slug = '';
    try { slug = new URLSearchParams(location.search).get('slug') || ''; } catch (e) { slug = ''; }
    var game = null;
    for (var i = 0; i < GAMES.length; i++) {
      if ((slug && GAMES[i].slug === slug) || (!slug && id && GAMES[i].id === id)) { game = GAMES[i]; break; }
    }
    if (!game) {
      var content = $('#detail-content');
      var missing = $('#detail-missing');
      if (content) content.hidden = true;
      if (missing) missing.hidden = false;
      return;
    }

    document.title = game.title + ' · 游戏图书馆 · Skadi_Hermes';
    var scoreResult = SCORE_MODEL ? SCORE_MODEL.compute(game.scorecard) : { dims: [], total: null, complete: false, filledCount: 0, requiredCount: 0 };
    var totalScore = scoreResult.complete ? scoreResult.total : (hasRating(game) ? Number(game.rating) : null);
    var rated = totalScore !== null && isFinite(totalScore) && totalScore > 0;

    // breadcrumb
    var crumb = $('#crumb-title');
    if (crumb) crumb.textContent = game.title;

    // hero
    var cover = $('#detail-cover');
    if (cover) {
      cover.onerror = function () { this.style.display = 'none'; };
      cover.alt = game.title + ' 封面';
      cover.src = game.cover || '';
    }
    var fb = $('#detail-cover-fallback');
    if (fb) fb.textContent = String(game.title || '?').trim().slice(0, 1);
    var titleEl = $('#detail-title');
    if (titleEl) titleEl.textContent = game.title;
    var altEl = $('#detail-alt');
    if (altEl) { altEl.textContent = game.alt_title || ''; altEl.hidden = !game.alt_title; }
    var eyebrow = $('#detail-eyebrow');
    if (eyebrow) eyebrow.textContent = (game.platform || 'STEAM') + ' · ' + (game.played_year || 2026) + ' 年游玩' + (game.favorite ? ' · ★ 收藏' : '');

    var tagsEl = $('#detail-tags');
    if (tagsEl) {
      tagsEl.innerHTML = (game.tags || []).map(function (t) { return '<span class="tag">' + escapeHtml(t) + '</span>'; }).join('');
    }

    var scoreEl = $('#detail-score');
    if (scoreEl) scoreEl.textContent = rated ? fmtRating(totalScore) : '—';
    var scoreLabel = $('#detail-score-label');
    if (scoreLabel) scoreLabel.textContent = rated ? ratingLabel(totalScore) : '尚未评分';

    var facts = [
      ['总评', rated ? fmtRating(totalScore) + ' / 10 · ' + ratingLabel(totalScore) : '尚未评分'],
      ['状态', game.status || '玩过'],
      ['平台', game.platform || 'Steam'],
      ['累计游玩', fmtPlaytime(game.playtime_minutes)],
      ['最近游玩', game.last_played || '—']
    ];
    var factsEl = $('#detail-facts');
    if (factsEl) factsEl.innerHTML = facts.map(function (f) { return '<div><dt>' + escapeHtml(f[0]) + '</dt><dd>' + escapeHtml(f[1]) + '</dd></div>'; }).join('');

    // summary / review
    var sumEl = $('#detail-summary');
    if (sumEl) {
      if (game.summary && game.summary.trim()) { sumEl.classList.remove('is-empty'); sumEl.textContent = game.summary.trim(); }
      else { sumEl.classList.add('is-empty'); sumEl.textContent = '暂无短评。'; }
    }
    var reviewEl = $('#detail-review');
    if (reviewEl) {
      if (game.review && game.review.trim()) reviewEl.innerHTML = renderMarkdown(game.review);
      else reviewEl.innerHTML = '<p class="placeholder">暂无笔记。</p>';
    }

    // detailed scorecard: eight dimensions, sub-scores, weighted total
    var radarWrap = $('#radar-wrap');
    if (radarWrap) {
      if (scoreResult.complete) {
        radarWrap.innerHTML = renderRadar(scoreResult.dims.map(function (d) { return d.score; }), scoreResult.dims.map(function (d) { return d.short; }));
      } else {
        radarWrap.innerHTML = '<div class="radar-empty">评分尚未完成（已填 ' + scoreResult.filledCount + ' / ' + scoreResult.requiredCount + ' 项）。</div>';
      }
    }
    var subEl = $('#detail-subscores');
    if (subEl) {
      subEl.innerHTML = scoreResult.dims.map(function (d) {
        var missing = d.score === null;
        var pct = missing ? 0 : Math.max(0, Math.min(100, d.score * 10));
        var subsHtml = d.subs.length > 1 ? '<div class="sc-subs">' + d.subs.map(function (s) {
          return '<span' + (s.value === null ? ' class="is-missing"' : '') + '>' + escapeHtml(s.label) + ' <b>' + (s.value === null ? '—' : Number(s.value).toFixed(1)) + '</b></span>';
        }).join('') + '</div>' : '';
        return '<div class="scorecard-row">' +
          '<div class="sc-head">' +
            '<span class="sc-label">' + escapeHtml(d.label) + '</span>' +
            '<span class="sc-weight">权重 ' + Math.round(d.weight * 100) + '%</span>' +
            '<span class="sc-val' + (missing ? ' is-missing' : '') + '">' + (missing ? '—' : d.score.toFixed(1)) + '</span>' +
          '</div>' +
          '<div class="sc-track"><span class="sc-fill" style="width:' + pct.toFixed(0) + '%"></span></div>' +
          subsHtml +
        '</div>';
      }).join('');
    }

    var catalog = [
      ['馆藏编号', game.id || '—'],
      ['Steam AppID', game.appid != null ? String(game.appid) : '—'],
      ['入馆年份', String(game.played_year || 2026)],
      ['最近游玩', game.last_played || '—']
    ];
    var catEl = $('#detail-catalog');
    if (catEl) catEl.innerHTML = catalog.map(function (f) { return '<div><dt>' + escapeHtml(f[0]) + '</dt><dd>' + escapeHtml(f[1]) + '</dd></div>'; }).join('');

    // prev / next nav in rating order
    var ordered = GAMES.slice().sort(function (a, b) {
      var ra = hasRating(a) ? a.rating : -1, rb = hasRating(b) ? b.rating : -1;
      return rb - ra || ((b.playtime_minutes || 0) - (a.playtime_minutes || 0)) || cmpTitle(a, b);
    });
    var idx = -1;
    for (var k = 0; k < ordered.length; k++) { if (ordered[k].id === game.id) { idx = k; break; } }
    var navEl = $('#detail-nav');
    if (navEl) {
      var parts = [];
      if (idx > 0) {
        var prev = ordered[idx - 1];
        parts.push('<a class="prev" href="view.html?slug=' + encodeURIComponent(prev.slug) + '"><small>← 上一部</small><span>' + escapeHtml(prev.title) + '</span></a>');
      }
      if (idx >= 0 && idx < ordered.length - 1) {
        var next = ordered[idx + 1];
        parts.push('<a class="next" href="view.html?slug=' + encodeURIComponent(next.slug) + '"><small>下一部 →</small><span>' + escapeHtml(next.title) + '</span></a>');
      }
      navEl.innerHTML = parts.join('');
      if (!parts.length) navEl.hidden = true;
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
