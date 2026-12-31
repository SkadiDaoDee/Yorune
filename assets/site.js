/* 年度记录 · 栏目显示开关（读取 data.js 里的 meta.sections） */
(function () {
  'use strict';
  var SCRIPT = document.currentScript;
  var BASE = '';
  if (SCRIPT && SCRIPT.src) BASE = SCRIPT.src.replace(/assets\/site\.js.*$/, '');
  var DEFAULTS = { games: true, anime: false, movies: false, books: false, awards: false };
  var MAP = {
    'games.html': 'games',
    'anime.html': 'anime',
    'movies.html': 'movies',
    'books.html': 'books',
    'awards.html': 'awards'
  };

  function resolve(override) {
    var meta = (window.GAME_DATA && window.GAME_DATA.meta) || {};
    var src = override || meta.sections || {};
    var out = {};
    Object.keys(DEFAULTS).forEach(function (k) {
      out[k] = (src[k] === undefined) ? DEFAULTS[k] : !!src[k];
    });
    return out;
  }
  function fileOf(href) {
    return String(href || '').split('#')[0].split('?')[0].split('/').pop();
  }

  function apply(override) {
    var sec = resolve(override);
    window.SITE_SECTIONS = sec;

    Array.prototype.forEach.call(document.querySelectorAll('.site-nav a'), function (a) {
      var key = MAP[fileOf(a.getAttribute('href'))];
      if (key) a.hidden = !sec[key];
    });
    Array.prototype.forEach.call(document.querySelectorAll('.category-card'), function (a) {
      var key = MAP[fileOf(a.getAttribute('href'))];
      if (key) a.hidden = !sec[key];
    });
    Array.prototype.forEach.call(document.querySelectorAll('.footer-inner > p:not(.footer-meta)'), function (p) {
      p.textContent = '只收藏自己喜欢的东西的私人档案馆。';
    });

    if (!override) {
      var m = location.pathname.match(/\/(games|anime|movies|books|awards)(\.html|\/)/);
      if (m && !sec[m[1]]) {
        location.replace(BASE + 'index.html');
      }
    }
  }

  window.applySiteSections = apply;
  apply();
})();
