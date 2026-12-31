/* Skadi_Hermes · 游戏详细评分模型（公开详情页与私有模板共用）
 * 主项目：叙事、美术、配乐、游戏性、游戏理念（五项，各 0–10）
 * 总分 = 五项平均分，保留两位小数；五项全部填完才生成总分。
 * 游戏时长 / 最近游玩时间只保留在数据里，不在公开页面展示。
 */
(function (global) {
  'use strict';

  var DIMENSIONS = [
    {
      key: 'narrative', label: '叙事', short: '叙事', weight: 0.2,
      fields: [{ key: 'score', label: '叙事' }],
      calc: function (v) { return v[0]; }
    },
    {
      key: 'art', label: '美术', short: '美术', weight: 0.2,
      fields: [{ key: 'score', label: '美术' }],
      calc: function (v) { return v[0]; }
    },
    {
      key: 'music', label: '配乐', short: '配乐', weight: 0.2,
      fields: [{ key: 'score', label: '配乐' }],
      calc: function (v) { return v[0]; }
    },
    {
      key: 'gameplay', label: '游戏性', short: '游戏性', weight: 0.2,
      fields: [{ key: 'score', label: '游戏性' }],
      calc: function (v) { return v[0]; }
    },
    {
      key: 'philosophy', label: '游戏理念', short: '理念', weight: 0.2,
      fields: [{ key: 'score', label: '游戏理念' }],
      calc: function (v) { return v[0]; }
    }
  ];

  function clamp(n) { return Math.max(0, Math.min(10, n)); }
  function round2(n) { return Math.round(n * 100) / 100; }
  function readScore(v) {
    if (v === null || v === undefined || v === '') return null;
    var n = Number(v);
    if (!isFinite(n) || n <= 0) return null;
    return clamp(n);
  }
  function blankScorecard() {
    var out = {};
    DIMENSIONS.forEach(function (d) {
      out[d.key] = {};
      d.fields.forEach(function (f) { out[d.key][f.key] = null; });
    });
    return out;
  }
  function normalizeScorecard(src) {
    var out = blankScorecard();
    if (!src || typeof src !== 'object') return out;
    DIMENSIONS.forEach(function (d) {
      var raw = src[d.key];
      d.fields.forEach(function (f) {
        var v = null;
        if (raw && typeof raw === 'object') v = readScore(raw[f.key]);
        else if (raw !== null && raw !== undefined && d.fields.length === 1) v = readScore(raw);
        out[d.key][f.key] = v;
      });
    });
    return out;
  }
  function computeScorecard(src) {
    var card = normalizeScorecard(src);
    var dims = [];
    var filledCount = 0;
    var requiredCount = 0;
    var scoreSum = 0;
    var complete = true;
    DIMENSIONS.forEach(function (d) {
      var vals = d.fields.map(function (f) { return card[d.key][f.key]; });
      var filled = vals.filter(function (v) { return v !== null; }).length;
      filledCount += filled;
      requiredCount += vals.length;
      var allFilled = filled === vals.length;
      var score = allFilled ? round2(clamp(d.calc(vals))) : null;
      if (score === null) complete = false;
      else scoreSum += score;
      dims.push({
        key: d.key,
        label: d.label,
        short: d.short,
        weight: d.weight,
        score: score,
        filled: filled,
        required: vals.length,
        subs: d.fields.map(function (f, i) {
          return { key: f.key, label: f.label, value: vals[i] };
        })
      });
    });
    var total = complete ? round2(clamp(scoreSum / DIMENSIONS.length)) : null;
    return {
      dims: dims,
      total: total,
      complete: total !== null,
      filledCount: filledCount,
      requiredCount: requiredCount,
      scorecard: card
    };
  }
  function tier(score) {
    var r = Number(score);
    if (!isFinite(r)) return '尚未评分';
    if (r >= 9.5) return '殿堂级';
    if (r >= 8.5) return '年度挚爱';
    if (r >= 7.5) return '非常推荐';
    if (r >= 6.5) return '值得一玩';
    if (r >= 5) return '中规中矩';
    return '不太合拍';
  }

  global.SKADI_SCORE = {
    dimensions: DIMENSIONS,
    weightsSum: DIMENSIONS.reduce(function (s, d) { return s + d.weight; }, 0),
    empty: blankScorecard,
    normalize: normalizeScorecard,
    compute: computeScorecard,
    tier: tier,
    readScore: readScore
  };
})(typeof window !== 'undefined' ? window : this);
