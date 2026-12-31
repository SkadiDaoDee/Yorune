/* 年度记录 · 年度颁奖 */
(function () {
  'use strict';
  var EXTRA = window.EXTRA_DATA || {};
  var awards = Array.isArray(EXTRA.awards) ? EXTRA.awards.slice() : [];
  function $(s) { return document.querySelector(s); }
  function escapeHtml(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  var listEl = $('#award-list');
  var emptyEl = $('#award-empty');
  if (!listEl) return;
  if (!awards.length) {
    listEl.hidden = true;
    if (emptyEl) emptyEl.hidden = false;
    return;
  }
  awards.sort(function (a, b) {
    return (Number(b.year) || 0) - (Number(a.year) || 0) || String(a.category || '').localeCompare(String(b.category || ''), 'zh-Hans-CN');
  });
  listEl.hidden = false;
  if (emptyEl) emptyEl.hidden = true;
  listEl.innerHTML = awards.map(function (a) {
    return '<article class="award-card">' +
      '<div class="award-year-col"><div class="award-year">' + escapeHtml(a.year || '—') + '</div><small>年度</small></div>' +
      '<div class="award-body">' +
        (a.category ? '<div class="award-cat">' + escapeHtml(a.category) + '</div>' : '') +
        '<div class="award-winner">🏅 ' + escapeHtml(a.winner || '') + '</div>' +
        (a.reason ? '<div class="award-reason">' + escapeHtml(a.reason) + '</div>' : '') +
      '</div>' +
    '</article>';
  }).join('');
})();
