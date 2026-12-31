/* 游戏图书馆 · 馆藏目录 & 评分榜 */
(function () {
  'use strict';

  var DATA = window.GAME_DATA || { meta: {}, games: [] };
  var META = DATA.meta || {};
  var GAMES = Array.isArray(DATA.games) ? DATA.games : [];
  var SCORE_MODEL = window.SKADI_SCORE || null;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function tagClass(t) { return window.skadiTagClass ? ' ' + window.skadiTagClass(t) : ''; }
  function scoreTierClass(r) {
    if (r >= 9.5) return 'tier-s';
    if (r >= 8.5) return 'tier-a';
    if (r >= 7.5) return 'tier-b';
    if (r >= 6.5) return 'tier-c';
    if (r >= 5) return 'tier-d';
    return 'tier-e';
  }
  function hasRating(g) { return g && typeof g.rating === 'number' && !isNaN(g.rating) && g.rating > 0; }
  function fmtRating(r) {
    var n = Number(r);
    if (!isFinite(n)) return '—';
    return (Math.round(n * 100) / 100).toFixed(2);
  }
  function fmtPlaytime(min) {
    min = Number(min) || 0;
    if (min <= 0) return '0 分钟';
    if (min < 60) return Math.round(min) + ' 分钟';
    var h = min / 60;
    if (h >= 100) return Math.round(h).toLocaleString('en-US') + ' 小时';
    return (Math.round(h * 10) / 10).toLocaleString('en-US', { maximumFractionDigits: 1 }) + ' 小时';
  }
  function ratingLabel(r) {
    if (r >= 9.5) return '殿堂级';
    if (r >= 8.5) return '年度挚爱';
    if (r >= 7.5) return '非常推荐';
    if (r >= 6.5) return '值得一玩';
    if (r >= 5) return '中规中矩';
    return '不太合拍';
  }
  function fmtYearMonth(dateStr) {
    if (!dateStr) return '';
    return String(dateStr).slice(0, 7).replace('-', '.');
  }
  function cmpTitle(a, b) {
    return String(a.title || '').localeCompare(String(b.title || ''), 'zh-Hans-CN');
  }
  function noteCount(list) {
    return list.filter(function (g) { return (g.summary && g.summary.trim()) || (g.review && g.review.trim()); }).length;
  }
  function setFooterMeta() {
    $$('.js-updated').forEach(function (el) { el.textContent = META.generated || ''; });
  }

  /* 用统一的 SVG 雷达图，detail.js 也有自己的一份实现（脚本互不依赖） */
  function renderRadar(values, labels) {
    var n = values.length;
    var cx = 160, cy = 164, R = 112;
    var rings = [2, 4, 6, 8, 10];
    function pt(i, v) {
      var ang = -Math.PI / 2 + i * 2 * Math.PI / n;
      var r = R * v / 10;
      return [cx + r * Math.cos(ang), cy + r * Math.sin(ang)];
    }
    function poly(arr) { return arr.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '); }
    var out = '<svg viewBox="0 0 320 330" role="img" aria-label="五维评分雷达图">';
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
      var tx = cx + dx * 1.155, ty = cy + dy * 1.13;
      var anchor = Math.abs(dx) < 4 ? 'middle' : (dx > 0 ? 'start' : 'end');
      if (Math.abs(dx) < 4) anchor = 'middle';
      out += '<text x="' + tx.toFixed(1) + '" y="' + (ty + 4).toFixed(1) + '" text-anchor="' + anchor + '" font-size="12.5" fill="#b8ae96" font-family="sans-serif">' + escapeHtml(labels[j]) + '</text>';
    }
    out += '</svg>';
    return out;
  }

  /* ============================ 首页 ============================ */
  function initLibrary() {
    var grid = $('#game-grid');
    if (!grid) return;
    var state = { q: '', tag: null, platform: null, status: null, sort: 'rating' };

    // hero stats
    var statsEl = $('#hero-stats');
    if (statsEl) {
      var ratedGames = GAMES.filter(hasRating);
      var rated = ratedGames.length;
      var avg = rated ? ratedGames.reduce(function (s, g) { return s + Number(g.rating); }, 0) / rated : null;
      var stats = [
        { num: GAMES.length.toLocaleString('en-US'), label: '部游戏' },
        { num: String(rated), label: '部已评分' },
        { num: avg !== null ? avg.toFixed(2) : '—', label: '平均分' },
        { num: String(noteCount(GAMES)), label: '篇笔记' }
      ];
      statsEl.innerHTML = stats.map(function (s) {
        return '<div class="lc-stat"><span class="lc-num">' + escapeHtml(s.num) + '</span><span class="lc-label">' + escapeHtml(s.label) + '</span></div>';
      }).join('');
    }

    function uniq(key) {
      var map = {};
      GAMES.forEach(function (g) {
        var v = g[key];
        if (v !== null && v !== undefined && String(v).trim() !== '') map[String(v)] = true;
      });
      return Object.keys(map);
    }
    function tagCounts() {
      var map = {};
      GAMES.forEach(function (g) { (g.tags || []).forEach(function (t) { map[t] = (map[t] || 0) + 1; }); });
      return Object.keys(map).sort(function (a, b) { return map[b] - map[a] || a.localeCompare(b); }).map(function (t) { return { name: t, count: map[t] }; });
    }
    function countBy(key) {
      var map = {};
      GAMES.forEach(function (g) { if (g[key]) map[g[key]] = (map[g[key]] || 0) + 1; });
      return map;
    }

    function chip(value, label, count, active, attr) {
      return '<button type="button" class="chip' + (active ? ' is-active' : '') + '" data-' + attr + '="' + escapeHtml(value) + '">' +
        escapeHtml(label) + (count != null ? ' <span class="chip-count">' + count + '</span>' : '') + '</button>';
    }

    function renderFilters() {
      var platforms = uniq('platform');
      var statuses = uniq('status');
      var tags = tagCounts();
      var pCounts = countBy('platform');
      var sCounts = countBy('status');
      var pf = $('#platform-filters');
      var sf = $('#status-filters');
      var tf = $('#tag-filters');
      if (pf) {
        pf.innerHTML = chip('', '全部', GAMES.length, state.platform === null, 'platform') +
          platforms.map(function (p) { return chip(p, p, pCounts[p], state.platform === p, 'platform'); }).join('');
      }
      if (sf) {
        sf.innerHTML = chip('', '全部', GAMES.length, state.status === null, 'status') +
          statuses.map(function (s) { return chip(s, s, sCounts[s], state.status === s, 'status'); }).join('');
      }
      if (tf) {
        if (!tags.length) {
          tf.innerHTML = '<span class="chip-empty">还没有标签。</span>';
        } else {
          tf.innerHTML = chip('', '全部', null, state.tag === null, 'tag') +
            tags.map(function (t) { return chip(t.name, t.name, t.count, state.tag === t.name, 'tag'); }).join('');
        }
      }
    }

    function renderActiveFilters() {
      var el = $('#active-filters');
      if (!el) return;
      var parts = [];
      if (state.q.trim()) parts.push('<span class="active-filter">搜索：' + escapeHtml(state.q.trim()) + '<button type="button" data-clear="q" aria-label="清除搜索">×</button></span>');
      if (state.platform !== null) parts.push('<span class="active-filter">平台：' + escapeHtml(state.platform) + '<button type="button" data-clear="platform" aria-label="清除平台筛选">×</button></span>');
      if (state.status !== null) parts.push('<span class="active-filter">状态：' + escapeHtml(state.status) + '<button type="button" data-clear="status" aria-label="清除状态筛选">×</button></span>');
      if (state.tag !== null) parts.push('<span class="active-filter">标签：' + escapeHtml(state.tag) + '<button type="button" data-clear="tag" aria-label="清除标签筛选">×</button></span>');
      el.innerHTML = parts.join('');
    }

    function cardHtml(g) {
      var scoreResult = SCORE_MODEL ? SCORE_MODEL.compute(g.scorecard) : null;
      var total = (scoreResult && scoreResult.complete) ? scoreResult.total : g.rating;
      var rated = typeof total === 'number' && isFinite(total) && total > 0;
      var tags = (g.tags || []).slice(0, 5);
      var initial = escapeHtml(String(g.title || '?').trim().slice(0, 1));
      var scoreboard = scoreResult ? '<div class="card-scoreboard" aria-label="详细评分">' + scoreResult.dims.map(function (d) {
        var missing = d.score === null;
        var pct = missing ? 0 : Math.max(0, Math.min(100, d.score * 10));
        return '<div class="card-score-row">' +
          '<span class="cs-label">' + escapeHtml(d.label) + '</span>' +
          '<span class="card-score-track"><span style="width:' + pct.toFixed(0) + '%"></span></span>' +
          '<span class="card-score-val' + (missing ? ' is-missing' : '') + '">' + (missing ? '—' : Number(d.score).toFixed(1)) + '</span>' +
        '</div>';
      }).join('') + '</div>' : '';
      return '<article class="game-card">' +
        '<a class="game-card-link" href="games/view.html?slug=' + encodeURIComponent(g.slug) + '">' +
          '<div class="cover">' +
            '<span class="cover-fallback" aria-hidden="true">' + initial + '</span>' +
            '<img src="' + escapeHtml(g.cover || '') + '" alt="' + escapeHtml(g.title) + ' 封面" loading="lazy" onerror="this.style.display=\'none\'">' +
            (g.favorite ? '<span class="fav-badge" aria-label="收藏">★</span>' : '') +
            '<span class="score-badge' + (rated ? ' ' + scoreTierClass(total) : ' is-unrated') + '">' + (rated ? fmtRating(total) : '待评') + '</span>' +
          '</div>' +
          '<div class="card-body">' +
            '<h3 class="card-title">' + escapeHtml(g.title) + '</h3>' +
            (g.alt_title ? '<p class="card-alt">' + escapeHtml(g.alt_title) + '</p>' : '') +
            (tags.length ? '<div class="card-tags">' + tags.map(function (t) { return '<span class="tag' + tagClass(t) + '">' + escapeHtml(t) + '</span>'; }).join('') + '</div>' : '') +
            (g.summary && g.summary.trim() ? '<p class="card-summary">' + escapeHtml(g.summary.trim()) + '</p>' : '') +
            scoreboard +
          '</div>' +
        '</a>' +
      '</article>';
    }

    function filtered() {
      var q = state.q.trim().toLowerCase();
      return GAMES.filter(function (g) {
        if (state.platform !== null && g.platform !== state.platform) return false;
        if (state.status !== null && g.status !== state.status) return false;
        if (state.tag !== null && (g.tags || []).indexOf(state.tag) === -1) return false;
        if (q) {
          var hay = [g.title, g.alt_title, (g.tags || []).join(' '), g.summary, g.review, g.platform, g.status].join(' ').toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      });
    }

    function sortList(list) {
      var arr = list.slice();
      var rv = function (g) { return hasRating(g) ? g.rating : -1; };
      if (state.sort === 'playtime') {
        arr.sort(function (a, b) { return (b.playtime_minutes || 0) - (a.playtime_minutes || 0) || cmpTitle(a, b); });
      } else if (state.sort === 'recent') {
        arr.sort(function (a, b) { return String(b.last_played || '').localeCompare(String(a.last_played || '')) || cmpTitle(a, b); });
      } else if (state.sort === 'title') {
        arr.sort(cmpTitle);
      } else {
        arr.sort(function (a, b) { return rv(b) - rv(a) || (b.playtime_minutes || 0) - (a.playtime_minutes || 0) || cmpTitle(a, b); });
      }
      return arr;
    }

    function render() {
      var list = sortList(filtered());
      grid.innerHTML = list.map(cardHtml).join('');
      var countEl = $('#result-count');
      if (countEl) countEl.innerHTML = '共 <strong>' + list.length + '</strong> 部馆藏' + (list.length !== GAMES.length ? '（全部 ' + GAMES.length + ' 部）' : '');
      var emptyEl = $('#empty-state');
      if (emptyEl) emptyEl.hidden = list.length !== 0;
      renderActiveFilters();
    }

    renderFilters();
    render();

    // events
    var search = $('#search-input');
    if (search) search.addEventListener('input', function () { state.q = search.value; render(); });
    var sortSel = $('#sort-select');
    if (sortSel) sortSel.addEventListener('change', function () { state.sort = sortSel.value; render(); });

    function bindGroup(attr, key) {
      var el = $('#' + key + '-filters');
      if (!el) return;
      el.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-' + attr + ']');
        if (!btn) return;
        var v = btn.getAttribute('data-' + attr);
        state[key] = v === '' ? null : v;
        renderFilters();
        render();
      });
    }
    bindGroup('platform', 'platform');
    bindGroup('status', 'status');
    bindGroup('tag', 'tag');

    var clearBtn = $('#clear-filters');
    if (clearBtn) clearBtn.addEventListener('click', function () {
      state.q = ''; state.platform = null; state.status = null; state.tag = null;
      if (search) search.value = '';
      renderFilters(); render();
    });

    var activeEl = $('#active-filters');
    if (activeEl) activeEl.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-clear]');
      if (!btn) return;
      var k = btn.getAttribute('data-clear');
      state[k] = (k === 'q') ? '' : null;
      if (k === 'q' && search) search.value = '';
      renderFilters(); render();
    });
  }

  /* ============================ 排行榜 ============================ */
  function initRanking() {
    var listEl = $('#ranking-list');
    if (!listEl) return;
    var ranked = GAMES.filter(hasRating).sort(function (a, b) {
      return (b.rating - a.rating) || ((b.playtime_minutes || 0) - (a.playtime_minutes || 0)) || cmpTitle(a, b);
    });
    var unrated = GAMES.filter(function (g) { return !hasRating(g); }).sort(function (a, b) {
      return (b.playtime_minutes || 0) - (a.playtime_minutes || 0) || cmpTitle(a, b);
    });

    var ratedCount = $('#rank-count');
    if (ratedCount) ratedCount.textContent = String(ranked.length);
    var unratedCount = $('#unrated-count');
    if (unratedCount) unratedCount.textContent = String(unrated.length);

    if (!ranked.length) {
      listEl.innerHTML = '<div class="rank-empty">' +
        '<h3>评分榜还是空的</h3>' +
        '<p>这 ' + GAMES.length + ' 部游戏都还没有评分。<br>填写详细评分后，它们就会在这里排出名次。</p>' +
        '</div>';
    } else {
      listEl.innerHTML = ranked.map(function (g, i) {
        var rank = i + 1;
        var pct = Math.max(0, Math.min(100, Number(g.rating) / 10 * 100));
        var initial = escapeHtml(String(g.title || '?').trim().slice(0, 1));
        return '<article class="rank-row">' +
          '<div class="rank-num" aria-label="第 ' + rank + ' 名">' + String(rank).padStart(2, '0') + '</div>' +
          '<a class="rank-cover" href="games/view.html?slug=' + encodeURIComponent(g.slug) + '" aria-label="' + escapeHtml(g.title) + '">' +
            '<span class="cover-fallback" aria-hidden="true">' + initial + '</span>' +
            '<img src="' + escapeHtml(g.cover || '') + '" alt="" loading="lazy" onerror="this.style.display=\'none\'">' +
          '</a>' +
          '<div class="rank-main">' +
            '<div class="rank-title-row"><h3 class="rank-title"><a href="games/view.html?slug=' + encodeURIComponent(g.slug) + '">' + escapeHtml(g.title) + '</a></h3>' +
            (g.alt_title ? '<span class="rank-alt">' + escapeHtml(g.alt_title) + '</span>' : '') + '</div>' +
            ((g.tags || []).length ? '<div class="rank-tags">' + g.tags.map(function (t) { return '<span class="tag' + tagClass(t) + '">' + escapeHtml(t) + '</span>'; }).join('') + '</div>' : '') +
            (g.summary && g.summary.trim() ? '<p class="rank-summary">' + escapeHtml(g.summary.trim()) + '</p>' : '<p class="rank-summary is-empty">还没有写下评语。</p>') +
          '</div>' +
          '<div class="rank-score">' +
            '<div class="rank-score-line"><span class="rank-score-num">' + fmtRating(g.rating) + '</span><span class="rank-score-max">/10</span></div>' +
            '<div class="rank-bar"><span style="width:' + pct.toFixed(1) + '%"></span></div>' +
            '<div class="rank-label">' + escapeHtml(ratingLabel(Number(g.rating))) + '</div>' +
          '</div>' +
        '</article>';
      }).join('');
    }

    var unratedWrap = $('#unrated-section');
    var unratedList = $('#unrated-list');
    if (unratedWrap && unratedList) {
      if (!unrated.length) { unratedWrap.hidden = true; }
      else {
        unratedWrap.hidden = false;
        unratedList.innerHTML = unrated.map(function (g) {
          var initial = escapeHtml(String(g.title || '?').trim().slice(0, 1));
          return '<a class="mini-card" href="games/view.html?slug=' + encodeURIComponent(g.slug) + '">' +
            '<span class="mini-thumb"><span class="cover-fallback" aria-hidden="true">' + initial + '</span>' +
            '<img src="' + escapeHtml(g.cover || '') + '" alt="" loading="lazy" onerror="this.style.display=\'none\'"></span>' +
            '<span class="mini-main"><span class="mini-title">' + escapeHtml(g.title) + '</span>' +
            '<span class="mini-meta">待评分</span></span>' +
          '</a>';
        }).join('');
      }
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    setFooterMeta();
    initLibrary();
    initRanking();
  });
})();
